const path = require('path');
const Database = require('better-sqlite3');

let db;
let IMAGE_DIR;

function init(userDataPath) {
  const DB_PATH = path.join(userDataPath, 'data.db');
  IMAGE_DIR = path.join(userDataPath, 'images');
  db = new Database(DB_PATH);
  db.pragma('journal_mode = WAL');

  db.exec(`
    CREATE TABLE IF NOT EXISTS clips (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL CHECK(type IN ('text', 'image')),
      content TEXT NOT NULL,
      pinned INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);

  const fs = require('fs');
  if (!fs.existsSync(IMAGE_DIR)) {
    fs.mkdirSync(IMAGE_DIR, { recursive: true });
  }
}

// --- clips CRUD ---

function insertClip(type, content) {
  const stmt = db.prepare(
    'INSERT INTO clips (type, content, created_at) VALUES (?, ?, ?)'
  );
  return stmt.run(type, content, new Date().toISOString());
}

function getLastClip() {
  return db.prepare(
    'SELECT content FROM clips ORDER BY id DESC LIMIT 1'
  ).get();
}

function getClips(search) {
  let sql = 'SELECT * FROM clips WHERE 1=1';
  const params = [];

  if (search && search.trim()) {
    sql += ' AND type = \'text\' AND content LIKE ?';
    params.push(`%${search.trim()}%`);
  }

  sql += ' ORDER BY pinned DESC, created_at DESC';

  if (!search) {
    sql += ' LIMIT 200';
  }

  return db.prepare(sql).all(...params);
}

function togglePin(id) {
  const row = db.prepare('SELECT pinned FROM clips WHERE id = ?').get(id);
  if (!row) return;
  const newPinned = row.pinned ? 0 : 1;
  db.prepare('UPDATE clips SET pinned = ? WHERE id = ?').run(newPinned, id);
}

function deleteClip(id) {
  const row = db.prepare('SELECT * FROM clips WHERE id = ?').get(id);
  if (!row) return;
  if (row.type === 'image') {
    try {
      require('fs').unlinkSync(row.content);
    } catch (_) { /* 文件已不存在 */ }
  }
  db.prepare('DELETE FROM clips WHERE id = ?').run(id);
}

function getClipById(id) {
  return db.prepare('SELECT * FROM clips WHERE id = ?').get(id);
}

// --- settings ---

function getSetting(key, defaultValue) {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key);
  return row ? row.value : defaultValue;
}

function saveSetting(key, value) {
  db.prepare(
    'INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)'
  ).run(key, String(value));
}

// --- cleanup ---

function cleanExpired(days) {
  const cutoff = new Date(
    Date.now() - days * 24 * 60 * 60 * 1000
  ).toISOString();

  const expired = db.prepare(
    'SELECT * FROM clips WHERE pinned = 0 AND created_at < ?'
  ).all(cutoff);

  for (const row of expired) {
    if (row.type === 'image') {
      try {
        require('fs').unlinkSync(row.content);
      } catch (_) {}
    }
  }

  db.prepare(
    'DELETE FROM clips WHERE pinned = 0 AND created_at < ?'
  ).run(cutoff);
}

module.exports = { init, insertClip, getLastClip, getClips, togglePin, deleteClip, getClipById, getSetting, saveSetting, cleanExpired, get IMAGE_DIR() { return IMAGE_DIR; } };
