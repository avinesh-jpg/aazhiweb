import mongoose from 'mongoose';

const festivalOfferSchema = new mongoose.Schema({
  isActive: { type: Boolean, default: false },
  theme: {
    type: String,
    default: 'Christmas Sale'
  },
  badgeText: { type: String, default: 'Christmas Special Sale' },
  headline: { type: String, default: 'Festive Joy for Little Ones —' },
  highlightText: { type: String, default: 'Save Up to ₹200' },
  subtitle: {
    type: String,
    default: 'Tap a code below to copy and apply at checkout. Plus enjoy FREE Shipping on orders above ₹2,000!'
  },
  ctaText: { type: String, default: 'Shop Christmas & Winter' },
  ctaLink: {
    type: String,
    default: '/category/collection/UniSex?subcategory=Kids%20Winter%20Collections'
  },
  bannerImage: { type: String, default: '' },
  bannerBg: { type: String, default: 'from-red-700 via-rose-600 to-red-800' },
  endDate: { type: String, default: '2026-12-25T23:59:59+05:30' },
  announcementText: {
    type: String,
    default: '🎄 CHRISTMAS SALE: CODE XMAS100 (₹100 OFF ₹1,499+) • XMAS200 (₹200 OFF ₹2,499+)'
  },
  cartLadderTitle: { type: String, default: '🎄 Christmas Coupon Ladder' },
  extraSlides: {
    type: [
      {
        badge: { type: String, default: 'Special Offer' },
        headline: { type: String, default: '' },
        highlight: { type: String, default: '' },
        subtitle: { type: String, default: '' },
        tagText: { type: String, default: '' },
        ctaText: { type: String, default: 'Shop Now' },
        ctaLink: { type: String, default: '/' },
        image: { type: String, default: '' },
        bgClass: { type: String, default: 'from-purple-600 via-purple-500 to-blue-500' }
      }
    ],
    default: [
      {
        badge: 'Hot Combo Offer',
        headline: 'Sleeveless Shorts Sets —',
        highlight: 'Buy Any 5 for ₹999',
        subtitle: 'Mix & match across Boys and Unisex collections! Discount is automatically applied in your cart.',
        tagText: 'Auto-Applied in Cart • Mix & Match',
        ctaText: 'Shop 5 for ₹999',
        ctaLink: '/category/collection/UniSex?subcategory=Sleeveless%20Shorts%20Sets',
        image: '',
        bgClass: 'from-purple-600 via-purple-500 to-blue-500'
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
        bgClass: 'from-indigo-900 via-purple-800 to-blue-700'
      }
    ]
  },
  updatedAt: { type: Date, default: Date.now }
});

export default mongoose.model('FestivalOffer', festivalOfferSchema);
