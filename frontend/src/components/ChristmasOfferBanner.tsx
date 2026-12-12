import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Gift, Copy, Check, Sparkles, ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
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

interface FestivalOfferConfig {
  isActive: boolean;
  theme: string;
  badgeText: string;
  headline: string;
  highlightText: string;
  subtitle: string;
  ctaText: string;
  ctaLink: string;
  bannerImage?: string;
  bannerBg?: string;
  endDate: string;
  extraSlides?: ExtraSlide[];
}

interface CouponTier {
  code: string;
  threshold: number;
  discount: number;
}

const DEFAULT_OFFER: FestivalOfferConfig = {
  isActive: false,
  theme: 'Christmas Sale',
  badgeText: 'Christmas Special Sale',
  headline: 'Festive Joy for Little Ones —',
  highlightText: 'Save Up to ₹200',
  subtitle: 'Tap a code below to copy and apply at checkout. Plus enjoy FREE Shipping on orders above ₹2,000!',
  ctaText: 'Shop Christmas & Winter',
  ctaLink: '/category/collection/UniSex?subcategory=Kids%20Winter%20Collections',
  endDate: '2026-12-25T23:59:59+05:30',
};

const WEBSITE_BANNER_GRADIENT = 'from-[#D6001C] via-[#B30017] to-[#800010] border-[#FF8091]/40';   
{/* default colour    from-purple-600 via-purple-500 to-blue-500 border-purple-300/40*/}

const getTimeLeft = (endDateStr: string) => {
  const endMs = new Date(endDateStr).getTime();
  if (isNaN(endMs)) return null;
  const diff = endMs - Date.now();
  if (diff <= 0) return null;
  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    mins: Math.floor((diff / (1000 * 60)) % 60),
    secs: Math.floor((diff / 1000) % 60),
  };
};

