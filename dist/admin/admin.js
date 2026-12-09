// Espace institut : connexion et agenda des réservations
(() => {
  const q = (s, r = document) => r.querySelector(s);
  const qa = (s, r = document) => [...r.querySelectorAll(s)];
  // Construit un élément DOM sans jamais interpréter de HTML (données clients)
  function h(tag, attrs = {}, ...children) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v === undefined || v === null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k === 'dataset') Object.assign(el.dataset, v);
      else if (k === 'style') Object.assign(el.style, v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const c of children.flat()) if (c !== null && c !== undefined && c !== false) el.append(c instanceof Node ? c : String(c));
    return el;
  }
  async function api(url, opts = {}) {
    const r = await fetch(url, { credentials: 'same-origin', ...opts, headers: opts.body ? { 'Content-Type': 'application/json' } : {} });
    const body = await r.json().catch(() => ({}));
    if (r.status === 401 && !url.endsWith('/login')) { location.href = 'login.html'; throw new Error('Session expirée.'); }
    if (!r.ok) throw Object.assign(new Error(body.error || 'Erreur réseau.'), { status: r.status });
    return body;
  }

  // =================================================================== Connexion
  const loginForm = q('#login-form');
  if (loginForm) {
    loginForm.addEventListener('submit', async e => {
      e.preventDefault();
      const err = q('#login-error'); err.textContent = '';
      const fd = new FormData(loginForm);
      if (!fd.get('username') || !fd.get('password')) { err.textContent = 'Merci de remplir les deux champs.'; return; }
      const btn = loginForm.querySelector('button'); btn.disabled = true;
      try {
        await api('/api/admin/login', { method: 'POST', body: JSON.stringify({ username: fd.get('username'), password: fd.get('password') }) });
        location.href = './';
      } catch (ex) {
        err.textContent = [404, 405].includes(ex.status) || !ex.status
          ? 'L’espace institut a besoin du serveur Node.js (server.mjs). Il n’est pas disponible sur cet hébergement statique.'
          : ex.message;
        loginForm.password.value = ''; loginForm.password.focus();
      }
      finally { btn.disabled = false; }
    });
    return;
  }

  // =================================================================== Agenda
  const MONTHS_SHORT = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  const DAYS = ['dim', 'lun', 'mar', 'mer', 'jeu', 'ven', 'sam'];
  const DAYS_LONG = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  const STATUS = { confirmed: 'Confirmé', done: 'Effectué', cancelled: 'Annulé' };
  const pad = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const fromIso = s => new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const monday = d => addDays(d, -((d.getDay() + 6) % 7));
  const longDate = s => { const d = fromIso(s); return `${DAYS_LONG[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`; };
  const hm = t => t.replace(':', 'h');
  const toMin = t => { const [a, b] = t.split(':').map(Number); return a * 60 + b; };

  const state = { view: localStorage.getItem('diana-view') || 'week', anchor: new Date(), bookings: [], services: null };
  if (innerWidth < 700 && !localStorage.getItem('diana-view')) state.view = 'day';
  const view = q('#view');

  function range() {
    const a = state.anchor;
    if (state.view === 'day') return [a, a];
    if (state.view === 'week') { const m = monday(a); return [m, addDays(m, 6)]; }
    if (state.view === 'month') { const first = new Date(a.getFullYear(), a.getMonth(), 1); const s = monday(first); return [s, addDays(s, 41)]; }
    return [a, addDays(a, 59)]; // liste : 60 jours
  }
  function rangeTitle() {
    const [s, e] = range(), a = state.anchor;
    if (state.view === 'day') return `${DAYS_LONG[a.getDay()]} ${a.getDate()} ${MONTHS[a.getMonth()]} ${a.getFullYear()}`;
    if (state.view === 'month') return `${MONTHS[a.getMonth()]} ${a.getFullYear()}`;
    return s.getMonth() === e.getMonth()
      ? `${s.getDate()} – ${e.getDate()} ${MONTHS[e.getMonth()]} ${e.getFullYear()}`
      : `${s.getDate()} ${MONTHS_SHORT[s.getMonth()]} – ${e.getDate()} ${MONTHS_SHORT[e.getMonth()]} ${e.getFullYear()}`;
  }

  async function load() {
    const [s, e] = range();
    q('#range-title').textContent = rangeTitle();
    qa('[data-view]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === state.view)));
    view.setAttribute('aria-busy', 'true');
    try {
      const [{ bookings }, me] = await Promise.all([api(`/api/admin/bookings?from=${iso(s)}&to=${iso(e)}`), api('/api/admin/me')]);
      state.bookings = bookings;
      q('#admin-user').textContent = me.username;
      renderUnseen(me.unseen);
      render();
    } catch (ex) { view.textContent = ex.message; }
    view.removeAttribute('aria-busy');
  }

  function renderUnseen(n) {
    const box = q('#unseen');
    box.hidden = !n;
    box.textContent = '';
    if (n) box.append(h('span', {}, `${n} nouvelle${n > 1 ? 's' : ''} réservation${n > 1 ? 's' : ''} en ligne`), h('button', { type: 'button', class: 'ghost-button', onclick: async () => { await api('/api/admin/bookings/seen', { method: 'POST', body: '{}' }); load(); } }, 'Tout marquer comme vu'));
  }

  function renderStats() {
    const active = state.bookings.filter(b => b.kind === 'booking' && b.status !== 'cancelled');
    const total = active.reduce((t, b) => t + (b.price || 0), 0);
    const online = active.filter(b => b.source === 'online').length;
    const box = q('#stats'); box.textContent = '';
    [[active.length, 'rendez-vous'], [`CHF ${total.toLocaleString('fr-CH')}.–`, 'chiffre prévu'], [online, 'réservés en ligne'], [state.bookings.filter(b => b.status === 'cancelled').length, 'annulés']]
      .forEach(([v, l]) => box.append(h('div', { class: 'stat' }, h('strong', {}, v), h('span', {}, l))));
  }

  function eventEl(b, compact = false) {
    const cls = ['event', `is-${b.status}`, b.kind === 'block' ? 'is-block' : '', !b.seen && b.status !== 'cancelled' ? 'is-new' : ''].join(' ');
    return h('button', { type: 'button', class: cls, onclick: () => openDetail(b), 'aria-label': `${hm(b.time)} ${b.kind === 'block' ? (b.note || 'Indisponible') : `${b.name}, ${b.soin_name}`}` },
      h('span', { class: 'event-time' }, b.minutes >= 1440 ? 'Toute la journée' : `${hm(b.time)}${compact ? '' : ` – ${hm(b.end)}`}`),
      h('span', { class: 'event-title' }, b.kind === 'block' ? (b.note || 'Indisponible') : b.name),
      !compact && b.kind === 'booking' ? h('span', { class: 'event-sub' }, `${b.soin_name} · ${b.option_label}`) : null);
  }

  // ---- Jour / semaine : grille horaire
  const START = 8 * 60, END = 21 * 60, PX = 1.15;
  function renderTimeGrid(days) {
    const todayIso = iso(new Date());
    const wrap = h('div', { class: `timegrid cols-${days.length}` });
    const head = h('div', { class: 'tg-head' }, h('span'), ...days.map(d => h('button', { type: 'button', class: `tg-day ${iso(d) === todayIso ? 'is-today' : ''}`, onclick: () => { state.anchor = d; setView('day'); } }, h('small', {}, DAYS[d.getDay()]), h('strong', {}, d.getDate()))));
    const body = h('div', { class: 'tg-body', style: { height: `${(END - START) * PX}px` } });
    const hours = h('div', { class: 'tg-hours' });
    for (let t = START; t < END; t += 60) hours.append(h('span', { style: { top: `${(t - START) * PX}px` } }, `${t / 60}h`));
    body.append(hours);
    days.forEach(d => {
      const day = iso(d);
      const col = h('div', { class: `tg-col ${iso(d) === todayIso ? 'is-today' : ''}`, dataset: { day } });
      col.addEventListener('dblclick', e => { if (e.target !== col) return; const min = Math.round(((e.offsetY / PX) + START) / 15) * 15; openForm('booking', { day, time: `${pad(Math.floor(min / 60))}:${pad(min % 60)}` }); });
      const list = state.bookings.filter(b => b.day === day && b.status !== 'cancelled');
      // colonnes pour les rendez-vous qui se chevauchent
      const lanes = [];
      list.forEach(b => { const s = toMin(b.time); let lane = lanes.findIndex(end => end <= s); if (lane < 0) { lane = lanes.length; lanes.push(0); } lanes[lane] = s + b.minutes; b._lane = lane; });
      list.forEach(b => {
        const s = toMin(b.time);
        const el = eventEl(b, b.minutes < 40);
        const top = Math.max(s, START), bottom = Math.min(s + b.minutes, END);
        Object.assign(el.style, { top: `${(top - START) * PX}px`, height: `${Math.max((bottom - top) * PX - 2, 20)}px`, left: `calc(${(b._lane / lanes.length) * 100}% + 2px)`, width: `calc(${100 / lanes.length}% - 4px)` });
        col.append(el);
      });
      if (day === todayIso) { const n = new Date(), m = n.getHours() * 60 + n.getMinutes(); if (m >= START && m <= END) col.append(h('span', { class: 'now-line', style: { top: `${(m - START) * PX}px` } })); }
      body.append(col);
    });
    wrap.append(head, body);
    const cancelled = state.bookings.filter(b => b.status === 'cancelled');
    view.append(wrap);
    if (cancelled.length) view.append(h('p', { class: 'muted-note' }, `${cancelled.length} rendez-vous annulé${cancelled.length > 1 ? 's' : ''} sur la période (visibles dans la vue Liste).`));
    view.append(h('p', { class: 'muted-note' }, 'Astuce : double-cliquez dans une colonne pour ajouter un rendez-vous à cette heure.'));
  }

  // ---- Mois
  function renderMonth() {
    const [s] = range(), m = state.anchor.getMonth(), todayIso = iso(new Date());
    const grid = h('div', { class: 'month-grid' }, ...['lun', 'mar', 'mer', 'jeu', 'ven', 'sam', 'dim'].map(d => h('span', { class: 'mg-head' }, d)));
    for (let i = 0; i < 42; i++) {
      const d = addDays(s, i), day = iso(d);
      const list = state.bookings.filter(b => b.day === day && b.status !== 'cancelled');
      const cell = h('div', { class: `mg-cell ${d.getMonth() !== m ? 'is-out' : ''} ${day === todayIso ? 'is-today' : ''}` },
        h('button', { type: 'button', class: 'mg-date', onclick: () => { state.anchor = d; setView('day'); }, 'aria-label': `Voir le ${longDate(day)}` }, d.getDate()),
        ...list.slice(0, 3).map(b => eventEl(b, true)),
        list.length > 3 ? h('button', { type: 'button', class: 'mg-more', onclick: () => { state.anchor = d; setView('day'); } }, `+ ${list.length - 3} autre${list.length - 3 > 1 ? 's' : ''}`) : null);
      grid.append(cell);
    }
    view.append(grid);
  }

  // ---- Liste
  function renderList() {
    if (!state.bookings.length) { view.append(h('p', { class: 'empty' }, 'Aucun rendez-vous sur les 60 prochains jours.')); return; }
    const byDay = {};
    state.bookings.forEach(b => (byDay[b.day] ||= []).push(b));
    Object.entries(byDay).forEach(([day, list]) => {
      view.append(h('section', { class: 'list-day' }, h('h2', {}, longDate(day)),
        h('div', { class: 'list-rows' }, ...list.map(b => h('button', { type: 'button', class: `list-row is-${b.status} ${b.kind === 'block' ? 'is-block' : ''} ${!b.seen && b.status !== 'cancelled' ? 'is-new' : ''}`, onclick: () => openDetail(b) },
          h('span', { class: 'lr-time' }, b.minutes >= 1440 ? 'Journée' : `${hm(b.time)} – ${hm(b.end)}`),
          h('span', { class: 'lr-name' }, b.kind === 'block' ? 'Créneau bloqué' : b.name),
          h('span', { class: 'lr-soin' }, b.kind === 'block' ? (b.note || '') : `${b.soin_name} · ${b.option_label}`),
          h('span', { class: 'lr-price' }, b.price ? `CHF ${b.price}.–` : ''),
          h('span', { class: `badge is-${b.status}` }, STATUS[b.status]))))));
    });
  }

  function render() {
    view.textContent = '';
    view.className = `admin-view view-${state.view}`;
    renderStats();
    const [s] = range();
    if (state.view === 'day') renderTimeGrid([state.anchor]);
    else if (state.view === 'week') renderTimeGrid([0, 1, 2, 3, 4, 5, 6].map(i => addDays(s, i)));
    else if (state.view === 'month') renderMonth();
    else renderList();
  }
  function setView(v) { state.view = v; localStorage.setItem('diana-view', v); load(); }

  // ---- Fiche d’un rendez-vous
  const detail = q('#detail-dialog');
  function openDetail(b) {
    const body = q('#detail-body'); body.textContent = '';
    const isBlock = b.kind === 'block';
    const row = (k, v) => v ? h('div', {}, h('dt', {}, k), h('dd', {}, v)) : null;
    body.append(
      h('p', { class: 'eyebrow' }, isBlock ? 'CRÉNEAU BLOQUÉ' : `RÉSERVATION ${b.ref} · ${b.source === 'online' ? 'EN LIGNE' : 'AJOUTÉE PAR L’INSTITUT'}`),
      h('h2', {}, isBlock ? (b.note || 'Indisponible') : b.name),
      h('span', { class: `badge is-${b.status}` }, STATUS[b.status]),
      h('dl', { class: 'detail-list' },
        row('Date', b.minutes >= 1440 ? `${longDate(b.day)}, toute la journée${b.groupDays > 1 ? ` (congé de ${b.groupDays} jours)` : ''}` : `${longDate(b.day)}, ${hm(b.time)} – ${hm(b.end)}`),
        !isBlock && row('Soin', `${b.soin_name} · ${b.option_label}`),
        !isBlock && row('Prix', b.price ? `CHF ${b.price}.–` : ''),
        !isBlock && row('Téléphone', b.phone ? h('a', { href: `tel:${b.phone.replace(/[^+0-9]/g, '')}` }, b.phone) : ''),
        !isBlock && row('E-mail', b.email ? h('a', { href: `mailto:${b.email}` }, b.email) : ''),
        !isBlock && row('Message', b.note),
        row('Créé le', new Date(b.created_at.replace(' ', 'T') + 'Z').toLocaleString('fr-CH', { dateStyle: 'short', timeStyle: 'short' }))),
      h('div', { class: 'detail-actions' },
        !isBlock && b.status !== 'confirmed' ? h('button', { type: 'button', class: 'ghost-button', onclick: () => patch(b, { status: 'confirmed' }) }, 'Remettre en confirmé') : null,
        !isBlock && b.status === 'confirmed' ? h('button', { type: 'button', class: 'ghost-button', onclick: () => patch(b, { status: 'done' }) }, 'Marquer effectué') : null,
        !isBlock && b.status !== 'cancelled' ? h('button', { type: 'button', class: 'ghost-button danger', onclick: () => { if (confirm(`Annuler le rendez-vous de ${b.name} ? Le créneau redeviendra disponible en ligne.`)) patch(b, { status: 'cancelled' }); } }, 'Annuler le rendez-vous') : null,
        isBlock && b.groupDays > 1 ? h('button', { type: 'button', class: 'ghost-button danger', onclick: () => remove(b, true) }, `Supprimer tout le congé (${b.groupDays} jours)`) : null,
        h('button', { type: 'button', class: 'ghost-button danger', onclick: () => remove(b) }, isBlock ? (b.groupDays > 1 ? 'Débloquer ce jour seulement' : 'Débloquer') : 'Supprimer définitivement')));
    detail.showModal();
    if (!b.seen) api(`/api/admin/bookings/${b.id}`, { method: 'PATCH', body: JSON.stringify({ note: b.note ?? '' }) }).then(() => { b.seen = 1; }).catch(() => {});
  }
  async function patch(b, changes) {
    try { await api(`/api/admin/bookings/${b.id}`, { method: 'PATCH', body: JSON.stringify(changes) }); detail.close(); load(); }
    catch (ex) { alert(ex.message); }
  }
  async function remove(b, all = false) {
    const msg = b.kind === 'block' ? (all ? `Supprimer tout le congé (${b.groupDays} jours) ? Les créneaux redeviendront réservables.` : 'Débloquer ? Le créneau redeviendra réservable en ligne.') : `Supprimer définitivement le rendez-vous de ${b.name} ? Cette action est irréversible.`;
    if (!confirm(msg)) return;
    try { await api(`/api/admin/bookings/${b.id}${all ? '?all=1' : ''}`, { method: 'DELETE' }); detail.close(); load(); }
    catch (ex) { alert(ex.message); }
  }

  // ---- Formulaire : nouveau rendez-vous / créneau bloqué
  const formDialog = q('#form-dialog'), aForm = q('#admin-form');
  const aSoin = q('#a-soin'), aF = q('#a-f');
  function fillAdminOptions() {
    const s = state.services.soins.find(x => x.slug === aSoin.value);
    aF.textContent = '';
    s.options.forEach((o, i) => aF.add(new Option(`${o.label} · ${o.minutes} min — CHF ${o.price}.–`, i)));
  }
  aSoin.addEventListener('change', fillAdminOptions);
  function openForm(kind, preset = {}) {
    aForm.reset();
    aForm.kind.value = kind;
    formDialog.classList.toggle('is-block', kind === 'block');
    q('#form-kind-label').textContent = kind === 'block' ? 'INDISPONIBILITÉ' : 'NOUVEAU RENDEZ-VOUS';
    q('#form-title').textContent = kind === 'block' ? 'Congé ou créneau bloqué' : 'Ajouter un rendez-vous';
    q('#a-note-label').textContent = kind === 'block' ? 'Motif (ex. congé, formation)' : 'Note';
    q('#form-error').textContent = '';
    aForm.day.value = preset.day || iso(state.anchor);
    aForm.time.value = preset.time || '09:00';
    aForm.dayTo.value = aForm.day.value;
    if (kind === 'block') aForm.span.value = preset.time ? 'hours' : 'days';
    syncSpan();
    if (state.services) fillAdminOptions();
    formDialog.showModal();
  }
  // Congé (journées entières) ou quelques heures
  function syncSpan() {
    const days = aForm.kind.value === 'block' && aForm.span.value === 'days';
    formDialog.classList.toggle('is-days', days);
    q('#a-day-label').textContent = days ? 'Du' : 'Date';
    aForm.time.required = !days;
  }
  aForm.querySelectorAll('[name=span]').forEach(r => r.addEventListener('change', syncSpan));
  aForm.day.addEventListener('change', () => { if (!aForm.dayTo.value || aForm.dayTo.value < aForm.day.value) aForm.dayTo.value = aForm.day.value; });
  aForm.addEventListener('submit', async e => {
    e.preventDefault();
    const fd = new FormData(aForm), kind = fd.get('kind');
    const payload = { kind, day: fd.get('day'), time: fd.get('time'), note: fd.get('note'), force: !!fd.get('force') };
    if (kind === 'block' && fd.get('span') === 'days') Object.assign(payload, { allDay: true, dayTo: fd.get('dayTo') || fd.get('day') });
    else if (kind === 'block') payload.minutes = Number(fd.get('minutes'));
    else Object.assign(payload, { soin: fd.get('soin'), f: Number(fd.get('f')), name: fd.get('name'), phone: fd.get('phone'), email: fd.get('email') });
    try {
      await api('/api/admin/bookings', { method: 'POST', body: JSON.stringify(payload) });
      formDialog.close();
      state.anchor = fromIso(payload.day);
      load();
    } catch (ex) { q('#form-error').textContent = ex.message; }
  });

  // ---- Barre d’outils
  q('#prev').addEventListener('click', () => { step(-1); });
  q('#next').addEventListener('click', () => { step(1); });
  q('#today').addEventListener('click', () => { state.anchor = new Date(); load(); });
  function step(dir) {
    const a = state.anchor;
    if (state.view === 'day') state.anchor = addDays(a, dir);
    else if (state.view === 'week') state.anchor = addDays(a, 7 * dir);
    else if (state.view === 'month') state.anchor = new Date(a.getFullYear(), a.getMonth() + dir, 1);
    else state.anchor = addDays(a, 60 * dir);
    load();
  }
  qa('[data-view]').forEach(b => b.addEventListener('click', () => setView(b.dataset.view)));
  q('#new-booking').addEventListener('click', () => openForm('booking'));
  q('#new-block').addEventListener('click', () => openForm('block'));
  const sync = q('#sync-dialog');
  function showLink(url) {
    q('#sync-url').value = url;
    q('#sync-add').href = url.replace(/^https?:/, 'webcal:');
  }
  q('#open-sync').addEventListener('click', async () => {
    try { showLink((await api('/api/admin/calendar-link')).url); sync.showModal(); } catch (ex) { alert(ex.message); }
  });
  q('#sync-copy').addEventListener('click', async () => {
    const input = q('#sync-url');
    try { await navigator.clipboard.writeText(input.value); } catch { input.select(); document.execCommand('copy'); }
    q('#sync-copy').textContent = 'Copié ✓';
    setTimeout(() => { q('#sync-copy').textContent = 'Copier'; }, 2000);
  });
  q('#sync-reset').addEventListener('click', async () => {
    if (!confirm('Créer un nouveau lien ? Les appareils abonnés avec l’ancien lien ne recevront plus les mises à jour : il faudra s’abonner à nouveau.')) return;
    try { showLink((await api('/api/admin/calendar-link', { method: 'POST', body: '{}' })).url); } catch (ex) { alert(ex.message); }
  });
  q('#logout').addEventListener('click', async () => { await api('/api/admin/logout', { method: 'POST', body: '{}' }).catch(() => {}); location.href = 'login.html'; });
  qa('.admin-dialog').forEach(d => {
    d.querySelector('.dialog-close').addEventListener('click', () => d.close());
    d.addEventListener('click', e => { const r = d.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close(); });
  });
  window.addEventListener('keydown', e => {
    if (document.querySelector('dialog[open]') || /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
    if (e.key === 'ArrowLeft') step(-1);
    if (e.key === 'ArrowRight') step(1);
  });

  api('/api/services').then(r => {
    state.services = r;
    r.soins.forEach(s => aSoin.add(new Option(s.name, s.slug)));
  });
  load();
  setInterval(() => { if (!document.querySelector('dialog[open]') && !document.hidden) load(); }, 60_000);
})();
