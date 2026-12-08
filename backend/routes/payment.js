import express from 'express';
import Razorpay from 'razorpay';
import crypto from 'crypto';
import mongoose from 'mongoose';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import Cart from '../models/Cart.js';
import StockLog from '../models/StockLog.js';

const router = express.Router();

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET
});

// Create Razorpay Order
router.post('/create-order', async (req, res) => {
  try {
    const { amount, currency = 'INR', receipt, orderId: bodyOrderId } = req.body;
    
    // Always derive authoritative amount from the Order document in DB when available
    let authoritativeAmount = Number(amount);
    const extractedOrderId = bodyOrderId || (typeof receipt === 'string' && receipt.startsWith('order_') ? receipt.slice(6) : null);

    if (extractedOrderId) {
      const dbOrder = await Order.findById(extractedOrderId);
      if (!dbOrder) {
        return res.status(404).json({ success: false, error: 'Order not found' });
      }
      if (Number(authoritativeAmount) !== Number(dbOrder.total)) {
        console.warn(`⚠️ Payment amount mismatch prevented! Frontend sent ₹${authoritativeAmount}, DB order ${dbOrder.orderNumber} total is ₹${dbOrder.total}. Using DB total.`);
      }
      authoritativeAmount = dbOrder.total;
    }

    if (!authoritativeAmount || authoritativeAmount <= 0) {
      return res.status(400).json({ success: false, error: 'Invalid order amount' });
    }

    console.log('Creating Razorpay order:', { amount: authoritativeAmount, receipt });
    
    const options = {
      amount: Math.round(authoritativeAmount * 100), // Convert to paise and ensure integer
      currency: currency,
      receipt: receipt,
      payment_capture: 1
    };
    
    const order = await razorpay.orders.create(options);
    
    console.log('Razorpay order created:', order.id);
    
    res.json({
      success: true,
      order_id: order.id,
      amount: order.amount,
      currency: order.currency
    });
  } catch (error) {
    console.error('Razorpay order creation error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Verify Payment
router.post('/verify-payment', async (req, res) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      orderId
    } = req.body;
    
    console.log('Verifying payment:', { razorpay_order_id, razorpay_payment_id, orderId });
    
    if (!orderId || orderId === '') {
      return res.status(400).json({
        success: false,
        message: 'Invalid order ID'
      });
    }
    
    // Verify signature
    const body = razorpay_order_id + '|' + razorpay_payment_id;
    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(body.toString())
      .digest('hex');
    
    const isAuthentic = expectedSignature === razorpay_signature;
    
    if (isAuthentic) {
      // Update order status
      const order = await Order.findById(orderId);
      
      if (!order) {
        return res.status(404).json({
          success: false,
          message: 'Order not found'
        });
      }

      // Verify that the Razorpay order amount matches the Order total in DB
      try {
        const razorpayOrder = await razorpay.orders.fetch(razorpay_order_id);
        const expectedPaise = Math.round(Number(order.total) * 100);
        if (razorpayOrder && Number(razorpayOrder.amount) !== expectedPaise) {
          console.error(`❌ Payment amount mismatch on verify for order ${order.orderNumber}: paid ${razorpayOrder.amount} paise, expected ${expectedPaise} paise`);
          return res.status(400).json({
            success: false,
            message: `Payment amount mismatch (paid ₹${razorpayOrder.amount / 100}, expected ₹${order.total}). Please contact support.`
          });
        }
      } catch (fetchErr) {
        console.warn('Could not fetch Razorpay order for amount cross-check:', fetchErr.message);
      }
      
      const wasAlreadyPaid = order.paymentStatus === 'paid';

      order.paymentStatus = 'paid';
      order.razorpayOrderId = razorpay_order_id;
      order.razorpayPaymentId = razorpay_payment_id;
      order.status = 'confirmed';
      order.paymentMethod = 'razorpay';
      await order.save();
      
      // Deduct stock for all purchased items (only on first verification)
      if (!order.stockDeducted && !wasAlreadyPaid && order.items && order.items.length > 0) {
        for (const item of order.items) {
          try {
            const productIdNum = !isNaN(Number(item.productId)) ? Number(item.productId) : null;
            const query = [];
            if (productIdNum) query.push({ productId: productIdNum });
            if (mongoose.Types.ObjectId.isValid(item.productId)) query.push({ _id: item.productId });

            const product = query.length > 0 ? await Product.findOne({ $or: query }) : null;

            if (product) {
              let stockChanged = false;

              let previousStock = 0;
              let newStock = 0;

              if (product.sizes && product.sizes.length > 0) {
                const itemSizeClean = (item.size || '').trim().toLowerCase();
                const sizeIndex = product.sizes.findIndex(s => (s.name || '').trim().toLowerCase() === itemSizeClean);

                if (sizeIndex !== -1) {
                  previousStock = product.sizes[sizeIndex].stock || 0;
                  newStock = Math.max(0, previousStock - (item.quantity || 1));
                  product.sizes[sizeIndex].stock = newStock;
                  stockChanged = true;
                } else if (product.sizes.length === 1 && product.sizes[0].name === 'One Size') {
                  previousStock = product.sizes[0].stock || 0;
                  newStock = Math.max(0, previousStock - (item.quantity || 1));
                  product.sizes[0].stock = newStock;
                  stockChanged = true;
                }

                // Check if all sizes are now 0 stock
                const totalRemaining = product.sizes.reduce((sum, s) => sum + (s.stock || 0), 0);
                if (totalRemaining === 0) {
                  product.inStock = false;
                  stockChanged = true;
                }
              } else if (typeof product.stockQuantity === 'number') {
                previousStock = product.stockQuantity;
                newStock = Math.max(0, product.stockQuantity - (item.quantity || 1));
                product.stockQuantity = newStock;
                if (product.stockQuantity === 0) {
                  product.inStock = false;
                }
                stockChanged = true;
              }

              if (stockChanged) {
                await product.save();
                console.log(`📉 Decremented stock for ${product.name} (Size: ${item.size || 'N/A'}, Qty: ${item.quantity})`);
                try {
                  await StockLog.create({
                    productId: String(product.productId || product._id),
                    productName: product.name,
                    size: item.size || 'N/A',
                    change: -(item.quantity || 1),
                    previousStock,
                    newStock,
                    reason: 'order',
                    orderNumber: order.orderNumber,
                    note: `Purchased by ${order.shippingAddress?.fullName || 'Customer'} (${order.shippingAddress?.phone || order.shippingAddress?.email || ''})`,
                    deviceName: 'Online Store',
                    performedBy: order.shippingAddress?.fullName || 'Online Customer',
                    customerDetails: {
                      name: order.shippingAddress?.fullName || 'Customer',
                      email: order.shippingAddress?.email || '',
                      phone: order.shippingAddress?.phone || ''
                    }
                  });
                } catch (logErr) {
                  console.error('Error logging stock deduction in payment:', logErr);
                }
              }
            }
          } catch (stockErr) {
            console.error(`Error decrementing stock for item ${item.name}:`, stockErr);
          }
        }
        order.stockDeducted = true;
        await order.save();
      }

      // Clear cart after successful payment
      if (order.userId) {
        await Cart.findOneAndUpdate({ userId: order.userId }, { items: [] });
      } else if (order.sessionId) {
        await Cart.findOneAndUpdate({ sessionId: order.sessionId }, { items: [] });
      }
      
      console.log(`✅ Payment verified for order: ${order.orderNumber}`);
      
      res.json({
        success: true,
        message: 'Payment verified successfully',
        order: {
          id: order._id,
          orderNumber: order.orderNumber,
          total: order.total,
          status: order.status
        }
      });
    } else {
      console.error('Payment signature mismatch');
      res.status(400).json({
        success: false,
        message: 'Payment verification failed'
      });
    }
  } catch (error) {
    console.error('Payment verification error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get payment status
router.get('/payment-status/:orderId', async (req, res) => {
  try {
    const { orderId } = req.params;
    
    if (!orderId || orderId === '') {
      return res.status(400).json({
        success: false,
        message: 'Invalid order ID'
      });
    }
    
    const order = await Order.findById(orderId);
    
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }
    
    res.json({
      success: true,
      paymentStatus: order.paymentStatus,
      razorpayPaymentId: order.razorpayPaymentId
    });
  } catch (error) {
    console.error('Get payment status error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;