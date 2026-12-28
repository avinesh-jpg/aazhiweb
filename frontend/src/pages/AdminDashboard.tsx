/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Package, Users, ShoppingBag, DollarSign, TrendingUp, 
  Eye, Edit, Trash2, Plus, LogOut, X, List, Truck, Gift, FileText, AlertTriangle,
  Search, RefreshCw, ChevronLeft, ChevronRight, Clock, Flame, Laptop, History, Sparkles, ArrowUpDown
} from 'lucide-react';
import { getDeviceName, setDeviceName as saveDeviceName, hasPromptedDeviceName, markDevicePrompted } from '@/utils/deviceHelper';
import ProductModal from '@/components/Admin/ProductModal';
import SubcategoryManager from '@/components/Admin/SubcategoryManager';
import ShippingSettings from '@/components/Admin/ShippingSettings';
import FestivalOfferManager from '@/components/Admin/FestivalOfferManager';
import ComboManager from '@/components/Admin/ComboManager';
import BlogManager from '@/components/Admin/BlogManager';
import StockManagerModal from '@/components/Admin/StockManagerModal';
import SalesInventoryHub from '@/components/Admin/SalesInventoryHub';
import StockAuditLog from '@/components/Admin/StockAuditLog';
import ProductReorderManager from '@/components/Admin/ProductReorderManager';
import { sortSizes, normalizeSize, getSizeSortRank } from '@/utils/sizeHelper';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState<any>(null);
  const [orders, setOrders] = useState<any[]>([]);
  const [allOrders, setAllOrders] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'orders' | 'products' | 'users' | 'subcategories' | 'reorder' | 'shipping' | 'festival' | 'combos' | 'blogs' | 'inventory' | 'analytics' | 'stock-activity'>('dashboard');
  const [loading, setLoading] = useState(true);
  const [showProductModal, setShowProductModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<any>(null);
  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const [showOrderDetails, setShowOrderDetails] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [viewTrash, setViewTrash] = useState(false);
  const [trashProducts, setTrashProducts] = useState<any[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [paymentFilter, setPaymentFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [orderDateRange, setOrderDateRange] = useState<'all' | 'this_month' | '7d' | 'custom'>('all');
  const [orderStartDate, setOrderStartDate] = useState<string>('');
  const [orderEndDate, setOrderEndDate] = useState<string>('');
  const [productSearchQuery, setProductSearchQuery] = useState<string>('');
  const [productCategoryFilter, setProductCategoryFilter] = useState<string>('all');
  const [productSizeFilter, setProductSizeFilter] = useState<string>('all');
  const [selectedProductRowId, setSelectedProductRowId] = useState<string | null>(null);
  const [orderPage, setOrderPage] = useState<number>(1);
  const [ordersPerPage, setOrdersPerPage] = useState<number>(20);
  
  // Stock Management Modal states
  const [stockModalProduct, setStockModalProduct] = useState<any>(null);
  const [stockModalSize, setStockModalSize] = useState<string>('');
  const [stockModalTab, setStockModalTab] = useState<'adjust' | 'history'>('adjust');
  const [showStockModal, setShowStockModal] = useState<boolean>(false);

  // Laptop / Device Identification state
  const [currentDeviceName, setCurrentDeviceName] = useState<string>('');
  const [showDeviceModal, setShowDeviceModal] = useState<boolean>(false);
  const [deviceInput, setDeviceInput] = useState<string>('');

  const handleOpenStockModal = (product: any, sizeName?: string, tab: 'adjust' | 'history' = 'adjust') => {
    setStockModalProduct(product);
    setStockModalSize(sizeName || '');
    setStockModalTab(tab);
    setShowStockModal(true);
  };

  const handleSaveDeviceName = (name: string) => {
    const clean = name.trim();
    if (!clean) return;
    saveDeviceName(clean);
    setCurrentDeviceName(clean);
    setShowDeviceModal(false);
  };

  const handleStockUpdated = (updatedProduct: any) => {
    setProducts((prev) => prev.map((p) => (p._id === updatedProduct._id ? updatedProduct : p)));
  };
  
  useEffect(() => {
    const dev = getDeviceName();
    setCurrentDeviceName(dev);
    if (!hasPromptedDeviceName()) {
      setDeviceInput(dev);
      setShowDeviceModal(true);
    }

    const token = localStorage.getItem('admin_token');
    if (!token) {
      navigate('/admin/login');
      return;
    }
    
    fetchStats();
    fetchOrders();
    fetchProducts();
    fetchTrashProducts();
    fetchUsers();
  }, [navigate]);

  const fetchStats = async () => {
    const token = localStorage.getItem('admin_token');
    try {
      const response = await fetch(`${API_URL}/admin/stats`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (data.success) {
        setStats(data.stats);
      }
    } catch (error) {
      console.error('Fetch stats error:', error);
    }
  };

  const fetchOrders = async () => {
    const token = localStorage.getItem('admin_token');
    try {
      const response = await fetch(`${API_URL}/admin/orders`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (data.success) {
        setOrders(data.orders);
        setAllOrders(data.orders);
      }
    } catch (error) {
      console.error('Fetch orders error:', error);
    }
  };

  const fetchProducts = async () => {
    const token = localStorage.getItem('admin_token');
    try {
      const response = await fetch(`${API_URL}/admin/products`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (data.success) {
        setProducts(data.products);
      }
    } catch (error) {
      console.error('Fetch products error:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchTrashProducts = async () => {
    const token = localStorage.getItem('admin_token');
    try {
      const response = await fetch(`${API_URL}/admin/products/trash`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (data.success) {
        setTrashProducts(data.products);
      }
    } catch (error) {
      console.error('Fetch trash products error:', error);
    }
  };

  const fetchUsers = async () => {
    const token = localStorage.getItem('admin_token');
    try {
      const response = await fetch(`${API_URL}/admin/users`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (data.success) {
        setUsers(data.users);
      }
    } catch (error) {
      console.error('Fetch users error:', error);
    }
  };

  const updateOrderStatus = async (orderId: string, status: string) => {
    setUpdatingStatus(true);
    const token = localStorage.getItem('admin_token');
    try {
      const response = await fetch(`${API_URL}/admin/orders/${orderId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
          'X-Device-Name': getDeviceName()
        },
        body: JSON.stringify({ status, deviceName: getDeviceName() })
      });
      
      if (response.ok) {
        fetchOrders();
        if (selectedOrder && selectedOrder._id === orderId) {
          setSelectedOrder({ ...selectedOrder, status });
        }
      }
    } catch (error) {
      console.error('Update order error:', error);
    } finally {
      setUpdatingStatus(false);
    }
  };

  const updatePaymentStatus = async (orderId: string, paymentStatus: string) => {
    setUpdatingStatus(true);
    const token = localStorage.getItem('admin_token');
    try {
      const response = await fetch(`${API_URL}/admin/orders/${orderId}/payment-status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
          'X-Device-Name': getDeviceName()
        },
        body: JSON.stringify({ paymentStatus, deviceName: getDeviceName() })
      });
      
      if (response.ok) {
        fetchOrders();
        if (selectedOrder && selectedOrder._id === orderId) {
          setSelectedOrder({ ...selectedOrder, paymentStatus });
        }
      }
    } catch (error) {
      console.error('Update payment status error:', error);
    } finally {
      setUpdatingStatus(false);
    }
  };

  const viewOrderDetails = (order: any) => {
    setSelectedOrder(order);
    setShowOrderDetails(true);
  };

  const printInvoice = (order: any) => {
    const logoUrl = `${window.location.origin}/logo.png`;
    const invoiceHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Invoice #${order.orderNumber}</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 40px; }
          .header { text-align: center; margin-bottom: 30px; }
          .header img { max-height: 80px; width: auto; object-fit: contain; display: block; margin: 0 auto 10px auto; }
          .header p { margin: 5px 0 0 0; color: #7f8c8d; font-size: 14px; text-transform: uppercase; letter-spacing: 1px; font-weight: bold; }
          .order-info { margin-bottom: 20px; }
          table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
          th, td { border: 1px solid #ddd; padding: 10px; text-align: left; }
          th { background-color: #2c3e50; color: white; }
          .total { text-align: right; font-size: 18px; font-weight: bold; }
          .footer { text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd; }
          .address-box { background: #f8f9fa; padding: 15px; margin: 15px 0; border-radius: 5px; }
          @media print {
            @page { margin: 0; }
            body { margin: 1.6cm; padding: 0; }
          }
        </style>
      </head>
      <body>
        <div class="header">
        <img src="${logoUrl}" alt="Aazhi Logo" />
          <p>Order Invoice</p>
        </div>

        <div class="order-info">
          <p><strong>Order #:</strong> ${order.orderNumber}</p>
          <p><strong>Date:</strong> ${new Date(order.createdAt).toLocaleDateString()}</p>
          <p><strong>Status:</strong> ${order.status.toUpperCase()}</p>
          <p><strong>Payment Method:</strong> ${order.paymentMethod?.toUpperCase() || 'RAZORPAY'}</p>
          <p><strong>Payment Status:</strong> ${order.paymentStatus?.toUpperCase() || 'PAID'}</p>
        </div>

        ${order.shippingAddress ? `
          <div class="address-box">
            <h3>Shipping Address</h3>
            <p><strong>${order.shippingAddress.fullName}</strong></p>
            <p>${order.shippingAddress.address}</p>
            <p>${order.shippingAddress.city}, ${order.shippingAddress.state} - ${order.shippingAddress.pincode}</p>
            <p>Phone: ${order.shippingAddress.phone}</p>
            ${order.shippingAddress.email ? `<p>Email: ${order.shippingAddress.email}</p>` : ''}
          </div>
        ` : ''}

        <h3>Order Items</h3>
        <table>
          <thead>
            <tr>
              <th>Product</th>
              <th>Quantity</th>
              <th>Price</th>
              <th>Total</th>
            </tr>
          </thead>
          <tbody>
            ${order.items.map((item: any) => `
              <tr>
                <td>
                  ${item.name}
                  ${item.size ? ` (${item.size})` : ''}
                  ${item.color ? ` - ${item.color}` : ''}
                </td>
                <td>${item.quantity}</td>
                <td>₹${item.price.toLocaleString()}</td>
                <td>₹${(item.price * item.quantity).toLocaleString()}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>

        <div class="total">
          <p>Subtotal: ₹${order.subtotal.toLocaleString()}</p>
          ${order.discount && order.discount > 0 ? `
            <p>Discount${order.couponCode ? ` (${order.couponCode})` : ''}: -₹${order.discount.toLocaleString()}</p>
          ` : ''}
          <p>Shipping: ${order.shipping === 0 ? 'FREE' : `₹${order.shipping.toLocaleString()}`}</p>
          <p>Total: ₹${order.total.toLocaleString()}</p>
        </div>

        <div class="footer">
          <p>Thank you for shopping with Aazhi!</p>
          <p>For any queries, contact: support@aazhi.com</p>
        </div>
      </body>
      </html>
    `;

    // Save original page
    const originalContent = document.body.innerHTML;

    // Replace with invoice
    document.body.innerHTML = invoiceHtml;

    // Wait for the logo image to finish loading before initiating print
    const imgElement = document.querySelector('.header img') as HTMLImageElement;
    
    const triggerPrint = () => {
      window.print();
      document.body.innerHTML = originalContent;
      window.location.reload();
    };

    if (imgElement) {
      if (imgElement.complete) {
        triggerPrint();
      } else {
        imgElement.onload = triggerPrint;
        imgElement.onerror = triggerPrint; // fallback in case of loading error
        
        // Safety timeout (1.5 seconds) in case onload/onerror doesn't fire
        setTimeout(() => {
          triggerPrint();
        }, 1500);
      }
    } else {
      triggerPrint();
    }
  };

  const handleAddProduct = () => {
    setEditingProduct(null);
    setShowProductModal(true);
  };

  const handleEditProduct = (product: any) => {
    setEditingProduct(product);
    setShowProductModal(true);
  };

  const handleDeleteProduct = async (productId: string, isPermanent = false) => {
    const confirmMessage = isPermanent 
      ? 'Are you sure you want to PERMANENTLY delete this product? This action cannot be undone.'
      : 'Are you sure you want to delete this product? It will be moved to the Trash Bin.';
      
    if (window.confirm(confirmMessage)) {
      const token = localStorage.getItem('admin_token');
      try {
        await fetch(`${API_URL}/admin/products/${productId}`, {
          method: 'DELETE',
          headers: { 
            'Authorization': `Bearer ${token}`,
            'X-Device-Name': getDeviceName()
          }
        });
        fetchProducts();
        fetchTrashProducts();
      } catch (error) {
        console.error('Delete product error:', error);
      }
    }
  };

  const handleRestoreProduct = async (productId: string) => {
    const token = localStorage.getItem('admin_token');
    try {
      const response = await fetch(`${API_URL}/admin/products/${productId}/restore`, {
        method: 'PUT',
        headers: { 
          'Authorization': `Bearer ${token}`,
          'X-Device-Name': getDeviceName()
        }
      });
      const data = await response.json();
      if (data.success) {
        fetchProducts();
        fetchTrashProducts();
      }
    } catch (error) {
      console.error('Restore product error:', error);
    }
  };

  const handleSaveProduct = () => {
    fetchProducts();
    setShowProductModal(false);
    setEditingProduct(null);
  };

  const handleLogout = () => {
    localStorage.removeItem('admin_token');
    localStorage.removeItem('admin_user');
    navigate('/admin/login');
  };

  const getPaymentStatusColor = (paymentStatus: string) => {
    switch ((paymentStatus || '').toLowerCase()) {
      case 'paid': return 'bg-green-100 text-green-800 border-green-200';
      case 'pending': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'failed': return 'bg-red-100 text-red-800 border-red-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const filteredOrders = allOrders.filter((order: any) => {
    if (orderDateRange !== 'all') {
      const orderMs = new Date(order.createdAt).getTime();
      const istOffsetMs = 5.5 * 60 * 60 * 1000;
      if (orderDateRange === '7d') {
        if (orderMs < Date.now() - 7 * 24 * 60 * 60 * 1000) return false;
      } else if (orderDateRange === 'this_month') {
        const istNow = new Date(Date.now() + istOffsetMs);
        const startOfMonthMs = Date.UTC(istNow.getUTCFullYear(), istNow.getUTCMonth(), 1, 0, 0, 0, 0) - istOffsetMs;
        if (orderMs < startOfMonthMs) return false;
      } else if (orderDateRange === 'custom') {
        if (orderStartDate) {
          const [y, m, d] = orderStartDate.split('-').map(Number);
          const startMs = Date.UTC(y, m - 1, d, 0, 0, 0, 0) - istOffsetMs;
          if (orderMs < startMs) return false;
        }
        if (orderEndDate) {
          const [y, m, d] = orderEndDate.split('-').map(Number);
          const endMs = Date.UTC(y, m - 1, d, 23, 59, 59, 999) - istOffsetMs;
          if (orderMs > endMs) return false;
        }
      }
    }
    if (statusFilter !== 'all' && (order.status || '').toLowerCase() !== statusFilter.toLowerCase()) {
      return false;
    }
    if (paymentFilter !== 'all' && (order.paymentStatus || 'pending').toLowerCase() !== paymentFilter.toLowerCase()) {
      return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const orderNum = (order.orderNumber || '').toLowerCase();
      const name = (order.userId?.name || order.guestName || order.shippingAddress?.fullName || '').toLowerCase();
      const phone = (order.guestMobile || order.shippingAddress?.phone || '').toLowerCase();
      const email = (order.userId?.email || order.guestEmail || order.shippingAddress?.email || '').toLowerCase();
      const city = (order.shippingAddress?.city || '').toLowerCase();
      if (!orderNum.includes(q) && !name.includes(q) && !phone.includes(q) && !email.includes(q) && !city.includes(q)) {
        return false;
      }
    }
    return true;
  });

  // Reset pagination to page 1 whenever order filters change
  useEffect(() => {
    setOrderPage(1);
  }, [statusFilter, paymentFilter, searchQuery, orderDateRange, orderStartDate, orderEndDate]);

  const totalPurchasedProducts = filteredOrders.reduce((sum: number, order: any) => {
    const itemsQty = (order.items || []).reduce((s: number, item: any) => s + (Number(item?.quantity) || 1), 0);
    return sum + itemsQty;
  }, 0);

  // Orders Pagination calculations
  const totalOrderPages = Math.max(1, Math.ceil(filteredOrders.length / ordersPerPage));
  const startIndex = (orderPage - 1) * ordersPerPage;
  const endIndex = startIndex + ordersPerPage;
  const displayedOrders = filteredOrders.slice(startIndex, endIndex);

  const currentProductList = viewTrash ? trashProducts : products;

  // Extract, normalize, deduplicate, and sort all available product sizes for filtering
  const availableProductSizes = useMemo(() => {
    const sizeSet = new Set<string>();
    currentProductList.forEach((p: any) => {
      (p.sizes || []).forEach((s: any) => {
        const rawName = typeof s === 'string' ? s : s?.name;
        const normalized = normalizeSize(rawName);
        if (normalized) {
          sizeSet.add(normalized);
        }
      });
    });
    return Array.from(sizeSet).sort((a, b) => getSizeSortRank(a) - getSizeSortRank(b));
  }, [currentProductList]);

const filteredProducts = currentProductList.filter((product: any) => {
  // 1. Search by name, category, subcategory, product ID, or color
  const matchesSearch = 
    !productSearchQuery ||
    product.name?.toLowerCase().includes(productSearchQuery.toLowerCase()) ||
    product.category?.toLowerCase().includes(productSearchQuery.toLowerCase()) ||
    product.subcategory?.toLowerCase().includes(productSearchQuery.toLowerCase()) ||
    product.productId?.toString().toLowerCase().includes(productSearchQuery.toLowerCase()) ||
    product.color?.toLowerCase().includes(productSearchQuery.toLowerCase());

  // 2. Filter by Category dropdown
  const matchesCategory = 
    productCategoryFilter === 'all' || 
    product.category?.toLowerCase() === productCategoryFilter.toLowerCase();

  // 3. Filter by Size dropdown (normalized comparison)
  const matchesSize = 
    productSizeFilter === 'all' || 
    (product.sizes || []).some((s: any) => {
      const rawName = typeof s === 'string' ? s : s?.name;
      return normalizeSize(rawName) === productSizeFilter;
    });

  return matchesSearch && matchesCategory && matchesSize;
});

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'confirmed': return 'bg-green-100 text-green-800';
      case 'processing': return 'bg-blue-100 text-blue-800';
      case 'shipped': return 'bg-purple-100 text-purple-800';
      case 'delivered': return 'bg-green-100 text-green-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Sidebar */}
      <div className="fixed left-0 top-0 h-full w-64 bg-white shadow-lg z-10">
        <div className="p-6 border-b">
          <h1 className="text-xl font-bold text-primary">Aazhi</h1>
          <p className="text-sm text-muted-foreground">Admin Dashboard</p>
        </div>
        <nav className="p-4 space-y-2">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`w-full flex items-center gap-3 px-4 py-2 rounded-lg transition-colors ${
              activeTab === 'dashboard' ? 'bg-primary text-white' : 'hover:bg-gray-100'
            }`}
          >
            <TrendingUp size={18} />
            Dashboard
          </button>
          <button
            onClick={() => setActiveTab('orders')}
            className={`w-full flex items-center gap-3 px-4 py-2 rounded-lg transition-colors ${
              activeTab === 'orders' ? 'bg-primary text-white' : 'hover:bg-gray-100'
            }`}
          >
            <Package size={18} />
            Orders
          </button>
          <button
            onClick={() => setActiveTab('products')}
            className={`w-full flex items-center gap-3 px-4 py-2 rounded-lg transition-colors ${
              activeTab === 'products' ? 'bg-primary text-white' : 'hover:bg-gray-100'
            }`}
          >
            <ShoppingBag size={18} />
            Products
          </button>
          <button
            onClick={() => setActiveTab('users')}
            className={`w-full flex items-center gap-3 px-4 py-2 rounded-lg transition-colors ${
              activeTab === 'users' ? 'bg-primary text-white' : 'hover:bg-gray-100'
            }`}
          >
            <Users size={18} />
            Users
          </button>
          <button
            onClick={() => setActiveTab('subcategories')}
            className={`w-full flex items-center gap-3 px-4 py-2 rounded-lg transition-colors ${
              activeTab === 'subcategories' ? 'bg-primary text-white' : 'hover:bg-gray-100'
            }`}
          >
            <List size={18} />
            Subcategories
          </button>
          <button
            onClick={() => setActiveTab('reorder')}
            className={`w-full flex items-center gap-3 px-4 py-2 rounded-lg transition-colors ${
              activeTab === 'reorder' ? 'bg-primary text-white' : 'hover:bg-gray-100'
            }`}
          >
            <ArrowUpDown size={18} />
            Reorder Products
          </button>
          <button
            onClick={() => setActiveTab('shipping')}
            className={`w-full flex items-center gap-3 px-4 py-2 rounded-lg transition-colors ${
              activeTab === 'shipping' ? 'bg-primary text-white' : 'hover:bg-gray-100'
            }`}
          >
            <Truck size={18} />
            Shipping
          </button>
          <button
            onClick={() => setActiveTab('festival')}
            className={`w-full flex items-center gap-3 px-4 py-2 rounded-lg transition-colors ${
              activeTab === 'festival' ? 'bg-primary text-white' : 'hover:bg-gray-100'
            }`}
          >
            <Sparkles size={18} />
            Festival & Coupons
          </button>

          {/*

          <button
            onClick={() => setActiveTab('combos')}
            className={`w-full flex items-center gap-3 px-4 py-2 rounded-lg transition-colors ${
              activeTab === 'combos' ? 'bg-primary text-white' : 'hover:bg-gray-100'
            }`}
          >
                                      //if we need  combos and icon we can use this code to view on the admin dash board
            <Gift size={18} />
            Combos
          </button>*/}

          <button
            onClick={() => setActiveTab('blogs')}
            className={`w-full flex items-center gap-3 px-4 py-2 rounded-lg transition-colors ${
              activeTab === 'blogs' ? 'bg-primary text-white' : 'hover:bg-gray-100'
            }`}
          >
            

            <FileText size={18} />
            Blogs
          </button>
          <button
            onClick={() => setActiveTab('inventory')}
            className={`w-full flex items-center gap-3 px-4 py-2 rounded-lg transition-colors ${
              activeTab === 'inventory' ? 'bg-primary text-white' : 'hover:bg-gray-100'
            }`}
          >
            <AlertTriangle size={18} />
            Inventory Alerts
          </button>
          <button
            onClick={() => setActiveTab('analytics')}
            className={`w-full flex items-center gap-3 px-4 py-2 rounded-lg transition-colors ${
              activeTab === 'analytics' ? 'bg-primary text-white' : 'hover:bg-gray-100'
            }`}
          >
            <Flame size={18} />
            Best Sellers & Stock
          </button>
          <button
            onClick={() => setActiveTab('stock-activity')}
            className={`w-full flex items-center gap-3 px-4 py-2 rounded-lg transition-colors ${
              activeTab === 'stock-activity' ? 'bg-primary text-white' : 'hover:bg-gray-100'
            }`}
          >
            <History size={18} />
            Stock & Edit Activity
          </button>
          {/* This Laptop Attribution Card */}
          <div className="pt-4 border-t mt-4">
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl mb-3">
              <div className="flex items-center justify-between text-slate-700 font-semibold text-xs mb-1">
                <span className="flex items-center gap-1.5 text-slate-800">
                  <Laptop size={13} className="text-primary" />
                  This Laptop:
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setDeviceInput(currentDeviceName);
                    setShowDeviceModal(true);
                  }}
                  className="text-[11px] text-primary hover:underline font-semibold"
                >
                  Rename
                </button>
              </div>
              <div className="text-xs font-bold text-slate-900 truncate">
                {currentDeviceName || 'Staff Device'}
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5">
                Stamped on all stock changes
              </div>
            </div>

            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-4 py-2 rounded-lg text-red-600 hover:bg-red-50 transition-colors"
            >
              <LogOut size={18} />
              Logout
            </button>
          </div>
        </nav>
      </div>

      {/* Main Content */}
      <div className="ml-64 p-8">
        {/* Dashboard Tab */}
        {activeTab === 'dashboard' && stats && (
          <div>
            <h1 className="text-2xl font-bold mb-6">Dashboard Overview</h1>
            
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
              <div className="bg-white rounded-xl p-6 shadow-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-muted-foreground text-sm">Total Orders</p>
                    <p className="text-2xl font-bold">{stats.totalOrders}</p>
                  </div>
                  <Package size={32} className="text-primary/60" />
                </div>
              </div>
              <div className="bg-white rounded-xl p-6 shadow-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-muted-foreground text-sm">Total Users</p>
                    <p className="text-2xl font-bold">{stats.totalUsers}</p>
                  </div>
                  <Users size={32} className="text-primary/60" />
                </div>
              </div>
              <div className="bg-white rounded-xl p-6 shadow-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-muted-foreground text-sm">Total Products</p>
                    <p className="text-2xl font-bold">{stats.totalProducts}</p>
                  </div>
                  <ShoppingBag size={32} className="text-primary/60" />
                </div>
              </div>
              <div className="bg-white rounded-xl p-6 shadow-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-muted-foreground text-sm">Total Revenue</p>
                    <p className="text-2xl font-bold">₹{stats.totalRevenue.toLocaleString()}</p>
                  </div>
                  <DollarSign size={32} className="text-primary/60" />
                </div>
              </div>
            </div>
            
            <div className="bg-white rounded-xl shadow-sm overflow-hidden">
              <div className="p-6 border-b">
                <h2 className="text-lg font-semibold">Recent Orders</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Order #</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Customer</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Total</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Status</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {stats.recentOrders?.map((order: any) => (
                      <tr key={order._id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 text-sm">{order.orderNumber}</td>
                        <td className="px-6 py-4 text-sm">{order.userId?.name || order.guestName || 'Guest'}</td>
                        <td className="px-6 py-4 text-sm">₹{order.total.toLocaleString()}</td>
                        <td className="px-6 py-4">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(order.status)}`}>
                            {order.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-sm">{new Date(order.createdAt).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Orders Tab */}
        {activeTab === 'orders' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-4 rounded-xl shadow-sm border border-gray-100">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Orders Management</h1>
                <p className="text-sm text-gray-500 mt-0.5">
                  Showing <span className="font-semibold text-gray-800">{filteredOrders.length}</span> of <span className="font-semibold text-gray-800">{allOrders.length}</span> total orders
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={orderDateRange}
                  onChange={(e) => setOrderDateRange(e.target.value as any)}
                  className="text-xs px-3 py-2 bg-white border border-gray-200 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-primary font-medium"
                >
                  <option value="all">📅 All Time</option>
                  <option value="this_month">🗓️ This Month</option>
                  <option value="7d">⚡ Last 7 Days</option>
                  <option value="custom">📆 Custom Calendar / Date Range</option>
                </select>

                {orderDateRange === 'custom' && (
                  <div className="flex items-center gap-1.5 bg-gray-50 p-1 rounded-lg border border-gray-200">
                    <input
                      type="date"
                      value={orderStartDate}
                      onChange={(e) => setOrderStartDate(e.target.value)}
                      className="text-xs px-2 py-1 border border-gray-200 rounded bg-white focus:outline-none"
                      title="Start date"
                    />
                    <span className="text-xs text-gray-400">to</span>
                    <input
                      type="date"
                      value={orderEndDate}
                      onChange={(e) => setOrderEndDate(e.target.value)}
                      className="text-xs px-2 py-1 border border-gray-200 rounded bg-white focus:outline-none"
                      title="End date"
                    />
                  </div>
                )}

                <div
                  className="flex items-center gap-1.5 px-3 py-2 bg-purple-50 border border-purple-200 rounded-lg text-xs font-semibold text-purple-800 whitespace-nowrap"
                  title="Total product units across currently filtered orders"
                >
                  <span>📦 {filteredOrders.length.toLocaleString('en-IN')} Orders • 🛍️ {totalPurchasedProducts.toLocaleString('en-IN')} Products</span>
                </div>

                <button 
                  onClick={fetchOrders}
                  className="flex items-center gap-2 px-3 py-2 bg-gray-50 hover:bg-gray-100 border rounded-lg text-sm font-medium text-gray-700 transition-colors"
                  title="Refresh orders"
                >
                  <RefreshCw size={16} />
                  <span>Refresh</span>
                </button>
              </div>
            </div>

            {/* Filter and Search Bar */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 bg-white p-4 rounded-xl shadow-sm border border-gray-100">
              {/* Search Box */}
              <div className="md:col-span-5 relative">
                <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input 
                  type="text"
                  placeholder="Search order #, customer, phone, email, city..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-8 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
                {searchQuery && (
                  <button 
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    <X size={16} />
                  </button>
                )}
              </div>

              {/* Payment Filter */}
              <div className="md:col-span-3">
                <select 
                  value={paymentFilter}
                  onChange={(e) => setPaymentFilter(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary font-medium"
                >
                  <option value="all">💳 All Payments</option>
                  <option value="paid">🟢 Paid Only</option>
                  <option value="pending">🟡 Pending Payment</option>
                  <option value="failed">🔴 Failed Only</option>
                </select>
              </div>

              {/* Order Status Filter */}
              <div className="md:col-span-3">
                <select 
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary font-medium"
                >
                  <option value="all">📦 All Statuses</option>
                  <option value="pending">Pending</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="processing">Processing</option>
                  <option value="shipped">Shipped</option>
                  <option value="delivered">Delivered</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>

              {/* Clear Filter Button */}
              <div className="md:col-span-1 flex items-center justify-end">
                {(statusFilter !== 'all' || paymentFilter !== 'all' || searchQuery.trim() !== '' || orderDateRange !== 'all' || orderStartDate !== '' || orderEndDate !== '') ? (
                  <button
                    onClick={() => {
                      setStatusFilter('all');
                      setPaymentFilter('all');
                      setSearchQuery('');
                      setOrderDateRange('all');
                      setOrderStartDate('');
                      setOrderEndDate('');
                    }}
                    className="w-full py-2 px-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 border border-rose-200 rounded-lg transition-colors flex items-center justify-center gap-1"
                    title="Clear all filters"
                  >
                    <X size={14} /> Clear
                  </button>
                ) : (
                  <div className="text-xs text-gray-400 text-center w-full">All</div>
                )}
              </div>
            </div>

            {/* Top Orders Pagination & View Controls */}
            {filteredOrders.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 bg-white px-4 py-3 rounded-xl shadow-sm border border-gray-100">
                <div className="flex items-center gap-3 text-xs text-gray-600 font-medium">
                  <span>
                    Showing <strong className="text-gray-900">{startIndex + 1}</strong>–<strong className="text-gray-900">{Math.min(endIndex, filteredOrders.length)}</strong> of <strong className="text-gray-900">{filteredOrders.length}</strong> orders
                  </span>
                  <div className="flex items-center gap-1.5 pl-3 border-l border-gray-200">
                    <span className="text-gray-400">Per page:</span>
                    {[10, 20, 50].map((num) => (
                      <button
                        key={num}
                        onClick={() => {
                          setOrdersPerPage(num);
                          setOrderPage(1);
                        }}
                        className={`px-2 py-0.5 text-xs font-semibold rounded ${
                          ordersPerPage === num
                            ? 'bg-primary text-white shadow-xs'
                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                        }`}
                      >
                        {num}
                      </button>
                    ))}
                  </div>
                </div>

                {totalOrderPages > 1 && (
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => setOrderPage((prev) => Math.max(prev - 1, 1))}
                      disabled={orderPage === 1}
                      className="flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                      title="Previous Page"
                    >
                      <ChevronLeft size={14} /> Prev
                    </button>

                    <span className="text-xs font-semibold text-gray-800 px-2 py-1 bg-gray-50 rounded-lg border border-gray-200">
                      Page {orderPage} of {totalOrderPages}
                    </span>

                    <button
                      onClick={() => setOrderPage((prev) => Math.min(prev + 1, totalOrderPages))}
                      disabled={orderPage === totalOrderPages}
                      className="flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                      title="Next Page"
                    >
                      Next <ChevronRight size={14} />
                    </button>
                  </div>
                )}
              </div>
            )}
            
            <div className="bg-white rounded-xl shadow-sm overflow-hidden border border-gray-100">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[950px]">
                  <thead className="bg-gray-50/80 border-b border-gray-200">
                    <tr>
                      <th className="px-3 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Order #</th>
                      <th className="px-3 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Customer</th>
                      <th className="px-3 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Items</th>
                      <th className="px-3 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Total</th>
                      <th className="px-3 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Payment</th>
                      <th className="px-3 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Status</th>
                      <th className="px-3 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Date</th>
                      <th className="px-3 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Address</th>
                      <th className="px-3 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 text-xs sm:text-sm">
                    {displayedOrders.map((order) => (
                      <tr key={order._id} className="hover:bg-purple-50/30 transition-colors">
                        <td className="px-3 py-3 text-sm font-semibold text-gray-900">{order.orderNumber}</td>
                        <td className="px-3 py-3">
                          <div className="text-sm font-medium text-gray-900">{order.userId?.name || order.guestName || 'Guest'}</div>
                          <div className="text-xs text-gray-500 truncate max-w-[150px]">{order.userId?.email || order.guestEmail || order.shippingAddress?.email || '-'}</div>
                          {order.guestMobile && (
                            <div className="text-xs text-gray-500">📱 {order.guestMobile}</div>
                          )}
                        </td>
                        <td className="px-3 py-3 text-sm text-gray-700">{order.items?.length || 0}</td>
                        <td className="px-3 py-3 text-sm font-semibold text-gray-900">₹{order.total?.toLocaleString()}</td>
                        <td className="px-3 py-3">
                          <select
                            value={(order.paymentStatus || 'pending').toLowerCase()}
                            onChange={(e) => updatePaymentStatus(order._id, e.target.value)}
                            className={`px-2 py-0.5 rounded-full text-xs font-medium border cursor-pointer focus:outline-none focus:ring-1 focus:ring-primary ${getPaymentStatusColor(order.paymentStatus)}`}
                            disabled={updatingStatus}
                            title="Click to change payment status"
                          >
                            <option value="pending">pending</option>
                            <option value="paid">paid</option>
                            <option value="failed">failed</option>
                          </select>
                        </td>
                        <td className="px-3 py-3">
                          <select
                            value={order.status}
                            onChange={(e) => updateOrderStatus(order._id, e.target.value)}
                            className={`px-2 py-0.5 rounded-full text-xs font-medium border ${getStatusColor(order.status)}`}
                            disabled={updatingStatus}
                          >
                            <option value="pending">Pending</option>
                            <option value="confirmed">Confirmed</option>
                            <option value="processing">Processing</option>
                            <option value="shipped">Shipped</option>
                            <option value="delivered">Delivered</option>
                            <option value="cancelled">Cancelled</option>
                          </select>
                        </td>
                        <td className="px-3 py-3 text-xs text-gray-600 whitespace-nowrap">
                          {new Date(order.createdAt).toLocaleDateString()}
                        </td>
                        <td className="px-3 py-3">
                          {order.shippingAddress ? (
                            <div className="text-xs max-w-[180px]">
                              <div className="font-medium text-gray-800 truncate">{order.shippingAddress.fullName}</div>
                              <div className="text-gray-500 truncate">{order.shippingAddress.city}, {order.shippingAddress.state}</div>
                              <div className="text-gray-500">📱 {order.shippingAddress.phone}</div>
                            </div>
                          ) : (
                            <span className="text-xs text-gray-400">No address</span>
                          )}
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex gap-1.5">
                            <button 
                              onClick={() => viewOrderDetails(order)} 
                              className="p-1 rounded text-primary hover:bg-primary/10 transition-colors"
                              title="View Details"
                            >
                              <Eye size={16} />
                            </button>
                            <button 
                              onClick={() => printInvoice(order)} 
                              className="p-1 rounded text-gray-600 hover:bg-gray-100 transition-colors"
                              title="Print Invoice"
                            >
                              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/>
                                <path d="M6 9V3h12v6"/>
                                <rect x="6" y="15" width="12" height="6" rx="2"/>
                              </svg>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {filteredOrders.length === 0 && (
                  <div className="text-center py-12 text-gray-500">
                    <ShoppingBag className="mx-auto h-12 w-12 text-gray-300 mb-3" />
                    <p className="text-base font-semibold text-gray-700">No matching orders found</p>
                    <p className="text-xs text-gray-400 mt-1">Try adjusting your search query, payment filter, or status filter</p>
                  </div>
                )}

                {/* Orders Pagination Controls */}
                {filteredOrders.length > 0 && (
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-6 py-4 bg-gray-50 border-t border-gray-200">
                    <div className="text-xs text-gray-500 font-medium">
                      Showing <span className="font-semibold text-gray-800">{startIndex + 1}</span> to{' '}
                      <span className="font-semibold text-gray-800">{Math.min(endIndex, filteredOrders.length)}</span> of{' '}
                      <span className="font-semibold text-gray-800">{filteredOrders.length}</span> orders
                    </div>

                    {totalOrderPages > 1 && (
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => setOrderPage((prev) => Math.max(prev - 1, 1))}
                          disabled={orderPage === 1}
                          className="p-1.5 rounded-lg border border-gray-200 bg-white text-gray-600 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                          title="Previous Page"
                        >
                          <ChevronLeft size={16} />
                        </button>

                        {Array.from({ length: totalOrderPages }, (_, i) => i + 1).map((pageNum) => {
                          if (
                            pageNum === 1 ||
                            pageNum === totalOrderPages ||
                            (pageNum >= orderPage - 1 && pageNum <= orderPage + 1)
                          ) {
                            return (
                              <button
                                key={pageNum}
                                onClick={() => setOrderPage(pageNum)}
                                className={`min-w-[32px] h-8 px-2 text-xs font-semibold rounded-lg transition-colors ${
                                  orderPage === pageNum
                                    ? 'bg-primary text-white shadow-sm'
                                    : 'border border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
                                }`}
                              >
                                {pageNum}
                              </button>
                            );
                          }
                          if (pageNum === orderPage - 2 || pageNum === orderPage + 2) {
                            return <span key={pageNum} className="text-gray-400 text-xs px-1">...</span>;
                          }
                          return null;
                        })}

                        <button
                          onClick={() => setOrderPage((prev) => Math.min(prev + 1, totalOrderPages))}
                          disabled={orderPage === totalOrderPages}
                          className="p-1.5 rounded-lg border border-gray-200 bg-white text-gray-600 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                          title="Next Page"
                        >
                          <ChevronRight size={16} />
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Products Tab */}
        {activeTab === 'products' && (
          <div>
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
              <div className="flex items-center gap-4">
                <div>
                  <h1 className="text-2xl font-bold">Products Management</h1>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Showing <span className="font-semibold text-gray-800">{filteredProducts.length}</span> of <span className="font-semibold text-gray-800">{currentProductList.length}</span> {viewTrash ? 'trashed' : 'active'} products
                  </p>
                </div>

                <button
                  onClick={() => setViewTrash(!viewTrash)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg border flex items-center gap-1.5 transition-colors ${
                    viewTrash 
                      ? 'bg-red-50 text-red-600 border-red-200 hover:bg-red-100' 
                      : 'bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100'
                  }`}
                >
                  {viewTrash ? '← View Active Products' : `🗑️ Trash Bin (${trashProducts.length})`}    
                </button>  
              </div>
              {!viewTrash && (
                <button
                  onClick={handleAddProduct}
                  className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 flex items-center gap-2"
                >
                  <Plus size={18} />
                  Add Product
                </button>
              )}
            </div>

            {/* Product Search & Filter Bar */}
<div className="grid grid-cols-1 sm:grid-cols-12 gap-3 mb-6 bg-white p-4 rounded-xl shadow-sm border border-gray-100">
  {/* Search Input Box */}
  <div className="sm:col-span-6 relative">
    <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
    <input 
      type="text"
      placeholder="Search product name, category, subcategory, product ID..."
      value={productSearchQuery}
      onChange={(e) => setProductSearchQuery(e.target.value)}
      className="w-full pl-9 pr-8 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
    />
    {productSearchQuery && (
      <button 
        onClick={() => setProductSearchQuery('')}
        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
      >
        <X size={16} />
      </button>
    )}
  </div>

  {/* Category Filter Dropdown */}
  <div className="sm:col-span-3">
    <select 
      value={productCategoryFilter}
      onChange={(e) => setProductCategoryFilter(e.target.value)}
      className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary font-medium"
    >
      <option value="all">📁 All Categories</option>
      <option value="Boys">Boys</option>
      <option value="Girls">Girls</option>
      <option value="Newborn">Newborn</option>
      <option value="Unisex">Unisex</option>
      <option value="Women">Women</option>
    </select>
  </div>

  {/* Size Filter Dropdown */}
  <div className="sm:col-span-3">
    <select 
      value={productSizeFilter}
      onChange={(e) => setProductSizeFilter(e.target.value)}
      className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary font-medium"
    >
      <option value="all">📏 All Sizes</option>
      {availableProductSizes.map((size) => (
        <option key={size} value={size}>
          {size}
        </option>
      ))}
    </select>
  </div>
</div>

            <div className="bg-white rounded-xl shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Image</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Name</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Category</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Subcategory</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Price</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Stock</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {filteredProducts.map((product) => (
                      <tr
                        key={product._id}
                        onClick={() => setSelectedProductRowId(product._id)}
                        className={`cursor-pointer transition-colors ${
                          selectedProductRowId === product._id
                            ? 'bg-amber-50 ring-2 ring-inset ring-amber-400'
                            : 'hover:bg-gray-50'
                        }`}
                      >
                        <td className="px-6 py-4">
                          <img src={product.image} alt={product.name} className="w-12 h-12 object-cover rounded" />
                        </td>
                        <td className="px-6 py-4 text-sm font-medium">{product.name}</td>
                        <td className="px-6 py-4 text-sm capitalize">{product.category}</td>
                        <td className="px-6 py-4 text-sm">{product.subcategory || '-'}</td>
                        <td className="px-6 py-4 text-sm">
                          <div className="font-medium text-gray-900">₹{product.price.toLocaleString()}</div>
                          {(product.purchaseRate || 0) > 0 && (
                            <div className="text-xs text-gray-500 mt-0.5">
                              Cost: ₹{product.purchaseRate.toLocaleString()} •{' '}
                              <span className={(product.price - product.purchaseRate) >= 0 ? 'text-emerald-600 font-semibold' : 'text-red-600 font-semibold'}>
                                Profit: ₹{(product.price - product.purchaseRate).toLocaleString()}
                              </span>
                            </div>
                          )}
                        </td>
                        <td className="px-6 py-4 text-sm">
  {product.sizes && product.sizes.length > 0 ? (
    <div className="space-y-1.5">
      {sortSizes(product.sizes).map((size: any, idx: number) => {
        const initial = size.initialStock ?? size.stock ?? 0;
        return (
          <div key={idx} className="text-xs flex items-center justify-between gap-1.5 py-0.5 group">
            <div className="flex items-center gap-1.5">
              <span className="font-semibold text-gray-700">{size.name}:</span>
              <span className={size.stock === 0 ? 'text-red-600 font-bold' : 'text-emerald-600 font-bold'}>
                {size.stock} left
              </span>
              <span className="text-[10px] text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded">
                Total: {initial}
              </span>
            </div>
            <button
              type="button"
              title="Quick Adjust Stock & History Log"
              onClick={() => handleOpenStockModal(product, size.name)}
              className="p-1 text-gray-400 hover:text-primary hover:bg-purple-50 rounded transition-colors"
            >
              <Clock size={13} />
            </button>
          </div>
        );
      })}
      <button
        type="button"
        onClick={() => handleOpenStockModal(product)}
        className="mt-1 text-[11px] text-primary hover:underline font-semibold flex items-center gap-1 transition-colors"
      >
        <RefreshCw size={11} /> Quick Stock / Log
      </button>
    </div>
  ) : (
    <span className="text-gray-400 text-xs">No sizes</span>
  )}
</td>
                        <td className="px-6 py-4">
                          {viewTrash ? (
                            <div className="flex gap-3">
                              <button 
                                onClick={() => handleRestoreProduct(product._id)} 
                                className="px-2.5 py-1.5 bg-green-500 hover:bg-green-600 text-white text-xs font-bold rounded flex items-center gap-1 transition-colors"
                              >
                                Restore
                              </button>
                              <button 
                                onClick={() => handleDeleteProduct(product._id, true)} 
                                className="px-2.5 py-1.5 bg-red-500 hover:bg-red-600 text-white text-xs font-bold rounded flex items-center gap-1 transition-colors"
                              >
                                Delete Permanent
                              </button>
                            </div>
                          ) : (
                            <div className="flex gap-2 items-center">
                              <button 
                                onClick={() => handleEditProduct(product)} 
                                className="text-blue-600 hover:text-blue-800 p-1 hover:bg-blue-50 rounded transition-colors"
                                title="Edit Product"
                              >
                                <Edit size={18} />
                              </button>
                              <button 
                                onClick={() => handleOpenStockModal(product, undefined, 'history')} 
                                className="text-purple-600 hover:text-purple-800 p-1 hover:bg-purple-50 rounded transition-colors"
                                title="View Stock History & Audit Log"
                              >
                                <Clock size={18} />
                              </button>
                              <button 
                                onClick={() => handleDeleteProduct(product._id, false)} 
                                className="text-red-600 hover:text-red-800 p-1 hover:bg-red-50 rounded transition-colors"
                                title="Delete Product"
                              >
                                <Trash2 size={18} />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {filteredProducts.length === 0 && (
                  <div className="text-center py-12 text-gray-500">
                    <ShoppingBag className="mx-auto h-12 w-12 text-gray-300 mb-3" />
                    <p className="text-base font-semibold text-gray-700">No products found</p>
                    <p className="text-xs text-gray-400 mt-1">Try adjusting your search query or category filter</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Users Tab */}
        {activeTab === 'users' && (
          <div>
            <h1 className="text-2xl font-bold mb-6">Users Management</h1>
            <div className="bg-white rounded-xl shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Name</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Email</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Mobile</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Joined</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {users.map((user) => (
                      <tr key={user._id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 text-sm">{user.name}</td>
                        <td className="px-6 py-4 text-sm">{user.email || '-'}</td>
                        <td className="px-6 py-4 text-sm">{user.mobileNumber || user.phone || '-'}</td>
                        <td className="px-6 py-4 text-sm">{new Date(user.createdAt).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Subcategories Tab */}
        {activeTab === 'subcategories' && (
          <div>
            <h1 className="text-2xl font-bold mb-6">Subcategories Management</h1>
            <SubcategoryManager />
          </div>
        )}

        {/* Reorder Products Tab */}
        {activeTab === 'reorder' && (
          <ProductReorderManager products={products} onSaved={fetchProducts} />
        )}

        {/* Shipping Tab */}
        {activeTab === 'shipping' && (
          <div>
            <h1 className="text-2xl font-bold mb-6">Shipping Settings</h1>
            <ShippingSettings />
          </div>
        )}

        {/* Festival & Coupons Tab */}
        {activeTab === 'festival' && (
          <div>
            <h1 className="text-2xl font-bold mb-6">Festival Offers & Coupons</h1>
            <FestivalOfferManager />
          </div>
        )}

        {/* Combos Tab */}
        {activeTab === 'combos' && (
          <div>
            <h1 className="text-2xl font-bold mb-6">Combo Offers</h1>
            <ComboManager />
          </div>
        )}

        {/* Blogs Tab */}
        {activeTab === 'blogs' && (
          <div>
            <BlogManager />
          </div>
        )}

        {/* Inventory Alerts Tab */}
        {activeTab === 'inventory' && (
          <div>
            <h1 className="text-2xl font-bold mb-6">⚠️ Inventory Alerts</h1>
            <p className="text-muted-foreground mb-6">Products and sizes that are currently out of stock or running low (2 or fewer items left).</p>
            <div className="bg-white rounded-xl shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Image</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Product Name</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Size</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Category</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Stock Status</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {(() => {
                      const lowStockItems: any[] = [];
                      products.forEach((product) => {
                        if (product.sizes && product.sizes.length > 0) {
                          const allSizesOutOfStock = product.sizes.every((size: any) => size.stock === 0);
                          const lowStockSizes = product.sizes.filter((size: any) => size.stock <= 2);
                          
                          if (allSizesOutOfStock || lowStockSizes.length > 0) {
                            lowStockItems.push({
                              ...product,
                              allSizesOutOfStock,
                              lowStockSizes
                            });
                          }
                        }
                      });

                      if (lowStockItems.length === 0) {
                        return (
                          <tr>
                            <td colSpan={6} className="text-center py-8 text-gray-500 font-medium">
                              🎉 Excellent! All product sizes are well stocked.
                            </td>
                          </tr>
                        );
                      }

                      return lowStockItems.map((item, idx) => (
                        <tr key={`${item._id}-${idx}`} className="hover:bg-gray-50">
                          <td className="px-6 py-4">
                            <img src={item.image} alt={item.name} className="w-12 h-12 object-cover rounded" />
                          </td>
                          <td className="px-6 py-4 text-sm font-medium">{item.name}</td>
                          <td className="px-6 py-4 text-sm">
                            <div className="space-y-1">
                              {sortSizes(item.lowStockSizes).map((size: any, sIdx: number) => (
                                <div key={sIdx} className="text-xs">
                                  <span className="font-semibold text-gray-700">{size.name}:</span>{' '}
                                  <span className={size.stock === 0 ? 'text-red-600 font-medium' : 'text-orange-600 font-medium'}>
                                    {size.stock} left
                                  </span>
                                </div>
                              ))}
                            </div>
                          </td>
                          <td className="px-6 py-4 text-sm capitalize">{item.category}</td>
                          <td className="px-6 py-4 text-sm">
                            {item.allSizesOutOfStock ? (
                              <span className="px-2.5 py-1 inline-flex items-center text-xs font-semibold rounded-full bg-red-100 text-red-800">
                                🚫 Out of Stock
                              </span>
                            ) : (
                              <span className="px-2.5 py-1 inline-flex items-center text-xs font-semibold rounded-full bg-orange-100 text-orange-800 animate-pulse">
                                ⚠️ Low Stock (Some Sizes)
                              </span>
                            )}
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => handleOpenStockModal(item)}
                                className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded flex items-center gap-1 shadow-sm transition-colors"
                              >
                                <Plus size={13} /> Quick Restock
                              </button>
                              <button
                                onClick={() => handleEditProduct(item)}
                                className="px-2.5 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold rounded transition-colors"
                              >
                                Edit
                              </button>
                            </div>
                          </td>
                        </tr>
                      ));
                    })()}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Best Sellers & Stock Analytics Tab */}
        {activeTab === 'analytics' && (
          <div>
            <SalesInventoryHub onOpenStockModal={handleOpenStockModal} />
          </div>
        )}

        {/* Stock & Edit Activity Audit Tab */}
        {activeTab === 'stock-activity' && (
          <div>
            <StockAuditLog onOpenProductModal={handleEditProduct} />
          </div>
        )}
      </div>

      {/* Order Details Modal */}
      {showOrderDetails && selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShowOrderDetails(false)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold">Order Details</h2>
              <button onClick={() => setShowOrderDetails(false)} className="p-1 hover:bg-gray-100 rounded">
                <X size={24} />
              </button>
            </div>
            
            {/* Order Info */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6 p-4 bg-gray-50 rounded-lg">
              <div>
                <p className="text-sm text-muted-foreground">Order Number</p>
                <p className="font-medium">{selectedOrder.orderNumber}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Order Date</p>
                <p className="font-medium">{new Date(selectedOrder.createdAt).toLocaleString()}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Payment Method</p>
                <p className="font-medium capitalize">{selectedOrder.paymentMethod || 'Razorpay'}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Payment Status</p>
                <p className={`font-medium ${selectedOrder.paymentStatus === 'paid' ? 'text-green-600' : 'text-yellow-600'}`}>
                  {selectedOrder.paymentStatus || 'pending'}
                </p>
              </div>
            </div>

            {/* Customer Info */}
            <div className="mb-6 p-4 bg-blue-50 rounded-lg">
              <h3 className="font-semibold mb-3 text-gray-700">👤 Customer Information</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Name</p>
                  <p className="font-medium">{selectedOrder.userId?.name || selectedOrder.guestName || selectedOrder.shippingAddress?.fullName || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Email</p>
                  <p className="font-medium">{selectedOrder.userId?.email || selectedOrder.guestEmail || selectedOrder.shippingAddress?.email || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Phone</p>
                  <p className="font-medium">{selectedOrder.guestMobile || selectedOrder.shippingAddress?.phone || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Order Status</p>
                  <select
                    value={selectedOrder.status}
                    onChange={(e) => updateOrderStatus(selectedOrder._id, e.target.value)}
                    className="mt-1 px-2 py-1 rounded text-sm font-medium border"
                  >
                    <option value="pending">Pending</option>
                    <option value="confirmed">Confirmed</option>
                    <option value="processing">Processing</option>
                    <option value="shipped">Shipped</option>
                    <option value="delivered">Delivered</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Shipping Address */}
            <div className="mb-6 p-4 bg-green-50 rounded-lg">
              <h3 className="font-semibold mb-3 text-gray-700">📦 Shipping Address</h3>
              {selectedOrder.shippingAddress ? (
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2">
                    <p className="text-sm text-muted-foreground">Full Name</p>
                    <p className="font-medium">{selectedOrder.shippingAddress.fullName}</p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-sm text-muted-foreground">Address</p>
                    <p className="font-medium">{selectedOrder.shippingAddress.address}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">City</p>
                    <p className="font-medium">{selectedOrder.shippingAddress.city}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">State</p>
                    <p className="font-medium">{selectedOrder.shippingAddress.state}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">PIN Code</p>
                    <p className="font-medium">{selectedOrder.shippingAddress.pincode}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Phone</p>
                    <p className="font-medium">{selectedOrder.shippingAddress.phone}</p>
                  </div>
                  {selectedOrder.shippingAddress.email && (
                    <div className="col-span-2">
                      <p className="text-sm text-muted-foreground">Email</p>
                      <p className="font-medium">{selectedOrder.shippingAddress.email}</p>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-gray-500">No shipping address available</p>
              )}
            </div>

            {/* Order Items */}
            <div className="mb-6">
              <h3 className="font-semibold mb-3 text-gray-700">Order Items</h3>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-2 text-left text-xs font-medium text-muted-foreground uppercase">Product</th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-muted-foreground uppercase">Size</th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-muted-foreground uppercase">Qty</th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-muted-foreground uppercase">Price</th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-muted-foreground uppercase">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {selectedOrder.items?.map((item: any, index: number) => (
                      <tr key={index}>
                        <td className="px-4 py-2 text-sm">
                          <div className="flex items-center gap-2">
                            {item.image && (
                              <img src={item.image} alt={item.name} className="w-10 h-10 object-cover rounded" />
                            )}
                            <span>{item.name}</span>
                          </div>
                        </td>
                        <td className="px-4 py-2 text-sm">{item.size || '-'}</td>
                        <td className="px-4 py-2 text-sm">{item.quantity}</td>
                        <td className="px-4 py-2 text-sm">₹{item.price.toLocaleString()}</td>
                        <td className="px-4 py-2 text-sm font-medium">₹{(item.price * item.quantity).toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="bg-gray-50">
                    <tr>
                      <td colSpan={4} className="px-4 py-2 text-right font-medium">Subtotal:</td>
                      <td className="px-4 py-2 text-sm font-medium">₹{selectedOrder.subtotal?.toLocaleString()}</td>
                    </tr>
                    <tr>
                      <td colSpan={4} className="px-4 py-2 text-right font-medium">Shipping:</td>
                      <td className="px-4 py-2 text-sm font-medium">
                        {selectedOrder.shipping === 0 ? 'FREE' : `₹${selectedOrder.shipping?.toLocaleString()}`}
                      </td>
                    </tr>
                    <tr>
                      <td colSpan={4} className="px-4 py-2 text-right font-bold">Total:</td>
                      <td className="px-4 py-2 text-sm font-bold">₹{selectedOrder.total?.toLocaleString()}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex justify-end gap-3 pt-4 border-t">
              <button
                onClick={() => printInvoice(selectedOrder)}
                className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
              >
                Print Invoice
              </button>
              <button
                onClick={() => setShowOrderDetails(false)}
                className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Product Modal */}
      {showProductModal && (
        <ProductModal
        isOpen={showProductModal}
        onClose={() => {
          setShowProductModal(false);
          setEditingProduct(null);
        }}
        onSave={handleSaveProduct}
        product={editingProduct}
      />
      )}

      {/* Quick Stock & Restock / History Modal */}
      <StockManagerModal
        isOpen={showStockModal}
        onClose={() => {
          setShowStockModal(false);
          setStockModalProduct(null);
          setStockModalSize('');
          setStockModalTab('adjust');
        }}
        product={stockModalProduct}
        initialSelectedSize={stockModalSize}
        initialTab={stockModalTab}
        onStockUpdated={handleStockUpdated}
      />

      {/* 🖥️ One-Time Laptop / Device Name Modal */}
      {showDeviceModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 border border-gray-100">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                <Laptop size={20} />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900">Name This Device</h3>
                <p className="text-xs text-gray-500">Tag who or which laptop updates stock & products</p>
              </div>
            </div>

            <p className="text-xs text-gray-600 mb-4 leading-relaxed">
              Every time you add or adjust stock on this laptop, this name will be stamped on the audit history so you can see who made the change.
            </p>

            <div className="space-y-3 mb-5">
              <label className="text-xs font-bold text-gray-700 block">
                Device Nickname:
              </label>
              <input
                type="text"
                value={deviceInput}
                onChange={(e) => setDeviceInput(e.target.value)}
                placeholder="e.g. Billing Laptop, Packing Table PC, Store PC"
                className="w-full px-3.5 py-2.5 text-sm border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary font-medium"
                autoFocus
              />

              {/* Quick suggestions */}
              <div>
                <span className="text-[11px] font-semibold text-gray-400 block mb-1.5">Quick Suggestions:</span>
                <div className="flex flex-wrap gap-1.5">
                  {['Billing Laptop', 'Packing Table PC', 'Store Laptop', 'Office PC', 'Admin Laptop 1'].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setDeviceInput(preset)}
                      className="text-[11px] font-medium bg-gray-100 hover:bg-gray-200 text-gray-700 px-2.5 py-1 rounded-lg transition-colors"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-100">
              <button
                type="button"
                onClick={() => {
                  markDevicePrompted();
                  setShowDeviceModal(false);
                }}
                className="px-4 py-2 text-xs font-semibold text-gray-600 hover:text-gray-800 transition-colors"
              >
                Skip For Now
              </button>
              <button
                type="button"
                onClick={() => handleSaveDeviceName(deviceInput || currentDeviceName || 'Staff Device')}
                className="px-5 py-2 bg-primary hover:bg-primary/95 text-white text-xs font-bold rounded-xl shadow-md transition-all"
              >
                Save Device Name
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;