/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useState, useMemo, useEffect } from 'react';
import {
  GripVertical,
  ArrowUp,
  ArrowDown,
  ChevronsUp,
  ChevronsDown,
  Save,
  RotateCcw,
  Loader2,
  CheckCircle2,
} from 'lucide-react';
import { toast } from 'sonner';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

interface ProductReorderManagerProps {
  products: any[];
  onSaved: () => void;
}

const matchesCategory = (product: any, selectedCat: string): boolean => {
  if (selectedCat === 'all') return true;
  const target = selectedCat.trim().toLowerCase();
  const primary = (product.category || '').trim().toLowerCase();
  const extras = Array.isArray(product.categories)
    ? product.categories.map((c: string) => (c || '').trim().toLowerCase())
    : [];
  return primary === target || extras.includes(target);
};

const matchesSubcategory = (product: any, selectedSub: string): boolean => {
  if (selectedSub === 'all') return true;
  const target = selectedSub.trim().toLowerCase();
  const primary = (product.subcategory || '').trim().toLowerCase();
  const extras = Array.isArray(product.subcategories)
    ? product.subcategories.map((s: string) => (s || '').trim().toLowerCase())
    : [];
  return primary === target || extras.includes(target);
};

const sortProductsLikeStorefront = (list: any[]) => {
  return [...list].sort((a, b) => {
    const orderA = typeof a.sortOrder === 'number' ? a.sortOrder : 0;
    const orderB = typeof b.sortOrder === 'number' ? b.sortOrder : 0;
    if (orderA !== orderB) return orderA - orderB;
    return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
  });
};

