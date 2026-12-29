import express from 'express';
import Subcategory from '../models/Subcategory.js';
import Product from '../models/Product.js';

const router = express.Router();

const normalizeCategory = (cat) => {
  if (!cat) return cat;
  const lower = cat.trim().toLowerCase();
  if (lower === 'unisex') return 'Unisex';
  if (lower === 'girls') return 'Girls';
  if (lower === 'boys') return 'Boys';
  if (lower === 'newborn' || lower === 'new born') return 'newborn';
  if (lower === 'women' || lower === 'womens') return 'women';
  return cat.trim();
};

// Get all subcategories
router.get('/', async (req, res) => {
  try {
    const subcategories = await Subcategory.find()
      .collation({ locale: 'en', strength: 2 })
      .sort({ category: 1, order: 1 });
    res.json({ success: true, subcategories });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get subcategories by category
router.get('/category/:category', async (req, res) => {
  try {
    const categoryParam = req.params.category;
    const categoryRegex = new RegExp(`^${categoryParam}$`, 'i');
    const subcategories = await Subcategory.find({ 
      category: { $regex: categoryRegex },
      isActive: true 
    }).sort({ order: 1 });
    res.json({ success: true, subcategories });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Create subcategory
router.post('/', async (req, res) => {
  try {
    if (req.body.category) {
      req.body.category = normalizeCategory(req.body.category);
    }
    const subcategory = new Subcategory(req.body);
    await subcategory.save();
    res.json({ success: true, subcategory });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Update subcategory (and auto-rename matching products if name changed)
router.put('/:id', async (req, res) => {
  try {
    const oldSub = await Subcategory.findById(req.params.id);
    if (!oldSub) {
      return res.status(404).json({ success: false, message: 'Subcategory not found' });
    }

    if (req.body.category) {
      req.body.category = normalizeCategory(req.body.category);
    }

    const subcategory = await Subcategory.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );

    const oldName = (oldSub.name || '').trim();
    const newName = (subcategory.name || '').trim();
    let updatedProductsCount = 0;

    if (oldName && newName && oldName !== newName) {
      const escapedOld = oldName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const oldRegex = new RegExp(`^\\s*${escapedOld}\\s*$`, 'i');

      // 1. Update primary subcategory on all matching products
      const primaryRes = await Product.updateMany(
        { subcategory: { $regex: oldRegex } },
        { $set: { subcategory: newName } }
      );

      // 2. Update extra subcategories[] array on all matching products
      const extraProducts = await Product.find({ subcategories: { $regex: oldRegex } });
      for (const prod of extraProducts) {
        prod.subcategories = (prod.subcategories || []).map((s) =>
          oldRegex.test(s) ? newName : s
        );
        await prod.save();
      }

      updatedProductsCount = (primaryRes.modifiedCount || 0) + extraProducts.length;
    }

    res.json({ success: true, subcategory, updatedProductsCount });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Delete subcategory
router.delete('/:id', async (req, res) => {
  try {
    await Subcategory.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get fallback subcategories by category
router.get('/subcategories/:category', async (req, res) => {
  try {
    const { category } = req.params;
    const { subcategories } = await import('../data/subcategories.js');
    const categorySubs = subcategories[category.toLowerCase()] || subcategories[category] || [];
    res.json({ success: true, subcategories: categorySubs });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;