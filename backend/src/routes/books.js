const express = require('express');
const router = express.Router();
const { getDb } = require('../database/db');
const { requireAuth } = require('./auth');

// GET /api/books — list with filter, sort, paginate
router.get('/', (req, res) => {
  try {
    const db = getDb();
    const { category, search, sort = 'rating', order = 'desc', page = 1, limit = 12, featured, trending, new_arrival } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    let where = [];
    let params = [];

    if (category) { where.push('c.slug = ?'); params.push(category); }
    if (search) { where.push('(b.title LIKE ? OR b.author LIKE ? OR b.tags LIKE ?)'); params.push(`%${search}%`, `%${search}%`, `%${search}%`); }
    if (featured === 'true') { where.push('b.is_featured = 1'); }
    if (trending === 'true') { where.push('b.is_trending = 1'); }
    if (new_arrival === 'true') { where.push('b.is_new_arrival = 1'); }

    const whereClause = where.length ? 'WHERE ' + where.join(' AND ') : '';
    const validSorts = { rating: 'b.rating', title: 'b.title', year: 'b.published_year', pages: 'b.pages' };
    const sortCol = validSorts[sort] || 'b.rating';
    const orderDir = order === 'asc' ? 'ASC' : 'DESC';

    const sql = `
      SELECT b.*, c.name as category_name, c.slug as category_slug, c.color as category_color
      FROM books b
      LEFT JOIN categories c ON b.category_id = c.id
      ${whereClause}
      ORDER BY ${sortCol} ${orderDir}
      LIMIT ? OFFSET ?
    `;
    const countSql = `SELECT COUNT(*) as total FROM books b LEFT JOIN categories c ON b.category_id = c.id ${whereClause}`;

    const books = db.prepare(sql).all(...params, parseInt(limit), offset);
    const { total } = db.prepare(countSql).get(...params);

    res.json({ books, total, page: parseInt(page), pages: Math.ceil(total / parseInt(limit)) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/books/:id
router.get('/:id', (req, res) => {
  try {
    const db = getDb();
    const book = db.prepare(`
      SELECT b.*, c.name as category_name, c.slug as category_slug, c.color as category_color
      FROM books b LEFT JOIN categories c ON b.category_id = c.id
      WHERE b.id = ?
    `).get(req.params.id);
    if (!book) return res.status(404).json({ error: 'Book not found' });

    const reviews = db.prepare(`
      SELECT r.*, u.name as user_name, u.avatar as user_avatar
      FROM reviews r JOIN users u ON r.user_id = u.id
      WHERE r.book_id = ? ORDER BY r.created_at DESC
    `).all(req.params.id);

    res.json({ ...book, reviews });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/books — admin only
router.post('/', requireAuth, requireAdmin, (req, res) => {
  try {
    const db = getDb();
    const { title, author, cover_url, description, category_id, pages, published_year, isbn, tags, is_featured, is_trending, is_new_arrival } = req.body;
    const result = db.prepare(`
      INSERT INTO books (title, author, cover_url, description, category_id, pages, published_year, isbn, tags, is_featured, is_trending, is_new_arrival)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(title, author, cover_url, description, category_id, pages, published_year, isbn, tags, is_featured || 0, is_trending || 0, is_new_arrival || 0);
    const book = db.prepare('SELECT * FROM books WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(book);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/books/:id — admin only
router.put('/:id', requireAuth, requireAdmin, (req, res) => {
  try {
    const db = getDb();
    const { title, author, cover_url, description, category_id, pages, published_year, isbn, tags, is_featured, is_trending, is_new_arrival } = req.body;
    db.prepare(`
      UPDATE books SET title=?, author=?, cover_url=?, description=?, category_id=?, pages=?, published_year=?, isbn=?, tags=?, is_featured=?, is_trending=?, is_new_arrival=?
      WHERE id = ?
    `).run(title, author, cover_url, description, category_id, pages, published_year, isbn, tags, is_featured || 0, is_trending || 0, is_new_arrival || 0, req.params.id);
    const book = db.prepare('SELECT * FROM books WHERE id = ?').get(req.params.id);
    res.json(book);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/books/:id — admin only
router.delete('/:id', requireAuth, requireAdmin, (req, res) => {
  try {
    const db = getDb();
    db.prepare('DELETE FROM books WHERE id = ?').run(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

function requireAdmin(req, res, next) {
  if (req.userRole !== 'admin') return res.status(403).json({ error: 'Admin only' });
  next();
}

module.exports = router;
