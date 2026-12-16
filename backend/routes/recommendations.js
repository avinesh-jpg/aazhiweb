import express from 'express';
import { getRecommendations } from '../services/recommendationService.js';

const router = express.Router();

// POST /api/recommendations
router.post('/', async (req, res) => {
  try {
    const { cart = [], state = '', city = '', k = 10 } = req.body || {};
    const limit = Math.min(20, Math.max(1, Number(k) || 10));
    const result = await getRecommendations({ cart, state, city, k: limit });
    res.json(result);
  } catch (error) {
    console.error('Error generating recommendations:', error);
    res.status(500).json({ message: 'Failed to generate recommendations' });
  }
});

export default router;
