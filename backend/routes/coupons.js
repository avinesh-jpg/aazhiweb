import express from 'express';
import Coupon from '../models/Coupon.js';
import { authAdmin } from '../middleware/auth.js';

const router = express.Router();

// Helper to seed default coupon tiers if empty
const seedDefaults = async () => {
  const count = await Coupon.countDocuments();
  if (count === 0) {
    const defaultCoupons = [
      { code: 'LAUNCH100', threshold: 3000, discount: 100 }
    ];
    await Coupon.create(defaultCoupons);
    console.log('Seeded default coupon tiers.');
  }
};

// Get coupon tiers (excludes default LAUNCH100 from festive/offer display)
router.get('/tiers', async (req, res) => {
  try {
    await seedDefaults();
    const coupons = await Coupon.find({ isActive: true, code: { $ne: 'LAUNCH100' } }).sort({ threshold: 1 });
    res.json({ success: true, tiers: coupons });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Validate coupon code
router.post('/validate', async (req, res) => {
  try {
    const { code, subtotal } = req.body;
    
    if (!code) {
      return res.status(400).json({ success: false, message: 'Coupon code is required' });
    }
    if (subtotal === undefined || typeof subtotal !== 'number') {
      return res.status(400).json({ success: false, message: 'Valid subtotal is required' });
    }

    const uppercaseCode = code.toUpperCase().trim();
    const coupon = await Coupon.findOne({ code: uppercaseCode, isActive: true });

    if (!coupon) {
      return res.status(404).json({ success: false, message: 'Invalid coupon code' });
    }

    if (subtotal < coupon.threshold) {
      return res.status(400).json({ 
        success: false, 
        message: `Min. spend of Rs. ${coupon.threshold.toLocaleString()} required for this coupon` 
      });
    }

    res.json({
      success: true,
      discount: coupon.discount,
      code: coupon.code,
      threshold: coupon.threshold
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Admin: Get all coupons (active & inactive)
router.get('/admin', authAdmin, async (req, res) => {
  try {
    const coupons = await Coupon.find({}).sort({ threshold: 1, createdAt: -1 });
    res.json({ success: true, coupons });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Admin: Create a coupon
router.post('/admin', authAdmin, async (req, res) => {
  try {
    const { code, threshold, discount, isActive = true } = req.body;
    if (!code || threshold === undefined || discount === undefined) {
      return res.status(400).json({ success: false, message: 'Code, minimum spend threshold, and discount are required' });
    }
    const cleanCode = String(code).toUpperCase().trim();
    const existing = await Coupon.findOne({ code: cleanCode });
    if (existing) {
      return res.status(400).json({ success: false, message: `Coupon ${cleanCode} already exists` });
    }
    const coupon = await Coupon.create({
      code: cleanCode,
      threshold: Number(threshold),
      discount: Number(discount),
      isActive: Boolean(isActive)
    });
    res.status(201).json({ success: true, coupon });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Admin: Update a coupon
router.put('/admin/:id', authAdmin, async (req, res) => {
  try {
    const { code, threshold, discount, isActive } = req.body;
    const coupon = await Coupon.findById(req.params.id);
    if (!coupon) {
      return res.status(404).json({ success: false, message: 'Coupon not found' });
    }
    if (code !== undefined) coupon.code = String(code).toUpperCase().trim();
    if (threshold !== undefined) coupon.threshold = Number(threshold);
    if (discount !== undefined) coupon.discount = Number(discount);
    if (isActive !== undefined) coupon.isActive = Boolean(isActive);
    await coupon.save();
    res.json({ success: true, coupon });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Admin: Delete a coupon
router.delete('/admin/:id', authAdmin, async (req, res) => {
  try {
    const deleted = await Coupon.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Coupon not found' });
    }
    res.json({ success: true, message: 'Coupon deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
