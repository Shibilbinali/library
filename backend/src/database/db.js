const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

const DB_PATH = path.join(__dirname, '../../library.db');
const SCHEMA_PATH = path.join(__dirname, 'schema.sql');

let db;

function getDb() {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
  }
  return db;
}

function initDb() {
  const db = getDb();
  const schema = fs.readFileSync(SCHEMA_PATH, 'utf8');
  db.exec(schema);
  return db;
}

function seedDb() {
  const db = initDb();

  // Categories
  const cats = [
    { name: 'Fiction', slug: 'fiction', icon: '📚', color: '#C9A227', description: 'Imaginative stories and narrative worlds' },
    { name: 'Science', slug: 'science', icon: '🔬', color: '#4A90E2', description: 'Explore the wonders of the natural world' },
    { name: 'Technology', slug: 'technology', icon: '💻', color: '#7B68EE', description: 'Innovation and digital frontiers' },
    { name: 'History', slug: 'history', icon: '🏛️', color: '#E27B4A', description: 'Chronicles of civilizations past' },
    { name: 'Biography', slug: 'biography', icon: '👤', color: '#4AE2B9', description: 'Lives that shaped the world' },
    { name: 'Philosophy', slug: 'philosophy', icon: '🧠', color: '#E24A90', description: 'Questions of existence and knowledge' },
    { name: 'Art & Design', slug: 'art-design', icon: '🎨', color: '#E2C44A', description: 'Creativity and visual expression' },
    { name: 'Psychology', slug: 'psychology', icon: '🧩', color: '#4AE24A', description: 'Mind, behavior, and the human condition' },
  ];

  const insertCat = db.prepare(`INSERT OR IGNORE INTO categories (name, slug, icon, color, description) VALUES (?, ?, ?, ?, ?)`);
  cats.forEach(c => insertCat.run(c.name, c.slug, c.icon, c.color, c.description));

  // Admin user
  const adminHash = bcrypt.hashSync('admin123', 10);
  const userHash = bcrypt.hashSync('user123', 10);
  const insertUser = db.prepare(`INSERT OR IGNORE INTO users (name, email, password_hash, role, avatar) VALUES (?, ?, ?, ?, ?)`);
  insertUser.run('Admin User', 'admin@library.com', adminHash, 'admin', 'https://api.dicebear.com/7.x/avataaars/svg?seed=admin');
  insertUser.run('Jane Reader', 'jane@example.com', userHash, 'user', 'https://api.dicebear.com/7.x/avataaars/svg?seed=jane');
  insertUser.run('Marcus Chen', 'marcus@example.com', userHash, 'user', 'https://api.dicebear.com/7.x/avataaars/svg?seed=marcus');

  // Books data
  const books = [
    // Fiction
    { title: 'The Midnight Library', author: 'Matt Haig', category: 'fiction', rating: 4.8, pages: 304, year: 2020, featured: 1, trending: 1, isbn: '978-0525559474', desc: 'Between life and death there is a library, and within that library, the shelves go on forever. Every book provides a chance to try another life you could have lived.', tags: 'magical realism,philosophy,life' },
    { title: 'Project Hail Mary', author: 'Andy Weir', category: 'fiction', rating: 4.9, pages: 476, year: 2021, featured: 1, trending: 1, isbn: '978-0593135204', desc: 'A lone astronaut must save the earth from disaster. An irresistible story of discovery, speculation, and survival in the best tradition of hard SF.', tags: 'space,sci-fi,survival' },
    { title: 'The Name of the Wind', author: 'Patrick Rothfuss', category: 'fiction', rating: 4.7, pages: 662, year: 2007, featured: 0, trending: 1, isbn: '978-0756404079', desc: 'A legendary magician recounts his extraordinary life, revealing the truth behind his mysterious past.', tags: 'fantasy,magic,adventure' },
    { title: 'Dune', author: 'Frank Herbert', category: 'fiction', rating: 4.8, pages: 688, year: 1965, featured: 1, trending: 0, isbn: '978-0441013593', desc: 'Set in the distant future amidst a feudal interstellar society, Dune tells the story of young Paul Atreides on a desert planet of immense strategic importance.', tags: 'sci-fi,politics,ecology' },
    { title: 'The Alchemist', author: 'Paulo Coelho', category: 'fiction', rating: 4.6, pages: 208, year: 1988, featured: 0, trending: 0, isbn: '978-0062315007', desc: "A shepherd boy's journey to find treasure leads to self-discovery in this beloved philosophical novel.", tags: 'philosophy,journey,spiritual' },
    { title: 'Atomic Habits', author: 'James Clear', category: 'fiction', rating: 4.7, pages: 320, year: 2018, featured: 0, trending: 1, isbn: '978-0735211292', desc: 'An easy and proven way to build good habits and break bad ones. Transform your life with tiny changes.', tags: 'self-help,productivity,habits' },
    { title: '1984', author: 'George Orwell', category: 'fiction', rating: 4.8, pages: 328, year: 1949, featured: 0, new_arrival: 0, isbn: '978-0451524935', desc: 'A dystopian masterpiece depicting a terrifying future of totalitarian surveillance and control.', tags: 'dystopia,politics,classic' },
    { title: 'The Great Gatsby', author: 'F. Scott Fitzgerald', category: 'fiction', rating: 4.5, pages: 180, year: 1925, featured: 0, new_arrival: 0, isbn: '978-0743273565', desc: "Set in the Jazz Age, Fitzgerald's masterpiece explores themes of wealth, love, and the American Dream.", tags: 'classic,american,drama' },

    // Science
    { title: 'A Brief History of Time', author: 'Stephen Hawking', category: 'science', rating: 4.7, pages: 212, year: 1988, featured: 1, trending: 0, isbn: '978-0553380163', desc: "Hawking's landmark exploration of cosmology, from the Big Bang to black holes, written for general readers.", tags: 'cosmology,physics,universe' },
    { title: 'The Selfish Gene', author: 'Richard Dawkins', category: 'science', rating: 4.6, pages: 360, year: 1976, featured: 0, trending: 0, isbn: '978-0198788607', desc: "Dawkins' groundbreaking argument that evolution is best understood at the level of the gene.", tags: 'evolution,biology,genetics' },
    { title: 'Sapiens', author: 'Yuval Noah Harari', category: 'science', rating: 4.8, pages: 443, year: 2011, featured: 1, trending: 1, new_arrival: 0, isbn: '978-0062316097', desc: 'A sweeping narrative of human history, from prehistoric hunter-gatherers to the modern era.', tags: 'history,anthropology,humanity' },
    { title: 'The Gene', author: 'Siddhartha Mukherjee', category: 'science', rating: 4.7, pages: 592, year: 2016, featured: 0, new_arrival: 1, isbn: '978-1476733500', desc: 'An intimate history of the gene that explores its past, present, and extraordinary future.', tags: 'genetics,biology,medicine' },

    // Technology
    { title: 'Clean Code', author: 'Robert C. Martin', category: 'technology', rating: 4.7, pages: 464, year: 2008, featured: 1, trending: 0, isbn: '978-0132350884', desc: 'A handbook of agile software craftsmanship. Every programmer should read this book.', tags: 'programming,software,craftsmanship' },
    { title: 'The Pragmatic Programmer', author: 'David Thomas', category: 'technology', rating: 4.8, pages: 352, year: 1999, featured: 0, trending: 1, isbn: '978-0201616224', desc: 'Guides you through software development from a broad perspective, emphasizing practical techniques.', tags: 'programming,career,software' },
    { title: 'Zero to One', author: 'Peter Thiel', category: 'technology', rating: 4.6, pages: 224, year: 2014, featured: 0, new_arrival: 0, isbn: '978-0804139021', desc: 'Notes on startups, or how to build the future. Contrarian thinking about innovation and entrepreneurship.', tags: 'startups,entrepreneurship,innovation' },
    { title: 'The Innovators', author: 'Walter Isaacson', category: 'technology', rating: 4.7, pages: 560, year: 2014, featured: 0, new_arrival: 1, isbn: '978-1476708706', desc: 'How a group of hackers, geniuses, and geeks created the digital revolution.', tags: 'history,innovation,computing' },

    // History
    { title: 'Guns, Germs, and Steel', author: 'Jared Diamond', category: 'history', rating: 4.6, pages: 480, year: 1997, featured: 0, trending: 0, isbn: '978-0393317558', desc: "Why did Eurasian civilizations conquer others rather than vice versa? Diamond's answer rewrites history.", tags: 'anthropology,civilization,society' },
    { title: 'The Silk Roads', author: 'Peter Frankopan', category: 'history', rating: 4.7, pages: 672, year: 2015, featured: 1, new_arrival: 0, isbn: '978-1101912379', desc: 'A new history of the world told through the trade routes that connected East and West.', tags: 'trade,civilization,global' },
    { title: 'SPQR', author: 'Mary Beard', category: 'history', rating: 4.6, pages: 608, year: 2015, featured: 0, new_arrival: 1, isbn: '978-0871404237', desc: 'A history of Rome like no other—comprehensive, lively, and deeply human.', tags: 'rome,ancient,civilization' },
    { title: 'The Rise and Fall of the Third Reich', author: 'William L. Shirer', category: 'history', rating: 4.8, pages: 1280, year: 1960, featured: 0, trending: 0, isbn: '978-1451651683', desc: 'The definitive history of Nazi Germany, written by a journalist who witnessed it firsthand.', tags: 'wwii,germany,politics' },

    // Biography
    { title: 'Steve Jobs', author: 'Walter Isaacson', category: 'biography', rating: 4.7, pages: 656, year: 2011, featured: 1, trending: 0, isbn: '978-1451648539', desc: "Based on over forty interviews with Jobs himself, this is the biography of one of history's greatest innovators.", tags: 'apple,technology,leadership' },
    { title: 'Becoming', author: 'Michelle Obama', category: 'biography', rating: 4.8, pages: 448, year: 2018, featured: 0, trending: 1, new_arrival: 0, isbn: '978-1524763138', desc: "Michelle Obama's intimate, powerful memoir about her journey from the South Side of Chicago to the White House.", tags: 'politics,women,identity' },
    { title: 'Elon Musk', author: 'Walter Isaacson', category: 'biography', rating: 4.5, pages: 688, year: 2023, featured: 1, new_arrival: 1, isbn: '978-1982181284', desc: "The story of one of the most fascinating and controversial entrepreneurs of the 21st century.", tags: 'entrepreneurship,technology,innovation' },
    { title: 'The Diary of a Young Girl', author: 'Anne Frank', category: 'biography', rating: 4.9, pages: 340, year: 1947, featured: 0, trending: 0, isbn: '978-0553296983', desc: 'The moving and tragic account of a Jewish girl hiding from the Nazis in wartime Amsterdam.', tags: 'wwii,history,youth' },

    // Philosophy
    { title: 'Meditations', author: 'Marcus Aurelius', category: 'philosophy', rating: 4.8, pages: 256, year: 180, featured: 1, trending: 1, isbn: '978-0812968255', desc: "The private thoughts of one of Rome's greatest emperors, offering timeless wisdom on virtue and resilience.", tags: 'stoicism,wisdom,ancient' },
    { title: 'The Republic', author: 'Plato', category: 'philosophy', rating: 4.6, pages: 416, year: -380, featured: 0, trending: 0, isbn: '978-0140455113', desc: 'Plato\'s masterwork explores justice, beauty, and equality, and features a discussion of the perfect state.', tags: 'politics,justice,ancient' },
    { title: 'Thinking, Fast and Slow', author: 'Daniel Kahneman', category: 'philosophy', rating: 4.7, pages: 499, year: 2011, featured: 0, new_arrival: 0, isbn: '978-0374533557', desc: "Nobel laureate Kahneman's exploration of the two systems that drive the way we think.", tags: 'psychology,decision-making,behavior' },
    { title: 'Man\'s Search for Meaning', author: 'Viktor Frankl', category: 'philosophy', rating: 4.9, pages: 165, year: 1946, featured: 0, trending: 1, isbn: '978-0807014295', desc: 'A profound memoir and psychological exploration of finding meaning in the darkest circumstances.', tags: 'meaning,resilience,psychology' },

    // Art & Design
    { title: 'The Elements of Typographic Style', author: 'Robert Bringhurst', category: 'art-design', rating: 4.8, pages: 398, year: 1992, featured: 0, new_arrival: 0, isbn: '978-0881792126', desc: 'The definitive book on typography and type design. A must-read for designers.', tags: 'typography,design,classic' },
    { title: 'Steal Like an Artist', author: 'Austin Kleon', category: 'art-design', rating: 4.6, pages: 160, year: 2012, featured: 0, trending: 0, new_arrival: 1, isbn: '978-0761169253', desc: 'A guide to creativity that shows how ordinary people can produce extraordinary work.', tags: 'creativity,inspiration,art' },
    { title: 'The Design of Everyday Things', author: 'Don Norman', category: 'art-design', rating: 4.7, pages: 368, year: 1988, featured: 1, trending: 0, isbn: '978-0465050659', desc: 'A powerful primer on making products understandable and usable, now a design classic.', tags: 'ux,psychology,design' },

    // Psychology
    { title: 'The Power of Now', author: 'Eckhart Tolle', category: 'psychology', rating: 4.6, pages: 236, year: 1997, featured: 0, trending: 0, new_arrival: 0, isbn: '978-1577314806', desc: "Tolle's spiritual guide to living in the present moment and freeing yourself from the pain of the past.", tags: 'mindfulness,spirituality,self-help' },
    { title: 'Influence', author: 'Robert Cialdini', category: 'psychology', rating: 4.7, pages: 336, year: 1984, featured: 0, trending: 1, new_arrival: 1, isbn: '978-0062937650', desc: 'The psychology of persuasion. Explores the six universal principles that guide human behavior.', tags: 'persuasion,marketing,behavior' },

    // Free Classic Books (Project Gutenberg)
    { title: 'The Adventures of Sherlock Holmes', author: 'Arthur Conan Doyle', category: 'fiction', rating: 4.8, pages: 307, year: 1892, featured: 1, trending: 0, new_arrival: 1, isbn: '9780140437713', desc: 'A collection of twelve stories of Arthur Conan Doyle’s famous consulting detective Sherlock Holmes and his companion Dr. John H. Watson.', tags: 'classic,detective,mystery,free', read_url: 'https://www.gutenberg.org/files/1661/1661-h/1661-h.htm' },
    { title: 'Pride and Prejudice', author: 'Jane Austen', category: 'fiction', rating: 4.9, pages: 279, year: 1813, featured: 1, trending: 1, new_arrival: 1, isbn: '9780141439518', desc: 'The romantic clash between the opinionated Elizabeth Bennet and her proud beau, Mr. Darcy, in Jane Austen’s classic novel.', tags: 'classic,romance,society,free', read_url: 'https://www.gutenberg.org/files/1342/1342-h/1342-h.htm' },
    { title: 'Frankenstein', author: 'Mary Shelley', category: 'fiction', rating: 4.7, pages: 166, year: 1818, featured: 0, trending: 0, new_arrival: 1, isbn: '9780141439471', desc: 'A young scientist creates a grotesque but sapient creature in an unorthodox scientific experiment, with tragic consequences.', tags: 'classic,horror,sci-fi,free', read_url: 'https://www.gutenberg.org/files/84/84-h/84-h.htm' },
    { title: 'Dracula', author: 'Bram Stoker', category: 'fiction', rating: 4.8, pages: 418, year: 1897, featured: 0, trending: 1, new_arrival: 1, isbn: '9780141439846', desc: 'The gothic horror masterpiece that introduced the legendary Count Dracula and established many conventions of subsequent vampire fantasy.', tags: 'classic,horror,gothic,free', read_url: 'https://www.gutenberg.org/files/345/345-h/345-h.htm' },
    { title: 'Alice\'s Adventures in Wonderland', author: 'Lewis Carroll', category: 'fiction', rating: 4.7, pages: 104, year: 1865, featured: 0, trending: 0, new_arrival: 1, isbn: '9780199538508', desc: 'A young girl named Alice falls through a rabbit hole into a subterranean fantasy world populated by peculiar, anthropomorphic creatures.', tags: 'classic,fantasy,children,free', read_url: 'https://www.gutenberg.org/files/11/11-h/11-h.htm' },
    { title: 'The Metamorphosis', author: 'Franz Kafka', category: 'fiction', rating: 4.8, pages: 82, year: 1915, featured: 1, trending: 0, new_arrival: 1, isbn: '9780553213690', desc: 'The story of salesman Gregor Samsa, who wakes up one morning to find himself inexplicably transformed into a huge insect.', tags: 'classic,philosophy,existential,free', read_url: 'https://www.gutenberg.org/files/5200/5200-h/5200-h.htm' }
  ];

  const getCatId = db.prepare('SELECT id FROM categories WHERE slug = ?');
  const insertBook = db.prepare(`
    INSERT OR IGNORE INTO books (title, author, cover_url, description, category_id, rating, pages, published_year, isbn, tags, is_featured, is_trending, is_new_arrival, rating_count, read_url)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  books.forEach(b => {
    const cat = getCatId.get(b.category);
    const coverUrl = `https://covers.openlibrary.org/b/isbn/${b.isbn}-L.jpg`;
    insertBook.run(
      b.title, b.author, coverUrl, b.desc,
      cat ? cat.id : 1,
      b.rating, b.pages, b.year, b.isbn, b.tags,
      b.featured || 0, b.trending || 0, b.new_arrival || 0,
      Math.floor(Math.random() * 5000) + 500,
      b.read_url || null
    );
  });

  // Sample reviews
  const books_db = db.prepare('SELECT id FROM books LIMIT 10').all();
  const users_db = db.prepare('SELECT id FROM users WHERE role = ?').all('user');
  const insertReview = db.prepare(`INSERT OR IGNORE INTO reviews (user_id, book_id, rating, body) VALUES (?, ?, ?, ?)`);
  const reviewBodies = [
    "Absolutely transformative. This book changed the way I see the world.",
    "A masterpiece of storytelling. Couldn't put it down.",
    "Dense but rewarding. Every page reveals something new.",
    "Beautifully written. The prose is poetry in itself.",
    "Required reading for anyone curious about the world.",
    "A profound journey that stays with you long after the last page.",
    "Insightful, challenging, and deeply moving.",
    "One of the best books I've read this decade.",
  ];

  books_db.forEach((book, bi) => {
    users_db.forEach((user, ui) => {
      const rating = Math.floor(Math.random() * 2) + 4;
      const body = reviewBodies[(bi + ui) % reviewBodies.length];
      insertReview.run(user.id, book.id, rating, body);
    });
  });

  console.log('✅ Database seeded successfully!');
}

module.exports = { getDb, initDb, seedDb };
