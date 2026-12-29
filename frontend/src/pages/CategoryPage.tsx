// src/pages/CategoryPage.tsx
import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Helmet } from 'react-helmet-async';
import { Heart, ArrowLeft, ShoppingBag, X, Check, ChevronDown, SlidersHorizontal } from "lucide-react";
import { useCart } from "@/context/useCart";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import BackToTop from "@/components/BackToTop";
import AnnouncementBar from "@/components/AnnouncementBar";
import { toast } from "sonner";
import { SEOUtils } from "@/lib/seo";
import { isSleevelessShortsSet } from "@/utils/comboOffers";

interface Color {
  name: string;
  code: string;
  images: string[];
}

interface Size {
  name: string;
  stock: number;
}

interface Product {
  _id?: string;
  productId: number;
  name: string;
  price: number;
  originalPrice: number | null;
  badge: string | null;
  image: string;
  images?: string[];
  category: string;
  age?: string;
  description?: string;
  sizes?: Size[] | string[];
  colors?: Color[];
  subcategory?: string;
  inStock?: boolean;
  stockQuantity?: number;
  slug?: string;
}

interface WishlistItem {
  productId: number;
}

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Helper: Get product URL
const getProductUrl = (product: Product): string => {
  if (product.slug) {
    return `/products/${product.slug}`;
  }
  return `/product/${product.productId}`;
};

// Helper: Clean hyphenated slugs for display (e.g. shorts-set -> Shorts Set)
/*const getCleanDisplayName = (slug: string | undefined): string => {
  if (!slug) return '';
  return slug
    .split('-')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};   */

