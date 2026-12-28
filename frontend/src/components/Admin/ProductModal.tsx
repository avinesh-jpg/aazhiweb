import { useState, useEffect } from 'react';
import { X, Plus, Trash2, Upload, Link } from 'lucide-react';
import ImageUpload from './ImageUpload';
import { sortSizes } from '@/utils/sizeHelper';
import { getDeviceName } from '@/utils/deviceHelper';

interface Color {
  name: string;
  code: string;
  images: string[];
}

interface Size {
  name: string;
  stock: number;
  initialStock?: number; // 👈 Add this for intial stock
}

interface Product {
  _id?: string;
  productId: number;
  name: string;
  price: number;
  purchaseRate?: number;
  originalPrice: number | null;
  badge: string | null;
  image: string;
  images: string[];
  colors: Color[];
  category: string;
  categories?: string[];
  subcategory: string;
  subcategories?: string[];
  age: string;
  description: string;
  sizes: Size[];
  material: string;
  care: string;
  inStock: boolean;
  sortOrder?: number;
}

interface ProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: () => void;
  product?: Product | null;
}

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const normalizeCategoryOption = (cat?: string): string => {
  const lower = (cat || '').trim().toLowerCase();
  if (lower === 'boys') return 'Boys';
  if (lower === 'girls') return 'Girls';
  if (lower === 'unisex') return 'Unisex';
  if (lower === 'newborn') return 'newborn';
  if (lower === 'women' || lower === 'womens') return 'women';
  return cat || 'Boys';
};

