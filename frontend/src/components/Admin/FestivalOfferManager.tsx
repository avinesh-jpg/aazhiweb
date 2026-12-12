import { useState, useEffect } from 'react';
import { Sparkles, Save, Plus, Trash2, Gift, Power, Calendar, Upload, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

interface ExtraSlide {
  badge: string;
  headline: string;
  highlight: string;
  subtitle: string;
  tagText: string;
  ctaText: string;
  ctaLink: string;
  image?: string;
  bgClass?: string;
}

interface FestivalOfferState {
  isActive: boolean;
  theme: string;
  badgeText: string;
  headline: string;
  highlightText: string;
  subtitle: string;
  ctaText: string;
  ctaLink: string;
  bannerImage: string;
  bannerBg: string;
  endDate: string;
  announcementText: string;
  cartLadderTitle: string;
  extraSlides: ExtraSlide[];
}

const BANNER_COLOR_OPTIONS = [
  { label: '🎄 Festive Red', value: 'from-red-700 via-rose-600 to-red-800' },
  { label: '💜 Aazhi Purple-Blue', value: 'from-purple-600 via-purple-500 to-blue-500' },
  { label: '🌌 Deep Indigo', value: 'from-indigo-900 via-purple-800 to-blue-700' },
  { label: '🌲 Emerald Green', value: 'from-emerald-700 via-teal-600 to-emerald-800' },
  { label: '✨ Warm Gold & Amber', value: 'from-amber-600 via-orange-600 to-rose-600' },
  { label: '🖤 Luxury Dark', value: 'from-slate-900 via-purple-950 to-slate-900' },
];

interface CouponItem {
  _id: string;
  code: string;
  threshold: number;
  discount: number;
  isActive: boolean;
}

const toLocalDatetimeInput = (isoOrStr: string) => {
  if (!isoOrStr) return '';
  const d = new Date(isoOrStr);
  if (isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const FestivalOfferManager = () => {
  const [offer, setOffer] = useState<FestivalOfferState>({
    isActive: true,
    theme: 'christmas',
    badgeText: 'Christmas Special Sale',
    headline: 'Festive Joy for Little Ones —',
    highlightText: 'Save Up to ₹200',
    subtitle: 'Tap a code below to copy and apply at checkout. Plus enjoy FREE Shipping on orders above ₹2,000!',
    ctaText: 'Shop Christmas & Winter',
    ctaLink: '/category/collection/UniSex?subcategory=Kids%20Winter%20Collections',
    bannerImage: '',
    bannerBg: 'from-red-700 via-rose-600 to-red-800',
    endDate: '2026-12-25T23:59:59+05:30',
    announcementText: '🎄 CHRISTMAS SALE: CODE XMAS100 (₹100 OFF ₹1,499+) • XMAS200 (₹200 OFF ₹2,499+)',
    cartLadderTitle: '🎄 Christmas Coupon Ladder',
    extraSlides: [
      {
        badge: 'Hot Combo Offer',
        headline: 'Sleeveless Shorts Sets —',
        highlight: 'Buy Any 5 for ₹999',
        subtitle: 'Mix & match across Boys and Unisex collections! Discount is automatically applied in your cart.',
        tagText: 'Auto-Applied in Cart • Mix & Match',
        ctaText: 'Shop 5 for ₹999',
        ctaLink: '/category/collection/UniSex?subcategory=Sleeveless%20Shorts%20Sets',
        image: '',
        bgClass: 'from-purple-600 via-purple-500 to-blue-500',
      },
      {
        badge: 'New Arrivals',
        headline: 'Boys Luxury Marvel & Capri Sets —',
        highlight: '100% Pure Cotton',
        subtitle: 'Breathable Tiruppur cotton outfits built for all-day play and comfort. Free shipping above ₹2,000!',
        tagText: 'Fresh Stock • 0Y to 12Y',
        ctaText: 'Explore Boys Collection',
        ctaLink: '/category/collection/Boys',
        image: '',
        bgClass: 'from-indigo-900 via-purple-800 to-blue-700',
      },
    ],
  });

  const [coupons, setCoupons] = useState<CouponItem[]>([]);
  const [newCoupon, setNewCoupon] = useState({ code: '', threshold: '', discount: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [addingCoupon, setAddingCoupon] = useState(false);
  const [uploadingTarget, setUploadingTarget] = useState<string | null>(null);

  const handleImageUpload = async (file: File, onUploaded: (url: string) => void, targetKey: string) => {
    setUploadingTarget(targetKey);
    const formData = new FormData();
    formData.append('image', file);
    try {
      const token = localStorage.getItem('admin_token');
      const res = await fetch(`${API_URL}/upload/image`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      const data = await res.json();
      if (data.success && data.url) {
        onUploaded(data.url);
        toast.success('Image uploaded!');
      } else {
        toast.error(data.message || 'Upload failed');
      }
    } catch {
      toast.error('Failed to upload image');
    } finally {
      setUploadingTarget(null);
    }
  };

  const getAuthHeaders = () => {
    const token = localStorage.getItem('admin_token');
    return {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    };
  };

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [festRes, couponRes] = await Promise.all([
        fetch(`${API_URL}/festival`),
        fetch(`${API_URL}/coupons/admin`, { headers: getAuthHeaders() }),
      ]);
      const festData = await festRes.json();
      if (festData.success && festData.offer) {
        setOffer((prev) => ({ ...prev, ...festData.offer }));
      }
      const couponData = await couponRes.json();
      if (couponData.success && Array.isArray(couponData.coupons)) {
        setCoupons(couponData.coupons);
      }
    } catch (err) {
      console.error('Error loading festival settings:', err);
      toast.error('Failed to load festival settings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const handleSaveOffer = async () => {
    setSaving(true);
    try {
      const res = await fetch(`${API_URL}/festival`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify(offer),
      });
      const data = await res.json();
      if (data.success) {
        setOffer((prev) => ({ ...prev, ...data.offer }));
        toast.success('Festival offer settings saved!');
      } else {
        toast.error(data.message || 'Failed to save settings');
      }
    } catch (err) {
      console.error('Error saving festival offer:', err);
      toast.error('Failed to save festival offer');
    } finally {
      setSaving(false);
    }
  };

  const handleAddCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCoupon.code.trim() || !newCoupon.threshold || !newCoupon.discount) {
      toast.error('Please enter coupon code, min order, and discount');
      return;
    }
    setAddingCoupon(true);
    try {
      const res = await fetch(`${API_URL}/coupons/admin`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          code: newCoupon.code.toUpperCase().trim(),
          threshold: Number(newCoupon.threshold),
          discount: Number(newCoupon.discount),
          isActive: true,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setCoupons((prev) => [...prev, data.coupon].sort((a, b) => a.threshold - b.threshold));
        setNewCoupon({ code: '', threshold: '', discount: '' });
        toast.success(`Coupon ${data.coupon.code} added!`);
      } else {
        toast.error(data.message || 'Failed to add coupon');
      }
    } catch (err) {
      toast.error('Failed to add coupon');
    } finally {
      setAddingCoupon(false);
    }
  };

  const handleToggleCoupon = async (coupon: CouponItem) => {
    try {
      const res = await fetch(`${API_URL}/coupons/admin/${coupon._id}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({ isActive: !coupon.isActive }),
      });
      const data = await res.json();
      if (data.success) {
        setCoupons((prev) => prev.map((c) => (c._id === coupon._id ? data.coupon : c)));
        toast.success(`${coupon.code} ${data.coupon.isActive ? 'activated' : 'paused'}`);
      }
    } catch (err) {
      toast.error('Failed to update coupon');
    }
  };

  const handleDeleteCoupon = async (coupon: CouponItem) => {
    if (!confirm(`Delete coupon ${coupon.code}?`)) return;
    try {
      const res = await fetch(`${API_URL}/coupons/admin/${coupon._id}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      const data = await res.json();
      if (data.success) {
        setCoupons((prev) => prev.filter((c) => c._id !== coupon._id));
        toast.success(`Coupon ${coupon.code} deleted`);
      }
    } catch (err) {
      toast.error('Failed to delete coupon');
    }
  };

  if (loading) {
    return <div className="text-center py-12 text-gray-500">Loading Festival & Coupon Settings...</div>;
  }

  return (
    <div className="space-y-6">
      {/* SECTION 1: FESTIVAL OFFER & BANNER CONTROLS */}
      <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-b">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-600 flex items-center justify-center">
              <Sparkles size={22} />
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900">Festival Offer & Banner Controls</h2>
              <p className="text-xs text-gray-500">
                Control the homepage festival banner, countdown timer, and announcement bar in real time
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setOffer((prev) => ({ ...prev, isActive: !prev.isActive }))}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold transition-colors ${
              offer.isActive
                ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                : 'bg-gray-100 text-gray-600 border border-gray-300'
            }`}
          >
            <Power size={16} />
            {offer.isActive ? 'Festival Offer: ON' : 'Festival Offer: OFF'}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Festival / Sale Name</label>
            <input
              type="text"
              value={offer.theme}
              onChange={(e) => setOffer({ ...offer, theme: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg bg-white"
              placeholder="e.g. Christmas Sale, Pongal Offer, Summer Sale"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center gap-1.5">
              <Calendar size={14} /> Countdown End Date & Time
            </label>
            <input
              type="datetime-local"
              value={toLocalDatetimeInput(offer.endDate)}
              onChange={(e) => {
                if (e.target.value) {
                  setOffer({ ...offer, endDate: new Date(e.target.value).toISOString() });
                }
              }}
              className="w-full px-3 py-2 border rounded-lg"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Top Announcement Bar Text</label>
            <input
              type="text"
              value={offer.announcementText}
              onChange={(e) => setOffer({ ...offer, announcementText: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg"
              placeholder="🎄 CHRISTMAS SALE: CODE XMAS100 (₹100 OFF ₹1,499+)"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Banner Badge Text</label>
            <input
              type="text"
              value={offer.badgeText}
              onChange={(e) => setOffer({ ...offer, badgeText: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Cart Coupon Ladder Title</label>
            <input
              type="text"
              value={offer.cartLadderTitle}
              onChange={(e) => setOffer({ ...offer, cartLadderTitle: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Banner Headline</label>
            <input
              type="text"
              value={offer.headline}
              onChange={(e) => setOffer({ ...offer, headline: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Highlighted Offer Text</label>
            <input
              type="text"
              value={offer.highlightText}
              onChange={(e) => setOffer({ ...offer, highlightText: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Banner Subtitle</label>
            <input
              type="text"
              value={offer.subtitle}
              onChange={(e) => setOffer({ ...offer, subtitle: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Button Text</label>
            <input
              type="text"
              value={offer.ctaText}
              onChange={(e) => setOffer({ ...offer, ctaText: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Button Link</label>
            <input
              type="text"
              value={offer.ctaLink}
              onChange={(e) => setOffer({ ...offer, ctaLink: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Slide 1 Background Color / Code</label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={offer.bannerBg?.startsWith('#') ? offer.bannerBg : '#b91c1c'}
                onChange={(e) => setOffer({ ...offer, bannerBg: e.target.value })}
                className="w-10 h-10 p-1 border rounded-lg cursor-pointer bg-white flex-shrink-0"
                title="Pick custom color"
              />
              <input
                type="text"
                value={offer.bannerBg || ''}
                onChange={(e) => setOffer({ ...offer, bannerBg: e.target.value })}
                placeholder="#b91c1c or gradient"
                className="w-28 px-2.5 py-2 border rounded-lg text-sm font-mono bg-white"
              />
              <select
                value={BANNER_COLOR_OPTIONS.some((o) => o.value === offer.bannerBg) ? offer.bannerBg : ''}
                onChange={(e) => {
                  if (e.target.value) setOffer({ ...offer, bannerBg: e.target.value });
                }}
                className="flex-1 px-2.5 py-2 border rounded-lg bg-white text-sm"
              >
                <option value="">Presets...</option>
                {BANNER_COLOR_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Slide 1 Middle Image</label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={offer.bannerImage || ''}
                onChange={(e) => setOffer({ ...offer, bannerImage: e.target.value })}
                className="flex-1 px-3 py-2 border rounded-lg text-sm"
                placeholder="Paste URL or click Upload"
              />
              <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-purple-600 text-white hover:bg-purple-700 text-xs font-semibold flex-shrink-0">
                {uploadingTarget === 'slide1' ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                Upload
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleImageUpload(f, (url) => setOffer((prev) => ({ ...prev, bannerImage: url })), 'slide1');
                  }}
                />
              </label>
              {offer.bannerImage && (
                <img src={offer.bannerImage} alt="Preview" className="w-10 h-10 object-contain rounded border bg-gray-50 flex-shrink-0" />
              )}
            </div>
          </div>
        </div>

        {/* EXTRA CAROUSEL SLIDES */}
        <div className="mt-8 pt-6 border-t">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-gray-900">Offer Carousel Slides (Slides 2+)</h3>
              <p className="text-xs text-gray-500">
                Add extra sale slides (e.g., 5 for ₹999, New Arrivals) that rotate in the homepage offer carousel
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setOffer((prev) => ({
                  ...prev,
                  extraSlides: [
                    ...(prev.extraSlides || []),
                    {
                      badge: 'New Sale',
                      headline: 'New Collection —',
                      highlight: 'Special Offer',
                      subtitle: '100% Pure Tiruppur Cotton.',
                      tagText: 'Limited Time Deal',
                      ctaText: 'Shop Now',
                      ctaLink: '/category/all',
                      image: '',
                      bgClass: 'from-purple-600 via-purple-500 to-blue-500',
                    },
                  ],
                }))
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-purple-50 text-purple-700 border border-purple-200 hover:bg-purple-100 text-xs font-semibold"
            >
              <Plus size={14} /> Add Slide
            </button>
          </div>

          <div className="space-y-4">
            {(offer.extraSlides || []).map((slide, idx) => (
              <div key={idx} className="p-4 rounded-xl bg-gray-50 border border-gray-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-purple-700">
                    Slide #{idx + 2}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setOffer((prev) => ({
                        ...prev,
                        extraSlides: prev.extraSlides.filter((_, i) => i !== idx),
                      }))
                    }
                    className="text-xs text-red-500 hover:text-red-700 flex items-center gap-1 font-medium"
                  >
                    <Trash2 size={14} /> Remove
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    placeholder="Badge (e.g. Hot Combo)"
                    value={slide.badge}
                    onChange={(e) => {
                      const updated = [...offer.extraSlides];
                      updated[idx] = { ...updated[idx], badge: e.target.value };
                      setOffer({ ...offer, extraSlides: updated });
                    }}
                    className="px-3 py-1.5 border rounded-lg bg-white text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Headline"
                    value={slide.headline}
                    onChange={(e) => {
                      const updated = [...offer.extraSlides];
                      updated[idx] = { ...updated[idx], headline: e.target.value };
                      setOffer({ ...offer, extraSlides: updated });
                    }}
                    className="px-3 py-1.5 border rounded-lg bg-white text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Highlight Text"
                    value={slide.highlight}
                    onChange={(e) => {
                      const updated = [...offer.extraSlides];
                      updated[idx] = { ...updated[idx], highlight: e.target.value };
                      setOffer({ ...offer, extraSlides: updated });
                    }}
                    className="px-3 py-1.5 border rounded-lg bg-white text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Subtitle"
                    value={slide.subtitle}
                    onChange={(e) => {
                      const updated = [...offer.extraSlides];
                      updated[idx] = { ...updated[idx], subtitle: e.target.value };
                      setOffer({ ...offer, extraSlides: updated });
                    }}
                    className="sm:col-span-2 px-3 py-1.5 border rounded-lg bg-white text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Pill Tag Text"
                    value={slide.tagText}
                    onChange={(e) => {
                      const updated = [...offer.extraSlides];
                      updated[idx] = { ...updated[idx], tagText: e.target.value };
                      setOffer({ ...offer, extraSlides: updated });
                    }}
                    className="px-3 py-1.5 border rounded-lg bg-white text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Button Text"
                    value={slide.ctaText}
                    onChange={(e) => {
                      const updated = [...offer.extraSlides];
                      updated[idx] = { ...updated[idx], ctaText: e.target.value };
                      setOffer({ ...offer, extraSlides: updated });
                    }}
                    className="px-3 py-1.5 border rounded-lg bg-white text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Button Link (e.g. /category/collection/Boys)"
                    value={slide.ctaLink}
                    onChange={(e) => {
                      const updated = [...offer.extraSlides];
                      updated[idx] = { ...updated[idx], ctaLink: e.target.value };
                      setOffer({ ...offer, extraSlides: updated });
                    }}
                    className="sm:col-span-2 px-3 py-1.5 border rounded-lg bg-white text-sm"
                  />
                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      value={slide.bgClass?.startsWith('#') ? slide.bgClass : '#7c3aed'}
                      onChange={(e) => {
                        const updated = [...offer.extraSlides];
                        updated[idx] = { ...updated[idx], bgClass: e.target.value };
                        setOffer({ ...offer, extraSlides: updated });
                      }}
                      className="w-9 h-9 p-0.5 border rounded-lg cursor-pointer bg-white flex-shrink-0"
                      title="Pick custom color"
                    />
                    <input
                      type="text"
                      placeholder="#7c3aed"
                      value={slide.bgClass || ''}
                      onChange={(e) => {
                        const updated = [...offer.extraSlides];
                        updated[idx] = { ...updated[idx], bgClass: e.target.value };
                        setOffer({ ...offer, extraSlides: updated });
                      }}
                      className="w-24 px-2 py-1.5 border rounded-lg bg-white text-xs font-mono"
                    />
                    <select
                      value={BANNER_COLOR_OPTIONS.some((o) => o.value === slide.bgClass) ? slide.bgClass : ''}
                      onChange={(e) => {
                        if (e.target.value) {
                          const updated = [...offer.extraSlides];
                          updated[idx] = { ...updated[idx], bgClass: e.target.value };
                          setOffer({ ...offer, extraSlides: updated });
                        }
                      }}
                      className="flex-1 px-2 py-1.5 border rounded-lg bg-white text-xs"
                    >
                      <option value="">Presets...</option>
                      {BANNER_COLOR_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-2 flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="Middle Image URL or Upload ->"
                      value={slide.image || ''}
                      onChange={(e) => {
                        const updated = [...offer.extraSlides];
                        updated[idx] = { ...updated[idx], image: e.target.value };
                        setOffer({ ...offer, extraSlides: updated });
                      }}
                      className="flex-1 px-3 py-1.5 border rounded-lg bg-white text-sm"
                    />
                    <label className="cursor-pointer inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-purple-600 text-white hover:bg-purple-700 text-xs font-semibold flex-shrink-0">
                      {uploadingTarget === `slide-${idx}` ? <Loader2 size={13} className="animate-spin" /> : <Upload size={13} />}
                      Upload
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) {
                            handleImageUpload(
                              f,
                              (url) => {
                                const updated = [...offer.extraSlides];
                                updated[idx] = { ...updated[idx], image: url };
                                setOffer((prev) => ({ ...prev, extraSlides: updated }));
                              },
                              `slide-${idx}`
                            );
                          }
                        }}
                      />
                    </label>
                    {slide.image && (
                      <img src={slide.image} alt="Preview" className="w-9 h-9 object-contain rounded border bg-white flex-shrink-0" />
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={handleSaveOffer}
            disabled={saving}
            className="px-6 py-2.5 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors flex items-center gap-2 font-medium disabled:opacity-50"
          >
            <Save size={18} />
            {saving ? 'Saving...' : 'Save Festival Settings'}
          </button>
        </div>
      </div>

      {/* SECTION 2: COUPON CODES MANAGER */}
      <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
        <div className="flex items-center gap-3 mb-5 pb-4 border-b">
          <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
            <Gift size={22} />
          </div>
          <div>
            <h2 className="text-xl font-bold text-gray-900">Coupon Codes Manager</h2>
            <p className="text-xs text-gray-500">
              Active coupons automatically appear in the Cart Coupon Ladder and Homepage Festival Banner
            </p>
          </div>
        </div>

        {/* Add New Coupon Form */}
        <form onSubmit={handleAddCoupon} className="grid grid-cols-1 sm:grid-cols-4 gap-3 mb-6 p-4 bg-gray-50 rounded-xl border border-gray-200">
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Coupon Code</label>
            <input
              type="text"
              placeholder="e.g. PONGAL150"
              value={newCoupon.code}
              onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value.toUpperCase() })}
              className="w-full px-3 py-2 border rounded-lg bg-white uppercase font-mono text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Min Order Amount (₹)</label>
            <input
              type="number"
              placeholder="e.g. 1499"
              value={newCoupon.threshold}
              onChange={(e) => setNewCoupon({ ...newCoupon, threshold: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg bg-white text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Discount Amount (₹)</label>
            <input
              type="number"
              placeholder="e.g. 150"
              value={newCoupon.discount}
              onChange={(e) => setNewCoupon({ ...newCoupon, discount: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg bg-white text-sm"
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              disabled={addingCoupon}
              className="w-full py-2 px-4 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors flex items-center justify-center gap-1.5 text-sm font-semibold disabled:opacity-50"
            >
              <Plus size={16} />
              {addingCoupon ? 'Adding...' : 'Add Coupon'}
            </button>
          </div>
        </form>

        {/* Existing Coupons Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-gray-50 text-left text-gray-600">
                <th className="py-2.5 px-3 font-semibold">Code</th>
                <th className="py-2.5 px-3 font-semibold">Min Order</th>
                <th className="py-2.5 px-3 font-semibold">Discount</th>
                <th className="py-2.5 px-3 font-semibold">Status</th>
                <th className="py-2.5 px-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {coupons
                .filter((c) => c.code !== 'LAUNCH100')
                .map((c) => (
                <tr key={c._id} className="hover:bg-gray-50/70">
                  <td className="py-3 px-3 font-mono font-bold text-purple-700">{c.code}</td>
                  <td className="py-3 px-3">₹{c.threshold.toLocaleString()}</td>
                  <td className="py-3 px-3 text-emerald-700 font-semibold">₹{c.discount.toLocaleString()} OFF</td>
                  <td className="py-3 px-3">
                    <button
                      type="button"
                      onClick={() => handleToggleCoupon(c)}
                      className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                        c.isActive
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-gray-100 text-gray-500'
                      }`}
                    >
                      {c.isActive ? 'Active' : 'Paused'}
                    </button>
                  </td>
                  <td className="py-3 px-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleDeleteCoupon(c)}
                      className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                      title="Delete coupon"
                    >
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))}
              {coupons.filter((c) => c.code !== 'LAUNCH100').length === 0 && (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-gray-400">
                    No festival coupons found. Add one above!
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default FestivalOfferManager;
