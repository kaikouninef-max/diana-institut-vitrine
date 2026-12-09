// Serveur du site Diana : pages statiques (dist/) + API de réservation.
// Usage : node server.mjs   →   http://127.0.0.1:4173
// Variables : PORT, HOST, DB_PATH, COOKIE_SECURE=1 (derrière HTTPS)
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { soins, agenda } from './data/soins.mjs';
import { openDb, verifyAdmin, createSession, sessionAdmin, deleteSession, adminCount, getSetting, setSetting } from './server/db.mjs';
import { calendarFeed } from './server/ics.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.join(ROOT, 'dist');
const PORT = Number(process.env.PORT) || 4173;
const HOST = process.env.HOST || '127.0.0.1';
const SESSION_TTL = 12 * 3600 * 1000;
const COOKIE = 'diana_admin';
const db = openDb();

// ------------------------------------------------------------------ Temps (Lausanne)
const TZ = 'Europe/Zurich';
const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
function nowLocal() {
  const p = Object.fromEntries(fmt.formatToParts(new Date()).map(x => [x.type, x.value]));
  return { day: `${p.year}-${p.month}-${p.day}`, min: Number(p.hour) * 60 + Number(p.minute) };
}
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const dayNum = d => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / 86400000;
const validDay = d => DAY_RE.test(d) && new Date(dayNum(d) * 86400000).toISOString().slice(0, 10) === d;
const weekday = d => new Date(dayNum(d) * 86400000).getUTCDay();
const toMin = hhmm => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
const hhmm = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const absMin = (day, min) => dayNum(day) * 1440 + min;

// ------------------------------------------------------------------ Créneaux
function busyIntervals(day, excludeId = null) {
  return db.prepare(`SELECT id, kind, start_min, minutes FROM bookings WHERE day = ? AND status != 'cancelled'`).all(day)
    .filter(b => b.id !== excludeId)
    .map(b => [b.start_min, b.start_min + b.minutes + (b.kind === 'booking' ? agenda.bufferMinutes : 0)]);
}
function availability(day, minutes) {
  if (!validDay(day)) return [];
  const hours = agenda.hours[weekday(day)];
  if (!hours) return [];
  const now = nowLocal();
  const nowAbs = absMin(now.day, now.min);
  if (dayNum(day) > dayNum(now.day) + agenda.maxDaysAhead) return [];
  const [open, close] = hours.map(toMin);
  const busy = busyIntervals(day);
  const slots = [];
  for (let t = open; t + minutes <= close; t += agenda.slotStep) {
    if (absMin(day, t) < nowAbs + agenda.minNoticeHours * 60) continue;
    const end = t + minutes + agenda.bufferMinutes;
    if (busy.some(([s, e]) => t < e && end > s)) continue;
    slots.push(hhmm(t));
  }
  return slots;
}
const findOption = (slug, idx) => { const s = soins.find(x => x.slug === slug); const o = s?.options[Number(idx)]; return s && o ? { s, o } : null; };

// ------------------------------------------------------------------ Outils HTTP
const MIME = { '.ics': 'text/calendar; charset=utf-8', '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png', '.ttf': 'font/ttf', '.json': 'application/json', '.ico': 'image/x-icon' };
const SECURITY = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'DENY',
  'Content-Security-Policy': "default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; connect-src 'self'; font-src 'self'; frame-src https://www.google.com https://maps.google.com; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
};
function send(res, status, body, headers = {}) {
  res.writeHead(status, { ...SECURITY, ...headers });
  res.end(body);
}
const json = (res, status, data, headers = {}) => send(res, status, JSON.stringify(data), { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers });
const fail = (res, status, message) => json(res, status, { error: message });

