// src/pages/ProductDetailsBySlug.tsx
import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { Helmet } from 'react-helmet-async';
import { Heart, Minus, Plus, ChevronLeft, ChevronRight, Check, Sparkles } from "lucide-react";
import { useCart } from "@/context/useCart";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import BackToTop from "@/components/BackToTop";
import AnnouncementBar from "@/components/AnnouncementBar";
import { toast } from "sonner";
import { isSleevelessShortsSet } from "@/utils/comboOffers";
import { sortSizes } from "@/utils/sizeHelper";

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
  colors?: Color[];
  category: string;
  subcategory?: string;
  age?: string;
  description?: string;
  sizes?: Size[];
  material?: string;
  care?: string;
  inStock?: boolean;
  slug?: string;
}

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const DEFAULT_IMAGE = "https://images.unsplash.com/photo-1522771930-78848d9293e8?w=600&h=800&fit=crop";

// Helper: Format text for URL - lowercase + hyphens
const formatForUrl = (text: string) => {
  return text?.toLowerCase().replace(/ /g, '-') || '';
};

// Helper: Get product URL (without /product)
const getProductUrl = (product: Product): string => {
  if (product.slug) {
    return `/products/${product.slug}`;
  }
  return `/product/${product.productId}`;
};

// Helper function to format description text into bullet points
const formatDescription = (description: string | undefined): string[] => {
  if (!description) return [];
  
  if (description.match(/\d+\.\s/)) {
    const items = description.split(/\d+\.\s/).filter(item => item.trim().length > 0);
    return items.map(item => item.trim());
  }
  
  if (description.match(/[•\-*]\s/)) {
    const items = description.split(/[•\-*]\s/).filter(item => item.trim().length > 0);
    return items.map(item => item.trim());
  }
  
  if (description.includes('\n')) {
    const lines = description.split('\n').filter(line => line.trim().length > 0);
    if (lines.length > 1) {
      return lines.map(line => line.trim());
    }
  }
  
  return [description];
};

