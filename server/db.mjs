// Base de données des réservations (SQLite intégré à Node.js ≥ 22).
import { DatabaseSync } from 'node:sqlite';
import { scryptSync, randomBytes, timingSafeEqual, createHash } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const DB_PATH = process.env.DB_PATH || path.join(ROOT, 'data', 'reservations.db');

export function openDb(file = DB_PATH) {
  if (file !== ':memory:') mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS admins (
      id INTEGER PRIMARY KEY,
      username TEXT NOT NULL UNIQUE,
      salt TEXT NOT NULL,
      hash TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      admin_id INTEGER NOT NULL REFERENCES admins(id) ON DELETE CASCADE,
      expires_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS bookings (
      id INTEGER PRIMARY KEY,
      ref TEXT NOT NULL UNIQUE,
      kind TEXT NOT NULL DEFAULT 'booking',      -- booking | block
      soin_slug TEXT, option_index INTEGER,
      soin_name TEXT, option_label TEXT, price INTEGER,
      day TEXT NOT NULL,                          -- YYYY-MM-DD (heure de Lausanne)
      start_min INTEGER NOT NULL,                 -- minutes depuis minuit
      minutes INTEGER NOT NULL,
      name TEXT, phone TEXT, email TEXT, note TEXT,
      status TEXT NOT NULL DEFAULT 'confirmed',  -- confirmed | cancelled | done
      source TEXT NOT NULL DEFAULT 'online',     -- online | admin
      seen INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS bookings_day ON bookings(day);
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);
  // Congés sur plusieurs jours : les jours d’un même congé partagent un groupe (ajouté aux bases existantes)
  if (!db.prepare('PRAGMA table_info(bookings)').all().some(c => c.name === 'grp')) db.exec('ALTER TABLE bookings ADD COLUMN grp TEXT');
  return db;
}

export const getSetting = (db, key) => db.prepare('SELECT value FROM settings WHERE key = ?').get(key)?.value ?? null;
export const setSetting = (db, key, value) => db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').run(key, value);

const hashWith = (password, salt) => scryptSync(String(password), salt, 64, { N: 16384, r: 8, p: 1 }).toString('hex');

export function setAdmin(db, username, password) {
  if (!/^[\w.@-]{3,40}$/.test(username)) throw new Error('Identifiant invalide (3 à 40 caractères : lettres, chiffres, . _ @ -).');
  if (String(password).length < 10) throw new Error('Le mot de passe doit contenir au moins 10 caractères.');
  const salt = randomBytes(16).toString('hex');
  const hash = hashWith(password, salt);
  db.prepare(`INSERT INTO admins (username, salt, hash) VALUES (?, ?, ?)
              ON CONFLICT(username) DO UPDATE SET salt = excluded.salt, hash = excluded.hash`).run(username, salt, hash);
  // Un changement de mot de passe ferme les sessions ouvertes.
  db.prepare('DELETE FROM sessions WHERE admin_id = (SELECT id FROM admins WHERE username = ?)').run(username);
}

// Toujours le même coût, que l’identifiant existe ou non.
const DUMMY = { salt: '00'.repeat(16), hash: '00'.repeat(64) };
export function verifyAdmin(db, username, password) {
  const row = db.prepare('SELECT id, salt, hash FROM admins WHERE username = ?').get(String(username)) || DUMMY;
  const ok = timingSafeEqual(Buffer.from(hashWith(password, row.salt), 'hex'), Buffer.from(row.hash, 'hex'));
  return ok && row.id ? row.id : null;
}

export const tokenHash = t => createHash('sha256').update(t).digest('hex');
export function createSession(db, adminId, ttlMs) {
  const token = randomBytes(32).toString('base64url');
  db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(Date.now());
  db.prepare('INSERT INTO sessions (token_hash, admin_id, expires_at) VALUES (?, ?, ?)').run(tokenHash(token), adminId, Date.now() + ttlMs);
  return token;
}
export function sessionAdmin(db, token) {
  if (!token) return null;
  return db.prepare(`SELECT a.id, a.username FROM sessions s JOIN admins a ON a.id = s.admin_id
                     WHERE s.token_hash = ? AND s.expires_at > ?`).get(tokenHash(token), Date.now()) || null;
}
export const deleteSession = (db, token) => token && db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash(token));
export const adminCount = db => db.prepare('SELECT COUNT(*) AS n FROM admins').get().n;