async function readJson(req, limit = 10_000) {
  if (!String(req.headers['content-type'] || '').startsWith('application/json')) throw Object.assign(new Error('Format attendu : JSON.'), { status: 415 });
  let size = 0; const chunks = [];
  for await (const c of req) { size += c.length; if (size > limit) throw Object.assign(new Error('Requête trop volumineuse.'), { status: 413 }); chunks.push(c); }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); } catch { throw Object.assign(new Error('JSON invalide.'), { status: 400 }); }
}
const cookies = req => Object.fromEntries(String(req.headers.cookie || '').split(';').map(c => c.trim().split('=')).filter(p => p[0]).map(([k, ...v]) => [k, decodeURIComponent(v.join('='))]));
// Derrière un relais HTTPS (Infomaniak, Nginx…), TRUST_PROXY=1 : l’adresse du visiteur et le domaine viennent des en-têtes du relais.
const TRUST_PROXY = process.env.TRUST_PROXY === '1';
const firstHeader = v => String(v || '').split(',')[0].trim();
const ipOf = req => {
  if (TRUST_PROXY && req.headers['x-forwarded-for']) return String(req.headers['x-forwarded-for']).split(',').pop().trim() || 'unknown';
  return req.socket.remoteAddress || 'unknown';
};
const hostOf = req => (TRUST_PROXY && firstHeader(req.headers['x-forwarded-host'])) || req.headers.host || '';
const secure = req => process.env.COOKIE_SECURE === '1' || req.headers['x-forwarded-proto'] === 'https';
// Bloque les requêtes d’écriture venues d’un autre site.
function sameOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  try {
    const host = new URL(origin).host;
    if (host === hostOf(req) || host === req.headers.host) return true;
    return !!process.env.PUBLIC_URL && host === new URL(process.env.PUBLIC_URL).host;
  } catch { return false; }
}

// Limiteur simple en mémoire
const buckets = new Map();
function limited(key, max, windowMs) {
  const now = Date.now();
  const b = buckets.get(key) || { n: 0, reset: now + windowMs };
  if (now > b.reset) { b.n = 0; b.reset = now + windowMs; }
  b.n++; buckets.set(key, b);
  return b.n > max;
}
setInterval(() => { const now = Date.now(); for (const [k, b] of buckets) if (now > b.reset) buckets.delete(k); }, 600_000).unref();

// ------------------------------------------------------------------ Validation
const clean = (v, max) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max);
const PHONE_RE = /^[+0-9 ().\/-]{6,25}$/;
const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,20}$/;
function contactFields(body, required) {
  const name = clean(body.name, 80), phone = clean(body.phone, 25), email = clean(body.email, 254), note = clean(body.note, 500);
  if (required) {
    if (name.length < 2) throw Object.assign(new Error('Merci d’indiquer votre nom.'), { status: 400 });
    if (!PHONE_RE.test(phone)) throw Object.assign(new Error('Merci d’indiquer un numéro de téléphone valide.'), { status: 400 });
  } else if (phone && !PHONE_RE.test(phone)) throw Object.assign(new Error('Numéro de téléphone invalide.'), { status: 400 });
  if (email && !EMAIL_RE.test(email)) throw Object.assign(new Error('Adresse e-mail invalide.'), { status: 400 });
  return { name, phone, email, note };
}
const newRef = () => 'D-' + randomBytes(4).toString('hex').toUpperCase();
const publicBooking = b => ({ ...b, time: hhmm(b.start_min), end: hhmm(b.start_min + b.minutes), groupDays: b.grp ? db.prepare('SELECT COUNT(*) n FROM bookings WHERE grp = ?').get(b.grp).n : 0 });

function insertBooking(row, checkConflict) {
  db.exec('BEGIN IMMEDIATE');
  try {
    if (checkConflict && !checkConflict()) { db.exec('ROLLBACK'); return null; }
    const ref = newRef();
    const r = db.prepare(`INSERT INTO bookings (ref, kind, soin_slug, option_index, soin_name, option_label, price, day, start_min, minutes, name, phone, email, note, status, source, seen, grp)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'confirmed', ?, ?, ?)`)
      .run(ref, row.kind, row.soin_slug ?? null, row.option_index ?? null, row.soin_name ?? null, row.option_label ?? null, row.price ?? null, row.day, row.start_min, row.minutes, row.name ?? null, row.phone ?? null, row.email ?? null, row.note ?? null, row.source, row.source === 'admin' ? 1 : 0, row.grp ?? null);
    db.exec('COMMIT');
    return db.prepare('SELECT * FROM bookings WHERE id = ?').get(r.lastInsertRowid);
  } catch (e) { db.exec('ROLLBACK'); throw e; }
}