// Helper: Get size chart info by subcategory
const getSizeChartInfo = (subcategory: string | undefined): { src: string; alt: string; isFullWidth?: boolean } | null => {
  if (!subcategory) return null;
  const lower = subcategory.toLowerCase();
  
  if (lower.includes('casual frock')) {
    return {
      src: '/size-chart.jpg',
      alt: 'Casual Frocks Size Chart',
      isFullWidth: false
    };
  }
  
  if (lower.includes('full hand tshirt & pant') || lower.includes('tshirt & pant') || lower.includes('t-shirt & pant')) {
    return {
      src: '/tshirt_pant_set_sizechart.png',
      alt: 'Full Hand Tshirt & Pant Size Chart',
      isFullWidth: true
    };
  }

  if (
    lower.includes('kids t shirt and full pant set') ||
    lower.includes('kids t-shirt and full pant set') ||
    lower.includes('kids-t-shirt-and-full-pant-set') ||
    lower.includes('kids tshirt and full pant set')
  ) {
    return {
      src: '/kids_tshirt_full_pant_set_sizechart.png',
      alt: 'Kids T Shirt And Full Pant Set Size Chart',
      isFullWidth: true
    };
  }
  
  if (lower.includes('sleeveless frocks')) {
    return {
      src: '/girls_frock_sizechart.png',
      alt: 'Sleeveless Frock Size Chart',
      isFullWidth: true
    };
  }

  if (lower.includes('girls capri sets')) {  
    return {
      src: '/girls_top_pant_sizechart.png',
      alt: 'Girls Capri Sets Size Chart',
      isFullWidth: true
    };
  }

  if (lower.includes('6m-24m bow frocks') || lower.includes('bow frocks')) {     
    return {
      src: '/bow_frocks_v2_sizechart.png',
      alt: 'Bow Frocks Size Chart',
      isFullWidth: true
    };
  }

  // 1. Specific: Girls Shorts Sets (Must be above general shorts sets)
  if (lower.includes('girls shorts sets')) {     
    return {
      src: '/girls_shorts_sets_sizechart_v2.png',
      alt: 'Girls Shorts Sets Size Chart',
      isFullWidth: true
    };
  }

  // Specific: Sleeveless Shorts Set 0Y 5Y (Boys)
  if (
    lower.includes('sleeveless shorts set 0y') ||
    lower.includes('sleeveless-shorts-set-0y') ||
    (lower.includes('sleeveless') && (lower.includes('0y 5y') || lower.includes('0y-5y') || lower.includes('0-5y')))
  ) {     
    return {
      src: '/sleeveless_shorts_set_0y_5y_sizechart.png',
      alt: 'Sleeveless Shorts Set 0Y-5Y Size Chart',
      isFullWidth: true
    };
  }

  // 2. Specific: Sleeveless Shorts Sets
  if (lower.includes('sleeveless shorts sets')) {     
    return {
      src: '/shorts_set_sizechart.png',
      alt: 'Sleeveless Shorts Sets Size Chart',
      isFullWidth: true
    };
  }

  // 3. Specific: Sleeve Shorts Sets
  if (lower.includes('sleeve shorts sets')) {     
    return {
      src: '/sleeve_shorts_sets_sizechart.png',
      alt: 'Sleeve Shorts Sets Size Chart',
      isFullWidth: true
    };
  }

  // 4. Specific: Shorts Sets with Rope
  if (lower.includes('shorts sets with rope')) {     
    return {
      src: '/boys_top_shorts_sizechart.png',
      alt: 'Shorts Sets with Rope Size Chart',
      isFullWidth: true
    };
  }

  if (lower.includes('boys full pants')) {     
    return {
      src: '/boys_pant_set_sizechart.png',
      alt: 'Boys Full Pants Size Chart',
      isFullWidth: true
    };
  }

  if (lower.includes('full hand t-shirt')) {     
    return {
      src: '/sweatshirts_sizechart.png',
      alt: 'Full Hand T Shirt Size Chart',
      isFullWidth: true
    };
  }

  if (lower.includes('night suits')) {     
    return {
      src: '/night_suit_sizechart.png',
      alt: 'Night Suits Size Chart',
      isFullWidth: true
    };
  }

  if (lower.includes('womens t-shirt')) {     
    return {
      src: '/womens_tshirt_sizechart.png',
      alt: 'Womens T-Shirt Size Chart',
      isFullWidth: true
    };
  }

  // 5. Specific: 6-24M Shorts Set
  if (lower.includes('6-24m') || lower.includes('6-24m shorts set')) {     
    return {
      src: '/6_24m_shorts_set_sizechart.png',
      alt: '6-24M Shorts Set Size Chart',
      isFullWidth: true
    };
  }

  // 6. Specific: 0Y-5Y Shorts Set
  if (lower.includes('0y-5y') || lower.includes('0-5y') || lower.includes('shorts set 0y-5y')) {     
    return {
      src: '/boys_0_5y_sizechart.png',
      alt: '0Y-5Y Shorts Set Size Chart',
      isFullWidth: true
    };
  }

  // 7. General Boys / General Shorts Sets (Must be last)
  if (lower.includes('boys shorts sets') || lower.includes('shorts sets') || lower.includes('shorts set')) {     
    return {
      src: '/boys_shorts_sets_sizechart.png',
      alt: 'Boys Shorts Sets Size Chart',
      isFullWidth: true
    };
  }

  if (lower.includes('skirt set 2y-12y')) {
    return {
      src: '/girls_skirt_set_sizechart.png',
      alt: 'Girls Skirt Set Size Chart',
      isFullWidth: true
    };
  }

  if (lower.includes('only shorts 1y-4y')) {
    return {
      src: '/aazhi_shorts_sizechart.png',
      alt: 'Only Shorts 1Y-4Y Size Chart',
      isFullWidth: true
    };
  }

  if (lower.includes('girls full pants')) {
    return {
      src: '/girls_full_pant_set_sizechart.png',
      alt: 'Girls Full Pants Set Size Chart',
      isFullWidth: true
    };
  }

   if (lower.includes('leggings')) {
    return {
      src: '/leggings_sizechart.png',
      alt: 'Girls Leggings Size Chart',
      isFullWidth: true
    };
  }

  if (lower.includes('modal full pants')) {
    return {
      src: '/modal_tshirt_pant_set_sizechart.png',
      alt: 'Modal Full Pants Size Chart',
      isFullWidth: true
    };
  }

  if (lower.includes('kids winter collections')) {
    return {
      src: '/winter_set_collection_sizechart.png',
      alt: 'Kids Winter Collections Size Chart',
      isFullWidth: true
    };
  }

  if (lower.includes('luxury marvel series 4y-9y')) {
    return {
      src: '/luxury_marvels.png',
      alt: 'Luxury Marvel Series 4Y-9Y Size Chart',
      isFullWidth: true
    };
  }

  if (lower.includes('capri sets 3y-12y') || lower.includes('capri-sets-3y-12y') || lower.includes('boys capri') || (lower.includes('capri') && !lower.includes('girls'))) {
    return {
      src: '/boys_capri_sets_sizechart.png',                  
      alt: 'Boys Capri Sets Size Chart',
      isFullWidth: true
    };
  }

  if (lower.includes('girls a-line dresses') || lower.includes('girls a line dresses') || lower.includes('a-line') || lower.includes('a line')) {
    return {
      src: '/aline_frock_sizechart.png',
      alt: 'Girls A-Line Dresses Size Chart',
      isFullWidth: true
    };
  }

  return null;
};