const ProductModal: React.FC<ProductModalProps> = ({ isOpen, onClose, onSave, product }) => {
  const [loading, setLoading] = useState(false);
  const [availableSubcategories, setAvailableSubcategories] = useState<Array<{name: string, path: string}>>([]);
  const [extraSubcategories, setExtraSubcategories] = useState<Array<{name: string, category: string}>>([]);
  const [formData, setFormData] = useState<Product>({
    productId: 0,
    name: '',
    price: 0,
    purchaseRate: 0,
    originalPrice: null,
    badge: null,
    image: '',
    images: [],
    colors: [],
    category: 'Boys',
    categories: [],
    subcategory: '',
    subcategories: [],
    age: '0-3',
    description: '',
    sizes: [],
    material: '',
    care: '',
    inStock: true,
    sortOrder: 0
  });

  const [newColor, setNewColor] = useState<Color>({
    name: '',
    code: '#FFB6C1',
    images: []
  });
  const [newSize, setNewSize] = useState('');
  const [showColorForm, setShowColorForm] = useState(false);
  const [manualImageUrl, setManualImageUrl] = useState('');
  const [manualGalleryUrl, setManualGalleryUrl] = useState('');

  useEffect(() => {
    if (product) {
      setFormData({
        productId: product.productId || Date.now(),
        name: product.name || '',
        price: product.price || 0,
        purchaseRate: product.purchaseRate || 0,
        originalPrice: product.originalPrice || null,
        badge: product.badge || null,
        image: product.image || '',
        images: product.images || [],
        colors: product.colors || [],
        category: normalizeCategoryOption(product.category),
        categories: product.categories || [],
        subcategory: product.subcategory || '',
        subcategories: product.subcategories || [],
        age: product.age || '0-3',
        description: product.description || '',
        sizes: product.sizes || [],
        material: product.material || '',
        care: product.care || '',
        inStock: product.inStock !== undefined ? product.inStock : true,
        sortOrder: product.sortOrder ?? 0
      });
    } else {
      setFormData({
        productId: Date.now(),
        name: '',
        price: 0,
        purchaseRate: 0,
        originalPrice: null,
        badge: null,
        image: '',
        images: [],
        colors: [],
        category: 'Boys',
        categories: [],
        subcategory: '',
        subcategories: [],
        age: '0-3',
        description: '',
        sizes: [],
        material: '',
        care: '',
        inStock: true,
        sortOrder: 0
      });
    }
  }, [product]);

  useEffect(() => {
    const fetchSubcategories = async () => {
      if (formData.category) {
        try {
          const token = localStorage.getItem('admin_token');
          const response = await fetch(`${API_URL}/subcategories/category/${formData.category}`, {
            headers: { 'Authorization': `Bearer ${token}` }
          });
          const data = await response.json();
          if (data.success) {
            setAvailableSubcategories(data.subcategories);
          } else {
            setAvailableSubcategories([]);
          }
        } catch (error) {
          console.error('Fetch subcategories error:', error);
          setAvailableSubcategories([]);
        }
      } else {
        setAvailableSubcategories([]);
      }
    };
    fetchSubcategories();
  }, [formData.category]);

  useEffect(() => {
    const fetchAllSelectedSubcategories = async () => {
      const selectedCats = Array.from(
        new Set([formData.category, ...(formData.categories || [])].filter(Boolean))
      );
      if (selectedCats.length === 0) {
        setExtraSubcategories([]);
        return;
      }
      try {
        const token = localStorage.getItem('admin_token');
        const results = await Promise.all(
          selectedCats.map(async (cat) => {
            const res = await fetch(`${API_URL}/subcategories/category/${cat}`, {
              headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            if (data.success && Array.isArray(data.subcategories)) {
              return data.subcategories.map((sub: { name: string }) => ({
                name: sub.name,
                category: cat
              }));
            }
            return [];
          })
        );
        const flat = results.flat();
        const seen = new Set<string>();
        const unique = flat.filter((item) => {
          const key = (item.name || '').trim().toLowerCase();
          if (!key || seen.has(key)) return false;
          seen.add(key);
          return true;
        });
        setExtraSubcategories(unique);
      } catch (error) {
        console.error('Fetch extra subcategories error:', error);
        setExtraSubcategories([]);
      }
    };
    fetchAllSelectedSubcategories();
  }, [formData.category, JSON.stringify(formData.categories || [])]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Auto-capture manual image URL if typed but 'Set URL' wasn't clicked
    let mainImage = formData.image;
    if (!mainImage && manualImageUrl && manualImageUrl.trim()) {
      mainImage = manualImageUrl.trim();
      setFormData(prev => ({ ...prev, image: mainImage }));
    }

    if (!mainImage) {
      alert('Please upload a Main Image or enter an Image URL before saving.');
      return;
    }

    if (!formData.description || !formData.description.trim()) {
      alert('Please enter a Product Description before saving.');
      return;
    }

    const token = localStorage.getItem('admin_token');
    if (!token) {
      alert('Your admin session has expired. Please log in again.');
      return;
    }

    setLoading(true);
    
    const url = product?._id 
      ? `${API_URL}/admin/products/${product._id}`
      : `${API_URL}/admin/products`;
    const method = product?._id ? 'PUT' : 'POST';
    
    try {
      const dataToSave = {
        ...formData,
        image: mainImage,
        sizes: sortSizes(
          formData.sizes
            .map(s => ({ ...s, name: (s.name || '').trim() }))
            .filter(s => s.name !== '')
        ),
        deviceName: getDeviceName()
      };

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
          'X-Device-Name': getDeviceName()
        },
        body: JSON.stringify(dataToSave)
      });
      
      if (response.ok) {
        onSave();
        onClose();
      } else {
        const error = await response.json();
        console.error('Server error:', error);
        alert(error.message || 'Failed to save product. Please check all fields.');
      }
    } catch (error: any) {
      console.error('Save product error:', error);
      alert('Error saving product: ' + (error?.message || 'Network error. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  const addSize = () => {
    const trimmed = newSize.trim();
    if (trimmed) {
      if (!formData.sizes.some(s => s.name === trimmed)) {
        setFormData({
          ...formData,
          sizes: [...formData.sizes, { name: trimmed, stock: 0 }]
        });
        setNewSize('');
      }
    } else {
      setFormData({
        ...formData,
        sizes: [...formData.sizes, { name: '', stock: 0 }]
      });
    }
  };

  const removeSize = (index: number) => {
    setFormData({ 
      ...formData, 
      sizes: formData.sizes.filter((_, i) => i !== index) 
    });
  };

  const updateSizeStock = (index: number, stock: number) => {
    const newSizes = [...formData.sizes];
    newSizes[index].stock = stock;
    setFormData({ ...formData, sizes: newSizes });
  };

  // 👈 Add this new function for update intial stock:

const updateSizeInitialStock = (index: number, initialStock: number) => {
  const newSizes = [...formData.sizes];
  newSizes[index].initialStock = initialStock;
  // If current stock is 0, optionally set stock equal to initialStock
  if (newSizes[index].stock === 0) {
    newSizes[index].stock = initialStock;
  }
  setFormData({ ...formData, sizes: newSizes });
};

  const updateSizeName = (index: number, name: string) => {
    const newSizes = [...formData.sizes];
    newSizes[index].name = name;
    setFormData({ ...formData, sizes: newSizes });
  };

  const addColor = () => {
    if (newColor.name && newColor.code) {
      setFormData({
        ...formData,
        colors: [...formData.colors, { ...newColor, images: newColor.images }]
      });
      setNewColor({ name: '', code: '#FFB6C1', images: [] });
      setShowColorForm(false);
    }
  };

  const removeColor = (colorName: string) => {
    setFormData({ ...formData, colors: formData.colors.filter(c => c.name !== colorName) });
  };

  const addManualImageUrl = () => {
    if (manualImageUrl && manualImageUrl.trim()) {
      setFormData({ ...formData, image: manualImageUrl.trim() });
      setManualImageUrl('');
    }
  };

  const addManualGalleryUrl = () => {
    if (manualGalleryUrl && manualGalleryUrl.trim() && !formData.images.includes(manualGalleryUrl.trim())) {
      setFormData({ ...formData, images: [...formData.images, manualGalleryUrl.trim()] });
      setManualGalleryUrl('');
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto p-6">
        <div className="flex justify-between items-center mb-6 sticky top-0 bg-white pb-4 z-10">
          <h2 className="text-2xl font-bold">{product ? 'Edit Product' : 'Add Product'}</h2>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded transition-colors">
            <X size={24} />
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Product Name *</label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Price *</label>
              <input
                type="number"
                required
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: parseInt(e.target.value) })}
                className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Original Price</label>
              <input
                type="number"
                value={formData.originalPrice || ''}
                onChange={(e) => setFormData({ ...formData, originalPrice: parseInt(e.target.value) || null })}
                className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Badge</label>
              <select
                value={formData.badge || ''}
                onChange={(e) => setFormData({ ...formData, badge: e.target.value || null })}
                className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              >
                <option value="">None</option>
                <option value="Bestseller">Bestseller</option>
                <option value="New">New</option>
                <option value="Sale">Sale</option>
                <option value="Premium">Premium</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Category *</label>
              <select
                value={formData.category}
                onChange={(e) => {
                  const nextPrimary = e.target.value;
                  setFormData({
                    ...formData,
                    category: nextPrimary,
                    categories: (formData.categories || []).filter(c => c.toLowerCase() !== nextPrimary.toLowerCase()),
                    subcategory: ''
                  });
                }}
                className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              >
                <option value="Boys">Boys</option>
                <option value="newborn">Newborn</option>
                <option value="Unisex">Unisex</option>
                <option value="Girls">Girls</option>
                {/*<option value="bedding">Bedding</option>*/}
                <option value="women">womens</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium mb-1.5">Also show in other categories (Optional)</label>
              <div className="flex flex-wrap gap-3">
                {['Boys', 'Girls', 'Unisex', 'newborn'].map((extraCat) => {
                  const isPrimary = (formData.category || '').toLowerCase() === extraCat.toLowerCase();
                  const isChecked = isPrimary || (formData.categories || []).some(c => c.toLowerCase() === extraCat.toLowerCase());
                  return (
                    <label
                      key={extraCat}
                      className={`inline-flex items-center gap-2 px-3 py-1.5 border rounded-lg text-sm cursor-pointer ${
                        isPrimary ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : 'bg-white hover:bg-purple-50'
                      }`}
                    >
                      <input
                        type="checkbox"
                        disabled={isPrimary}
                        checked={isChecked}
                        onChange={(e) => {
                          const current = formData.categories || [];
                          if (e.target.checked) {
                            setFormData({ ...formData, categories: [...current, extraCat] });
                          } else {
                            setFormData({
                              ...formData,
                              categories: current.filter(c => c.toLowerCase() !== extraCat.toLowerCase())
                            });
                          }
                        }}
                      />
                      <span className="capitalize">{extraCat === 'newborn' ? 'Newborn' : extraCat}</span>
                    </label>
                  );
                })}
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Subcategory</label>
              <select
                value={formData.subcategory}
                onChange={(e) => setFormData({ ...formData, subcategory: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              >
                <option value="">Select a subcategory</option>
                {availableSubcategories.map((sub) => (
                  <option key={sub.name} value={sub.name}>{sub.name}</option>
                ))}
              </select>
            </div>
            {extraSubcategories.length > 0 && (
              <div className="md:col-span-2">
                <label className="block text-sm font-medium mb-1.5">Also show in other subcategories (Optional)</label>
                <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto p-2 border rounded-lg bg-gray-50/50">
                  {extraSubcategories.map((sub) => {
                    const isPrimary = (formData.subcategory || '').trim().toLowerCase() === (sub.name || '').trim().toLowerCase();
                    const isChecked = isPrimary || (formData.subcategories || []).some(
                      s => s.trim().toLowerCase() === (sub.name || '').trim().toLowerCase()
                    );
                    return (
                      <label
                        key={`${sub.category}-${sub.name}`}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 border rounded-lg text-xs cursor-pointer ${
                          isPrimary ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : 'bg-white hover:bg-purple-50'
                        }`}
                      >
                        <input
                          type="checkbox"
                          disabled={isPrimary}
                          checked={isChecked}
                          onChange={(e) => {
                            const current = formData.subcategories || [];
                            if (e.target.checked) {
                              setFormData({ ...formData, subcategories: [...current, sub.name] });
                            } else {
                              setFormData({
                                ...formData,
                                subcategories: current.filter(
                                  s => s.trim().toLowerCase() !== (sub.name || '').trim().toLowerCase()
                                )
                              });
                            }
                          }}
                        />
                        <span>{sub.name}</span>
                        <span className="text-[10px] text-gray-400 capitalize">({sub.category === 'newborn' ? 'Newborn' : sub.category})</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}
            <div>
              <label className="block text-sm font-medium mb-1">Age Range</label>
              <select
                value={formData.age}
                onChange={(e) => setFormData({ ...formData, age: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              >
                <option value="0-24">0-24 Months</option>
                <option value="6-12">6-12 Months</option>
                <option value="1-10">1-10 Years</option>
                <option value="2-10">2-10 Years</option>
                <option value="2-12">2-12 Years</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Material</label>
              <input
                type="text"
                value={formData.material}
                onChange={(e) => setFormData({ ...formData, material: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Care Instructions</label>
              <input
                type="text"
                value={formData.care}
                onChange={(e) => setFormData({ ...formData, care: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
          </div>
          
          <div>
            <label className="block text-sm font-medium mb-1">Description</label>
            <textarea
              rows={4}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium mb-2">Main Image</label>
            
            <ImageUpload
              onUpload={(url) => setFormData({ ...formData, image: url })}
              existingImages={formData.image ? [formData.image] : []}
              onRemove={() => setFormData({ ...formData, image: '' })}
            />
            
            <div className="relative my-4">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-300"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-2 bg-white text-gray-500">OR</span>
              </div>
            </div>
            
            <div className="mt-2">
              <label className="block text-xs text-gray-500 mb-1">Enter Image URL directly</label>
              <div className="flex gap-2">
                <input
                  type="url"
                  value={manualImageUrl}
                  onChange={(e) => setManualImageUrl(e.target.value)}
                  placeholder="https://example.com/image.jpg"
                  className="flex-1 px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                />
                <button
                  type="button"
                  onClick={addManualImageUrl}
                  className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
                >
                  Set URL
                </button>
              </div>
            </div>
            
            {formData.image && (
              <div className="mt-3 p-3 bg-green-50 rounded-lg">
                <p className="text-xs text-green-600 mb-2">✓ Main image set:</p>
                <div className="relative inline-block group">
                  <img 
                    src={formData.image} 
                    alt="Main product" 
                    className="w-32 h-32 object-cover rounded-lg border-2 border-green-500 shadow-md"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = 'https://via.placeholder.com/150?text=Invalid+Image';
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, image: '' })}
                    className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs hover:bg-red-600"
                  >
                    ×
                  </button>
                </div>
              </div>
            )}
          </div>
          
          <div>
            <label className="block text-sm font-medium mb-2">Product Images (Gallery)</label>
            
            <ImageUpload
              multiple
              onUpload={(url) => setFormData({ ...formData, images: [...formData.images, url] })}
              existingImages={formData.images}
              onRemove={(url) => setFormData({ ...formData, images: formData.images.filter(img => img !== url) })}
            />
            
            <div className="relative my-4">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-300"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-2 bg-white text-gray-500">OR Add Image URL</span>
              </div>
            </div>
            
            <div className="mt-2">
              <label className="block text-xs text-gray-500 mb-1">Enter Gallery Image URL</label>
              <div className="flex gap-2">
                <input
                  type="url"
                  value={manualGalleryUrl}
                  onChange={(e) => setManualGalleryUrl(e.target.value)}
                  placeholder="https://example.com/gallery-image.jpg"
                  className="flex-1 px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                />
                <button
                  type="button"
                  onClick={addManualGalleryUrl}
                  className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
                >
                  Add URL
                </button>
              </div>
            </div>
            
            {formData.images.length > 0 && (
              <div className="mt-3 p-3 bg-blue-50 rounded-lg">
                <p className="text-xs text-blue-600 mb-2">✓ {formData.images.length} gallery image(s) in order:</p>
                <div className="flex flex-wrap gap-2">
                  {formData.images.map((img, idx) => (
                    <div key={idx} className="relative group">
                      <img 
                        src={img} 
                        alt={`Gallery ${idx + 1}`} 
                        className="w-24 h-24 object-cover rounded-lg border-2 border-blue-500 shadow-md"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = 'https://via.placeholder.com/150?text=Invalid+Image';
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, images: formData.images.filter((_, i) => i !== idx) })}
                        className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs hover:bg-red-600"
                      >
                        ×
                      </button>
                      <div className="absolute top-1 left-1 bg-blue-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                        {idx + 1}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
          
          <div>
            <label className="block text-sm font-medium mb-1">Sizes with Stock</label>
            
            <div className="space-y-2 mb-3">

  <div className="flex gap-2 text-xs font-semibold text-gray-500 px-1">
    <span className="flex-1">Size Name</span>
    <span className="w-28">Initial Total</span>
    <span className="w-28">Current Stock</span>
    <span className="w-8"></span>
  </div>
              {formData.sizes.map((sizeObj, idx) => (
                <div key={idx} className="flex gap-2 items-center">
                  <input
                    type="text"
                    value={sizeObj.name}
                    onChange={(e) => updateSizeName(idx, e.target.value)}
                    className="flex-1 px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                    placeholder="Size (e.g., 2-3M)"
                  />

                  <input
        type="number"
        value={sizeObj.initialStock ?? sizeObj.stock ?? 0}
        onChange={(e) => updateSizeInitialStock(idx, parseInt(e.target.value) || 0)}
        className="w-28 px-3 py-2 border border-blue-200 bg-blue-50/40 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400 text-sm"
        placeholder="Initial Total"
        min="0"
        title="Initial Total Quantity (Static)"
      />
      
                  <input
                    type="number"
                    value={sizeObj.stock}
                    onChange={(e) => updateSizeStock(idx, parseInt(e.target.value) || 0)}
                    className="w-24 px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                    placeholder="Stock"
                    min="0"
                  />
                  <button 
                    type="button" 
                    onClick={() => removeSize(idx)} 
                    className="text-red-500 hover:text-red-700 p-2"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              ))}
            </div>
            
            <div className="flex gap-2">
              <input
                type="text"
                value={newSize}
                onChange={(e) => setNewSize(e.target.value)}
                className="flex-1 px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                placeholder="New size (e.g., 4-5M)"
                onKeyPress={(e) => e.key === 'Enter' && addSize()}
              />
              <button 
                type="button" 
                onClick={addSize} 
                className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
              >
                Add Size
              </button>
            </div>
            <p className="text-xs text-gray-500 mt-1">Set stock quantity for each size. Product will show as out of stock if all sizes have 0 stock.</p>
          </div>
          
          <div className="border-t pt-4">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">Colors ({formData.colors.length})</h3>
              <button
                type="button"
                onClick={() => setShowColorForm(!showColorForm)}
                className="px-3 py-1 bg-green-500 text-white rounded-lg text-sm flex items-center gap-1 hover:bg-green-600 transition-colors"
              >
                <Plus size={14} /> Add Color
              </button>
            </div>
            
            {formData.colors.length > 0 && (
              <div className="mb-4 space-y-3">
                {formData.colors.map((color, idx) => (
                  <div key={idx} className="border rounded-lg p-3 bg-gray-50">
                    <div className="flex items-center gap-4 mb-2">
                      <div className="w-8 h-8 rounded-full border-2 shadow" style={{ background: color.code }} />
                      <span className="flex-1 font-medium">{color.name}</span>
                      <span className="text-sm text-gray-500">{color.images.length} images</span>
                      <button 
                        type="button" 
                        onClick={() => removeColor(color.name)} 
                        className="text-red-500 hover:text-red-700 transition-colors"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                    {color.images.length > 0 && (
                      <div className="flex flex-wrap gap-2 mt-2">
                        {color.images.map((img, imgIdx) => (
                          <div key={imgIdx} className="relative group">
                            <img 
                              src={img} 
                              alt={`${color.name} ${imgIdx + 1}`} 
                              className="w-16 h-16 object-cover rounded border-2 border-primary/30"
                              onError={(e) => {
                                (e.target as HTMLImageElement).src = 'https://via.placeholder.com/150?text=Invalid+Image';
                              }}
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
            
            {showColorForm && (
              <div className="border rounded-lg p-4 mb-4 bg-white shadow-sm">
                <h4 className="font-medium mb-3">Add New Color</h4>
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">Color Name</label>
                    <input
                      type="text"
                      value={newColor.name}
                      onChange={(e) => setNewColor({ ...newColor, name: e.target.value })}
                      className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                      placeholder="e.g., Pink, Blue, Yellow"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Color Code</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newColor.code}
                        onChange={(e) => setNewColor({ ...newColor, code: e.target.value })}
                        className="flex-1 px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                        placeholder="#FFB6C1"
                      />
                      <div 
                        className="w-10 h-10 rounded border shadow"
                        style={{ background: newColor.code }}
                      />
                    </div>
                  </div>
                </div>
                
                <div className="mb-4">
                  <label className="block text-sm font-medium mb-1">Color Images</label>
                  <ImageUpload
                    multiple
                    onUpload={(url) => setNewColor({ ...newColor, images: [...newColor.images, url] })}
                    existingImages={newColor.images}
                    onRemove={(url) => setNewColor({ 
                      ...newColor, 
                      images: newColor.images.filter(img => img !== url) 
                    })}
                  />
                  <div className="relative my-3">
                    <div className="absolute inset-0 flex items-center">
                      <div className="w-full border-t border-gray-300"></div>
                    </div>
                    <div className="relative flex justify-center text-xs">
                      <span className="px-2 bg-white text-gray-500">OR Enter URL</span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="url"
                      id="colorImageUrl"
                      placeholder="https://example.com/color-image.jpg"
                      className="flex-1 px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const input = document.getElementById('colorImageUrl') as HTMLInputElement;
                        const url = input.value.trim();
                        if (url && !newColor.images.includes(url)) {
                          setNewColor({ ...newColor, images: [...newColor.images, url] });
                          input.value = '';
                        }
                      }}
                      className="px-3 py-2 bg-gray-600 text-white rounded-lg text-sm hover:bg-gray-700"
                    >
                      Add URL
                    </button>
                  </div>
                  {newColor.images.length > 0 && (
                    <div className="mt-3 p-3 bg-purple-50 rounded-lg">
                      <p className="text-xs text-purple-600 mb-2">✓ {newColor.images.length} color image(s):</p>
                      <div className="flex flex-wrap gap-2">
                        {newColor.images.map((img, idx) => (
                          <div key={idx} className="relative group">
                            <img 
                              src={img} 
                              alt={`Color ${idx + 1}`} 
                              className="w-20 h-20 object-cover rounded-lg border-2 border-purple-500 shadow-md"
                              onError={(e) => {
                                (e.target as HTMLImageElement).src = 'https://via.placeholder.com/150?text=Invalid+Image';
                              }}
                            />
                            <button
                              type="button"
                              onClick={() => setNewColor({ ...newColor, images: newColor.images.filter((_, i) => i !== idx) })}
                              className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs"
                            >
                              ×
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
                
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowColorForm(false);
                      setNewColor({ name: '', code: '#FFB6C1', images: [] });
                    }}
                    className="px-3 py-1 border rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={addColor}
                    className="px-3 py-1 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
                    disabled={!newColor.name}
                  >
                    Save Color
                  </button>
                </div>
              </div>
            )}
          </div>
          
          {/* Stock & Purchase Cost Information */}
<div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t pt-4">
  <div>
    <label className="block text-sm font-medium mb-1">Material Purchase Rate (₹)</label>
    <input
      type="number"
      value={formData.purchaseRate || ''}
      onChange={(e) => setFormData({ ...formData, purchaseRate: parseFloat(e.target.value) || 0 })}
      className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
      placeholder="Admin only (hidden from site)"
      min="0"
      step="any"
    />
    {(formData.purchaseRate || 0) > 0 && formData.price > 0 && (
      <p className={`text-xs font-semibold mt-1 ${(formData.price - (formData.purchaseRate || 0)) >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
        Profit / unit: ₹{(formData.price - (formData.purchaseRate || 0)).toLocaleString()} ({Math.round(((formData.price - (formData.purchaseRate || 0)) / formData.price) * 100)}%)
      </p>
    )}
  </div>
  <div>
    <label className="block text-sm font-medium mb-1">Stock Status</label>
    <select
      value={formData.inStock ? 'in-stock' : 'out-of-stock'}
      onChange={(e) => setFormData({ ...formData, inStock: e.target.value === 'in-stock' })}
      className="w-full px-3 py-2 border rounded-lg"
    >
      <option value="in-stock">In Stock</option>
      <option value="out-of-stock">Out of Stock</option>
    </select>
  </div>
  
  {formData.inStock && (
    <div>
      <label className="block text-sm font-medium mb-1">Stock Quantity</label>
      <input
        type="number"
        value={formData.stockQuantity || 0}
        onChange={(e) => setFormData({ ...formData, stockQuantity: parseInt(e.target.value) || 0 })}
        className="w-full px-3 py-2 border rounded-lg"
        min="0"
      />
    </div>
  )}
  <div>
    <label className="block text-sm font-medium mb-1">Display Order</label>
    <input
      type="number"
      value={formData.sortOrder ?? 0}
      onChange={(e) => setFormData({ ...formData, sortOrder: parseInt(e.target.value, 10) || 0 })}
      className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
      placeholder="0"
    />
    <p className="text-[11px] text-gray-500 mt-1">0 = normal, -1 = first/top, 999 = last/bottom</p>
  </div>
</div>
          
          {/* Action Buttons */}
          <div className="flex justify-end gap-3 pt-4 border-t sticky bottom-0 bg-white">
            <button 
              type="button" 
              onClick={onClose} 
              className="px-4 py-2 border rounded-lg hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button 
              type="submit" 
              disabled={loading} 
              className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Saving...' : product ? 'Update Product' : 'Create Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ProductModal;
