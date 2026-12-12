import express from 'express';
import FestivalOffer from '../models/FestivalOffer.js';
import { authAdmin } from '../middleware/auth.js';

const router = express.Router();

// Get active festival offer settings (public)
router.get('/', async (req, res) => {
  try {
    let offer = await FestivalOffer.findOne().lean();
    if (!offer) {
      offer = await FestivalOffer.create({});
    }
    res.json({ success: true, offer });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Update festival offer settings (admin only)
router.put('/', authAdmin, async (req, res) => {
  try {
    const allowedFields = [
      'isActive',
      'theme',
      'badgeText',
      'headline',
      'highlightText',
      'subtitle',
      'ctaText',
      'ctaLink',
      'bannerImage',
      'bannerBg',
      'endDate',
      'announcementText',
      'cartLadderTitle',
      'extraSlides'
    ];

    let offer = await FestivalOffer.findOne();
    if (!offer) {
      offer = new FestivalOffer();
    }

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        offer[field] = req.body[field];
      }
    }
    offer.updatedAt = Date.now();
    await offer.save();

    res.json({ success: true, offer });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
