import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles, ShoppingBag } from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

interface CartItemInput {
  productId: string | number;
  size?: string;
}

interface RecommendedProduct {
  productId: string;
  name: string;
  slug?: string;
  category: string;
  subcategory: string;
  material?: string;
  price: number;
  originalPrice?: number;
  image: string;
  sizes: string[];
  score: number;
  reason: string;
}

interface CartRecommendationsProps {
  cartItems: CartItemInput[];
}

const CartRecommendations: React.FC<CartRecommendationsProps> = ({ cartItems }) => {
  const navigate = useNavigate();
  const [recommendations, setRecommendations] = useState<RecommendedProduct[]>([]);
  const [loading, setLoading] = useState(false);

  const cartSignature = cartItems.map((i) => `${i.productId}:${i.size || ''}`).join('|');

  useEffect(() => {
    let active = true;

    const fetchRecommendations = async () => {
      setLoading(true);
      try {
        const res = await fetch(`${API_URL}/recommendations`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            cart: cartItems.map((i) => ({ productId: i.productId, size: i.size || '' })),
            k: 8
          })
        });
        if (!res.ok) return;
        const data = await res.json();
        if (active && Array.isArray(data.recommendations)) {
          setRecommendations(data.recommendations);
        }
      } catch (err) {
        console.error('Error fetching recommendations:', err);
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchRecommendations();
    return () => {
      active = false;
    };
  }, [cartSignature]);

  if (!loading && recommendations.length === 0) return null;

  return (
    <section className="mt-12 pt-8 border-t border-purple-200/70">
      <div className="flex items-center gap-2 mb-6">
        <Sparkles className="w-5 h-5 text-purple-600" />
        <h2 className="text-xl md:text-2xl font-bold bg-gradient-to-r from-purple-700 to-indigo-600 bg-clip-text text-transparent">
          {cartItems.length > 0 ? 'Recommended to Complete Your Look' : 'Recommended For You'}
        </h2>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="rounded-2xl bg-white/50 border border-purple-100 p-3 animate-pulse h-64" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {recommendations.map((prod) => {
            const productPath = prod.slug ? `/products/${prod.slug}` : `/product/${prod.productId}`;
            return (
              <div
                key={prod.productId}
                onClick={() => navigate(productPath)}
                className="group cursor-pointer rounded-2xl bg-white/80 backdrop-blur-sm border border-purple-100 shadow-sm hover:shadow-lg hover:border-purple-300 transition-all duration-300 overflow-hidden flex flex-col"
              >
                <div className="relative aspect-square overflow-hidden bg-purple-50/50">
                  {prod.image ? (
                    <img
                      src={prod.image}
                      alt={prod.name}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-purple-300">
                      <ShoppingBag size={32} />
                    </div>
                  )}
                  <span className="absolute top-2 left-2 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white/90 text-purple-700 border border-purple-200 shadow-sm">
                    {prod.reason}
                  </span>
                </div>

                <div className="p-3 flex flex-col flex-1 justify-between">
                  <div>
                    <p className="text-[11px] font-medium text-purple-500 uppercase tracking-wide truncate">
                      {prod.subcategory || prod.category}
                    </p>
                    <h3 className="text-sm font-semibold text-[#1e1b4b] line-clamp-2 mt-0.5 group-hover:text-purple-700 transition-colors">
                      {prod.name}
                    </h3>
                    {prod.material && (
                      <p className="text-[11px] text-gray-500 mt-1 truncate">{prod.material}</p>
                    )}
                  </div>

                  <div className="mt-3 flex items-center justify-between">
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-sm font-bold text-purple-700">
                        Rs. {Number(prod.price).toLocaleString()}
                      </span>
                      {prod.originalPrice && prod.originalPrice > prod.price && (
                        <span className="text-xs text-gray-400 line-through">
                          Rs. {Number(prod.originalPrice).toLocaleString()}
                        </span>
                      )}
                    </div>
                    <span className="text-xs font-semibold text-purple-600 group-hover:underline">
                      View →
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};

export default CartRecommendations;
