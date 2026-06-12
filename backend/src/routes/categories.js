const express = require('express');
const router = express.Router();
const { getDb } = require('../database/db');
const { requireAuth } = require('./auth');

// GET /api/categories
router.get('/', (req, res) => {
  try {
    const db = getDb();
    const categories = db.prepare(`
      SELECT c.*, COUNT(b.id) as book_count
      FROM categories c LEFT JOIN books b ON b.category_id = c.id
      GROUP BY c.id ORDER BY c.name
    `).all();
    res.json(categories);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/categories/:slug
router.get('/:slug', (req, res) => {
  try {
    const db = getDb();
    const cat = db.prepare('SELECT * FROM categories WHERE slug = ?').get(req.params.slug);
    if (!cat) return res.status(404).json({ error: 'Category not found' });
    res.json(cat);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
