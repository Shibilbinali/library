const express = require('express');
const router = express.Router();
const { getDb } = require('../database/db');
const { requireAuth } = require('./auth');

// Favorites
router.get('/favorites', requireAuth, (req, res) => {
  const db = getDb();
  const items = db.prepare(`
    SELECT b.*, c.name as category_name, c.slug as category_slug, c.color as category_color, f.created_at as added_at
    FROM favorites f JOIN books b ON f.book_id = b.id LEFT JOIN categories c ON b.category_id = c.id
    WHERE f.user_id = ? ORDER BY f.created_at DESC
  `).all(req.userId);
  res.json(items);
});

router.post('/favorites', requireAuth, (req, res) => {
  const db = getDb();
  const { book_id } = req.body;
  try {
    db.prepare('INSERT OR IGNORE INTO favorites (user_id, book_id) VALUES (?, ?)').run(req.userId, book_id);
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.delete('/favorites/:book_id', requireAuth, (req, res) => {
  const db = getDb();
  db.prepare('DELETE FROM favorites WHERE user_id = ? AND book_id = ?').run(req.userId, req.params.book_id);
  res.json({ success: true });
});

// Wishlist
router.get('/wishlist', requireAuth, (req, res) => {
  const db = getDb();
  const items = db.prepare(`
    SELECT b.*, c.name as category_name, c.slug as category_slug, c.color as category_color, w.created_at as added_at
    FROM wishlist w JOIN books b ON w.book_id = b.id LEFT JOIN categories c ON b.category_id = c.id
    WHERE w.user_id = ? ORDER BY w.created_at DESC
  `).all(req.userId);
  res.json(items);
});

router.post('/wishlist', requireAuth, (req, res) => {
  const db = getDb();
  const { book_id } = req.body;
  try {
    db.prepare('INSERT OR IGNORE INTO wishlist (user_id, book_id) VALUES (?, ?)').run(req.userId, book_id);
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.delete('/wishlist/:book_id', requireAuth, (req, res) => {
  const db = getDb();
  db.prepare('DELETE FROM wishlist WHERE user_id = ? AND book_id = ?').run(req.userId, req.params.book_id);
  res.json({ success: true });
});

// Reading Progress
router.get('/reading-progress', requireAuth, (req, res) => {
  const db = getDb();
  const items = db.prepare(`
    SELECT rp.*, b.title, b.author, b.cover_url, b.pages as total_pages, c.name as category_name
    FROM reading_progress rp JOIN books b ON rp.book_id = b.id LEFT JOIN categories c ON b.category_id = c.id
    WHERE rp.user_id = ? ORDER BY rp.updated_at DESC
  `).all(req.userId);
  res.json(items);
});

router.post('/reading-progress', requireAuth, (req, res) => {
  const db = getDb();
  const { book_id, pages_read, status } = req.body;
  const book = db.prepare('SELECT pages FROM books WHERE id = ?').get(book_id);
  const percentage = book && book.pages ? Math.min(100, (pages_read / book.pages) * 100) : 0;
  try {
    db.prepare(`
      INSERT INTO reading_progress (user_id, book_id, pages_read, percentage, status, updated_at)
      VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
      ON CONFLICT(user_id, book_id) DO UPDATE SET pages_read=?, percentage=?, status=?, updated_at=CURRENT_TIMESTAMP
    `).run(req.userId, book_id, pages_read, percentage, status || 'reading', pages_read, percentage, status || 'reading');
    res.json({ success: true, percentage });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Reviews
router.get('/reviews/:book_id', (req, res) => {
  const db = getDb();
  const reviews = db.prepare(`
    SELECT r.*, u.name as user_name, u.avatar as user_avatar
    FROM reviews r JOIN users u ON r.user_id = u.id
    WHERE r.book_id = ? ORDER BY r.created_at DESC
  `).all(req.params.book_id);
  res.json(reviews);
});

router.post('/reviews', requireAuth, (req, res) => {
  const db = getDb();
  const { book_id, rating, body } = req.body;
  if (!rating || rating < 1 || rating > 5) return res.status(400).json({ error: 'Rating must be 1-5' });
  try {
    db.prepare('INSERT OR REPLACE INTO reviews (user_id, book_id, rating, body) VALUES (?, ?, ?, ?)').run(req.userId, book_id, rating, body);
    // Update book rating
    const stats = db.prepare('SELECT AVG(rating) as avg, COUNT(*) as cnt FROM reviews WHERE book_id = ?').get(book_id);
    db.prepare('UPDATE books SET rating = ?, rating_count = ? WHERE id = ?').run(Math.round(stats.avg * 10) / 10, stats.cnt, book_id);
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Admin: users list
router.get('/admin/users', requireAuth, requireAdmin, (req, res) => {
  const db = getDb();
  const users = db.prepare('SELECT id, name, email, role, avatar, created_at FROM users ORDER BY created_at DESC').all();
  res.json(users);
});

router.delete('/admin/users/:id', requireAuth, requireAdmin, (req, res) => {
  const db = getDb();
  db.prepare('DELETE FROM users WHERE id = ? AND role != ?').run(req.params.id, 'admin');
  res.json({ success: true });
});

// Admin: stats
router.get('/admin/stats', requireAuth, requireAdmin, (req, res) => {
  const db = getDb();
  const stats = {
    total_books: db.prepare('SELECT COUNT(*) as c FROM books').get().c,
    total_users: db.prepare('SELECT COUNT(*) as c FROM users').get().c,
    total_reviews: db.prepare('SELECT COUNT(*) as c FROM reviews').get().c,
    total_categories: db.prepare('SELECT COUNT(*) as c FROM categories').get().c,
    recent_books: db.prepare('SELECT b.*, c.name as category_name FROM books b LEFT JOIN categories c ON b.category_id = c.id ORDER BY b.created_at DESC LIMIT 5').all(),
    recent_users: db.prepare('SELECT id, name, email, role, created_at FROM users ORDER BY created_at DESC LIMIT 5').all(),
  };
  res.json(stats);
});

function requireAdmin(req, res, next) {
  if (req.userRole !== 'admin') return res.status(403).json({ error: 'Admin only' });
  next();
}

module.exports = router;
