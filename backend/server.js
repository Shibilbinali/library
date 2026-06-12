require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { initDb, seedDb } = require('./src/database/db');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:3000', credentials: true }));
app.use(express.json());

// Init DB
try {
  initDb();
  seedDb();
} catch (err) {
  // Already seeded or error — continue
  console.log('DB init note:', err.message);
}

// Routes
app.use('/api/auth', require('./src/routes/auth'));
app.use('/api/books', require('./src/routes/books'));
app.use('/api/categories', require('./src/routes/categories'));
app.use('/api', require('./src/routes/users'));

// Health check
app.get('/api/health', (req, res) => res.json({ status: 'ok', time: new Date().toISOString() }));

// Search endpoint
app.get('/api/search', (req, res) => {
  try {
    const { q } = req.query;
    if (!q) return res.json({ books: [] });
    const { getDb } = require('./src/database/db');
    const db = getDb();
    const books = db.prepare(`
      SELECT b.*, c.name as category_name, c.slug as category_slug, c.color as category_color
      FROM books b LEFT JOIN categories c ON b.category_id = c.id
      WHERE b.title LIKE ? OR b.author LIKE ? OR b.tags LIKE ?
      ORDER BY b.rating DESC LIMIT 20
    `).all(`%${q}%`, `%${q}%`, `%${q}%`);
    res.json({ books, query: q });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => console.log(`🚀 Library API running on http://localhost:${PORT}`));