// ------------------------------------------------------------------ Abonnement calendrier (iPhone)
// Lien secret : quiconque le connaît voit l’agenda (noms et téléphones des clientes) → à garder pour soi.
function calendarToken(reset = false) {
  let t = reset ? null : getSetting(db, 'calendar_token');
  if (!t) { t = randomBytes(24).toString('base64url'); setSetting(db, 'calendar_token', t); }
  return t;
}
function publicOrigin(req) {
  if (process.env.PUBLIC_URL) return process.env.PUBLIC_URL.replace(/\/$/, '');
  return `${secure(req) ? 'https' : 'http'}://${hostOf(req)}`;
}
const calendarUrl = req => `${publicOrigin(req)}/agenda/${calendarToken()}.ics`;
function serveCalendar(req, res, token) {
  const expected = getSetting(db, 'calendar_token');
  const a = Buffer.from(String(token)), b = Buffer.from(String(expected || ''));
  if (!expected || a.length !== b.length || !timingSafeEqual(a, b)) return send(res, 404, 'Introuvable', { 'Content-Type': 'text/plain; charset=utf-8' });
  const today = nowLocal().day;
  const from = new Date((dayNum(today) - 60) * 86400000).toISOString().slice(0, 10);
  const to = new Date((dayNum(today) + 400) * 86400000).toISOString().slice(0, 10);
  const rows = db.prepare(`SELECT * FROM bookings WHERE day BETWEEN ? AND ? AND status != 'cancelled' ORDER BY day, start_min`).all(from, to);
  return send(res, 200, calendarFeed(rows, { host: String(hostOf(req) || 'diana').replace(/:\d+$/, '') }), { 'Content-Type': 'text/calendar; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' });
}

