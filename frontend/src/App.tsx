import { BrowserRouter as Router, Routes, Route, useLocation } from "react-router-dom";
import { lazy, Suspense, useEffect } from "react";
import { CartProvider } from "@/context/CartProvider";
import { HelmetProvider } from 'react-helmet-async';
import ReactGA from "react-ga4";
import ChristmasDecorations from "@/components/ChristmasDecorations";

// 🚀 LAZY LOAD - Pages load only when needed
const Index = lazy(() => import("@/pages/Index"));
const CategoryPage = lazy(() => import("@/pages/CategoryPage"));
const ProductDetails = lazy(() => import("@/pages/ProductDetails"));
const ProductDetailsBySlug = lazy(() => import("@/pages/ProductDetailsBySlug"));
const Cart = lazy(() => import("@/pages/Cart"));
const Checkout = lazy(() => import("@/pages/Checkout"));
const Orders = lazy(() => import("@/pages/Orders"));
const Profile = lazy(() => import("@/pages/Profile"));
const AdminLogin = lazy(() => import("@/pages/AdminLogin"));
const AdminDashboard = lazy(() => import("@/pages/AdminDashboard"));
const NotFound = lazy(() => import("@/pages/NotFound"));
const SearchResults = lazy(() => import("@/pages/SearchResults"));
const ComboDetails = lazy(() => import("@/pages/ComboDetails"));
const CombosPage = lazy(() => import("@/pages/Combospage"));
const About = lazy(() => import("./pages/About"));
const ShippingPolicy = lazy(() => import("./pages/ShippingPolicy"));
const ReturnPolicy = lazy(() => import("./pages/ReturnPolicy"));
const Contact = lazy(() => import("./pages/ContactUs"));
const BlogList = lazy(() => import("./pages/BlogList"));
const BlogPost = lazy(() => import("./pages/BlogPost"));

// 🌀 Loading spinner while page loads
function LoadingSpinner() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-white">
      <div className="inline-block rounded-full h-12 w-12 border-4 border-purple-100 border-t-purple-600 animate-spin"></div>
    </div>
  );
}

// 📊 Route pageview tracker for Google Analytics
function AnalyticsTracker() {
  const location = useLocation();

  useEffect(() => {
    ReactGA.send({ hitType: "pageview", page: location.pathname + location.search });
  }, [location]);

  return null;
}

// 🔝 Reset scroll to top on every route change
function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}

function App() {
  return (
    <HelmetProvider>
      <CartProvider>
        <Router>
          <ScrollToTop />
          <AnalyticsTracker />
          <ChristmasDecorations />
          <Suspense fallback={<LoadingSpinner />}>
            <Routes>
              {/* Static Pages */}
              <Route path="/" element={<Index />} />
              <Route path="/cart" element={<Cart />} />
              <Route path="/checkout" element={<Checkout />} />
              <Route path="/orders" element={<Orders />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/admin/login" element={<AdminLogin />} />
              <Route path="/admin/dashboard" element={<AdminDashboard />} />
              <Route path="/search" element={<SearchResults />} />
              <Route path="/about" element={<About />} />
              
              {/* Standard Policy & Contact Pages */}
              <Route path="/shipping-policy" element={<ShippingPolicy />} />
              <Route path="/return-policy" element={<ReturnPolicy />} />
              <Route path="/contact-us" element={<Contact />} />
              
              {/* Standard Blog Routes */}
              <Route path="/blogs" element={<BlogList />} />
              <Route path="/blogs/:slug" element={<BlogPost />} />
              
              {/* Standard Combo Routes */}
              <Route path="/combos" element={<CombosPage />} />
              <Route path="/combos/:id" element={<ComboDetails />} />

              {/* Standard Storefront Routing (Shopify Style) */}
              <Route path="/collections/:name" element={<CategoryPage />} />
              <Route path="/collections/:collectionName/products/:slug" element={<ProductDetailsBySlug />} />
              <Route path="/products/:slug" element={<ProductDetailsBySlug />} />

              {/* Legacy Routes (Keep for backward compatibility) */}
              <Route path="/ShippingPolicy" element={<ShippingPolicy />} />
              <Route path="/help/return-policy" element={<ReturnPolicy />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="/blog" element={<BlogList />} />
              <Route path="/blog/:slug" element={<BlogPost />} />
              <Route path="/combo/:id" element={<ComboDetails />} />
              <Route path="/shop/combos" element={<CombosPage />} />
              <Route path="/product/:id" element={<ProductDetails />} />
              <Route path="/category/:type/:value" element={<CategoryPage />} />
              <Route path="/:category/:subcategory/:slug" element={<ProductDetailsBySlug />} />
              <Route path="/:slug" element={<ProductDetailsBySlug />} />

              {/* 404 Fallback */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </Router>
      </CartProvider>
    </HelmetProvider>
  );
}

export default App;