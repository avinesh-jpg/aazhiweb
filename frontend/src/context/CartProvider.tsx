import React, { useState, useEffect, useCallback, useRef } from 'react';
import { CartContext } from './CartContext';
import { CartItem, CartContextType } from './types';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const getSessionId = () => {
  let sessionId = localStorage.getItem('tiinyberry_session_id');
  if (!sessionId) {
    sessionId = crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2);
    localStorage.setItem('tiinyberry_session_id', sessionId);
  }
  return sessionId;
};

const getToken = () => {
  return localStorage.getItem('tiinyberry_token');
};

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(false);
  const inFlightAddsRef = useRef<Set<string>>(new Set());
  const sessionId = getSessionId();

  const getHeaders = useCallback(() => {
    const token = getToken();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const headers: any = {
      'Content-Type': 'application/json'
    };
    
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    } else {
      headers['x-session-id'] = sessionId;
    }
    
    return headers;
  }, [sessionId]);

  const fetchCart = useCallback(async () => {
    try {
      const response = await fetch(`${API_URL}/cart`, {
        headers: getHeaders()
      });
      
      if (response.ok) {
        const data = await response.json();
        console.log('Fetch cart response:', data);
        const items = Array.isArray(data) ? data : (data.items || []);
        
        // Log each item's details including color and size
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        items.forEach((item: any, index: number) => {
          console.log(`Cart item ${index + 1}:`, {
            name: item.name,
            productId: item.productId,
            size: item.size,
            color: item.color,
            quantity: item.quantity
          });
        });
        
        setCartItems(items);
        
        if (data.sessionId) {
          localStorage.setItem('tiinyberry_session_id', data.sessionId);
        }
      } else {
        console.error('Failed to fetch cart:', response.status);
      }
    } catch (error) {
      console.error('Failed to fetch cart:', error);
    }
  }, [getHeaders]);

  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  const addToCart = async (productId: number, quantity: number = 1, size: string = '', color: string = '', colorImage: string = '') => {
    const normSize = (size || '').trim();
    const normColor = (color || '').trim();
    const lockKey = `${Number(productId)}_${normSize}_${normColor}`;

    if (inFlightAddsRef.current.has(lockKey)) {
      console.log('Duplicate rapid addToCart ignored for:', lockKey);
      return true;
    }

    inFlightAddsRef.current.add(lockKey);
    try {
      console.log('Adding to cart:', { productId, quantity, size: normSize, color: normColor, colorImage });
      
      const response = await fetch(`${API_URL}/cart/add`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ 
          productId: Number(productId), 
          quantity: Number(quantity), 
          size: normSize, 
          color: normColor,
          colorImage: colorImage || ''
        })
      });
      
      const data = await response.json();
      console.log('Add to cart response:', data);
      
      if (response.ok) {
        // Direct state update from server response - eliminates the slow second network request!
        if (data && Array.isArray(data.items)) {
          setCartItems(data.items);
        } else {
          fetchCart(); // Fallback background sync
        }
        return true;
      } else {
        console.error('Add to cart error:', data);
        return false;
      }
    } catch (error) {
      console.error('Failed to add to cart:', error);
      return false;
    } finally {
      inFlightAddsRef.current.delete(lockKey);
    }
  };

  // Optimistic updateQuantity - instant UI response with background server sync
  const updateQuantity = async (productId: number, quantity: number, size?: string) => {
    // 1. Instantly update UI in 0ms
    setCartItems(prev => prev.map(item => {
      if (item.productId === productId && (size ? item.size === size : true)) {
        return { ...item, quantity };
      }
      return item;
    }));

    // 2. Silently sync with server in background
    try {
      const response = await fetch(`${API_URL}/cart/update/${productId}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify({ quantity, size })
      });
      
      if (response.ok) {
        return true;
      } else {
        await fetchCart(); // Revert on failure
        return false;
      }
    } catch (error) {
      console.error('Failed to update quantity:', error);
      await fetchCart();
      return false;
    }
  };

  // Optimistic removeFromCart - instant UI response with background server sync
  const removeFromCart = async (productId: number, size?: string) => {
    // 1. Instantly remove item from UI in 0ms
    setCartItems(prev => prev.filter(item => {
      if (item.productId === productId) {
        return size ? item.size !== size : false;
      }
      return true;
    }));

    // 2. Silently sync with server in background
    try {
      let url = `${API_URL}/cart/remove/${productId}`;
      if (size) {
        url += `?size=${encodeURIComponent(size)}`;
      }
      
      const response = await fetch(url, {
        method: 'DELETE',
        headers: getHeaders()
      });
      
      if (response.ok) {
        return true;
      } else {
        await fetchCart();
        return false;
      }
    } catch (error) {
      console.error('Failed to remove from cart:', error);
      await fetchCart();
      return false;
    }
  };

  const clearCart = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/cart/clear`, {
        method: 'DELETE',
        headers: getHeaders()
      });
      
      if (response.ok) {
        setCartItems([]);
        return true;
      }
      return false;
    } catch (error) {
      console.error('Failed to clear cart:', error);
      return false;
    } finally {
      setLoading(false);
    }
  };

  const mergeGuestCart = useCallback(async () => {
    const token = getToken();
    if (!token) return;
    
    const guestSessionId = localStorage.getItem('tiinyberry_session_id');
    if (!guestSessionId) return;
    
    try {
      const response = await fetch(`${API_URL}/cart/merge`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ sessionId: guestSessionId })
      });
      
      if (response.ok) {
        localStorage.removeItem('tiinyberry_session_id');
        await fetchCart();
        console.log('Guest cart merged successfully');
      }
    } catch (error) {
      console.error('Failed to merge cart:', error);
    }
  }, [fetchCart]);

  const cartCount = cartItems.reduce((total, item) => total + item.quantity, 0);
  
  console.log('Cart count:', cartCount);
  console.log('Cart items:', cartItems);

  const value: CartContextType = {
    cartItems,
    cartCount,
    addToCart,
    updateQuantity,
    removeFromCart,
    clearCart,
    mergeGuestCart,
    fetchCart,
    loading
  };

  return (
    <CartContext.Provider value={value}>
      {children}
    </CartContext.Provider>
  );
};