// ------------------------------------------------------------------ API
async function api(req, res, url) {
  const p = url.pathname;
  const m = req.method;
  if (m !== 'GET' && !sameOrigin(req)) return fail(res, 403, 'Origine refusée.');

  // ---- Public
  if (p === '/api/services' && m === 'GET') {
    return json(res, 200, { soins: soins.map(s => ({ slug: s.slug, cat: s.cat, name: s.name, showDuration: s.showDuration !== false, options: s.options })), agenda: { hours: agenda.hours, maxDaysAhead: agenda.maxDaysAhead }, today: nowLocal().day });
  }
  if (p === '/api/availability' && m === 'GET') {
    const found = findOption(url.searchParams.get('soin'), url.searchParams.get('f'));
    if (!found) return fail(res, 400, 'Soin inconnu.');
    const from = url.searchParams.get('from'), to = url.searchParams.get('to');
    if (from && to) { // résumé d’un mois : jours avec au moins un créneau
      if (!validDay(from) || !validDay(to) || dayNum(to) - dayNum(from) > 42) return fail(res, 400, 'Période invalide.');
      const days = {};
      for (let d = dayNum(from); d <= dayNum(to); d++) { const day = new Date(d * 86400000).toISOString().slice(0, 10); days[day] = availability(day, found.o.minutes).length; }
      return json(res, 200, { days });
    }
    const day = url.searchParams.get('day');
    if (!validDay(day)) return fail(res, 400, 'Date invalide.');
    return json(res, 200, { day, slots: availability(day, found.o.minutes) });
  }
  if (p === '/api/bookings' && m === 'POST') {
    if (limited('book:' + ipOf(req), 8, 3600_000)) return fail(res, 429, 'Trop de demandes. Merci d’appeler l’institut.');
    const body = await readJson(req);
    if (body.website) return json(res, 201, { ok: true, ref: newRef() }); // pot de miel anti-robots
    const found = findOption(body.soin, body.f);
    if (!found) return fail(res, 400, 'Soin inconnu.');
    if (!validDay(body.day) || !/^\d{2}:\d{2}$/.test(body.time || '')) return fail(res, 400, 'Date ou heure invalide.');
    if (!body.accept) return fail(res, 400, 'Merci d’accepter les conditions d’annulation.');
    const contact = contactFields(body, true);
    const { s, o } = found;
    const booking = insertBooking({ kind: 'booking', soin_slug: s.slug, option_index: Number(body.f), soin_name: s.name, option_label: o.label, price: o.price, day: body.day, start_min: toMin(body.time), minutes: o.minutes, source: 'online', ...contact },
      () => availability(body.day, o.minutes).includes(body.time));
    if (!booking) return fail(res, 409, 'Ce créneau vient d’être réservé. Merci d’en choisir un autre.');
    console.log(`[réservation] ${booking.ref} · ${booking.day} ${body.time} · ${s.name}`);
    return json(res, 201, { ok: true, ref: booking.ref, day: booking.day, time: body.time, soin: s.name, option: o.label, price: o.price, minutes: o.minutes });
  }

  // ---- Admin : connexion
  if (p === '/api/admin/login' && m === 'POST') {
    const ip = ipOf(req);
    if (limited('login:' + ip, 8, 15 * 60_000)) return fail(res, 429, 'Trop de tentatives. Réessayez dans 15 minutes.');
    const body = await readJson(req, 2000);
    if (!adminCount(db)) return fail(res, 503, 'Aucun compte administrateur. Lancez « node admin.mjs » sur le serveur.');
    const id = verifyAdmin(db, clean(body.username, 40), String(body.password ?? '').slice(0, 200));
    if (!id) return fail(res, 401, 'Identifiant ou mot de passe incorrect.');
    const token = createSession(db, id, SESSION_TTL);
    return json(res, 200, { ok: true }, { 'Set-Cookie': `${COOKIE}=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${SESSION_TTL / 1000}${secure(req) ? '; Secure' : ''}` });
  }
  if (p === '/api/admin/logout' && m === 'POST') {
    deleteSession(db, cookies(req)[COOKIE]);
    return json(res, 200, { ok: true }, { 'Set-Cookie': `${COOKIE}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0` });
  }

  // ---- Admin : routes protégées
  if (p.startsWith('/api/admin/')) {
    const admin = sessionAdmin(db, cookies(req)[COOKIE]);
    if (!admin) return fail(res, 401, 'Session expirée. Merci de vous reconnecter.');

    if (p === '/api/admin/me' && m === 'GET') return json(res, 200, { username: admin.username, unseen: db.prepare("SELECT COUNT(*) n FROM bookings WHERE seen = 0 AND kind = 'booking' AND status != 'cancelled'").get().n });

    if (p === '/api/admin/bookings' && m === 'GET') {
      const from = url.searchParams.get('from'), to = url.searchParams.get('to');
      if (!validDay(from) || !validDay(to)) return fail(res, 400, 'Période invalide.');
      const rows = db.prepare('SELECT * FROM bookings WHERE day BETWEEN ? AND ? ORDER BY day, start_min').all(from, to);
      return json(res, 200, { bookings: rows.map(publicBooking) });
    }
    if (p === '/api/admin/bookings' && m === 'POST') {
      const body = await readJson(req);
      // Congé : une ou plusieurs journées entières
      if (body.kind === 'block' && body.allDay) {
        const first = body.day, last = body.dayTo || body.day;
        if (!validDay(first) || !validDay(last) || dayNum(last) < dayNum(first)) return fail(res, 400, 'Dates invalides.');
        if (dayNum(last) - dayNum(first) > 92) return fail(res, 400, 'Un congé peut durer au plus 3 mois. Créez-en plusieurs si besoin.');
        const days = [];
        for (let d = dayNum(first); d <= dayNum(last); d++) days.push(new Date(d * 86400000).toISOString().slice(0, 10));
        const clash = db.prepare(`SELECT day, name FROM bookings WHERE kind = 'booking' AND status != 'cancelled' AND day BETWEEN ? AND ? ORDER BY day, start_min`).all(first, last);
        if (clash.length && !body.force) return fail(res, 409, `${clash.length} rendez-vous déjà prévu${clash.length > 1 ? 's' : ''} pendant ce congé (${clash.slice(0, 3).map(c => c.day.split('-').reverse().join('.')).join(', ')}${clash.length > 3 ? '…' : ''}). Annulez-le${clash.length > 1 ? 's' : ''} d’abord, ou cochez « forcer ».`);
        const grp = 'G-' + randomBytes(4).toString('hex');
        const note = clean(body.note, 200) || 'Congé';
        for (const day of days) insertBooking({ kind: 'block', day, start_min: 0, minutes: 1440, note, source: 'admin', grp });
        return json(res, 201, { days: days.length });
      }
      if (!validDay(body.day) || !/^\d{2}:\d{2}$/.test(body.time || '')) return fail(res, 400, 'Date ou heure invalide.');
      const start = toMin(body.time);
      let row;
      if (body.kind === 'block') {
        const minutes = Number(body.minutes);
        if (!Number.isInteger(minutes) || minutes < 5 || minutes > 1440 - start) return fail(res, 400, 'Durée invalide.');
        row = { kind: 'block', day: body.day, start_min: start, minutes, note: clean(body.note, 200) || 'Indisponible', source: 'admin' };
      } else {
        const found = findOption(body.soin, body.f);
        if (!found) return fail(res, 400, 'Soin inconnu.');
        row = { kind: 'booking', soin_slug: found.s.slug, option_index: Number(body.f), soin_name: found.s.name, option_label: found.o.label, price: found.o.price, day: body.day, start_min: start, minutes: found.o.minutes, source: 'admin', ...contactFields(body, true) };
      }
      const conflictFree = () => body.force || !busyIntervals(row.day).some(([s, e]) => start < e && start + row.minutes > s);
      const created = insertBooking(row, conflictFree);
      if (!created) return fail(res, 409, 'Ce créneau chevauche un autre rendez-vous. Cochez « forcer » pour l’enregistrer quand même.');
      return json(res, 201, { booking: publicBooking(created) });
    }
    if (p === '/api/admin/calendar-link' && m === 'GET') return json(res, 200, { url: calendarUrl(req) });
    if (p === '/api/admin/calendar-link' && m === 'POST') { calendarToken(true); return json(res, 200, { url: calendarUrl(req) }); }
    if (p === '/api/admin/bookings/seen' && m === 'POST') {
      db.prepare('UPDATE bookings SET seen = 1 WHERE seen = 0').run();
      return json(res, 200, { ok: true });
    }
    const one = p.match(/^\/api\/admin\/bookings\/(\d+)$/);
    if (one && m === 'PATCH') {
      const body = await readJson(req);
      const fields = [], vals = [];
      if (body.status !== undefined) { if (!['confirmed', 'cancelled', 'done'].includes(body.status)) return fail(res, 400, 'Statut invalide.'); fields.push('status = ?'); vals.push(body.status); }
      if (body.note !== undefined) { fields.push('note = ?'); vals.push(clean(body.note, 500)); }
      if (!fields.length) return fail(res, 400, 'Rien à modifier.');
      const r = db.prepare(`UPDATE bookings SET ${fields.join(', ')}, seen = 1 WHERE id = ?`).run(...vals, Number(one[1]));
      if (!r.changes) return fail(res, 404, 'Rendez-vous introuvable.');
      return json(res, 200, { booking: publicBooking(db.prepare('SELECT * FROM bookings WHERE id = ?').get(Number(one[1]))) });
    }
    if (one && m === 'DELETE') {
      const target = db.prepare('SELECT grp FROM bookings WHERE id = ?').get(Number(one[1]));
      const r = url.searchParams.get('all') === '1' && target?.grp
        ? db.prepare("DELETE FROM bookings WHERE grp = ? AND kind = 'block'").run(target.grp)
        : db.prepare('DELETE FROM bookings WHERE id = ?').run(Number(one[1]));
      return r.changes ? json(res, 200, { ok: true }) : fail(res, 404, 'Rendez-vous introuvable.');
    }
  }
  return fail(res, 404, 'Route inconnue.');
}

