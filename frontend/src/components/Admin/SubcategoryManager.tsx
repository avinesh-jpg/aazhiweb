import { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, X, Check, Sparkles } from 'lucide-react';

interface Subcategory {
  _id: string;
  name: string;
  category: string;
  path: string;
  order: number;
  isActive: boolean;
  isNewBadge?: boolean; // 👈THIS is a new sale badgein nav bar view  
  isPremiumBadge?: boolean;
}

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const categories = [
  { value: 'newborn', label: 'New Born' },
  { value: 'Girls', label: 'Girls' },
  { value: 'Boys', label: 'Boys' },
  { value: 'Unisex', label: 'Unisex' },
  //{ value: 'bedding', label: 'Bedding' },
  { value: 'women', label: 'Womens' }
];

const SubcategoryManager = () => {
  const [subcategories, setSubcategories] = useState<Subcategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState<Subcategory | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    category: 'newborn',
    path: '',
    order: 0,
    isActive: true,
    isNewBadge: false, // 👈 ADD THIS
    isPremiumBadge: false
  });

  useEffect(() => {
    fetchSubcategories();
  }, []);

  const fetchSubcategories = async () => {
    const token = localStorage.getItem('admin_token');
    try {
      const response = await fetch(`${API_URL}/subcategories`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (data.success) {
        setSubcategories(data.subcategories);
      }
    } catch (error) {
      console.error('Fetch error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('admin_token');
    const url = editingItem 
      ? `${API_URL}/subcategories/${editingItem._id}`
      : `${API_URL}/subcategories`;
    const method = editingItem ? 'PUT' : 'POST';

    try {
      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });
      
      if (response.ok) {
        fetchSubcategories();
        setShowModal(false);
        resetForm();
      }
    } catch (error) {
      console.error('Save error:', error);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this subcategory?')) {
      const token = localStorage.getItem('admin_token');
      try {
        await fetch(`${API_URL}/subcategories/${id}`, {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${token}` }
        });
        fetchSubcategories();
      } catch (error) {
        console.error('Delete error:', error);
      }
    }
  };

  const handleEdit = (item: Subcategory) => {
    setEditingItem(item);
    setFormData({
      name: item.name,
      category: item.category,
      path: item.path,
      order: item.order,
      isActive: item.isActive,
      isNewBadge: item.isNewBadge || false, // 👈 ADD THIS
      isPremiumBadge: item.isPremiumBadge || false
    });
    setShowModal(true);
  };

  const resetForm = () => {
    setEditingItem(null);
    setFormData({
      name: '',
      category: 'newborn',
      path: '',
      order: 0,
      isActive: true,
      isNewBadge: false, // 👈 ADD THIS
    isPremiumBadge: false
    });
  };

  // Group subcategories by lowercase category key for reliable case-insensitive grouping
  const groupedSubcategories = subcategories.reduce((acc, item) => {
    const key = (item.category || '').toLowerCase();
    if (!acc[key]) {
      acc[key] = [];
    }
    acc[key].push(item);
    return acc;
  }, {} as Record<string, Subcategory[]>);

  if (loading) {
    return <div className="text-center py-8">Loading...</div>;
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold">Subcategories Management</h2>
        <button
          onClick={() => {
            resetForm();
            setShowModal(true);
          }}
          className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 flex items-center gap-2"
        >
          <Plus size={18} />
          Add Subcategory
        </button>
      </div>

      {/* Display subcategories by category */}
      <div className="space-y-6">
        {categories.map(cat => {
          const list = (groupedSubcategories[cat.value.toLowerCase()] || [])
            .sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0));
          return (
            <div key={cat.value} className="bg-white rounded-xl shadow-sm overflow-hidden">
              <div className="px-6 py-3 bg-gray-50 border-b">
                <h3 className="font-semibold text-lg">{cat.label}</h3>
                <p className="text-sm text-muted-foreground">
                  {list.length} subcategories
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Name</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Path</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Order</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Status</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {list.map((item) => (
                    <tr key={item._id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 text-sm font-medium">
                        <div className="flex items-center gap-3">
                          <span>{item.name}</span>
                          {item.isNewBadge && (
                            <span className="crackle-badge flex-shrink-0 ml-2 px-2 py-0.5 text-[9px] font-extrabold text-white rounded-full uppercase shadow-xs">
                              <span className="crackle-shimmer-sweep" />
                              <Sparkles className="w-2.5 h-2.5 text-yellow-300 mr-1 crackle-icon relative z-10" />
                              <span className="relative z-10">NEW</span>
                            </span>
                          )}
                          {item.isPremiumBadge && (
                            <span className="inline-flex items-center flex-shrink-0 ml-2 px-2 py-0.5 text-[9px] font-extrabold text-amber-950 bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-400 border border-amber-400/70 rounded-full uppercase shadow-xs">
                              <Sparkles className="w-2.5 h-2.5 text-amber-700 mr-1" />
                              <span>PREMIUM</span>
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm font-mono text-xs">{item.path}</td>
                      <td className="px-6 py-4 text-sm">{item.order}</td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${item.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                          {item.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex gap-2">
                          <button onClick={() => handleEdit(item)} className="text-blue-600 hover:text-blue-800">
                            <Edit size={18} />
                          </button>
                          <button onClick={() => handleDelete(item._id)} className="text-red-600 hover:text-red-800">
                            <Trash2 size={18} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {list.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-6 py-8 text-center text-muted-foreground">
                        No subcategories yet. Click "Add Subcategory" to create one.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        );
      })}
    </div>

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShowModal(false)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold">
                {editingItem ? 'Edit Subcategory' : 'Add Subcategory'}
              </h2>
              <button onClick={() => setShowModal(false)} className="p-1 hover:bg-gray-100 rounded">
                <X size={20} />
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Category *</label>
                <select
                  required
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  {categories.map(cat => (
                    <option key={cat.value} value={cat.value}>{cat.label}</option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-1">Subcategory Name *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                  placeholder="e.g., New Born Essential Kit"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-1">Path (URL) *</label>
                <input
                  type="text"
                  required
                  value={formData.path}
                  onChange={(e) => setFormData({ ...formData, path: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                  placeholder="e.g., /category/collection/newborn"
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Example: /category/collection/newborn or /category/age/0-3
                </p>
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-1">Display Order</label>
                <input
                  type="number"
                  value={formData.order}
                  onChange={(e) => setFormData({ ...formData, order: parseInt(e.target.value) })}
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>
              
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={formData.isActive}
                  onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                  className="w-4 h-4"
                />
                <label className="text-sm">Active (visible in navbar)</label>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="isNewBadge"
                  checked={formData.isNewBadge}
                  onChange={(e) => setFormData({ ...formData, isNewBadge: e.target.checked })}
                  className="w-4 h-4 text-primary rounded"
                />
                <label htmlFor="isNewBadge" className="text-sm font-medium flex items-center gap-1.5 cursor-pointer">
                  Show "NEW" Badge
                  <span className="crackle-badge px-2 py-0.5 text-[9px] font-extrabold text-white rounded-full uppercase shadow-xs">
                    <span className="crackle-shimmer-sweep" />
                    <Sparkles className="w-2.5 h-2.5 text-yellow-300 mr-1 crackle-icon relative z-10" />
                    <span className="relative z-10">NEW</span>
                  </span>
                </label>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="isPremiumBadge"
                  checked={formData.isPremiumBadge}
                  onChange={(e) => setFormData({ ...formData, isPremiumBadge: e.target.checked })}
                  className="w-4 h-4 text-amber-500 rounded"
                />
                <label htmlFor="isPremiumBadge" className="text-sm font-medium flex items-center gap-1.5 cursor-pointer">
                  Show "PREMIUM" Badge
                  <span className="inline-flex items-center px-2 py-0.5 text-[9px] font-extrabold text-amber-950 bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-400 border border-amber-400/70 rounded-full uppercase shadow-xs">
                    <Sparkles className="w-2.5 h-2.5 text-amber-700 mr-1" />
                    <span>PREMIUM</span>
                  </span>
                </label>
              </div>
              
              <div className="flex justify-end gap-3 pt-4">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 border rounded-lg">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 bg-primary text-white rounded-lg">
                  {editingItem ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default SubcategoryManager;
