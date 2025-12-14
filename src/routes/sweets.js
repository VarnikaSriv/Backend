const express = require('express');
const Sweet = require('../models/Sweet');
const { authMiddleware, adminOnly } = require('../middleware/auth');

const router = express.Router();

// GET /api/sweets (protected)
router.get('/', authMiddleware, async (req, res) => {
  try {
    const sweets = await Sweet.find();
    res.json(sweets);
  } catch (err) {
    console.error('Get sweets error', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/sweets/search (protected)
router.get('/search', authMiddleware, async (req, res) => {
  try {
    const { name, category, minPrice, maxPrice } = req.query;

    const filter = {};
    if (name) filter.name = { $regex: new RegExp(String(name), 'i') };
    if (category) filter.category = { $regex: new RegExp(String(category), 'i') };
    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) filter.price.$gte = Number(minPrice);
      if (maxPrice) filter.price.$lte = Number(maxPrice);
    }

    const sweets = await Sweet.find(filter);
    res.json(sweets);
  } catch (err) {
    console.error('Search sweets error', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/sweets (admin)
router.post('/', authMiddleware, adminOnly, async (req, res) => {
  try {
    const { name, category, price, quantity } = req.body;
    const sweet = await Sweet.create({ name, category, price, quantity });
    res.status(201).json(sweet);
  } catch (err) {
    console.error('Create sweet error', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/sweets/:id/purchase (protected)
router.post('/:id/purchase', authMiddleware, async (req, res) => {
  try {
    const sweet = await Sweet.findById(req.params.id);
    if (!sweet) return res.status(404).json({ error: 'Sweet not found' });
    if (sweet.quantity <= 0) return res.status(400).json({ error: 'Out of stock' });

    sweet.quantity -= 1;
    await sweet.save();
    res.json(sweet);
  } catch (err) {
    console.error('Purchase error', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/sweets/:id/restock (admin)
router.post('/:id/restock', authMiddleware, adminOnly, async (req, res) => {
  try {
    const { amount } = req.body;
    const sweet = await Sweet.findById(req.params.id);
    if (!sweet) return res.status(404).json({ error: 'Sweet not found' });

    sweet.quantity += Number(amount || 0);
    await sweet.save();
    res.json(sweet);
  } catch (err) {
    console.error('Restock error', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/sweets/:id (admin)
router.delete('/:id', authMiddleware, adminOnly, async (req, res) => {
  try {
    const sweet = await Sweet.findByIdAndDelete(req.params.id);
    if (!sweet) return res.status(404).json({ error: 'Sweet not found' });
    res.json({ message: 'Deleted' });
  } catch (err) {
    console.error('Delete error', err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