const getCleanDisplayName = (slug: string | undefined): string => {
  if (!slug) return '';

  // Preserve age ranges such as 6M-7M
  if (/^\d+[mM]-\d+[mM]$/i.test(slug)) {
    return slug.toUpperCase();
  }

  return slug
    .split('-')
    .map(word => {
      if (/^\d+m$/i.test(word)) {
        return word.toUpperCase();
      }

      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(' ');
};

// Visual Skeleton Loader for product cards while data is loading
const SkeletonCard = () => (
  <div className="animate-pulse flex flex-col gap-4">
    <div className="bg-purple-100/50 rounded-xl w-full" style={{ aspectRatio: "3/4" }}></div>
    <div className="h-4 bg-purple-100/50 rounded w-3/4"></div>
    <div className="h-3 bg-purple-100/50 rounded w-1/2"></div>
    <div className="h-8 bg-purple-100/50 rounded-full w-full mt-2"></div>
  </div>
);

const CategoryPage = () => {
  const { name, type: routeType, value: routeValue } = useParams<{ name?: string; type?: string; value?: string }>();
  const navigate = useNavigate();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [wishlisted, setWishlisted] = useState<number[]>([]);
  const [added, setAdded] = useState<number[]>([]);
  const [activeSizePicker, setActiveSizePicker] = useState<number | null>(null);
  const [selectedAge, setSelectedAge] = useState<string>('all');
  const [ageDropdownOpen, setAgeDropdownOpen] = useState<boolean>(false);
  const { addToCart } = useCart();

  const { type, value } = (() => {
    if (routeType && routeValue) {
      return { type: routeType, value: routeValue };
    }
    
    if (!name) return { type: 'collection', value: '' };
    
    const lowerName = name.toLowerCase();
    
    // 1. Age check
    const knownAges = ['0-24', '2-12', '6-12', '1-10', '2-10'];
    if (knownAges.includes(name)) {
      return { type: 'age', value: name };
    }
    
    // 2. Collection (Category) check
    const knownCollections = ['girls', 'boys', 'unisex', 'newborn', 'clothing', 'thottil', 'bathing', 'bedding', 'accessories', 'women'];
    if (knownCollections.includes(lowerName)) {
      const exactCasingMap: { [key: string]: string } = {
        'girls': 'Girls',
        'boys': 'Boys',
        'unisex': 'Unisex',
        'newborn': 'newborn',
        'clothing': 'clothing',
        'thottil': 'thottil',
        'bathing': 'bathing',
        'bedding': 'bedding',
        'accessories': 'accessories',
        'women': 'women'
      };
      return { type: 'collection', value: exactCasingMap[lowerName] || name };
    }
    
    // 3. Fallback to subcategory
    return { type: 'subcategory', value: name };
  })();

  const getPageTitle = () => {
    if (type === 'age') {
      const ageMap: { [key: string]: string } = {
        '0-24': '0-3 Months',
        '2-12': '2-12 Years',
        '6-12': '6-12 Months',
        '1-10': '1-10 Years',
        '2-10': '2-10 Years'
      };
      return ageMap[value || ''] || 'Shop by Age';
    }
    if (type === 'collection') {
      const collectionMap: { [key: string]: string } = {
        'newborn': 'New Born Collection',
        'clothing': 'Clothing Collection',
        'thottil': 'Thottil Collection',
        'bathing': 'Bathing Essentials',
        'bedding': 'Bedding Collection',
        'accessories': 'Nursery & Accessories',
        'Girls': 'Girls Collection',
        'Boys': 'Boys Collection',
        'Unisex': 'Unisex Collection',
        'UniSex': 'Unisex Collection',
        'unisex': 'Unisex Collection',
        'women': "Women's Collection"
      };
      return collectionMap[value || ''] || 'Shop by Collection';
    }
    if (type === 'subcategory') {
      return getCleanDisplayName(value) || 'Products';
    }
    return 'Products';
  };

  const getMetaTitle = () => {
    if (type === 'age') {
      return SEOUtils.getCategoryTitle(value || '');
    }
    if (type === 'collection') {
      return SEOUtils.getCategoryTitle(value || '');
    }
    if (type === 'subcategory') {
      return `Aazhi ${getCleanDisplayName(value)} | Premium Kids Wear India`;
    }
    return SEOUtils.getHomeTitle();
  };

  const getMetaDescription = () => {
    const pageTitle = getPageTitle();
    return `Shop ${pageTitle} at Aazhi. Premium kids wear from Tiruppur, India's textile capital. 100% cotton, unbeatable prices, free shipping across India.`;
  };

  const getMetaKeywords = () => {
    const keywords = [getPageTitle(), 'kids wear', 'baby clothes', 'Tiruppur cotton', 'premium kids clothing'];
    if (value) keywords.push(value);
    return keywords.join(', ');
  };

  // Helper function to get total stock from sizes
  const getTotalStock = (product: Product): number => {
    if (!product.sizes || product.sizes.length === 0) {
      return product.stockQuantity || 0;
    }
    
    if (typeof product.sizes[0] === 'object' && product.sizes[0] !== null && 'stock' in product.sizes[0]) {
      return (product.sizes as Size[]).reduce((total, size) => total + size.stock, 0);
    }
    
    return (product.sizes as string[]).length > 0 ? 10 : 0;
  };

  const isProductInStock = (product: Product): boolean => {
    if (product.inStock === false) return false;
    
    if (!product.sizes || product.sizes.length === 0) {
      return (product.stockQuantity || 0) > 0;
    }
    
    if (typeof product.sizes[0] === 'object' && product.sizes[0] !== null && 'stock' in product.sizes[0]) {
      return (product.sizes as Size[]).some(size => size.stock > 0);
    }
    
    return true;
  };

  const getLowStockInfo = (product: Product): { hasLowStock: boolean; lowestStock: number; sizeName?: string } => {
    if (product.sizes && product.sizes.length > 0 && 
        typeof product.sizes[0] === 'object' && 
        product.sizes[0] !== null && 
        'stock' in product.sizes[0]) {
      const sizes = product.sizes as Size[];
      const sizesWithStock = sizes.filter(size => size.stock > 0 && size.stock <= 3);
      
      if (sizesWithStock.length > 0) {
        const lowest = sizesWithStock.reduce((min, size) => size.stock < min.stock ? size : min, sizesWithStock[0]);
        return { hasLowStock: true, lowestStock: lowest.stock, sizeName: lowest.name };
      }
    }
    
    if (product.stockQuantity !== undefined && product.stockQuantity <= 3 && product.stockQuantity > 0) {
      return { hasLowStock: true, lowestStock: product.stockQuantity, sizeName: undefined };
    }
    
    return { hasLowStock: false, lowestStock: 0 };
  };

  const getSizesDisplay = (product: Product): string => {
    if (!product.sizes || product.sizes.length === 0) return '';
    
    if (typeof product.sizes[0] === 'object' && product.sizes[0] !== null && 'stock' in product.sizes[0]) {
      const sizes = product.sizes as Size[];
      const availableSizes = sizes.filter(size => size.stock > 0).map(size => size.name);
      if (availableSizes.length === 0) return '';
      if (availableSizes.length === 1) return availableSizes[0];
      if (availableSizes.length <= 3) return availableSizes.join(', ');
      return `${availableSizes.slice(0, 3).join(', ')} +${availableSizes.length - 3}`;
    }
    
    const sizes = product.sizes as string[];
    if (sizes.length === 1) return sizes[0];
    if (sizes.length <= 3) return sizes.join(', ');
    return `${sizes.slice(0, 3).join(', ')} +${sizes.length - 3}`;
  };

  useEffect(() => {
    const fetchProducts = async () => {
      setLoading(true);
      setError(null);
      setSelectedAge('all');
      setAgeDropdownOpen(false);
      
      try {
        let url = `${API_URL}/products`;
        
        if (type === 'age' && value) {
          url = `${API_URL}/products/age/${value}`;
        } else if (type === 'collection' && value) {
          url = `${API_URL}/products/category/${value}`;
        } else if (type === 'subcategory' && value) {
          url = `${API_URL}/products/subcategory/${value}`;
        }
        
        const response = await fetch(url);
        
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        
        let productsArray: Product[] = [];
        if (Array.isArray(data)) {
          productsArray = data;
        } else if (data.success && Array.isArray(data.products)) {
          productsArray = data.products;
        } else if (data.products && Array.isArray(data.products)) {
          productsArray = data.products;
        } else {
          productsArray = [];
        }
        
        setProducts(productsArray);
        
      } catch (error) {
        console.error('Error fetching products:', error);
        setError(error instanceof Error ? error.message : 'Failed to load products');
        setProducts([]);
      } finally {
        setLoading(false);
      }
    };
    
    fetchProducts();
  }, [type, value]);

  useEffect(() => {
    const fetchWishlist = async () => {
      const sessionId = localStorage.getItem('tiinyberry_session_id');
      if (!sessionId) return;
      
      try {
        const response = await fetch(`${API_URL}/wishlist`, {
          headers: { 'x-session-id': sessionId }
        });
        if (response.ok) {
          const data: WishlistItem[] = await response.json();
          setWishlisted(data.map(item => item.productId));
        }
      } catch (error) {
        console.error('Failed to fetch wishlist:', error);
      }
    };
    fetchWishlist();
  }, []);

  const toggleWish = async (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    const sessionId = localStorage.getItem('tiinyberry_session_id');
    if (!sessionId) return;

    const isWishlisted = wishlisted.includes(id);
    
    try {
      if (isWishlisted) {
        await fetch(`${API_URL}/wishlist/remove/${id}`, {
          method: 'DELETE',
          headers: { 'x-session-id': sessionId }
        });
        setWishlisted(wishlisted.filter(x => x !== id));
        toast.success('Removed from wishlist');
      } else {
        await fetch(`${API_URL}/wishlist/add`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-session-id': sessionId
          },
          body: JSON.stringify({ productId: id })
        });
        setWishlisted([...wishlisted, id]);
        toast.success('Added to wishlist');
      }
    } catch (error) {
      console.error('Failed to toggle wishlist:', error);
      toast.error('Something went wrong');
    }
  };

  // Get only sizes that are currently IN STOCK (stock > 0)
  const getInStockSizes = (product: Product): { name: string; stock: number }[] => {
    if (!product.sizes || product.sizes.length === 0) return [];
    
    if (typeof product.sizes[0] === 'object' && product.sizes[0] !== null && 'stock' in product.sizes[0]) {
      return (product.sizes as Size[])
        .filter(size => size.stock > 0)
        .map(size => ({ name: size.name, stock: size.stock }));
    }
    
    // For string array, assume in stock if product.inStock is true
    return (product.sizes as string[]).map(s => ({ name: s, stock: 10 }));
  };

  const handleAdd = async (product: Product, e: React.MouseEvent) => {
    e.stopPropagation();
    
    if (!isProductInStock(product)) {
      toast.error('This product is out of stock!');
      return;
    }

    const inStockSizes = getInStockSizes(product);

    // If product has no sizes or only 'One Size', add directly with instant 0ms feedback
    if (inStockSizes.length === 0 || (inStockSizes.length === 1 && inStockSizes[0].name === 'One Size')) {
      const selectedSize = inStockSizes.length === 1 ? inStockSizes[0].name : '';
      const selectedColor = product.colors && product.colors.length > 0 ? product.colors[0].name : '';

      setAdded((prev) => [...prev, product.productId]);
      toast.success(`Added ${product.name} to cart!`);

      const success = await addToCart(product.productId, 1, selectedSize, selectedColor);
      if (!success) {
        setAdded((prev) => prev.filter((x) => x !== product.productId));
        toast.error('Failed to add to cart. Please check your connection.');
      } else {
        setTimeout(() => setAdded((prev) => prev.filter((x) => x !== product.productId)), 1800);
      }
      return;
    }

    // Toggle size selector on this card
    setActiveSizePicker(prev => prev === product.productId ? null : product.productId);
  };

  const handleSelectSize = async (product: Product, sizeName: string, e: React.MouseEvent) => {
    e.stopPropagation();

    // 1. Instant 0ms UI feedback (Amazon style)
    setAdded((prev) => [...prev, product.productId]);
    setActiveSizePicker(null); // Close size picker immediately
    toast.success(`Added ${product.name} (${sizeName}) to cart!`);

    let selectedColor = '';
    if (product.colors && product.colors.length > 0) {
      selectedColor = product.colors[0].name;
    }

    // 2. Background sync to server
    const success = await addToCart(product.productId, 1, sizeName, selectedColor);

    if (!success) {
      // Revert if network error
      setAdded((prev) => prev.filter((x) => x !== product.productId));
      toast.error('Failed to add to cart. Please check your connection.');
    } else {
      setTimeout(() => setAdded((prev) => prev.filter((x) => x !== product.productId)), 1800);
    }
  };

  const handleProductClick = (product: Product) => {
    if (product.slug) {
      const collectionSlug = (name || routeValue || value || '').toLowerCase().replace(/ /g, '-').replace(/%20/g, '-');
      if (collectionSlug) {
        navigate(`/collections/${collectionSlug}/products/${product.slug}`);
      } else {
        const cat = (product.category || 'collection').toLowerCase().replace(/ /g, '-');
        navigate(`/collections/${cat}/products/${product.slug}`);
      }
    } else {
      navigate(`/product/${product.productId}`);
    }
  };

  const defaultImage = "https://images.unsplash.com/photo-1522771930-78848d9293e8?w=400&h=500&fit=crop";
  const AGE_BUCKETS = [
    { key: '0-6m', label: '0–6 Months', min: 0, max: 6 },
    { key: '6-12m', label: '6–12 Months', min: 6, max: 12 },
    { key: '1-2y', label: '1–2 Years', min: 12, max: 24 },
    { key: '2-3y', label: '2–3 Years', min: 24, max: 36 },
    { key: '3-4y', label: '3–4 Years', min: 36, max: 48 },
    { key: '4-5y', label: '4–5 Years', min: 48, max: 60 },
    { key: '5-6y', label: '5–6 Years', min: 60, max: 72 },
    { key: '6-8y', label: '6–8 Years', min: 72, max: 96 },
    { key: '8-10y', label: '8–10 Years', min: 96, max: 120 },
    { key: '10-14y', label: '10–14 Years', min: 120, max: 168 },
  ];

  // Converts any size format ("2 - 3Y", "2-3y", "2Y-3Y", "2 Year", "18M-24M", "4Y To 6Y") into [startMonths, endMonths]
  const parseSizeToMonths = (raw: string): [number, number] | null => {
    const clean = raw.toLowerCase().replace(/\s*to\s*/g, '-').replace(/\s+/g, '');
    const isMonths = clean.includes('m') && !clean.includes('y');
    const nums = clean.match(/\d+(\.\d+)?/g)?.map(Number);
    if (!nums || nums.length === 0) return null;

    if (isMonths) {
      const start = nums[0];
      const end = nums[1] ?? start;
      return [start, Math.max(start + 0.1, end)];
    }

    const hasYearUnit = clean.includes('y') || clean.includes('yr') || clean.includes('year') || nums.length >= 2;
    if (!hasYearUnit) return null;

    const start = nums[0] * 12;
    const end = nums[1] ? nums[1] * 12 : (nums[0] + 1) * 12;
    return [start, Math.max(start + 1, end)];
  };

  const productMatchesBucket = (product: Product, bucket: typeof AGE_BUCKETS[number]) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return (product.sizes || []).some((s: any) => {
      const name = (typeof s === 'string' ? s : s.name || '').trim();
      const hasStock = typeof s === 'object' ? (s.stock || 0) > 0 : true;
      if (!hasStock) return false;
      const range = parseSizeToMonths(name);
      if (!range) return false;
      return range[0] < bucket.max && range[1] > bucket.min;
    });
  };

  const availableAgeBuckets = AGE_BUCKETS.filter((bucket) =>
    products.some((p) => productMatchesBucket(p, bucket))
  );

  const selectedBucket = AGE_BUCKETS.find((b) => b.key === selectedAge);
  const filteredProducts =
    selectedAge === 'all' || !selectedBucket
      ? products
      : products.filter((p) => productMatchesBucket(p, selectedBucket));

  return (
    <>
      <Helmet>
        <title>{getMetaTitle()}</title>
        <meta name="description" content={getMetaDescription()} />
        <meta name="keywords" content={getMetaKeywords()} />
        <link rel="canonical" href={window.location.href} />
        
        {/* Open Graph */}
        <meta property="og:title" content={getMetaTitle()} />
        <meta property="og:description" content={getMetaDescription()} />
        <meta property="og:image" content={products[0]?.image || "https://theaazhi.com/logo.png"} />
        <meta property="og:type" content="website" />
        <meta property="og:url" content={window.location.href} />
        <meta property="og:site_name" content="Aazhi Premium" />
        
        {/* Twitter Card */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={getMetaTitle()} />
        <meta name="twitter:description" content={getMetaDescription()} />
        <meta name="twitter:image" content={products[0]?.image || "https://theaazhi.com/logo.png"} />
      </Helmet>

      <div className="min-h-screen bg-gradient-to-br from-[#f5efff] via-[#e8f0fe] to-[#faf5ff]">
        <AnnouncementBar />
        <Navbar />
        <main className="pt-8 pb-16">
          <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="mb-8">
              <button
                onClick={() => navigate('/')}
                className="flex items-center gap-2 text-gray-500 hover:text-purple-500 transition-all duration-300 mb-4 hover:-translate-x-1"
              >
                <ArrowLeft size={18} />
                <span className="text-sm">Back to Home</span>
              </button>
              <h1 className="text-3xl md:text-4xl font-light font-heading bg-gradient-to-r from-[#1e1b4b] to-[#5b21b6] bg-clip-text text-transparent">
                {getPageTitle()}
              </h1>             
              {!loading && !error && (
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mt-2">
                  <p className="text-gray-500 flex items-center gap-2">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-purple-100 text-purple-700">
                      {filteredProducts.length}
                    </span>
                    <span>Handpicked Styles for your little one</span>
                  </p>
                  {availableAgeBuckets.length > 0 && (
                    <div className="flex items-center gap-2 relative z-30">
                      {ageDropdownOpen && (
                        <div
                          className="fixed inset-0 z-20"
                          onClick={() => setAgeDropdownOpen(false)}
                        />
                      )}
                      <div className="relative z-30">
                        <button
                          type="button"
                          onClick={() => setAgeDropdownOpen((prev) => !prev)}
                          className={`inline-flex items-center gap-2.5 rounded-2xl pl-2 pr-3.5 py-1.5 border shadow-md transition-all duration-200 cursor-pointer ${
                            selectedAge !== 'all' || ageDropdownOpen
                              ? 'bg-gradient-to-r from-purple-600 to-blue-500 text-white border-transparent shadow-purple-200'
                              : 'bg-white text-[#1e1b4b] border-purple-200 hover:border-purple-400 shadow-purple-100/70'
                          }`}
                        >
                          <span
                            className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                              selectedAge !== 'all' || ageDropdownOpen
                                ? 'bg-white/20 text-white'
                                : 'bg-gradient-to-br from-purple-500 to-blue-500 text-white shadow-sm'
                            }`}
                          >
                            <SlidersHorizontal size={13} />
                          </span>
                          <span className="text-sm font-semibold whitespace-nowrap">
                            {selectedAge === 'all' ? 'All Ages' : (selectedBucket?.label || 'All Ages')}
                          </span>
                          <ChevronDown
                            size={15}
                            className={`transition-transform duration-200 ${ageDropdownOpen ? 'rotate-180' : ''} ${
                              selectedAge !== 'all' || ageDropdownOpen ? 'text-white' : 'text-purple-600'
                            }`}
                          />
                        </button>

                        {ageDropdownOpen && (
                          <div className="absolute left-0 sm:left-auto sm:right-0 mt-2 w-max min-w-[148px] rounded-2xl bg-white border border-purple-200/80 shadow-xl shadow-purple-200/50 p-1.5 z-30 max-h-72 overflow-y-auto">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedAge('all');
                                setAgeDropdownOpen(false);
                              }}
                              className={`w-full flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-all ${
                                selectedAge === 'all'
                                  ? 'bg-gradient-to-r from-purple-500 to-blue-500 text-white shadow-sm'
                                  : 'text-[#1e1b4b] hover:bg-purple-50 hover:text-purple-700'
                              }`}
                            >
                              <span>All Ages</span>
                              {selectedAge === 'all' && <Check size={14} />}
                            </button>

                            <div className="my-1 border-t border-purple-100" />

                            {availableAgeBuckets.map((bucket) => {
                              const isSelected = selectedAge === bucket.key;
                              return (
                                <button
                                  key={bucket.key}
                                  type="button"
                                  onClick={() => {
                                    setSelectedAge(bucket.key);
                                    setAgeDropdownOpen(false);
                                  }}
                                  className={`w-full flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-all ${
                                    isSelected
                                      ? 'bg-gradient-to-r from-purple-500 to-blue-500 text-white shadow-sm'
                                      : 'text-gray-700 hover:bg-purple-50 hover:text-purple-700'
                                  }`}
                                >
                                  <span>{bucket.label}</span>
                                  {isSelected && <Check size={14} />}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {selectedAge !== 'all' && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedAge('all');
                            setAgeDropdownOpen(false);
                          }}
                          className="relative z-30 inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold text-purple-700 bg-purple-100 hover:bg-purple-200 transition-colors"
                          title="Clear age filter"
                        >
                          <X size={13} /> Clear
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {error && (
              <div className="text-center py-12">
                <div className="bg-red-50 border border-red-200 rounded-lg p-6 max-w-md mx-auto">
                  <p className="text-red-600 font-semibold mb-2">Error loading products:</p>
                  <p className="text-red-500 text-sm">{error}</p>
                  <button
                    onClick={() => window.location.reload()}
                    className="mt-4 px-4 py-2 bg-red-600 text-white rounded-lg text-sm hover:bg-red-700 transition-all"
                  >
                    Try Again
                  </button>
                </div>
              </div>
            )}

            {!loading && !error && filteredProducts.length === 0 && (
              <div className="text-center py-12">
                <ShoppingBag size={48} className="mx-auto text-purple-300 mb-4 animate-float" />
                <p className="text-gray-500">No products found in this category.</p>
                <button
                  onClick={() => navigate('/')}
                  className="mt-4 px-6 py-3 rounded-full font-semibold text-white shadow-md transition-all duration-300 hover:scale-105 hover:-translate-y-0.5 hover:shadow-purple-300/30 bg-gradient-to-r from-purple-500 via-purple-400 to-blue-400"
                >
                  Continue Shopping
                </button>
              </div>
            )}

            {loading && (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
                {[...Array(8)].map((_, i) => (
                  <SkeletonCard key={i} />
                ))}
              </div>
            )}

            {!loading && !error && filteredProducts.length > 0 && (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
                {filteredProducts.map((product, index) => {
                  const inStock = isProductInStock(product);
                  const lowStockInfo = getLowStockInfo(product);
                  const sizesDisplay = getSizesDisplay(product);
                  
                  return (
                    <div 
                      key={product.productId || product._id} 
                      className={`group cursor-pointer transition-all duration-300 hover:-translate-y-1 ${
                        !inStock ? 'opacity-70' : ''
                      }`}
                      onClick={() => handleProductClick(product)}
                    >
                      <div className="relative overflow-hidden rounded-xl bg-purple-50/50" style={{ aspectRatio: "3/4" }}>
                        <img 
                          src={product.image || defaultImage} 
                          alt={product.name} 
                          loading="lazy" 
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                          onError={(e) => {
                            const target = e.target as HTMLImageElement;
                            target.src = defaultImage;
                          }}
                        />
                        
                        {isSleevelessShortsSet(product) && inStock ? (
                          <span className="absolute top-3 left-3 text-[0.58rem] font-bold uppercase tracking-[0.1em] px-2.5 py-1 rounded-full bg-gradient-to-r from-purple-600 via-pink-600 to-amber-500 text-white shadow-md">
                            5 for ₹999
                          </span>
                        ) : product.badge && inStock ? (
                          <span className="absolute top-3 left-3 text-[0.58rem] font-bold uppercase tracking-[0.1em] px-2.5 py-1 rounded-full bg-gradient-to-r from-purple-500 to-purple-400 text-white shadow-md">
                            {product.badge}
                          </span>
                        ) : null}
                        
                        {/* Low stock warning and out of stock overlay 
                        {inStock && lowStockInfo.hasLowStock && (
                          <span className="absolute top-3 right-3 text-[0.58rem] font-bold uppercase tracking-[0.1em] px-2.5 py-1 rounded-full bg-orange-500 text-white shadow-md animate-pulse">
                            Only {lowStockInfo.lowestStock} left!
                          </span>
                        )}
                          */}
                        
                        {!inStock && (
                          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center">
                            <span className="text-white font-bold text-sm uppercase tracking-wider px-4 py-2 bg-red-600 rounded-full rotate-12 shadow-lg">
                              Out of Stock
                            </span>
                          </div>
                        )}
                        
                        {inStock && (
                          <button
                            onClick={(e) => toggleWish(product.productId, e)}
                            className={`absolute bottom-3 right-3 w-8 h-8 flex items-center justify-center bg-white/80 backdrop-blur-sm rounded-full transition-all duration-300 opacity-0 group-hover:opacity-100 hover:scale-110 ${
                              wishlisted.includes(product.productId) ? "text-red-500" : "text-gray-400 hover:text-red-500"
                            }`}
                            aria-label="Wishlist"
                          >
                            <Heart size={14} fill={wishlisted.includes(product.productId) ? "currentColor" : "none"} />
                          </button>
                        )}
                      </div>
                      
                      <div className="mt-3.5">
                        <h3 className="text-base font-medium text-[#1e1b4b] leading-snug font-heading hover:text-purple-600 transition-colors duration-200">
                          {product.name}
                        </h3>
                        
                        {sizesDisplay && (
                          <p className="text-xs text-gray-400 mt-1">
                            {sizesDisplay}
                          </p>
                        )}
                        
                        {product.description && (
                          <p className="text-xs text-gray-500 mt-1 line-clamp-2">
                            {product.description.substring(0, 60)}...
                          </p>
                        )}
                        
                        <div className="mt-1.5 flex items-center gap-2">
                          <span className={`text-[0.85rem] font-bold ${
                            !inStock 
                              ? 'text-gray-400' 
                              : 'bg-gradient-to-r from-purple-600 to-blue-500 bg-clip-text text-transparent'
                          }`}>
                            Rs. {product.price.toLocaleString()}
                          </span>
                          {product.originalPrice && (
                            <span className="text-[0.78rem] text-gray-400 line-through">
                              Rs. {product.originalPrice.toLocaleString()}
                            </span>
                          )}
                        </div>

                         {/* Low stock warning message
                        {inStock && lowStockInfo.hasLowStock && (
                          
                          <p className="text-xs text-orange-600 font-medium mt-1 animate-pulse">
                            ⚡ Only {lowStockInfo.lowestStock} left {lowStockInfo.sizeName ? `in ${lowStockInfo.sizeName}` : 'in stock'} - order soon!
                          </p>
                        
                        )}
                          */}
                          
                        
                        {!inStock ? (
                          <button
                            disabled
                            className="w-full mt-3 py-2.5 text-[0.68rem] font-bold uppercase tracking-[0.12em] rounded-full bg-gray-200 text-gray-400 cursor-not-allowed"
                          >
                            Out of Stock
                          </button>
                        ) : activeSizePicker === product.productId ? (
                          <div 
                            className="mt-3 p-2.5 bg-white/95 backdrop-blur-sm border border-purple-200 rounded-2xl shadow-lg animate-in fade-in zoom-in-95 duration-200"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="flex items-center justify-between mb-2 px-1">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-purple-700">
                                Select Size:
                              </span>
                              <button 
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setActiveSizePicker(null);
                                }}
                                className="p-0.5 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100 transition-colors"
                                aria-label="Close"
                              >
                                <X size={12} />
                              </button>
                            </div>
                            
                            <div className="flex flex-wrap gap-1.5">
                              {getInStockSizes(product).map((sizeObj) => (
                                <button
                                  key={sizeObj.name}
                                  onClick={(e) => handleSelectSize(product, sizeObj.name, e)}
                                  className="flex-1 min-w-[52px] py-1.5 px-2 text-[11px] font-bold rounded-lg border border-purple-200 text-[#1e1b4b] hover:border-purple-500 hover:bg-gradient-to-r hover:from-purple-600 hover:to-indigo-600 hover:text-white transition-all duration-200 active:scale-95 shadow-sm text-center"
                                  title={`${sizeObj.stock} left in stock`}
                                >
                                  {sizeObj.name}
                                </button>
                              ))}
                            </div>
                          </div>
                        ) : (
                          <button
                            onClick={(e) => handleAdd(product, e)}
                            className={`w-full mt-3 py-2.5 text-[0.68rem] font-bold uppercase tracking-[0.12em] rounded-full transition-all duration-300 ${
                              added.includes(product.productId) 
                                ? "bg-gradient-to-r from-purple-500 to-purple-400 text-white shadow-md" 
                                : "border-2 border-purple-200 text-gray-500 hover:bg-gradient-to-r hover:from-purple-500 hover:to-blue-400 hover:border-transparent hover:text-white hover:shadow-md"
                            }`}
                          >
                            {added.includes(product.productId) ? "Added! ✓" : "Add to Cart"}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </main>
        <Footer />
        <BackToTop />
      </div>
    </>
  );
};

export default CategoryPage;