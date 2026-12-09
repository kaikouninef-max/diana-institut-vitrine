// Abonnement calendrier (format iCalendar .ics) pour l’app Calendrier de l’iPhone,
// du Mac ou Google Agenda. Lecture seule : les rendez-vous et les congés du site
// apparaissent dans le calendrier du téléphone et se mettent à jour tout seuls.

const TZ = 'Europe/Zurich';
const parts = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });

// Décalage de Lausanne par rapport à UTC (en ms) à un instant donné
function offsetAt(utcMs) {
  const p = Object.fromEntries(parts.formatToParts(new Date(utcMs)).map(x => [x.type, x.value]));
  return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - utcMs;
}
// Heure de Lausanne (jour + minutes depuis minuit) → instant UTC
function zurichToUtc(day, minutes) {
  const naive = Date.UTC(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10)) + minutes * 60000;
  const guess = naive - offsetAt(naive);
  return naive - offsetAt(guess);
}
const stamp = ms => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const dateOnly = day => day.replace(/-/g, '');
const nextDay = day => new Date(Date.UTC(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10) + 1)).toISOString().slice(0, 10);

// Échappement et pliage des lignes à 75 octets (RFC 5545)
const text = s => String(s ?? '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
function fold(line) {
  const bytes = Buffer.from(line, 'utf8');
  if (bytes.length <= 75) return line;
  const out = [];
  let cur = '', size = 0, limit = 75;
  for (const ch of line) {
    const n = Buffer.byteLength(ch);
    if (size + n > limit) { out.push(cur); cur = ''; size = 0; limit = 74; }
    cur += ch; size += n;
  }
  out.push(cur);
  return out.join('\r\n ');
}

export function calendarFeed(rows, { name = 'Institut Diana — Rendez-vous', host = 'diana' } = {}) {
  const now = stamp(Date.now());
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Institut Diana//Agenda//FR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    `X-WR-CALNAME:${text(name)}`, `X-WR-TIMEZONE:${TZ}`,
    'REFRESH-INTERVAL;VALUE=DURATION:PT15M', 'X-PUBLISHED-TTL:PT15M',
  ];
  for (const b of rows) {
    const isBlock = b.kind === 'block';
    const allDay = isBlock && b.start_min === 0 && b.minutes >= 1440;
    const summary = isBlock ? `Fermé · ${b.note || 'Indisponible'}` : `${b.name} · ${b.soin_name}`;
    const desc = isBlock ? (b.note || '') : [
      `${b.soin_name} · ${b.option_label}`,
      b.price ? `CHF ${b.price}.–` : '',
      b.phone ? `Téléphone : ${b.phone}` : '',
      b.email ? `E-mail : ${b.email}` : '',
      b.note ? `Message : ${b.note}` : '',
      `Référence : ${b.ref} (${b.source === 'online' ? 'réservé en ligne' : 'ajouté par l’institut'})`,
    ].filter(Boolean).join('\n');
    lines.push('BEGIN:VEVENT', `UID:${b.ref}@${host}`, `DTSTAMP:${now}`,
      ...(allDay
        ? [`DTSTART;VALUE=DATE:${dateOnly(b.day)}`, `DTEND;VALUE=DATE:${dateOnly(nextDay(b.day))}`, 'TRANSP:OPAQUE']
        : [`DTSTART:${stamp(zurichToUtc(b.day, b.start_min))}`, `DTEND:${stamp(zurichToUtc(b.day, b.start_min + b.minutes))}`]),
      `SUMMARY:${text(summary)}`,
      ...(desc ? [`DESCRIPTION:${text(desc)}`] : []),
      ...(!isBlock ? ['LOCATION:Institut de beauté Diana\\, Place Saint-François 6 (1er étage)\\, 1003 Lausanne'] : []),
      `STATUS:${b.status === 'cancelled' ? 'CANCELLED' : 'CONFIRMED'}`,
      'END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n') + '\r\n';
}