// ------------------------------------------------------------------ Fichiers statiques
async function staticFile(req, res, url) {
  let pathname = decodeURIComponent(url.pathname);
  if (pathname.endsWith('/')) pathname += 'index.html';
  const target = path.resolve(DIST, '.' + pathname);
  if (!target.startsWith(DIST + path.sep)) return send(res, 403, 'Interdit');
  try {
    const s = await stat(target);
    if (!s.isFile()) throw new Error();
    const isAdmin = pathname.startsWith('/admin/');
    send(res, 200, await readFile(target), { 'Content-Type': MIME[path.extname(target)] || 'application/octet-stream', 'Cache-Control': isAdmin ? 'no-store' : 'no-cache', ...(isAdmin ? { 'X-Robots-Tag': 'noindex' } : {}) });
  } catch {
    send(res, 404, 'Page introuvable', { 'Content-Type': 'text/plain; charset=utf-8' });
  }
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname.startsWith('/api/')) return await api(req, res, url);
    const feed = url.pathname.match(/^\/agenda\/([\w-]{20,64})\.ics$/);
    if (feed && (req.method === 'GET' || req.method === 'HEAD')) {
      if (limited('ics:' + ipOf(req), 120, 3600_000)) return send(res, 429, 'Trop de demandes');
      return serveCalendar(req, res, feed[1]);
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'Méthode non autorisée');
    return await staticFile(req, res, url);
  } catch (e) {
    if (e.status) return fail(res, e.status, e.message);
    console.error(e);
    return fail(res, 500, 'Erreur interne. Merci de réessayer ou d’appeler l’institut.');
  }
});
server.listen(PORT, HOST, () => {
  console.log(`Site Diana : http://${HOST}:${PORT}`);
  console.log(`Espace institut : http://${HOST}:${PORT}/admin/`);
  if (!adminCount(db)) console.log('⚠ Aucun compte administrateur : lancez « node admin.mjs » pour en créer un.');
});