const ProductReorderManager: React.FC<ProductReorderManagerProps> = ({ products, onSaved }) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedSubcategory, setSelectedSubcategory] = useState<string>('all');
  const [orderedList, setOrderedList] = useState<any[]>([]);
  const [hasChanges, setHasChanges] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const activeProducts = useMemo(
    () => products.filter((p) => !p.isDeleted && p.inStock !== false),
    [products]
  );

  // Subcategories available for the currently selected category
  const availableSubcategories = useMemo(() => {
    const seen = new Map<string, string>();
    activeProducts
      .filter((p) => matchesCategory(p, selectedCategory))
      .forEach((p) => {
        const list = [
          p.subcategory,
          ...(Array.isArray(p.subcategories) ? p.subcategories : []),
        ].filter(Boolean);
        list.forEach((sub: string) => {
          const trimmed = sub.trim();
          const key = trimmed.toLowerCase();
          if (trimmed && !seen.has(key)) {
            seen.set(key, trimmed);
          }
        });
      });
    return Array.from(seen.values()).sort((a, b) => a.localeCompare(b));
  }, [activeProducts, selectedCategory]);

  // Reset ordered list when category, subcategory, or source products change
  useEffect(() => {
    const filtered = activeProducts.filter(
      (p) => matchesCategory(p, selectedCategory) && matchesSubcategory(p, selectedSubcategory)
    );
    setOrderedList(sortProductsLikeStorefront(filtered));
    setHasChanges(false);
  }, [activeProducts, selectedCategory, selectedSubcategory]);

  const moveItem = (from: number, to: number) => {
    if (to < 0 || to >= orderedList.length || from === to) return;
    const next = [...orderedList];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    setOrderedList(next);
    setHasChanges(true);
  };

  const handleDragStart = (index: number) => {
    setDragIndex(index);
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (dragOverIndex !== index) {
      setDragOverIndex(index);
    }
  };

  const handleDrop = (e: React.DragEvent, dropIndex: number) => {
    e.preventDefault();
    if (dragIndex !== null && dragIndex !== dropIndex) {
      moveItem(dragIndex, dropIndex);
    }
    setDragIndex(null);
    setDragOverIndex(null);
  };

  const handleDragEnd = () => {
    setDragIndex(null);
    setDragOverIndex(null);
  };

  const handleReset = () => {
    const filtered = activeProducts.filter(
      (p) => matchesCategory(p, selectedCategory) && matchesSubcategory(p, selectedSubcategory)
    );
    setOrderedList(sortProductsLikeStorefront(filtered));
    setHasChanges(false);
  };

  const handleSaveOrder = async () => {
    if (orderedList.length === 0) return;
    setSaving(true);
    try {
      const token = localStorage.getItem('admin_token');
      const res = await fetch(`${API_URL}/admin/products/reorder`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          orderedIds: orderedList.map((p) => p._id),
        }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success(`Saved display order for ${data.updated} products!`);
        setHasChanges(false);
        onSaved();
      } else {
        toast.error(data.message || 'Failed to save order');
      }
    } catch (error: any) {
      console.error('Save order error:', error);
      toast.error('Error saving product order');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Reorder Products</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Pick a category or subcategory, drag products into order (or use the Top / Bottom buttons), then click <strong>Save Order</strong>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {hasChanges && (
            <button
              onClick={handleReset}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
            >
              <RotateCcw size={14} /> Reset
            </button>
          )}
          <button
            onClick={handleSaveOrder}
            disabled={!hasChanges || saving || orderedList.length === 0}
            className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg transition-colors ${
              hasChanges && !saving
                ? 'bg-primary text-white hover:bg-primary/90 shadow-sm'
                : 'bg-gray-200 text-gray-400 cursor-not-allowed'
            }`}
          >
            {saving ? (
              <>
                <Loader2 size={16} className="animate-spin" /> Saving...
              </>
            ) : hasChanges ? (
              <>
                <Save size={16} /> Save Order
              </>
            ) : (
              <>
                <CheckCircle2 size={16} /> Order Saved
              </>
            )}
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1">Category</label>
          <select
            value={selectedCategory}
            onChange={(e) => {
              setSelectedCategory(e.target.value);
              setSelectedSubcategory('all');
            }}
            className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
          >
            <option value="all">All Categories</option>
            <option value="Boys">Boys</option>
            <option value="Girls">Girls</option>
            <option value="Unisex">Unisex</option>
            <option value="newborn">Newborn</option>
            <option value="women">Womens</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1">Subcategory</label>
          <select
            value={selectedSubcategory}
            onChange={(e) => setSelectedSubcategory(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
          >
            <option value="all">All Subcategories</option>
            {availableSubcategories.map((sub) => (
              <option key={sub} value={sub}>
                {sub}
              </option>
            ))}
          </select>
        </div>

        <div className="text-xs text-gray-500 font-medium sm:text-right pb-2">
          Showing <strong className="text-gray-800">{orderedList.length}</strong> in-stock products
        </div>
      </div>

      {/* Draggable Product List */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        {orderedList.length === 0 ? (
          <div className="py-12 text-center text-gray-400 text-sm">
            No in-stock products found in this category / subcategory.
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {orderedList.map((product, index) => {
              const isDragging = dragIndex === index;
              const isOver = dragOverIndex === index && dragIndex !== index;

              return (
                <div
                  key={product._id}
                  draggable
                  onDragStart={() => handleDragStart(index)}
                  onDragOver={(e) => handleDragOver(e, index)}
                  onDrop={(e) => handleDrop(e, index)}
                  onDragEnd={handleDragEnd}
                  className={`flex items-center gap-3 px-4 py-3 transition-all select-none cursor-grab active:cursor-grabbing ${
                    isDragging
                      ? 'opacity-40 bg-purple-50'
                      : isOver
                        ? 'bg-purple-50 border-t-2 border-t-purple-500'
                        : 'hover:bg-gray-50'
                  }`}
                >
                  {/* Drag Handle */}
                  <div className="text-gray-400 hover:text-gray-600 shrink-0" title="Drag to reorder">
                    <GripVertical size={18} />
                  </div>

                  {/* Position Number */}
                  <div className="w-8 text-center text-xs font-bold text-gray-500 shrink-0">
                    #{index + 1}
                  </div>

                  {/* Product Image */}
                  <img
                    src={product.image}
                    alt={product.name}
                    className="w-11 h-11 rounded-lg object-cover border border-gray-200 shrink-0"
                  />

                  {/* Product Info */}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-900 truncate">{product.name}</p>
                    <p className="text-xs text-gray-500 truncate capitalize">
                      {product.category}
                      {product.subcategory ? ` • ${product.subcategory}` : ''}
                      {` • ₹${Number(product.price || 0).toLocaleString()}`}
                    </p>
                  </div>

                  {/* Quick Move Controls */}
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => moveItem(index, 0)}
                      disabled={index === 0}
                      className="p-1.5 rounded border border-gray-200 text-gray-600 hover:bg-purple-50 hover:text-purple-700 disabled:opacity-30 disabled:cursor-not-allowed"
                      title="Move to Top (#1)"
                    >
                      <ChevronsUp size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveItem(index, index - 1)}
                      disabled={index === 0}
                      className="p-1.5 rounded border border-gray-200 text-gray-600 hover:bg-purple-50 hover:text-purple-700 disabled:opacity-30 disabled:cursor-not-allowed"
                      title="Move Up"
                    >
                      <ArrowUp size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveItem(index, index + 1)}
                      disabled={index === orderedList.length - 1}
                      className="p-1.5 rounded border border-gray-200 text-gray-600 hover:bg-purple-50 hover:text-purple-700 disabled:opacity-30 disabled:cursor-not-allowed"
                      title="Move Down"
                    >
                      <ArrowDown size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveItem(index, orderedList.length - 1)}
                      disabled={index === orderedList.length - 1}
                      className="p-1.5 rounded border border-gray-200 text-gray-600 hover:bg-purple-50 hover:text-purple-700 disabled:opacity-30 disabled:cursor-not-allowed"
                      title="Move to Bottom (Last)"
                    >
                      <ChevronsDown size={15} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default ProductReorderManager;