const ChristmasOfferBanner = () => {
  const [offer, setOffer] = useState<FestivalOfferConfig>(DEFAULT_OFFER);
  const [coupons, setCoupons] = useState<CouponTier[]>([]);
  const [timeLeft, setTimeLeft] = useState(() => getTimeLeft(DEFAULT_OFFER.endDate));
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [activeSlide, setActiveSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const [festRes, tiersRes] = await Promise.all([
          fetch(`${API_URL}/festival`),
          fetch(`${API_URL}/coupons/tiers`),
        ]);
        const festData = await festRes.json();
        if (festData.success && festData.offer) {
          setOffer((prev) => ({ ...prev, ...festData.offer }));
          setTimeLeft(getTimeLeft(festData.offer.endDate || DEFAULT_OFFER.endDate));
        }
        const tiersData = await tiersRes.json();
        if (tiersData.success && Array.isArray(tiersData.tiers)) {
          const sorted = [...tiersData.tiers].sort((a: CouponTier, b: CouponTier) => a.threshold - b.threshold);
          const nonLaunch = sorted.filter((c: CouponTier) => c.code !== 'LAUNCH100');
          setCoupons(nonLaunch.slice(0, 2));
        }
      } catch {
        // Fallback to defaults silently
      }
    };
    load();
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(getTimeLeft(offer.endDate));
    }, 1000);
    return () => clearInterval(timer);
  }, [offer.endDate]);

  const defaultExtraSlides: ExtraSlide[] = [
    {
      badge: 'Hot Combo Offer',
      headline: 'Sleeveless Shorts Sets —',
      highlight: 'Buy Any 5 for ₹999',
      subtitle: 'Mix & match across Boys and Unisex collections! Discount is automatically applied in your cart.',
      ctaText: 'Shop 5 for ₹999',
      ctaLink: '/category/collection/UniSex?subcategory=Sleeveless%20Shorts%20Sets',
      tagText: 'Auto-Applied in Cart • Mix & Match',
      image: '',
      bgClass: 'from-purple-600 via-purple-500 to-blue-500',
    },
    {
      badge: 'New Arrivals',
      headline: 'Boys Luxury Marvel & Capri Sets —',
      highlight: '100% Pure Cotton',
      subtitle: 'Breathable Tiruppur cotton outfits built for all-day play and comfort. Free shipping above ₹2,000!',
      ctaText: 'Explore Boys Collection',
      ctaLink: '/category/collection/Boys',
      tagText: 'Fresh Stock • 0Y to 12Y',
      image: '',
      bgClass: 'from-indigo-900 via-purple-800 to-blue-700',
    },
  ];

  const extraSlides = offer.extraSlides && offer.extraSlides.length > 0 ? offer.extraSlides : defaultExtraSlides;

  const promoSlides = [
    {
      id: 'festival',
      showCouponsAndTimer: true,
      badge: offer.badgeText,
      headline: offer.headline,
      highlight: offer.highlightText,
      subtitle: offer.subtitle,
      ctaText: offer.ctaText,
      ctaLink: offer.ctaLink || '/',
      tagText: '',
      image: offer.bannerImage || '',
      bgClass: offer.bannerBg || 'from-red-700 via-rose-600 to-red-800',
    },
    ...extraSlides.map((s, idx) => ({
      id: `extra-${idx}`,
      showCouponsAndTimer: false,
      badge: s.badge,
      headline: s.headline,
      highlight: s.highlight,
      subtitle: s.subtitle,
      ctaText: s.ctaText,
      ctaLink: s.ctaLink || '/',
      tagText: s.tagText,
      image: s.image || '',
      bgClass: s.bgClass || (idx % 2 === 0 ? 'from-purple-600 via-purple-500 to-blue-500' : 'from-indigo-900 via-purple-800 to-blue-700'),
    })),
  ];

  useEffect(() => {
    if (isPaused) return;
    const slideTimer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % promoSlides.length);
    }, 6000);
    return () => clearInterval(slideTimer);
  }, [isPaused, promoSlides.length]);

  if (!offer.isActive || !timeLeft) return null;

  const handleCopy = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    toast.success(`Coupon ${code} copied! Apply it at checkout.`);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  return (
    <section className="px-4 sm:px-6 lg:px-8 py-6">
      <div
        className="max-w-7xl mx-auto relative overflow-hidden rounded-2xl border border-white/20 shadow-xl"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
      >
        {/* Sliding Carousel Track */}
        <div className="overflow-hidden relative z-10">
          <div
            className="flex transition-transform duration-500 ease-in-out"
            style={{ transform: `translateX(-${activeSlide * 100}%)` }}
          >
            {promoSlides.map((slide) => {
              const isHexBg = slide.bgClass?.trim().startsWith('#');
              return (
              <div
                key={slide.id}
                className={`w-full flex-shrink-0 relative ${isHexBg ? '' : `bg-gradient-to-r ${slide.bgClass}`} px-10 sm:px-14 py-6 sm:py-8 lg:py-9 flex flex-col lg:flex-row items-center justify-between gap-6`}
                style={isHexBg ? { background: `linear-gradient(135deg, ${slide.bgClass}, ${slide.bgClass}cc)` } : undefined}
              >
                {/* Left: Offer Headline */}
                <div className="text-center lg:text-left space-y-2 max-w-xl">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 border border-white/30 text-white text-xs font-semibold uppercase tracking-widest">
                    <Sparkles className="w-3.5 h-3.5 text-amber-200" />
                    {slide.badge}
                  </div>

                  <h2 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-bold text-white leading-tight">
                    {slide.headline}{' '}
                    <span className="text-amber-200">{slide.highlight}</span>
                  </h2>

                  <p className="text-sm sm:text-base text-white/90">{slide.subtitle}</p>
                </div>

                {/* Middle: Product/Offer Image + Coupons (Slide 1) OR Highlight Pill */}
                <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                  {slide.image && (
                    <img
                      src={slide.image}
                      alt={slide.badge}
                      className="w-32 h-32 sm:w-36 sm:h-36 object-contain rounded-xl drop-shadow-[0_8px_18px_rgba(0,0,0,0.3)] flex-shrink-0"
                    />
                  )}

                  {slide.showCouponsAndTimer ? (
                    coupons.length > 0 ? (
                      <div className="flex flex-col sm:flex-row items-stretch gap-3 w-full lg:w-auto justify-center">
                        {coupons.map((c) => (
                          <button
                            key={c.code}
                            type="button"
                            onClick={() => handleCopy(c.code)}
                            className="group flex items-center justify-between gap-4 px-4 py-3 rounded-xl bg-white/15 hover:bg-white/25 border border-dashed border-white/50 transition-all text-left backdrop-blur-sm"
                          >
                            <div>
                              <div className="flex items-center gap-1.5 text-xs text-white/90 font-medium">
                                <Gift className="w-3.5 h-3.5 text-amber-200" />
                                Orders ₹{c.threshold.toLocaleString()}+
                              </div>
                              <div className="text-lg font-bold text-white tracking-wider font-mono mt-0.5">
                                {c.code}
                              </div>
                              <div className="text-xs text-amber-200 font-semibold">
                                Flat ₹{c.discount.toLocaleString()} OFF
                              </div>
                            </div>
                            <span className="p-2 rounded-lg bg-white/20 text-white group-hover:bg-white group-hover:text-purple-700 transition-colors">
                              {copiedCode === c.code ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                            </span>
                          </button>
                        ))}
                      </div>
                    ) : null
                  ) : !slide.image && slide.tagText ? (
                    <div className="px-5 py-3 rounded-xl bg-white/15 border border-white/30 text-white text-sm font-semibold backdrop-blur-sm text-center">
                      ✨ {slide.tagText}
                    </div>
                  ) : slide.tagText ? (
                    <div className="px-4 py-2 rounded-xl bg-white/15 border border-white/30 text-white text-xs sm:text-sm font-semibold backdrop-blur-sm text-center">
                      ✨ {slide.tagText}
                    </div>
                  ) : null}
                </div>

                {/* Right: Countdown (Slide 1) & CTA */}
                <div className="flex flex-col items-center lg:items-end gap-3">
                  {slide.showCouponsAndTimer && (
                    <div className="flex items-center gap-2 text-center">
                      {[
                        { label: 'Days', value: timeLeft.days },
                        { label: 'Hrs', value: timeLeft.hours },
                        { label: 'Min', value: timeLeft.mins },
                        { label: 'Sec', value: timeLeft.secs },
                      ].map((unit) => (
                        <div
                          key={unit.label}
                          className="w-12 py-1.5 rounded-lg bg-black/25 border border-white/20 backdrop-blur-sm"
                        >
                          <div className="text-base font-bold text-white leading-none tabular-nums">
                            {String(unit.value).padStart(2, '0')}
                          </div>
                          <div className="text-[10px] uppercase tracking-wider text-white/80 mt-1">
                            {unit.label}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <Link
                    to={slide.ctaLink}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white text-purple-700 font-bold text-sm shadow-lg hover:scale-105 transition-transform"
                  >
                    {slide.ctaText}
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
              );
            })}
          </div>
        </div>

        {/* Left / Right Carousel Arrows */}
        <button
          type="button"
          aria-label="Previous offer"
          onClick={() => setActiveSlide((prev) => (prev - 1 + promoSlides.length) % promoSlides.length)}
          className="absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 z-20 p-1.5 sm:p-2 rounded-full bg-white/20 hover:bg-white/35 text-white transition-colors"
        >
          <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>
        <button
          type="button"
          aria-label="Next offer"
          onClick={() => setActiveSlide((prev) => (prev + 1) % promoSlides.length)}
          className="absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 z-20 p-1.5 sm:p-2 rounded-full bg-white/20 hover:bg-white/35 text-white transition-colors"
        >
          <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>

        {/* Bottom Indicator Dots */}
        <div className="relative z-20 flex justify-center gap-2 pb-3.5">
          {promoSlides.map((slide, idx) => (
            <button
              key={slide.id}
              type="button"
              aria-label={`Go to slide ${idx + 1}`}
              onClick={() => setActiveSlide(idx)}
              className={`h-2 rounded-full transition-all duration-300 ${
                activeSlide === idx ? 'w-6 bg-white' : 'w-2 bg-white/40 hover:bg-white/70'
              }`}
            />
          ))}
        </div>
      </div>
    </section>
  );
};

export default ChristmasOfferBanner;
