// Réservation en ligne : soin → jour → heure → coordonnées
(() => {
  const q = s => document.querySelector(s);
  const data = JSON.parse(q('#services-json').textContent);
  const form = q('#booking-form');
  const soinSel = q('#b-soin'), fSel = q('#b-f');
  const grid = q('#cal-grid'), title = q('#cal-title'), prev = q('#cal-prev'), next = q('#cal-next');
  const slotsBox = q('#slots'), slotsHint = q('#slots-hint');
  const errorBox = q('#booking-error'), submit = q('#booking-submit');
  const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  const DAYS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  const pad = n => String(n).padStart(2, '0');
  // Libellé de formule sans répéter la durée (« Soin 30 min · 30 min »)
  const label = (s, o) => s.showDuration && !o.label.includes(`${o.minutes} min`) ? `${o.label} · ${o.minutes} min` : o.label;
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const fromIso = s => new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
  const longDate = s => { const d = fromIso(s); return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`; };

  const state = { soin: null, f: 0, day: null, time: null, month: null, today: iso(new Date()), maxDays: 90, avail: {} };
  const soin = () => data.soins.find(s => s.slug === state.soin);
  const option = () => soin()?.options[state.f];

  async function getJson(url, opts) {
    const r = await fetch(url, opts);
    const body = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(body.error || 'Erreur réseau.'), { status: r.status });
    return body;
  }
  function offline() {
    q('#booking-offline').hidden = false;
    form.classList.add('is-offline');
    submit.disabled = true;
  }
  if (location.protocol === 'file:') offline();

  // ----- Soin et formule
  function fillOptions() {
    const s = soin();
    fSel.textContent = '';
    s.options.forEach((o, i) => fSel.add(new Option(`${label(s, o)} — CHF ${o.price}.–`, i)));
    fSel.value = String(Math.min(state.f, s.options.length - 1));
    state.f = Number(fSel.value);
    fSel.closest('.field').classList.toggle('is-single', s.options.length === 1);
  }
  function selectionChanged() {
    state.day = null; state.time = null;
    renderSummary(); loadMonth(); renderSlots([]);
    slotsHint.textContent = 'Choisissez d’abord un jour dans le calendrier.';
  }
  soinSel.addEventListener('change', () => { state.soin = soinSel.value; state.f = 0; fillOptions(); selectionChanged(); });
  fSel.addEventListener('change', () => { state.f = Number(fSel.value); selectionChanged(); });

  // ----- Calendrier
  async function loadMonth() {
    if (form.classList.contains('is-offline')) return renderCalendar();
    const first = new Date(state.month.getFullYear(), state.month.getMonth(), 1);
    const last = new Date(state.month.getFullYear(), state.month.getMonth() + 1, 0);
    grid.setAttribute('aria-busy', 'true');
    const key = `${state.soin}|${state.f}|${iso(first)}`;
    renderCalendar();
    try {
      const r = await getJson(`/api/availability?soin=${encodeURIComponent(state.soin)}&f=${state.f}&from=${iso(first)}&to=${iso(last)}`);
      if (key !== `${state.soin}|${state.f}|${iso(new Date(state.month.getFullYear(), state.month.getMonth(), 1))}`) return;
      state.avail = r.days;
      renderCalendar();
    } catch { offline(); }
    grid.removeAttribute('aria-busy');
  }
  function renderCalendar() {
    const y = state.month.getFullYear(), m = state.month.getMonth();
    title.textContent = `${MONTHS[m]} ${y}`;
    const todayD = fromIso(state.today);
    prev.disabled = y === todayD.getFullYear() && m <= todayD.getMonth();
    const maxD = new Date(todayD); maxD.setDate(maxD.getDate() + state.maxDays);
    next.disabled = new Date(y, m + 1, 1) > maxD;
    grid.textContent = '';
    const offset = (new Date(y, m, 1).getDay() + 6) % 7;
    for (let i = 0; i < offset; i++) grid.append(Object.assign(document.createElement('span'), { className: 'cal-empty' }));
    const count = new Date(y, m + 1, 0).getDate();
    for (let d = 1; d <= count; d++) {
      const day = iso(new Date(y, m, d));
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'cal-day'; b.textContent = d; b.dataset.day = day;
      const n = state.avail[day];
      const free = n > 0;
      b.disabled = !free;
      if (free) b.classList.add('is-free');
      if (day === state.today) b.classList.add('is-today');
      if (day === state.day) { b.classList.add('is-selected'); b.setAttribute('aria-pressed', 'true'); } else b.setAttribute('aria-pressed', 'false');
      b.setAttribute('aria-label', `${longDate(day)}${n === undefined ? '' : free ? `, ${n} créneau${n > 1 ? 'x' : ''} disponible${n > 1 ? 's' : ''}` : ', indisponible'}`);
      grid.append(b);
    }
  }
  grid.addEventListener('click', e => {
    const b = e.target.closest('.cal-day');
    if (!b || b.disabled) return;
    state.day = b.dataset.day; state.time = null;
    renderCalendar(); renderSummary(); loadSlots();
  });
  prev.addEventListener('click', () => { state.month = new Date(state.month.getFullYear(), state.month.getMonth() - 1, 1); state.avail = {}; loadMonth(); });
  next.addEventListener('click', () => { state.month = new Date(state.month.getFullYear(), state.month.getMonth() + 1, 1); state.avail = {}; loadMonth(); });

  // ----- Créneaux
  async function loadSlots() {
    slotsHint.textContent = 'Recherche des horaires…';
    renderSlots([]);
    try {
      const r = await getJson(`/api/availability?soin=${encodeURIComponent(state.soin)}&f=${state.f}&day=${state.day}`);
      if (r.day !== state.day) return;
      slotsHint.textContent = r.slots.length ? `${longDate(state.day)} : choisissez votre heure.` : 'Plus de créneau ce jour-là. Choisissez un autre jour.';
      renderSlots(r.slots);
    } catch { offline(); }
  }
  function renderSlots(slots) {
    slotsBox.textContent = '';
    const groups = { 'Matin': slots.filter(t => t < '12:00'), 'Après-midi': slots.filter(t => t >= '12:00' && t < '17:00'), 'Soir': slots.filter(t => t >= '17:00') };
    Object.entries(groups).forEach(([label, list]) => {
      if (!list.length) return;
      const g = document.createElement('div'); g.className = 'slot-group';
      const p = document.createElement('p'); p.className = 'slot-label'; p.textContent = label; g.append(p);
      const wrap = document.createElement('div'); wrap.className = 'slot-list';
      list.forEach(t => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'slot'; b.textContent = t.replace(':', 'h'); b.dataset.time = t;
        b.setAttribute('aria-pressed', String(t === state.time));
        wrap.append(b);
      });
      g.append(wrap); slotsBox.append(g);
    });
  }
  slotsBox.addEventListener('click', e => {
    const b = e.target.closest('.slot');
    if (!b) return;
    state.time = b.dataset.time;
    slotsBox.querySelectorAll('.slot').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    renderSummary();
    errorBox.textContent = '';
  });

  // ----- Récapitulatif
  function renderSummary() {
    const s = soin(), o = option();
    q('#s-soin').textContent = s?.name || '—';
    q('#s-f').textContent = o ? label(s, o) : '—';
    q('#s-day').textContent = state.day ? longDate(state.day) : '—';
    q('#s-time').textContent = state.time ? state.time.replace(':', 'h') : '—';
    q('#s-price').textContent = o ? `${o.price}.–` : '—';
    // Rappel du soin choisi en haut de la page
    if (s && o) {
      q('#chosen').hidden = false;
      q('#chosen-name').textContent = s.options.length > 1 ? `${s.name} · ${o.label}` : s.name;
      q('#chosen-price').textContent = `CHF ${o.price}.–`;
      const cat = data.categories.find(c => c.id === s.cat);
      if (cat?.page) q('#chosen-back').href = cat.page;
    }
  }

  // ----- Envoi
  form.addEventListener('submit', async e => {
    e.preventDefault();
    errorBox.textContent = '';
    const fd = new FormData(form);
    const problems = [];
    if (!state.day) problems.push('choisissez un jour');
    else if (!state.time) problems.push('choisissez une heure');
    if (String(fd.get('name')).trim().length < 2) problems.push('indiquez votre nom');
    if (!/^[+0-9 ().\/-]{6,25}$/.test(String(fd.get('phone')).trim())) problems.push('indiquez un numéro de téléphone valide');
    const email = String(fd.get('email')).trim();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) problems.push('vérifiez votre adresse e-mail');
    if (!fd.get('accept')) problems.push('acceptez les conditions d’annulation');
    if (problems.length) { errorBox.textContent = `Pour continuer : ${problems.join(', ')}.`; return; }
    submit.disabled = true; submit.classList.add('is-loading');
    try {
      const r = await getJson('/api/bookings', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ soin: state.soin, f: state.f, day: state.day, time: state.time, name: fd.get('name'), phone: fd.get('phone'), email, note: fd.get('note'), website: fd.get('website'), accept: true }),
      });
      form.hidden = true;
      const ok = q('#booking-success');
      q('#success-text').textContent = `${r.soin} · ${r.option}, le ${longDate(r.day)} à ${r.time.replace(':', 'h')} — CHF ${r.price}.–`;
      q('#success-ref').textContent = r.ref;
      ok.hidden = false; ok.focus();
      ok.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (err) {
      errorBox.textContent = err.message;
      if (err.status === 409) { state.time = null; renderSummary(); loadSlots(); loadMonth(); }
      if (!err.status) offline();
    } finally { submit.disabled = form.classList.contains('is-offline'); submit.classList.remove('is-loading'); }
  });

  // ----- Démarrage (soin pré-choisi depuis une fiche : ?soin=…&f=…)
  const params = new URLSearchParams(location.search);
  state.soin = data.soins.some(s => s.slug === params.get('soin')) ? params.get('soin') : data.soins[0].slug;
  state.f = Math.max(0, Number(params.get('f')) || 0);
  soinSel.value = state.soin;
  fillOptions();
  state.month = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  renderSummary();
  if (location.protocol !== 'file:') {
    getJson('/api/services').then(r => {
      state.today = r.today; state.maxDays = r.agenda.maxDaysAhead;
      state.month = new Date(fromIso(r.today).getFullYear(), fromIso(r.today).getMonth(), 1);
      loadMonth();
    }).catch(offline);
  } else renderCalendar();
})();