const ProductDetailsBySlug = () => {
  const { category, subcategory, slug, collectionName } = useParams<{ 
    category?: string; 
    subcategory?: string; 
    slug: string;
    collectionName?: string;
  }>();
  const navigate = useNavigate();
  const [product, setProduct] = useState<Product | null>(null);
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [selectedSize, setSelectedSize] = useState<Size | null>(null);
  const [selectedColor, setSelectedColor] = useState<Color | null>(null);
  const [sizeError, setSizeError] = useState('');
  const [wishlisted, setWishlisted] = useState<number[]>([]);
  const [added, setAdded] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string>('');
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const { addToCart } = useCart();
  const sizeChartRef = useRef<HTMLDivElement | null>(null);
  const sizeChartInfo = getSizeChartInfo(product?.subcategory);

  useEffect(() => {
    const fetchProduct = async () => {
      setLoading(true);
      try {
        let url = '';
        let productData = null;
        
        if (category && subcategory && slug) {
          url = `${API_URL}/products/category/${formatForUrl(category)}/subcategory/${formatForUrl(subcategory)}/slug/${slug}`;
        } else if (slug) {
          url = `${API_URL}/products/slug/${slug}`;
        }
        
        const response = await fetch(url);
        
        if (response.ok) {
          productData = await response.json();
          setProduct(productData);
          
          if (productData.slug && productData.category) {
            const correctUrl = collectionName 
              ? `/collections/${collectionName}/products/${productData.slug}`
              : `/products/${productData.slug}`;
            const currentPath = window.location.pathname;
            
            if (currentPath !== correctUrl) {
              navigate(correctUrl, { replace: true });
              return;
            }
          }
          
          // Replace lines 264-270:
if (productData.sizes && productData.sizes.length > 0) {
  if (productData.sizes[0].name === 'One Size') {
    setSelectedSize(productData.sizes[0]);
  } else {
    setSelectedSize(null); // 👈 Do NOT pre-select default size
  }
}
          
          if (productData.colors && productData.colors.length > 0) {
            setSelectedColor(productData.colors[0]);
            if (productData.colors[0].images && productData.colors[0].images.length > 0) {
              setSelectedImage(productData.colors[0].images[0]);
            }
          } else {
            setSelectedImage(productData.image);
          }
          
          const relatedResponse = await fetch(`${API_URL}/products/category/${productData.category}`);
          if (relatedResponse.ok) {
            const allRelated = await relatedResponse.json();
            const filtered = allRelated.filter((p: Product) => p.productId !== productData.productId);
            setRelatedProducts(filtered.slice(0, 4));
          }
        } else {
          try {
            const fallbackResponse = await fetch(`${API_URL}/products/slug/${slug}`);
            if (fallbackResponse.ok) {
              const data = await fallbackResponse.json();
              setProduct(data);
              
              if (data.slug && data.category) {
                const correctUrl = collectionName 
                  ? `/collections/${collectionName}/products/${data.slug}`
                  : `/products/${data.slug}`;
                navigate(correctUrl, { replace: true });
                return;
              }
              
              // Replace lines 300-305:
if (data.sizes && data.sizes.length > 0) {
  if (data.sizes[0].name === 'One Size') {
    setSelectedSize(data.sizes[0]);
  } else {
    setSelectedSize(null); // 👈 Do NOT pre-select default size
  }
}
              
              if (data.colors && data.colors.length > 0) {
                setSelectedColor(data.colors[0]);
                if (data.colors[0].images && data.colors[0].images.length > 0) {
                  setSelectedImage(data.colors[0].images[0]);
                }
              } else {
                setSelectedImage(data.image);
              }
              
              const relatedResponse = await fetch(`${API_URL}/products/category/${data.category}`);
              if (relatedResponse.ok) {
                const allRelated = await relatedResponse.json();
                const filtered = allRelated.filter((p: Product) => p.productId !== data.productId);
                setRelatedProducts(filtered.slice(0, 4));
              }
            } else {
              navigate('/');
            }
          } catch (fallbackError) {
            console.error('Fallback failed:', fallbackError);
            navigate('/');
          }
        }
      } catch (error) {
        console.error('Error fetching product:', error);
        navigate('/');
      } finally {
        setLoading(false);
      }
    };
    
    if (slug) {
      fetchProduct();
    }
  }, [category, subcategory, slug, navigate]);

  useEffect(() => {
    const fetchWishlist = async () => {
      const sessionId = localStorage.getItem('tiinyberry_session_id');
      if (!sessionId) return;
      
      try {
        const response = await fetch(`${API_URL}/wishlist`, {
          headers: { 'x-session-id': sessionId }
        });
        if (response.ok) {
          const data = await response.json();
          setWishlisted(data.map((item: { productId: string }) => parseInt(item.productId)));
        }
      } catch (error) {
        console.error('Failed to fetch wishlist:', error);
      }
    };
    fetchWishlist();
  }, []);

  const toggleWish = async () => {
    if (!product) return;
    
    const sessionId = localStorage.getItem('tiinyberry_session_id');
    if (!sessionId) {
      toast.error('Please login to add to wishlist');
      return;
    }

    const isWishlisted = wishlisted.includes(product.productId);
    
    try {
      if (isWishlisted) {
        await fetch(`${API_URL}/wishlist/remove/${product.productId}`, {
          method: 'DELETE',
          headers: { 'x-session-id': sessionId }
        });
        setWishlisted(wishlisted.filter(x => x !== product.productId));
        toast.success('Removed from wishlist');
      } else {
        await fetch(`${API_URL}/wishlist/add`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-session-id': sessionId
          },
          body: JSON.stringify({ productId: product.productId })
        });
        setWishlisted([...wishlisted, product.productId]);
        toast.success('Added to wishlist');
      }
    } catch (error) {
      console.error('Failed to toggle wishlist:', error);
      toast.error('Something went wrong');
    }
  };

  const handleColorSelect = (color: Color) => {
    setSelectedColor(color);
    if (color.images && color.images.length > 0) {
      setSelectedImage(color.images[0]);
      setCurrentImageIndex(0);
    }
  };

  const getStockStatus = () => {
    if (!product) return { text: "Loading...", color: "text-gray-600", bg: "bg-gray-100", badge: "bg-gray-100 text-gray-800" };
    
    const isAllOutOfStock = product.sizes && product.sizes.length > 0 && product.sizes.every(size => size.stock === 0);
    if (isAllOutOfStock) {
      return { text: "Out of Stock", color: "text-red-600", bg: "bg-red-100", badge: "bg-red-100 text-red-800" };
    }
    
    if (product.sizes && product.sizes.length > 0 && product.sizes[0].name !== 'One Size') {
      if (selectedSize && selectedSize.stock <= 2) {
        return { text: `⚠️ Only ${selectedSize.stock} left in ${selectedSize.name}`, color: "text-orange-600", bg: "bg-orange-100", badge: "bg-orange-100 text-orange-800 animate-pulse" };
      }
      return { text: "✓ In Stock", color: "text-green-600", bg: "bg-green-100", badge: "bg-green-100 text-green-800" };
    }
    
    if (product.sizes && product.sizes.length > 0 && product.sizes[0].name === 'One Size') {
      const oneSize = product.sizes[0];
      if (oneSize.stock <= 2) {
        return { text: `⚠️ Only ${oneSize.stock} left in stock`, color: "text-orange-600", bg: "bg-orange-100", badge: "bg-orange-100 text-orange-800 animate-pulse" };
      }
      if (oneSize.stock <= 10) {
        return { text: `📦 Only ${oneSize.stock} left`, color: "text-yellow-600", bg: "bg-yellow-100", badge: "bg-yellow-100 text-yellow-800" };
      }
      return { text: "✓ In Stock", color: "text-green-600", bg: "bg-green-100", badge: "bg-green-100 text-green-800" };
    }
    
    return { text: "✓ In Stock", color: "text-green-600", bg: "bg-green-100", badge: "bg-green-100 text-green-800" };
  };

  const handleAddToCart = async () => {
    if (!product) return;
    
    const hasSizes = product.sizes && product.sizes.length > 0 && product.sizes[0].name !== 'One Size';
    
    if (hasSizes) {
      if (!selectedSize) {
        setSizeError('Please select a size');
        toast.error('Please select a size');
        return;
      }
      
      if (selectedSize.stock === 0) {
        toast.error(`${selectedSize.name} size is out of stock!`);
        return;
      }
      
      if (quantity > selectedSize.stock) {
        toast.error(`Only ${selectedSize.stock} items available in ${selectedSize.name} size!`);
        return;
      }
    } else if (product.sizes && product.sizes.length > 0 && product.sizes[0].name === 'One Size') {
      const oneSize = product.sizes[0];
      if (oneSize.stock === 0) {
        toast.error('This product is out of stock!');
        return;
      }
      if (quantity > oneSize.stock) {
        toast.error(`Only ${oneSize.stock} items available in stock!`);
        return;
      }
    }
    
    setSizeError('');
    const colorName = selectedColor?.name || '';
    const colorImage = selectedColor?.images?.[0] || product.image;
    const sizeName = selectedSize?.name || (product.sizes && product.sizes[0]?.name === 'One Size' ? 'One Size' : '');
    
    const success = await addToCart(product.productId, quantity, sizeName, colorName, colorImage);
    
    if (success) {
      setAdded(true);
      toast.success(`Added ${quantity} item(s) to cart!`);
      setTimeout(() => setAdded(false), 2000);
    } else {
      toast.error('Failed to add to cart');
    }
  };

  const handleBuyNow = async () => {
    if (!product) return;
    
    const hasSizes = product.sizes && product.sizes.length > 0 && product.sizes[0].name !== 'One Size';
    
    if (hasSizes) {
      if (!selectedSize) {
        setSizeError('Please select a size');
        toast.error('Please select a size');
        return;
      }
      
      if (selectedSize.stock === 0) {
        toast.error(`${selectedSize.name} size is out of stock!`);
        return;
      }
    } else if (product.sizes && product.sizes.length > 0 && product.sizes[0].name === 'One Size') {
      if (product.sizes[0].stock === 0) {
        toast.error('This product is out of stock!');
        return;
      }
    }
    
    await handleAddToCart();
    navigate('/cart');
  };

  const handleQuantityChange = (type: 'increase' | 'decrease') => {
    if (!product) return;
    
    let maxStock = Infinity;
    const hasSizes = product.sizes && product.sizes.length > 0 && product.sizes[0].name !== 'One Size';
    
    if (hasSizes && selectedSize) {
      maxStock = selectedSize.stock;
    } else if (product.sizes && product.sizes.length > 0 && product.sizes[0].name === 'One Size') {
      maxStock = product.sizes[0].stock;
    }
    
    if (type === 'increase') {
      if (quantity >= maxStock) {
        toast.error(`Only ${maxStock} items available`);
        return;
      }
      setQuantity(prev => prev + 1);
    } else if (type === 'decrease' && quantity > 1) {
      setQuantity(prev => prev - 1);
    }
  };

  const handleThumbnailClick = (image: string, index: number) => {
    setSelectedImage(image);
    setCurrentImageIndex(index);
  };

  const nextImage = () => {
    const currentImages = selectedColor?.images || product?.images || [product?.image || DEFAULT_IMAGE];
    const nextIndex = (currentImageIndex + 1) % currentImages.length;
    setCurrentImageIndex(nextIndex);
    setSelectedImage(currentImages[nextIndex]);
  };

  const prevImage = () => {
    const currentImages = selectedColor?.images || product?.images || [product?.image || DEFAULT_IMAGE];
    const prevIndex = (currentImageIndex - 1 + currentImages.length) % currentImages.length;
    setCurrentImageIndex(prevIndex);
    setSelectedImage(currentImages[prevIndex]);
  };

  const currentImages = selectedColor?.images || product?.images || [product?.image || DEFAULT_IMAGE];
  const hasMultipleImages = currentImages.length >= 1;
    const hasColors = product?.colors && product.colors.length > 0;
  const stockStatus = getStockStatus();
  
  const hasSizes = product?.sizes && product.sizes.length > 0 && product.sizes[0].name !== 'One Size';
  
  const isOutOfStock = () => {
    if (!product) return true;
    if (product.sizes && product.sizes.length > 0) {
      return product.sizes.every(size => size.stock === 0);
    }
    return false;
  };
  
  const outOfStock = isOutOfStock();
  const descriptionBullets = formatDescription(product?.description);

  const getProductUrlForNav = (product: Product) => {
    if (product.slug) {
      if (collectionName) {
        return `/collections/${collectionName}/products/${product.slug}`;
      }
      return `/products/${product.slug}`;
    }
    return `/product/${product.productId}`;
  };

  // ✅ YOUR EXACT TITLE TEMPLATE
  const getPageTitle = () => {
    if (!product) return "Product | Buy Tiruppur Cotton Kids Wear | Aazhi";
    
    // Clean the product name (remove any existing suffix)
    const cleanName = product.name.split("|")[0].trim();
    
    // ✅ EXACT TEMPLATE: [Product Name] | Buy Tiruppur Cotton Kids Wear | Aazhi
    return `${cleanName} | Buy Tiruppur Cotton Kids Wear | Aazhi`;
  };

  const getPageDescription = () => {
    if (!product) return "Buy premium Tiruppur cotton kids wear at Aazhi.";
    
    const cleanName = product.name.split("|")[0].trim();
    return `Buy ${cleanName} online at Aazhi. Premium Tiruppur cotton kids wear made from soft breathable cotton. Comfortable, skin-friendly and perfect for everyday wear. Shop now!`;
  };

  const getPageKeywords = () => {
    if (!product) return ["Tiruppur cotton kids wear", "Aazhi", "baby clothes"];
    
    const cleanName = product.name.split("|")[0].trim();
    return [
      cleanName,
      "Tiruppur cotton kids wear",
      product.category,
      "baby clothes",
      "kids wear",
      "cotton baby clothes",
      "Aazhi"
    ];
  };

  // Product Schema for SEO
  const getProductSchema = () => {
    if (!product) return null;
    
    return {
      "@context": "https://schema.org",
      "@type": "Product",
      "name": product.name,
      "description": product.description || getPageDescription(),
      "image": product.image || DEFAULT_IMAGE,
      "brand": {
        "@type": "Brand",
        "name": "Aazhi"
      },
      "offers": {
        "@type": "Offer",
        "price": product.price,
        "priceCurrency": "INR",
        "availability": outOfStock 
          ? "https://schema.org/OutOfStock" 
          : "https://schema.org/InStock",
        "url": window.location.href,
        "seller": {
          "@type": "Organization",
          "name": "Aazhi"
        }
      },
      ...(product.sizes && {
        "size": product.sizes.map(s => s.name).join(', ')
      }),
      ...(product.colors && {
        "color": product.colors.map(c => c.name).join(', ')
      })
    };
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#f5efff] via-[#e8f0fe] to-[#faf5ff]">
        <AnnouncementBar />
        <Navbar />
        <main className="pt-8 pb-16">
          <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="mb-6 h-4 w-48 bg-purple-100/50 rounded animate-pulse"></div>
            <div className="grid md:grid-cols-2 gap-8 lg:gap-12 mb-16">
              {/* Image Skeleton */}
              <div className="relative overflow-hidden rounded-2xl bg-purple-100/40 animate-pulse shadow-lg" style={{ aspectRatio: "3/4" }}></div>
              {/* Content Skeleton */}
              <div className="space-y-4 animate-pulse">
                <div className="h-8 bg-purple-100/50 rounded-lg w-3/4"></div>
                <div className="h-6 bg-purple-100/40 rounded-full w-28"></div>
                <div className="h-8 bg-purple-100/50 rounded-lg w-36"></div>
                <div className="h-24 bg-purple-100/30 rounded-xl w-full"></div>
                <div className="h-12 bg-purple-100/50 rounded-full w-full mt-6"></div>
              </div>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (!product) {
    return (
      <>
        <Helmet>
          <title>Product Not Found | Buy Tiruppur Cotton Kids Wear | Aazhi</title>
          <meta name="description" content="The product you're looking for is not available at Aazhi. Browse our premium Tiruppur cotton kids wear collection." />
        </Helmet>
        <div className="min-h-screen bg-gradient-to-br from-[#f5efff] via-[#e8f0fe] to-[#faf5ff]">
          <AnnouncementBar />
          <Navbar />
          <div className="text-center py-20">
            <h2 className="text-2xl font-heading bg-gradient-to-r from-purple-600 to-blue-500 bg-clip-text text-transparent">
              Product not found
            </h2>
            <button 
              onClick={() => navigate('/')} 
              className="mt-4 text-purple-500 hover:text-purple-600 hover:underline transition-all"
            >
              Back to Home
            </button>
          </div>
          <Footer />
        </div>
      </>
    );
  }

  // ✅ Get the page title using your exact template
  const pageTitle = getPageTitle();
  const pageDescription = getPageDescription();
  const pageKeywords = getPageKeywords();
  const productSchema = getProductSchema();

  // Log title for debugging
  console.log('📝 Product Title:', pageTitle);
  console.log('📏 Title Length:', pageTitle.length);
  console.log('✅ Within 60 chars:', pageTitle.length <= 60);

  return (
    <>
      <Helmet>
        {/* ✅ YOUR EXACT TITLE TEMPLATE */}
        <title>{pageTitle}</title>
        <meta name="description" content={pageDescription} />
        <meta name="keywords" content={pageKeywords.join(', ')} />
        
        {/* Open Graph */}
        <meta property="og:title" content={pageTitle} />
        <meta property="og:description" content={pageDescription} />
        <meta property="og:image" content={product.image || DEFAULT_IMAGE} />
        <meta property="og:type" content="product" />
        <meta property="og:url" content={window.location.href} />
        <meta property="og:site_name" content="Aazhi Premium" />
        
        {/* Twitter Card */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={pageTitle} />
        <meta name="twitter:description" content={pageDescription} />
        <meta name="twitter:image" content={product.image || DEFAULT_IMAGE} />
        
        {/* Canonical URL */}
        <link rel="canonical" href={window.location.href} />
        
        {/* Structured Data */}
        {productSchema && (
          <script type="application/ld+json">
            {JSON.stringify(productSchema)}
          </script>
        )}
      </Helmet>

      <div className="min-h-screen bg-gradient-to-br from-[#f5efff] via-[#e8f0fe] to-[#faf5ff]">
        <AnnouncementBar />
        <Navbar />
        <main className="pt-8 pb-16">
          <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8">
            {/* Breadcrumbs with navigation */}
            <div className="mb-6 text-sm text-gray-500">
              <button onClick={() => navigate('/')} className="hover:text-purple-500 transition-colors">Home</button>
              <span className="mx-2">/</span>
              
              {product.category && (
                <button 
                  onClick={() => navigate(`/collections/${product.category.toLowerCase()}`)} 
                  className="hover:text-purple-500 transition-colors"
                >
                  {product.category}
                </button>
              )}
              
              {product.subcategory && (
                <>
                  <span className="mx-2">/</span>
                  <button 
                    onClick={() => navigate(`/collections/${product.subcategory.toLowerCase().replace(/ /g, '-')}`)} 
                    className="hover:text-purple-500 transition-colors"
                  >
                    {product.subcategory}
                  </button>
                </>
              )}
              
              <span className="mx-2">/</span>
              <span className="text-[#1e1b4b] font-medium">{product.name}</span>
            </div>

            {/* Product Grid */}
            <div className="grid md:grid-cols-2 gap-8 lg:gap-12 mb-16">
              {/* Product Images */}
              <div className="space-y-4">
                <div className="relative overflow-hidden rounded-2xl bg-purple-50/30 shadow-lg" style={{ aspectRatio: "3/4" }}>
                  <img 
                    src={selectedImage || DEFAULT_IMAGE} 
                    alt={product.name} 
                    className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                  />
                  
                  {product.badge && !outOfStock && (
                    <span className="absolute top-4 left-4 bg-gradient-to-r from-purple-500 to-blue-500 text-white text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full shadow-md">
                      {product.badge}
                    </span>
                  )}
                  
                  {outOfStock && (
                    <div className="absolute inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center">
                      <span className="text-white font-bold text-lg uppercase tracking-wider px-6 py-3 bg-red-600 rounded-full rotate-12 shadow-lg">
                        Out of Stock
                      </span>
                    </div>
                  )}
                  
                  {!outOfStock && (
                    <button
                      onClick={toggleWish}
                      className={`absolute top-4 right-4 w-10 h-10 flex items-center justify-center bg-white/90 backdrop-blur-sm rounded-full transition-all hover:scale-110 ${
                        wishlisted.includes(product.productId) ? "text-red-500" : "text-gray-400 hover:text-red-500"
                      }`}
                    >
                      <Heart size={18} fill={wishlisted.includes(product.productId) ? "currentColor" : "none"} />
                    </button>
                  )}
                  
                  {hasMultipleImages && !outOfStock && (
                    <>
                      <button
                        onClick={prevImage}
                        className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 bg-white/80 rounded-full flex items-center justify-center hover:bg-white transition-all shadow-md"
                      >
                        <ChevronLeft size={20} className="text-purple-600" />
                      </button>
                      <button
                        onClick={nextImage}
                        className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 bg-white/80 rounded-full flex items-center justify-center hover:bg-white transition-all shadow-md"
                      >
                        <ChevronRight size={20} className="text-purple-600" />
                      </button>
                    </>
                  )}
                </div>

                {hasMultipleImages && !outOfStock && (
                  <div className="flex gap-3 overflow-x-auto pb-2">
                    {currentImages.map((img, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleThumbnailClick(img, idx)}
                        className={`flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden border-2 transition-all ${
                          selectedImage === img ? 'border-purple-500 shadow-md' : 'border-transparent hover:border-purple-300'
                        }`}
                      >
                        <img 
                          src={img} 
                          alt={`${product.name} view ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Product Info */}
              <div>
                <h1 className="text-3xl md:text-4xl font-light font-heading mb-3 bg-gradient-to-r from-[#1e1b4b] to-[#5b21b6] bg-clip-text text-transparent">
                  {product.name}
                </h1>
                
                <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full ${stockStatus.badge} mb-4`}>
                  <span className={`text-sm font-medium ${stockStatus.color}`}>
                    {stockStatus.text}
                  </span>
                </div>
                
                <div className="flex items-center gap-3 mb-6">
                  <span className={`text-2xl font-bold ${outOfStock ? 'text-gray-400' : 'bg-gradient-to-r from-purple-600 to-blue-500 bg-clip-text text-transparent'}`}>
                    Rs. {product.price.toLocaleString()}
                  </span>
                  {product.originalPrice && (
                    <span className="text-lg text-gray-400 line-through">
                      Rs. {product.originalPrice.toLocaleString()}
                    </span>
                  )}
                </div>

                {isSleevelessShortsSet(product) && (
                  <div className="mb-6 p-3.5 bg-gradient-to-r from-purple-50 via-pink-50 to-amber-50 border border-purple-200 rounded-xl flex items-center gap-2.5 shadow-sm">
                    <Sparkles className="w-5 h-5 text-purple-600 flex-shrink-0 animate-pulse" />
                    <div className="text-xs sm:text-sm">
                      <span className="font-bold text-purple-900">✨ Combo Special:</span>{' '}
                      <span className="text-purple-800">Buy any <strong className="text-purple-900">5 Sleeveless Shorts Sets</strong> for only <strong className="text-purple-900">₹999</strong>! (Discount auto-applied in cart)</span>
                    </div>
                  </div>
                )}

                {/* Product Description */}
                <div className="mb-6">
                  {descriptionBullets.length === 1 ? (
                    <p className="text-gray-600 leading-relaxed">
                      {descriptionBullets[0]}
                    </p>
                  ) : (
                    <div className="space-y-2">
                      <h3 className="text-2xl font-semibold text-[#1e1b4b] mb-3">Product Features</h3>
                      <ul className="space-y-2">
                        {descriptionBullets.map((bullet, index) => (
                          <li key={index} className="flex items-start gap-2 text-gray-600">
                            <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-purple-100 text-purple-600 text-xs font-bold flex-shrink-0 mt-0.5">
                              ✓
                            </span>
                            <span className="leading-relaxed">{bullet}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                {/* Colors */}
                {hasColors && !outOfStock && (
                  <div className="mb-6">
                    <div className="flex justify-between items-center mb-3">
                      <h3 className="text-2xl font-semibold text-[#1e1b4b]">Select Color</h3>
                      {product.colors && product.colors.length > 6 && (
                        <p className="text-xs text-gray-500">
                          {product.colors.length} colors
                        </p>
                      )}
                    </div>
                    
                    <div className="relative">
                      <div className="overflow-x-auto overflow-y-visible pb-3" style={{ scrollbarWidth: 'thin' }}>
                        <div className="flex gap-3 min-w-max">
                          {product.colors?.map((color) => (
                            <button
                              key={color.name}
                              onClick={() => handleColorSelect(color)}
                              className="group flex flex-col items-center gap-1 transition-all flex-shrink-0"
                            >
                              <div
                                className={`w-14 h-14 rounded-full border-2 transition-all duration-200 relative ${
                                  selectedColor?.name === color.name
                                    ? 'border-purple-500 scale-110 shadow-lg'
                                    : 'border-gray-200 group-hover:border-purple-400 group-hover:scale-105'
                                }`}
                                style={{ 
                                  background: color.code.startsWith('linear') 
                                    ? color.code 
                                    : `radial-gradient(circle at 30% 30%, ${color.code}, ${color.code}CC)`
                                }}
                              >
                                {selectedColor?.name === color.name && (
                                  <Check size={18} className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-white drop-shadow-md" />
                                )}
                              </div>
                              <span className={`text-xs transition-all ${
                                selectedColor?.name === color.name 
                                  ? 'text-purple-600 font-medium' 
                                  : 'text-gray-500 group-hover:text-purple-500'
                              }`}>
                                {color.name}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                    
                    {selectedColor && (
                      <div className="mt-3 flex items-center gap-2">
                        <div 
                          className="w-5 h-5 rounded-full border border-gray-300" 
                          style={{ background: selectedColor.code }}
                        />
                        <p className="text-sm text-gray-500">
                          Selected: <span className="font-medium text-purple-600">{selectedColor.name}</span>
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* Sizes */}
                {hasSizes && !outOfStock && (
                  <div className="mb-6">
  <div className="flex justify-between items-center mb-3">
    <div className="flex items-center gap-3">
      <span className="text-2xl font-semibold text-[#1e1b4b] font-heading">
        Select Size <span className="text-red-500 text-base">*</span>
      </span>
      {sizeChartInfo && (
        <button 
          onClick={() => sizeChartRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
          className="text-xl font-semibold text-purple-700 pl-4"
        >
          Size Chart ›
        </button>
      )}
    </div>
  </div>

  {/* 👈 Red Warning Banner when no size is picked */}
  {sizeError && (
    <p className="text-sm font-medium text-red-600 mb-2 animate-bounce">
      ⚠️ {sizeError}
    </p>
  )}

  <div className={`flex flex-wrap gap-3 p-2 rounded-2xl transition-all ${sizeError ? 'ring-2 ring-red-400 bg-red-50/40' : ''}`}>
    {sortSizes(product.sizes)?.filter((sizeObj: Size) => sizeObj.stock > 0).map((sizeObj: Size) => (
      <button
        key={sizeObj.name}
        onClick={() => {
          setSelectedSize(sizeObj);
          setSizeError(''); // Clears error when size is selected
          setQuantity(1);
        }}
        className={`px-5 py-2.5 border rounded-full text-sm font-medium transition-all relative ${
          selectedSize?.name === sizeObj.name
            ? "border-purple-500 bg-gradient-to-r from-purple-500 to-blue-500 text-white shadow-md scale-105"
            : "border-purple-200 hover:border-purple-400 text-[#1e1b4b] hover:bg-purple-50 bg-white"
        }`}
      >
        {sizeObj.name}
      </button>
    ))}
  </div>
</div>
                )}

                {/* Quantity */}
                {!outOfStock && (
                  <div className="mb-8">
                    <h3 className="text-2xl font-semibold text-[#1e1b4b] mb-3">Quantity</h3>
                    <div className="flex items-center gap-4">
                      <div className="flex items-center border border-purple-200 rounded-full bg-white/50">
                        <button
                          onClick={() => handleQuantityChange('decrease')}
                          className="w-10 h-10 flex items-center justify-center rounded-l-full hover:bg-purple-100 transition-colors text-purple-600"
                        >
                          <Minus size={16} />
                        </button>
                        <span className="w-12 text-center font-medium text-[#1e1b4b]">{quantity}</span>
                        <button
                          onClick={() => handleQuantityChange('increase')}
                          className="w-10 h-10 flex items-center justify-center rounded-r-full hover:bg-purple-100 transition-colors text-purple-600"
                        >
                          <Plus size={16} />
                        </button>
                      </div>

                      {/*
                      <span className="text-sm text-gray-500">
                        {quantity} item{quantity > 1 ? 's' : ''}
                         If selectedSize is defined, show stock left 
                      </span>
                      {selectedSize && selectedSize.stock <= 3 && selectedSize.stock > 0 && (
                        <span className="text-xs text-orange-600 animate-pulse">
                          Only {selectedSize.stock} left in this size!
                        </span>

                        
                      )}

                      */}

                    </div>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex flex-col sm:flex-row gap-4">
                  {outOfStock ? (
                    <button
                      disabled
                      className="flex-1 py-3 px-6 font-bold uppercase tracking-wider text-sm rounded-full bg-gray-300 text-gray-500 cursor-not-allowed"
                    >
                      Out of Stock
                    </button>
                  ) : (
                    <>
                      <button
                        onClick={handleAddToCart}
                        className={`flex-1 py-3 px-6 font-bold uppercase tracking-wider text-sm rounded-full transition-all duration-300 ${
                          added
                            ? "bg-green-500 text-white shadow-md"
                            : "bg-gradient-to-r from-purple-500 via-purple-400 to-blue-400 text-white hover:scale-105 hover:-translate-y-0.5 hover:shadow-purple-300/30"
                        }`}
                      >
                        {added ? "Added! ✓" : "Add to Cart"}
                      </button>
                      <button
                        onClick={handleBuyNow}
                        className="flex-1 py-3 px-6 font-bold uppercase tracking-wider text-sm rounded-full border-2 border-purple-400 text-purple-600 hover:bg-gradient-to-r hover:from-purple-500 hover:to-blue-400 hover:text-white hover:border-transparent transition-all duration-300"
                      > 
                        Buy It Now
                      </button>
                    </>
                  )}
                </div>

                {/* Inline Size Chart */}
                {sizeChartInfo && (
                  <div 
                    ref={sizeChartRef} 
                    className="mt-6 flex justify-center w-full"
                  >
                    <img 
                      src={sizeChartInfo.src} 
                      alt={sizeChartInfo.alt} 
                      className="w-full max-w-[450px] h-auto object-contain rounded-2xl shadow-sm border border-purple-100"
                      onError={(e) => {
                        e.currentTarget.src = 'https://images.unsplash.com/photo-1544816155-12df9643f363?w=600&h=800&fit=crop';
                      }}
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Product Details & Why Choose */}
            <div className="border-t border-purple-100 pt-12 mb-12">
              <div className="grid md:grid-cols-2 gap-12">
                <div>
                  <h2 className="text-xl font-heading font-semibold mb-4 text-[#1e1b4b]">Product Details</h2>
                  <div className="space-y-3 text-gray-600">
                    <p><strong className="text-[#1e1b4b]">Material:</strong> {product.material || '100% Organic Cotton Muslin'}</p>
                    <p><strong className="text-[#1e1b4b]">Care Instructions:</strong> {product.care || 'Machine wash cold, tumble dry low'}</p>
                    {hasSizes && (
                      <p>
                        <strong className="text-[#1e1b4b]">Available Sizes:</strong>{' '}
                        {product.sizes?.map(s => `${s.name} (${s.stock} left)`).join(', ')}
                      </p>
                    )}
                    {hasColors && (
                      <p><strong className="text-[#1e1b4b]">Available Colors:</strong> {product.colors?.map(c => c.name).join(', ')}</p>
                    )}
                  </div>
                </div>
                <div>
                  <h2 className="text-xl font-heading font-semibold mb-4 text-[#1e1b4b]">Why Choose Aazhi?</h2>
                  <ul className="space-y-2 text-gray-600">
                    <li className="flex items-center gap-2">✓ Purest softness - 100% organic cotton, gentle on skin</li>
                    <li className="flex items-center gap-2">✓ Safety-first - label-free, saliva-tested for peace of mind</li>
                    <li className="flex items-center gap-2">✓ Naturally breathable - keeps your baby cool and comfy all day</li>
                    <li className="flex items-center gap-2">✓ Adorable designs - stylish and snuggly</li>
                    <li className="flex items-center gap-2">✓ Eco-friendly choice - good for babies and our planet</li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Related Products */}
            {relatedProducts.length > 0 && (
              <div>
                <h2 className="text-2xl font-heading font-light mb-6 bg-gradient-to-r from-[#1e1b4b] to-[#5b21b6] bg-clip-text text-transparent">
                  You May Also Like
                </h2>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
                  {relatedProducts.map((related) => {
                    const relatedOutOfStock = related.sizes && related.sizes.length > 0
                      ? related.sizes.every(s => (s.stock || 0) === 0)
                      : related.inStock === false;
                    return (
                      <div
                        key={related.productId}
                        onClick={() => navigate(getProductUrlForNav(related))}
                        className="group cursor-pointer transition-all duration-300 hover:-translate-y-1"
                      >
                        <div className="relative overflow-hidden rounded-xl bg-purple-50/30 shadow-md" style={{ aspectRatio: "3/4" }}>
                          <img
                            src={related.image || DEFAULT_IMAGE}
                            alt={related.name}
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                          {relatedOutOfStock && (
                            <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                              <span className="text-white text-xs font-bold px-2 py-1 bg-red-600 rounded-full">
                                Out of Stock
                              </span>
                            </div>
                          )}
                        </div>
                        <div className="mt-3">
                          <h3 className="text-sm font-medium text-[#1e1b4b] group-hover:text-purple-600 transition-colors">
                            {related.name}
                          </h3>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-sm font-bold bg-gradient-to-r from-purple-600 to-blue-500 bg-clip-text text-transparent">
                              Rs. {related.price.toLocaleString()}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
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

export default ProductDetailsBySlug;