'use strict';
// Мама — щоденник вагітності. Усі дані лише на цьому телефоні (localStorage), без сервера.
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

// ---------- дати (локальні, без часових поясів) ----------
const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
const diffDays = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
const today = () => iso(new Date());
const nowHM = () => { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const fmt = (s, o = { day: 'numeric', month: 'long' }) => parse(s).toLocaleDateString('uk', o);
const WD = ['Нд', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
const plural = (n, a, b, c) => { const m = Math.abs(n) % 100, k = m % 10; return m > 10 && m < 20 ? c : k === 1 ? a : k >= 2 && k <= 4 ? b : c; };
console.assert(diffDays('2026-08-25', '2027-06-01') === 280 && addDays('2026-12-31', 1) === '2027-01-01', 'dates');

// ---------- дані ----------
const KEY = 'mama-v1';
const BAG = [['Документи', ['Паспорт', 'Обмінна карта', 'Пологовий сертифікат / направлення', 'Копія полісу (якщо є)', 'Телефон і зарядка']],
  ['Для мами', ['Халат і нічна сорочка на ґудзиках', 'Тапочки (миються)', 'Шкарпетки теплі', 'Післяпологові прокладки', 'Одноразові трусики', 'Бюстгальтер для годування', 'Вкладиші для грудей', 'Крем для сосків', 'Зубна щітка, паста, мило', 'Рушник', 'Вода без газу', 'Перекус (печиво, батончики)', 'Резинка для волосся']],
  ['Для малюка', ['Підгузки для новонароджених', 'Вологі серветки без запаху', 'Бодіки / сповивальнички (3–4)', 'Повзунки (2–3)', 'Шапочка тоненька й тепла', 'Шкарпетки', 'Рукавички-антицарапки', 'Пелюшки', 'Крем під підгузок', 'Комплект на виписку', 'Автокрісло (для дороги додому)']]];
const TESTS = [[8, 'Стати на облік у лікаря'], [10, 'Загальний аналіз крові та сечі'], [10, 'Група крові й резус-фактор'], [10, 'Глюкоза крові'], [10, 'ВІЛ, сифіліс, гепатити B і C'],
  [12, 'Перший скринінг: УЗД + аналіз крові (11–13 тиж.)'], [20, 'Друге УЗД — анатомія малюка (18–21 тиж.)'], [26, 'Глюкозотолерантний тест (24–28 тиж.)'],
  [28, 'Аналіз крові повторно (28 тиж.)'], [28, 'Антитіла при негативному резусі (за призначенням)'], [30, 'Оформити декретну відпустку (≈30 тиж.)'],
  [32, 'Третє УЗД + допплер (30–34 тиж.)'], [36, 'Мазок на стрептокок групи B (35–37 тиж.)'], [36, 'КТГ (з 32–36 тиж., за призначенням)'], [36, 'Зібрати сумку в пологовий']];
// розмір малюка за тижнем: [фрукт-emoji, «завбільшки з …», довжина см, вага г]
const BABY = { 4: ['🌱', 'макове зернятко', .1, 0], 5: ['🌰', 'зернятко кунжуту', .2, 0], 6: ['🫘', 'сочевицю', .5, 0], 7: ['🫐', 'чорницю', 1, 1], 8: ['🍇', 'малину', 1.6, 1],
  9: ['🍒', 'вишню', 2.3, 2], 10: ['🍓', 'полуницю', 3.1, 4], 11: ['🍋', 'лайм', 4.1, 7], 12: ['🍑', 'сливу', 5.4, 14], 13: ['🍋', 'лимон', 7.4, 23], 14: ['🍑', 'персик', 8.7, 43],
  15: ['🍎', 'яблуко', 10.1, 70], 16: ['🥑', 'авокадо', 11.6, 100], 17: ['🧅', 'цибулину', 13, 140], 18: ['🫑', 'перець', 14.2, 190], 19: ['🥭', 'манго', 15.3, 240],
  20: ['🍌', 'банан', 25.6, 300], 21: ['🥕', 'моркву', 26.7, 360], 22: ['🍠', 'батат', 27.8, 430], 23: ['🍊', 'грейпфрут', 28.9, 500], 24: ['🌽', 'качан кукурудзи', 30, 600],
  25: ['🥦', 'цвітну капусту', 34.6, 660], 26: ['🥬', 'салат', 35.6, 760], 27: ['🥦', 'брокколі', 36.6, 875], 28: ['🍆', 'баклажан', 37.6, 1000], 29: ['🎃', 'гарбузик', 38.6, 1150],
  30: ['🥬', 'капусту', 39.9, 1300], 31: ['🥥', 'кокос', 41.1, 1500], 32: ['🍈', 'диню-канталупу', 42.4, 1700], 33: ['🍍', 'ананас', 43.7, 1900], 34: ['🍈', 'диню', 45, 2150],
  35: ['🍈', 'медову диню', 46.2, 2400], 36: ['🥬', 'салат ромен', 47.4, 2600], 37: ['🌿', 'пучок зелені', 48.6, 2850], 38: ['🎃', 'маленький гарбуз', 49.8, 3100],
  39: ['🍉', 'невеликий кавун', 50.7, 3300], 40: ['🍉', 'кавун', 51.2, 3500] };
const TRI_TIP = ['Пийте фолієву кислоту, як призначив лікар, відпочивайте й більше спіть. Нудота — це нормально, їжте потроху й часто.',
  'Найкомфортніший період: можна гуляти, плавати, займатися йогою для вагітних. Відчуєте перші поштовхи малюка 💗',
  'Слідкуйте за поштовхами, тиском і набряками. Зберіть сумку в пологовий і відпочивайте частіше — малюк уже зовсім скоро!'];
const COLORS = ['#F08A9B', '#F4A261', '#8AB17D', '#7FA7D9', '#B48EDB', '#E9C46A'];
const SPECS = ['Акушер-гінеколог', 'Сімейний лікар / терапевт', 'УЗД', 'Аналізи (лабораторія)', 'Ендокринолог', 'Стоматолог', 'Окуліст', 'Кардіолог', 'Генетик', 'Психолог'];
const MOODS = ['😊', '🥰', '😌', '😴', '🤢', '😣', '😢', '😤'];
const DEF = () => ({ settings: { name: '', due: '2027-06-01' }, meds: [], taken: {}, visits: [], weight: [], bp: [], kicks: [], contr: [], diary: [], water: {},
  bag: BAG.flatMap(([g, items]) => items.map(t => ({ id: uid(), g, t, done: false }))), tests: TESTS.map(([w, t]) => ({ id: uid(), w, t, done: false })) });
let S;
try { S = { ...DEF(), ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { S = DEF(); }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { toast('⚠️ Не вдалося зберегти — памʼять браузера переповнена'); } };
navigator.storage?.persist?.(); // просимо браузер не стирати дані

// ---------- вагітність ----------
const lmp = () => addDays(S.settings.due, -280);
const preg = (d = today()) => { const days = Math.max(0, diffDays(lmp(), d)); return { days, w: Math.floor(days / 7), d: days % 7, left: diffDays(d, S.settings.due), tri: days < 98 ? 0 : days < 196 ? 1 : 2 }; };
const baby = w => BABY[Math.max(4, Math.min(40, w))];

// ---------- таблетки ----------
const activeOn = (m, date) => date >= m.start && date <= (m.end || '9999') && (!m.days?.length || m.days.includes(parse(date).getDay()));
const dosesOn = date => S.meds.filter(m => activeOn(m, date)).flatMap(m => m.times.map(t => ({ m, t, key: m.id + '@' + t }))).sort((a, b) => a.t.localeCompare(b.t));
const takenAt = (date, key) => S.taken[date]?.[key];
function toggleDose(date, key) {
  const day = S.taken[date] ||= {};
  if (day[key]) delete day[key]; else day[key] = nowHM();
  if (!Object.keys(day).length) delete S.taken[date];
  save(); render();
  if (S.taken[date]?.[key] && navigator.vibrate) navigator.vibrate(20);
}
const dayStatus = date => { const ds = dosesOn(date); if (!ds.length) return ''; const n = ds.filter(x => takenAt(date, x.key)).length; return n === ds.length ? 'all' : n ? 'part' : 'none'; };

// ---------- UI-допоміжне ----------
function toast(t) { const el = $('#toast'); el.textContent = t; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => el.hidden = true, 2600); }
function sheet(html, onSubmit) {
  const d = $('#sheet');
  $('#sheetBody').innerHTML = `<button type="button" class="x" data-close aria-label="Закрити">✕</button>${html}`;
  const f = $('#sheetBody form');
  if (f) f.onsubmit = e => { e.preventDefault(); if (onSubmit(new FormData(f), f) !== false) { d.close(); save(); render(); } };
  d.showModal();
}
$('#sheet').addEventListener('click', e => { if (e.target.closest('[data-close]') || e.target === $('#sheet')) $('#sheet').close(); });
function ask(text, ok = 'Видалити') {
  return new Promise(res => {
    sheet(`<div class="ask"><p class="ask-i">⚠️</p><h3>${esc(text)}</h3><div class="row2"><button type="button" class="btn ghost" data-close>Скасувати</button><button type="button" class="btn danger" id="askOk">${ok}</button></div></div>`);
    $('#askOk').onclick = () => { $('#sheet').close(); res(true); };
    $('#sheet').addEventListener('close', () => res(false), { once: true });
  });
}
const card = (cls, inner) => `<div class="card ${cls}">${inner}</div>`;
const empty = (icon, text, btn = '') => `<div class="empty"><p class="empty-i">${icon}</p><p>${text}</p>${btn}</div>`;

// ---------- вкладки ----------
let tab = 'today', more = null, calMonth = null;
$('#tabs').onclick = e => { const b = e.target.closest('[data-tab]'); if (b) { tab = b.dataset.tab; more = null; render(); scrollTo(0, 0); } };
document.addEventListener('click', e => { const g = e.target.closest('[data-go]'); if (g) { tab = 'more'; more = g.dataset.go; render(); scrollTo(0, 0); } });

function render() {
  const p = preg(), name = S.settings.name;
  $('#hi').textContent = `Привіт${name ? ', ' + name : ''} 💗`;
  $('#sub').textContent = p.left >= 0 ? `${p.w} тиж. ${p.d} дн. · до зустрічі ${p.left} ${plural(p.left, 'день', 'дні', 'днів')}` : 'Малюк уже з вами 🎉';
  $$('#tabs [data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  $$('.view').forEach(v => v.hidden = v.id !== 'v-' + tab);
  ({ today: rToday, cal: rCal, meds: rMeds, docs: rDocs, more: rMore })[tab]();
}

// ---------- 🌸 Сьогодні ----------
function rToday() {
  const t = today(), p = preg(), b = baby(p.w), ds = dosesOn(t), done = ds.filter(x => takenAt(t, x.key)).length;
  const total = 280, pct = Math.min(100, p.days / total * 100), nextDose = ds.find(x => !takenAt(t, x.key));
  const next = S.visits.filter(v => !v.done && v.date >= t).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))[0];
  const water = S.water[t] || 0;
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  $('#v-today').innerHTML = `
    ${!standalone && /iP(hone|ad)/.test(navigator.userAgent) ? card('install', '📲 <b>Встановіть на iPhone:</b> натисніть «Поділитися» <span class="ios-share">⬆︎</span> внизу Safari → «На екран „Додому“». Так додаток відкриватиметься як звичайний.') : ''}
    <div class="card hero">
      <div class="hero-top"><div class="fruit">${b[0]}</div><div>
        <p class="kick">${p.w} тиждень ${p.d ? `· ${p.d} ${plural(p.d, 'день', 'дні', 'днів')}` : ''} · ${['I', 'II', 'III'][p.tri]} триместр</p>
        <h2>Малюк завбільшки з ${b[1]}</h2>
        <p class="muted">≈ ${b[2] < 1 ? b[2] * 10 + ' мм' : b[2] + ' см'}${b[3] ? ` · ${b[3] >= 1000 ? (b[3] / 1000).toFixed(1).replace('.', ',') + ' кг' : b[3] + ' г'}` : ''}</p></div></div>
      <div class="prog"><i style="width:${pct}%"></i><b style="left:${pct}%">💗</b></div>
      <div class="prog-l"><span>${fmt(lmp(), { month: 'short', year: 'numeric' })}</span><span>ПДР ${fmt(S.settings.due, { day: 'numeric', month: 'short' })}</span></div>
    </div>
    <div class="card">
      <div class="card-h"><h3>💊 Таблетки сьогодні</h3>${ds.length ? `<span class="pill ${done === ds.length ? 'ok' : ''}">${done} з ${ds.length}</span>` : ''}</div>
      ${ds.length ? `<div class="doses">${ds.map(x => doseRow(t, x)).join('')}</div>
        ${done === ds.length ? '<p class="all-done">✨ Усе випито — ви молодець!</p>' : nextDose ? `<p class="muted small">Наступна: <b>${esc(nextDose.t)}</b> — ${esc(nextDose.m.name)}</p>` : ''}`
        : empty('💊', 'Додайте ліки й вітаміни — і щодня тут буде список, що й коли випити.', '<button class="btn" data-tab-go="meds">＋ Додати ліки</button>')}
    </div>
    <div class="card">
      <div class="card-h"><h3>🩺 Наступний візит</h3><button class="link" data-tab-go="docs">Усі →</button></div>
      ${next ? visitRow(next) : `<p class="muted">Немає запланованих візитів.</p><button class="btn ghost sm" data-addvisit>＋ Записати візит</button>`}
    </div>
    <div class="card">
      <div class="card-h"><h3>💧 Вода</h3><span class="muted small">${water} з 8 склянок</span></div>
      <div class="water">${Array.from({ length: 8 }, (_, i) => `<button class="glass${i < water ? ' on' : ''}" data-water="${i + 1}" aria-label="${i + 1} склянка">${i < water ? '💧' : '○'}</button>`).join('')}</div>
    </div>
    <div class="quick">
      <button data-go="bp"><i>❤️</i>Тиск</button><button data-go="weight"><i>⚖️</i>Вага</button>
      <button data-go="kicks"><i>👣</i>Поштовхи</button><button data-go="diary"><i>📝</i>Щоденник</button>
    </div>
    ${card('tip', `<p class="kick">Порада на ${['I', 'II', 'III'][p.tri]} триместр</p><p>${TRI_TIP[p.tri]}</p>`)}`;
}
const doseRow = (date, x) => { const at = takenAt(date, x.key);
  return `<button class="dose${at ? ' done' : ''}" data-dose="${esc(x.key)}" data-date="${date}" style="--c:${x.m.color || COLORS[0]}">
    <span class="chk">${at ? '✓' : ''}</span><span class="dose-t"><b>${esc(x.m.name)}</b><small>${esc(x.m.dose || '')}${x.m.note ? ' · ' + esc(x.m.note) : ''}</small></span>
    <span class="dose-time">${at ? `<small>випито ${at}</small>` : ''}${x.t}</span></button>`; };
document.addEventListener('click', e => {
  const d = e.target.closest('[data-dose]'); if (d) return toggleDose(d.dataset.date, d.dataset.dose);
  const w = e.target.closest('[data-water]'); if (w) { const t = today(), n = +w.dataset.water; S.water[t] = S.water[t] === n ? n - 1 : n; save(); return render(); }
  const tg = e.target.closest('[data-tab-go]'); if (tg) { tab = tg.dataset.tabGo; more = null; render(); scrollTo(0, 0); }
});

// ---------- 📅 Календар (від початку вагітності до ПДР) ----------
function rCal() {
  const start = lmp().slice(0, 7), end = S.settings.due.slice(0, 7), months = [];
  for (let m = start; m <= end; m = iso(new Date(+m.slice(0, 4), +m.slice(5, 7), 1)).slice(0, 7)) months.push(m);
  if (!calMonth || !months.includes(calMonth)) calMonth = months.includes(today().slice(0, 7)) ? today().slice(0, 7) : months[0];
  const i = months.indexOf(calMonth), first = parse(calMonth + '-01'), shift = (first.getDay() + 6) % 7, dim = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate(), t = today();
  const visits = new Set(S.visits.map(v => v.date));
  const cells = Array.from({ length: shift }, () => '<span></span>').concat(Array.from({ length: dim }, (_, k) => {
    const d = `${calMonth}-${pad(k + 1)}`, st = d <= t ? dayStatus(d) : '', p = preg(d);
    return `<button class="day ${st}${d === t ? ' today' : ''}${d === S.settings.due ? ' due' : ''}${d < lmp() || d > S.settings.due ? ' out' : ''}" data-day="${d}">
      <b>${k + 1}</b>${visits.has(d) ? '<i class="v">🩺</i>' : ''}${d === S.settings.due ? '<i class="v">👶</i>' : p.d === 0 && d > lmp() ? `<small>${p.w}т</small>` : ''}</button>`; }));
  const ds = Object.keys(S.taken).filter(d => d.startsWith(calMonth) && dayStatus(d) === 'all').length;
  $('#v-cal').innerHTML = `
    <div class="card">
      <div class="cal-h"><button class="round" data-cal="${i - 1}" ${i ? '' : 'disabled'} aria-label="Попередній місяць">‹</button>
        <h3>${first.toLocaleDateString('uk', { month: 'long', year: 'numeric' })}</h3>
        <button class="round" data-cal="${i + 1}" ${i < months.length - 1 ? '' : 'disabled'} aria-label="Наступний місяць">›</button></div>
      <div class="cal-strip">${months.map((m, k) => `<button class="${m === calMonth ? 'on' : ''}" data-cal="${k}">${parse(m + '-01').toLocaleDateString('uk', { month: 'short' }).replace('.', '')}</button>`).join('')}</div>
      <div class="cal-wd">${['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'].map(x => `<span>${x}</span>`).join('')}</div>
      <div class="cal">${cells.join('')}</div>
      <div class="legend"><span><i class="lg all"></i>усе випито</span><span><i class="lg part"></i>частково</span><span><i class="lg none"></i>пропущено</span><span>🩺 візит</span><span>Nт — тиждень</span></div>
    </div>
    ${card('', `<p class="muted small">Натисніть на день, щоб позначити таблетки (і за минулі дні), подивитися візити й записи. Цього місяця всі таблетки випито в <b>${ds}</b> ${plural(ds, 'день', 'дні', 'днів')}.</p>`)}`;
}
document.addEventListener('click', e => {
  const c = e.target.closest('[data-cal]'); if (c && !c.disabled) { const start = lmp().slice(0, 7); const months = []; for (let m = start; m <= S.settings.due.slice(0, 7); m = iso(new Date(+m.slice(0, 4), +m.slice(5, 7), 1)).slice(0, 7)) months.push(m); calMonth = months[+c.dataset.cal]; return rCal(); }
  const d = e.target.closest('[data-day]'); if (d) openDay(d.dataset.day);
});
function openDay(d) {
  const ds = dosesOn(d), vs = S.visits.filter(v => v.date === d), p = preg(d), notes = S.diary.filter(x => x.date === d), bp = S.bp.filter(x => x.date === d);
  sheet(`<h3>${fmt(d, { weekday: 'long', day: 'numeric', month: 'long' })}</h3><p class="muted small">${p.w} тиж. ${p.d} дн.${d === S.settings.due ? ' · 👶 передбачувана дата пологів' : ''}</p>
    ${d > today() ? '' : ds.length ? `<h4>💊 Таблетки</h4><div class="doses" id="dayDoses">${ds.map(x => doseRow(d, x)).join('')}</div>` : ''}
    ${vs.length ? `<h4>🩺 Візити</h4>${vs.map(visitRow).join('')}` : ''}
    ${bp.length ? `<h4>❤️ Тиск</h4>${bp.map(x => `<p>${x.time} — <b>${x.sys}/${x.dia}</b>${x.pulse ? ` · пульс ${x.pulse}` : ''}</p>`).join('')}` : ''}
    ${notes.length ? `<h4>📝 Щоденник</h4>${notes.map(x => `<p>${x.mood || ''} ${esc(x.text)}</p>`).join('')}` : ''}
    <div class="row2"><button class="btn ghost sm" data-addvisit="${d}">＋ Візит у цей день</button></div>`);
}
// оновлюємо вікно дня після позначки таблетки
document.addEventListener('click', e => { const x = e.target.closest('#dayDoses [data-dose]'); if (x) setTimeout(() => $('#sheet').open && openDay(x.dataset.date), 0); });

// ---------- 💊 Ліки ----------
function rMeds() {
  const t = today(), act = S.meds.filter(m => (m.end || '9999') >= t), old = S.meds.filter(m => (m.end || '9999') < t);
  const row = m => `<div class="med" style="--c:${m.color}"><div class="med-dot"></div><div class="med-t"><b>${esc(m.name)}</b>
      <small>${esc(m.dose || '')}${m.dose ? ' · ' : ''}${m.times.join(', ')} · ${m.days?.length ? m.days.map(d => WD[d]).join(' ') : 'щодня'}</small>
      <small class="muted">${fmt(m.start, { day: 'numeric', month: 'short' })} – ${m.end ? fmt(m.end, { day: 'numeric', month: 'short', year: 'numeric' }) : 'без кінця'}${m.note ? ' · ' + esc(m.note) : ''}</small></div>
      <button class="round sm" data-editmed="${m.id}" aria-label="Редагувати">✏️</button></div>`;
  const total = S.meds.length ? Object.values(S.taken).reduce((a, d) => a + Object.keys(d).length, 0) : 0;
  $('#v-meds').innerHTML = `
    <button class="btn wide" data-editmed>＋ Додати ліки чи вітаміни</button>
    ${act.length ? card('', `<h3>Приймаю зараз</h3>${act.map(row).join('')}`) : card('', empty('💊', 'Тут буде список ліків і вітамінів: назва, доза, о котрій пити й до якої дати. Кожен день вони зʼявлятимуться на «Сьогодні», щоб відмітити, що випили.'))}
    ${old.length ? card('', `<h3>Завершені курси</h3>${old.map(row).join('')}`) : ''}
    ${S.meds.length ? card('', `<h3>⏰ Нагадування на iPhone</h3><p class="muted small">Додайте розклад таблеток у Календар iPhone — він сам нагадуватиме в потрібний час, навіть коли додаток закритий. Позначати «випила» все одно тут 💗</p>
      <button class="btn ghost" data-ics="meds">📅 Додати нагадування в Календар</button><p class="muted small">Усього відмічено прийомів: <b>${total}</b></p>`) : ''}`;
}
document.addEventListener('click', e => { const b = e.target.closest('[data-editmed]'); if (b) editMed(S.meds.find(m => m.id === b.dataset.editmed)); });
function editMed(m) {
  const t = today(), times = m?.times?.length ? m.times : ['09:00'];
  sheet(`<h3>${m ? 'Редагувати' : 'Нові ліки'}</h3><form class="form">
    <label>Назва<input name="name" required maxlength="60" value="${esc(m?.name)}" placeholder="Напр.: Фолієва кислота" list="medList" autocomplete="off"></label>
    <datalist id="medList">${['Фолієва кислота', 'Йодомарин', 'Вітамін D', 'Залізо', 'Магній B6', 'Омега-3', 'Кальцій', 'Прогестерон', 'Елевіт Пронатал', 'Фемібіон'].map(x => `<option value="${x}">`).join('')}</datalist>
    <label>Доза<input name="dose" maxlength="40" value="${esc(m?.dose)}" placeholder="Напр.: 1 таблетка, 400 мкг"></label>
    <div><p class="lbl">О котрій пити</p><div id="times" class="times">${times.map(x => `<span class="time"><input type="time" name="time" value="${x}" required><button type="button" class="round sm" data-rmtime aria-label="Прибрати">✕</button></span>`).join('')}</div>
      <button type="button" class="link" id="addTime">＋ ще один прийом</button></div>
    <div><p class="lbl">Дні</p><div class="chips">${[1, 2, 3, 4, 5, 6, 0].map(d => `<label class="chip"><input type="checkbox" name="day" value="${d}" ${m?.days?.includes(d) ? 'checked' : ''}><span>${WD[d]}</span></label>`).join('')}</div><p class="muted small">Нічого не обрано — щодня</p></div>
    <div class="row2"><label>З<input type="date" name="start" value="${m?.start || t}" required></label><label>До<input type="date" name="end" value="${m?.end ?? S.settings.due}"></label></div>
    <label>Примітка<input name="note" maxlength="60" value="${esc(m?.note)}" placeholder="Напр.: після їжі, запивати водою"></label>
    <div><p class="lbl">Колір</p><div class="chips">${COLORS.map((c, i) => `<label class="chip col"><input type="radio" name="color" value="${c}" ${(m?.color || COLORS[S.meds.length % COLORS.length]) === c ? 'checked' : ''}><span style="--c:${c}"></span></label>`).join('')}</div></div>
    <button class="btn wide">${m ? 'Зберегти' : 'Додати'}</button>
    ${m ? '<button type="button" class="btn ghost danger-t wide" id="delMed">Видалити ліки</button>' : ''}</form>`, fd => {
    const data = { name: fd.get('name').trim(), dose: fd.get('dose').trim(), times: [...new Set(fd.getAll('time').filter(Boolean))].sort(), days: fd.getAll('day').map(Number),
      start: fd.get('start'), end: fd.get('end') || '', note: fd.get('note').trim(), color: fd.get('color') || COLORS[0] };
    if (!data.times.length) { toast('Додайте хоча б один час прийому'); return false; }
    if (data.end && data.end < data.start) { toast('Дата «до» раніше за «з»'); return false; }
    if (m) Object.assign(m, data); else S.meds.push({ id: uid(), ...data });
    toast(m ? 'Збережено ✓' : '💊 Додано — тепер воно щодня на «Сьогодні»');
  });
  $('#addTime').onclick = () => $('#times').insertAdjacentHTML('beforeend', `<span class="time"><input type="time" name="time" value="20:00" required><button type="button" class="round sm" data-rmtime aria-label="Прибрати">✕</button></span>`);
  $('#times').onclick = e => { if (e.target.closest('[data-rmtime]') && $$('#times .time').length > 1) e.target.closest('.time').remove(); };
  if (m) $('#delMed').onclick = async () => { if (await ask(`Видалити «${m.name}»? Відмітки про прийом теж зникнуть.`)) { S.meds = S.meds.filter(x => x !== m); for (const d of Object.values(S.taken)) for (const k of Object.keys(d)) if (k.startsWith(m.id + '@')) delete d[k]; save(); render(); toast('Видалено'); } };
}

// ---------- 🩺 Лікарі ----------
const visitRow = v => `<button class="visit${v.done ? ' done' : ''}${v.date < today() && !v.done ? ' missed' : ''}" data-visit="${v.id}">
  <span class="v-date"><b>${parse(v.date).getDate()}</b><small>${parse(v.date).toLocaleDateString('uk', { month: 'short' }).replace('.', '')}</small></span>
  <span class="v-t"><b>${esc(v.spec || 'Візит')}${v.doctor ? ' · ' + esc(v.doctor) : ''}</b><small>${v.time ? v.time + ' · ' : ''}${esc(v.place || '')}${v.purpose ? (v.place ? ' · ' : '') + esc(v.purpose) : ''}</small>
  ${v.result ? `<small class="v-res">📋 ${esc(v.result)}</small>` : ''}</span><span class="v-st">${v.done ? '✅' : v.date < today() ? '❔' : '🗓'}</span></button>`;
function rDocs() {
  const t = today(), up = S.visits.filter(v => !v.done && v.date >= t).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const past = S.visits.filter(v => v.done || v.date < t).sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
  const docs = [...new Set(S.visits.map(v => v.doctor).filter(Boolean))];
  $('#v-docs').innerHTML = `
    <button class="btn wide" data-addvisit>＋ Записати візит до лікаря</button>
    ${card('', `<h3>Заплановані</h3>${up.length ? up.map(visitRow).join('') : '<p class="muted">Немає запланованих візитів.</p>'}`)}
    ${past.length ? card('', `<h3>Історія візитів · ${past.length}</h3>${past.map(visitRow).join('')}`) : ''}
    ${docs.length ? card('', `<h3>Мої лікарі</h3><div class="chips">${docs.map(d => `<span class="tag">👩‍⚕️ ${esc(d)}</span>`).join('')}</div>`) : ''}
    ${up.length ? card('', `<p class="muted small">Додайте заплановані візити в Календар iPhone — нагадає за день і за 2 години.</p><button class="btn ghost" data-ics="visits">📅 Візити в Календар</button>`) : ''}`;
}
document.addEventListener('click', e => {
  const a = e.target.closest('[data-addvisit]'); if (a) return editVisit(null, a.dataset.addvisit || today());
  const v = e.target.closest('[data-visit]'); if (v) editVisit(S.visits.find(x => x.id === v.dataset.visit));
});
function editVisit(v, date) {
  const docs = [...new Set(S.visits.map(x => x.doctor).filter(Boolean))], places = [...new Set(S.visits.map(x => x.place).filter(Boolean))];
  sheet(`<h3>${v ? 'Візит' : 'Новий візит'}</h3><form class="form">
    <div class="row2"><label>Дата<input type="date" name="date" required value="${v?.date || date}"></label><label>Час<input type="time" name="time" value="${v?.time || '10:00'}"></label></div>
    <label>До кого<input name="spec" list="specs" maxlength="60" value="${esc(v?.spec)}" placeholder="Акушер-гінеколог, УЗД…" required></label>
    <datalist id="specs">${SPECS.map(x => `<option value="${x}">`).join('')}</datalist>
    <label>Лікар (ПІБ)<input name="doctor" list="docsL" maxlength="60" value="${esc(v?.doctor)}" placeholder="Напр.: Іваненко О. П."></label>
    <datalist id="docsL">${docs.map(x => `<option value="${esc(x)}">`).join('')}</datalist>
    <label>Де<input name="place" list="placesL" maxlength="80" value="${esc(v?.place)}" placeholder="Клініка, адреса, кабінет"></label>
    <datalist id="placesL">${places.map(x => `<option value="${esc(x)}">`).join('')}</datalist>
    <label>Мета / що взяти<input name="purpose" maxlength="120" value="${esc(v?.purpose)}" placeholder="Напр.: плановий огляд, взяти обмінну карту"></label>
    <label>Результат, призначення<textarea name="result" rows="3" maxlength="1000" placeholder="Що сказав лікар, нові призначення, наступний візит">${esc(v?.result)}</textarea></label>
    <label class="check"><input type="checkbox" name="done" ${v?.done ? 'checked' : ''}><span>✅ Уже сходила</span></label>
    <button class="btn wide">${v ? 'Зберегти' : 'Записати'}</button>
    ${v ? '<button type="button" class="btn ghost danger-t wide" id="delVisit">Видалити візит</button>' : ''}</form>`, fd => {
    const data = Object.fromEntries(['date', 'time', 'spec', 'doctor', 'place', 'purpose', 'result'].map(k => [k, (fd.get(k) || '').trim()]));
    data.done = fd.get('done') === 'on';
    if (v) Object.assign(v, data); else S.visits.push({ id: uid(), ...data });
    toast(v ? 'Збережено ✓' : '🩺 Візит записано');
  });
  if (v) $('#delVisit').onclick = async () => { if (await ask('Видалити цей візит?')) { S.visits = S.visits.filter(x => x !== v); save(); render(); } };
}

// ---------- ✨ Ще ----------
const MORE = [['bp', '❤️', 'Тиск', 'щоденник тиску й пульсу'], ['weight', '⚖️', 'Вага', 'графік набору ваги'], ['kicks', '👣', 'Поштовхи', 'лічильник рухів малюка'],
  ['contr', '⏱', 'Перейми', 'секундомір переймів'], ['tests', '🧪', 'Аналізи й УЗД', 'план обстежень'], ['bag', '🎒', 'Сумка в пологовий', 'чеклист'],
  ['diary', '📝', 'Щоденник', 'настрій і нотатки'], ['settings', '⚙️', 'Налаштування', 'дата пологів, резервна копія']];
function rMore() {
  const el = $('#v-more');
  if (!more) { el.innerHTML = `<div class="grid">${MORE.map(([k, i, t, s]) => `<button class="tile" data-go="${k}"><i>${i}</i><b>${t}</b><small>${s}</small></button>`).join('')}</div>`; return; }
  const back = `<button class="link back" data-back>‹ Назад</button>`;
  el.innerHTML = back + ({ bp: rBP, weight: rWeight, kicks: rKicks, contr: rContr, tests: rTests, bag: rBag, diary: rDiary, settings: rSettings })[more]();
  if (more === 'contr' && S.contr.some(x => !x.end)) tickContr();
}
document.addEventListener('click', e => { if (e.target.closest('[data-back]')) { more = null; render(); } });

function rBP() {
  const list = [...S.bp].sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
  const lvl = x => x.sys >= 140 || x.dia >= 90 ? ['high', '⚠️ Високий'] : x.sys < 90 || x.dia < 60 ? ['low', '⬇️ Низький'] : ['ok', 'Норма'];
  return `<h2 class="pg">❤️ Тиск</h2><form class="card form" id="bpForm">
    <div class="row3"><label>Верхній<input type="number" name="sys" inputmode="numeric" min="60" max="250" required placeholder="120"></label><label>Нижній<input type="number" name="dia" inputmode="numeric" min="30" max="160" required placeholder="80"></label><label>Пульс<input type="number" name="pulse" inputmode="numeric" min="30" max="220" placeholder="75"></label></div>
    <button class="btn wide">Записати</button></form>
    ${card('', list.length ? list.map(x => { const [c, t] = lvl(x); return `<div class="logrow"><span>${fmt(x.date, { day: 'numeric', month: 'short' })} · ${x.time}</span><b>${x.sys}/${x.dia}</b>${x.pulse ? `<small>♥ ${x.pulse}</small>` : '<small></small>'}<span class="lv ${c}">${t}</span><button class="round sm" data-rm="bp:${x.id}" aria-label="Видалити">✕</button></div>`; }).join('') : '<p class="muted">Записів ще немає.</p>')}
    ${card('note', 'Тиск 140/90 і вище, сильний головний біль, мушки перед очима чи різкі набряки — одразу телефонуйте лікарю.')}`;
}
function rWeight() {
  const list = [...S.weight].sort((a, b) => a.date.localeCompare(b.date)), first = list[0], last = list.at(-1);
  let chart = '';
  if (list.length > 1) {
    const W = 320, H = 150, xs = list.map(x => diffDays(list[0].date, x.date)), ys = list.map(x => x.kg), mx = Math.max(1, xs.at(-1)), lo = Math.min(...ys) - 1, hi = Math.max(...ys) + 1;
    const P = list.map((x, i) => [12 + xs[i] / mx * (W - 24), H - 14 - (ys[i] - lo) / (hi - lo) * (H - 28)]);
    chart = `<svg viewBox="0 0 ${W} ${H}" class="chart"><polyline points="${P.map(p => p.join(',')).join(' ')}" fill="none" stroke="#F08A9B" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>
      ${P.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="#fff" stroke="#F08A9B" stroke-width="2.5"/>`).join('')}
      <text x="4" y="12" class="ct">${hi.toFixed(0)} кг</text><text x="4" y="${H - 2}" class="ct">${lo.toFixed(0)} кг</text></svg>`;
  }
  return `<h2 class="pg">⚖️ Вага</h2><form class="card form" id="wForm"><div class="row2"><label>Дата<input type="date" name="date" value="${today()}" required></label><label>Вага, кг<input type="number" name="kg" step="0.1" min="30" max="200" inputmode="decimal" required placeholder="62.5"></label></div><button class="btn wide">Записати</button></form>
    ${last ? card('', `<div class="stats"><div><b>${last.kg}</b><small>зараз, кг</small></div><div><b>${(last.kg - first.kg >= 0 ? '+' : '') + (last.kg - first.kg).toFixed(1)}</b><small>з ${fmt(first.date, { day: 'numeric', month: 'short' })}</small></div><div><b>${preg(last.date).w}</b><small>тиждень</small></div></div>${chart}`) : ''}
    ${card('', list.length ? [...list].reverse().map(x => `<div class="logrow"><span>${fmt(x.date, { day: 'numeric', month: 'short' })} · ${preg(x.date).w} тиж.</span><b>${x.kg} кг</b><small></small><span></span><button class="round sm" data-rm="weight:${x.id}" aria-label="Видалити">✕</button></div>`).join('') : '<p class="muted">Записуйте вагу раз на тиждень, зранку — так графік буде точним.</p>')}`;
}
function rKicks() {
  const cur = S.kicks.find(x => !x.end), list = S.kicks.filter(x => x.end).slice(-10).reverse();
  return `<h2 class="pg">👣 Поштовхи</h2>
    ${card('center', cur ? `<p class="muted">Рахуйте кожен рух малюка</p><button class="big-btn" id="kick"><span>${cur.n}</span><small>натисни на поштовх</small></button>
      <p class="muted small">з ${new Date(cur.start).toLocaleTimeString('uk', { hour: '2-digit', minute: '2-digit' })} · ${Math.round((Date.now() - cur.start) / 60000)} хв</p><button class="btn ghost" id="kickEnd">Завершити</button>`
      : `<p>Ляжте на лівий бік у спокійний час і рахуйте рухи. Зазвичай 10 рухів набирається за 1–2 години.</p><button class="btn wide" id="kickStart">▶ Почати рахувати</button>`)}
    ${list.length ? card('', `<h3>Історія</h3>${list.map(x => `<div class="logrow"><span>${new Date(x.start).toLocaleString('uk', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span><b>${x.n} рух.</b><small>${Math.max(1, Math.round((x.end - x.start) / 60000))} хв</small><span></span><button class="round sm" data-rm="kicks:${x.id}" aria-label="Видалити">✕</button></div>`).join('')}`) : ''}
    ${card('note', 'Якщо малюк рухається помітно менше, ніж зазвичай, — не чекайте, телефонуйте лікарю.')}`;
}
let contrT = 0;
function rContr() {
  const cur = S.contr.find(x => !x.end), list = S.contr.filter(x => x.end).slice(-12).reverse();
  const ints = list.slice(0, -1).map((x, i) => (x.start - list[i + 1].start) / 60000), avgI = ints.length ? ints.slice(0, 5).reduce((a, b) => a + b, 0) / Math.min(5, ints.length) : 0;
  const avgD = list.length ? list.slice(0, 5).reduce((a, x) => a + (x.end - x.start) / 1000, 0) / Math.min(5, list.length) : 0;
  return `<h2 class="pg">⏱ Перейми</h2>
    ${card('center', `<button class="big-btn ${cur ? 'on' : ''}" id="contr"><span id="contrClock">${cur ? '0:00' : '▶'}</span><small>${cur ? 'натисни, коли перейма скінчилась' : 'натисни, коли почалась перейма'}</small></button>
      ${list.length > 1 ? `<div class="stats"><div><b>${avgI.toFixed(1)}</b><small>хв між ними</small></div><div><b>${Math.round(avgD)}</b><small>сек триває</small></div><div><b>${list.length}</b><small>записано</small></div></div>` : ''}`)}
    ${list.length ? card('', `<h3>Останні</h3>${list.map((x, i) => `<div class="logrow"><span>${new Date(x.start).toLocaleTimeString('uk', { hour: '2-digit', minute: '2-digit' })}</span><b>${Math.round((x.end - x.start) / 1000)} с</b><small>${ints[i] ? `через ${ints[i].toFixed(1)} хв` : ''}</small><span></span><button class="round sm" data-rm="contr:${x.id}" aria-label="Видалити">✕</button></div>`).join('')}
      <button class="link" id="contrClear">Очистити список</button>`) : ''}
    ${card('note', 'Орієнтир «5-1-1»: перейми кожні 5 хвилин, тривають по 1 хвилині, і так протягом години — час їхати в пологовий. А якщо відійшли води, кровотеча чи сильний біль — одразу телефонуйте лікарю чи 103.')}`;
}
function tickContr() {
  clearInterval(contrT);
  contrT = setInterval(() => { const cur = S.contr.find(x => !x.end), el = $('#contrClock'); if (!cur || !el) return clearInterval(contrT); const s = Math.floor((Date.now() - cur.start) / 1000); el.textContent = `${Math.floor(s / 60)}:${pad(s % 60)}`; }, 250);
}
function rTests() {
  const p = preg(), list = [...S.tests].sort((a, b) => a.w - b.w), done = list.filter(x => x.done).length;
  return `<h2 class="pg">🧪 Аналізи й УЗД</h2>${card('', `<div class="card-h"><h3>План обстежень</h3><span class="pill">${done} з ${list.length}</span></div>
    ${list.map(x => `<label class="todo${x.done ? ' done' : ''}${!x.done && x.w <= p.w ? ' due' : ''}"><input type="checkbox" data-test="${x.id}" ${x.done ? 'checked' : ''}><span><b>${esc(x.t)}</b><small>${x.w} тиж.${!x.done && x.w <= p.w ? ' · саме час' : ''}</small></span><button type="button" class="round sm" data-rm="tests:${x.id}" aria-label="Видалити">✕</button></label>`).join('')}
    <form class="add" id="testAdd"><input name="t" maxlength="80" placeholder="Додати своє обстеження" required><input name="w" type="number" min="1" max="42" inputmode="numeric" placeholder="тиж." value="${p.w}"><button class="btn sm">＋</button></form>`)}
    ${card('note', 'Це орієнтовний перелік. Точний графік аналізів і УЗД визначає ваш лікар.')}`;
}
function rBag() {
  const done = S.bag.filter(x => x.done).length;
  return `<h2 class="pg">🎒 Сумка в пологовий</h2>${card('', `<div class="card-h"><h3>Зібрано</h3><span class="pill ${done === S.bag.length ? 'ok' : ''}">${done} з ${S.bag.length}</span></div><div class="prog thin"><i style="width:${done / Math.max(1, S.bag.length) * 100}%"></i></div>`)}
    ${BAG.map(([g]) => g).concat(S.bag.some(x => !BAG.some(([g]) => g === x.g)) ? ['Інше'] : []).map(g => card('', `<h3>${g}</h3>${S.bag.filter(x => (BAG.some(([b]) => b === x.g) ? x.g : 'Інше') === g).map(x => `<label class="todo${x.done ? ' done' : ''}"><input type="checkbox" data-bag="${x.id}" ${x.done ? 'checked' : ''}><span><b>${esc(x.t)}</b></span><button type="button" class="round sm" data-rm="bag:${x.id}" aria-label="Видалити">✕</button></label>`).join('')}
      <form class="add" data-bagadd="${g}"><input name="t" maxlength="60" placeholder="Додати річ" required><button class="btn sm">＋</button></form>`)).join('')}`;
}
function rDiary() {
  const list = [...S.diary].sort((a, b) => (b.date + (b.at || 0)).localeCompare(a.date + (a.at || 0)));
  return `<h2 class="pg">📝 Щоденник</h2><form class="card form" id="diaryForm"><p class="lbl">Як ви сьогодні?</p>
    <div class="chips">${MOODS.map((m, i) => `<label class="chip mood"><input type="radio" name="mood" value="${m}" ${i ? '' : 'checked'}><span>${m}</span></label>`).join('')}</div>
    <textarea name="text" rows="3" maxlength="2000" required placeholder="Самопочуття, перші поштовхи, думки, бажання… Колись буде так приємно перечитати 💗"></textarea><button class="btn wide">Зберегти</button></form>
    ${list.map(x => card('note-d', `<div class="card-h"><b>${x.mood || ''} ${fmt(x.date, { day: 'numeric', month: 'long' })}</b><small class="muted">${preg(x.date).w} тиж.</small><button class="round sm" data-rm="diary:${x.id}" aria-label="Видалити">✕</button></div><p>${esc(x.text).replace(/\n/g, '<br>')}</p>`)).join('')}`;
}
function rSettings() {
  return `<h2 class="pg">⚙️ Налаштування</h2><form class="card form" id="setForm">
    <label>Як до вас звертатися<input name="name" maxlength="30" value="${esc(S.settings.name)}" placeholder="Імʼя"></label>
    <label>Передбачувана дата пологів (ПДР)<input type="date" name="due" required value="${S.settings.due}"></label>
    <p class="muted small">Від неї рахуються тижні, календар і розмір малюка. Початок вагітності: <b>${fmt(lmp(), { day: 'numeric', month: 'long', year: 'numeric' })}</b>.</p>
    <button class="btn wide">Зберегти</button></form>
    ${card('', `<h3>💾 Резервна копія</h3><p class="muted small">Усі записи зберігаються лише на цьому телефоні. Раз на тиждень-два зберігайте копію файлом (наприклад, у «Файли» чи надішліть собі) — якщо телефон зміниться, її можна відновити.</p>
      <div class="row2"><button class="btn ghost" id="exp">⬇️ Зберегти копію</button><label class="btn ghost file">⬆️ Відновити<input type="file" id="imp" accept="application/json,.json" hidden></label></div>`)}
    ${card('note', 'Додаток — особистий щоденник і не замінює консультацію лікаря.')}`;
}
// дії сторінок «Ще»
document.addEventListener('submit', e => {
  const f = e.target, fd = new FormData(f), id = uid();
  if (f.id === 'bpForm') { e.preventDefault(); S.bp.push({ id, date: today(), time: nowHM(), sys: +fd.get('sys'), dia: +fd.get('dia'), pulse: +fd.get('pulse') || 0 }); toast('❤️ Записано'); }
  else if (f.id === 'wForm') { e.preventDefault(); S.weight = S.weight.filter(x => x.date !== fd.get('date')); S.weight.push({ id, date: fd.get('date'), kg: +(+fd.get('kg')).toFixed(1) }); toast('⚖️ Записано'); }
  else if (f.id === 'diaryForm') { e.preventDefault(); S.diary.push({ id, date: today(), at: nowHM(), mood: fd.get('mood'), text: fd.get('text').trim() }); toast('📝 Збережено'); }
  else if (f.id === 'testAdd') { e.preventDefault(); S.tests.push({ id, t: fd.get('t').trim(), w: +fd.get('w') || preg().w, done: false }); }
  else if (f.dataset.bagadd) { e.preventDefault(); S.bag.push({ id, g: f.dataset.bagadd, t: fd.get('t').trim(), done: false }); }
  else if (f.id === 'setForm') { e.preventDefault(); S.settings.name = fd.get('name').trim(); S.settings.due = fd.get('due'); calMonth = null; toast('Збережено ✓'); }
  else return;
  save(); render();
});
document.addEventListener('change', e => {
  const t = e.target.closest('[data-test]'), b = e.target.closest('[data-bag]');
  if (t) { const x = S.tests.find(y => y.id === t.dataset.test); x.done = t.checked; save(); render(); }
  if (b) { const x = S.bag.find(y => y.id === b.dataset.bag); x.done = b.checked; save(); render(); }
  if (e.target.id === 'imp') importBackup(e.target.files[0]);
});
document.addEventListener('click', async e => {
  const rm = e.target.closest('[data-rm]');
  if (rm) { e.preventDefault(); const [k, id] = rm.dataset.rm.split(':'); if (await ask('Видалити цей запис?')) { S[k] = S[k].filter(x => x.id !== id); save(); render(); } return; }
  const id = e.target.closest('button')?.id;
  if (id === 'kickStart') { S.kicks.push({ id: uid(), start: Date.now(), n: 0 }); save(); render(); }
  if (id === 'kick') { S.kicks.find(x => !x.end).n++; save(); navigator.vibrate?.(15); render(); }
  if (id === 'kickEnd') { const c = S.kicks.find(x => !x.end); c.end = Date.now(); save(); render(); toast(`👣 ${c.n} ${plural(c.n, 'рух', 'рухи', 'рухів')} за ${Math.max(1, Math.round((c.end - c.start) / 60000))} хв`); }
  if (id === 'contr') { const c = S.contr.find(x => !x.end); if (c) c.end = Date.now(); else S.contr.push({ id: uid(), start: Date.now() }); save(); render(); navigator.vibrate?.(20); }
  if (id === 'contrClear' && await ask('Очистити список переймів?', 'Очистити')) { S.contr = []; save(); render(); }
  if (id === 'exp') exportBackup();
  const ics = e.target.closest('[data-ics]'); if (ics) exportIcs(ics.dataset.ics);
});

// ---------- резервна копія ----------
function download(name, text, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name;
  document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
async function exportBackup() {
  const text = JSON.stringify({ app: 'mama', v: 1, at: new Date().toISOString(), data: S }), name = `mama-backup-${today()}.json`;
  const file = new File([text], name, { type: 'application/json' });
  if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], title: 'Резервна копія «Мама»' }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  download(name, text, 'application/json');
}
function importBackup(file) {
  if (!file) return;
  file.text().then(async t => {
    const j = JSON.parse(t);
    if (j.app !== 'mama' || !j.data) throw new Error('не той файл');
    if (!await ask('Замінити всі поточні записи даними з копії?', 'Відновити')) return;
    S = { ...DEF(), ...j.data }; save(); render(); toast('✅ Відновлено з копії');
  }).catch(() => toast('⚠️ Це не файл резервної копії «Мама»'));
}

// ---------- нагадування: файл .ics для Календаря iPhone (сам нагадує в потрібний час) ----------
function exportIcs(what) {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z', d8 = s => s.replace(/-/g, ''), t4 = s => s.replace(':', '') + '00';
  const icsEsc = s => String(s || '').replace(/[\\;,]/g, c => '\\' + c).replace(/\n/g, '\\n');
  const ev = [];
  if (what === 'meds') for (const m of S.meds.filter(x => (x.end || '9999') >= today())) for (const t of m.times) {
    const start = m.start > today() ? m.start : today(), until = m.end ? `;UNTIL=${d8(m.end)}T235959` : '';
    const rule = m.days?.length ? `RRULE:FREQ=WEEKLY;BYDAY=${m.days.map(d => ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'][d]).join(',')}${until}` : `RRULE:FREQ=DAILY${until}`;
    ev.push(['BEGIN:VEVENT', `UID:${m.id}-${t4(t)}@mama`, `DTSTAMP:${stamp}`, `DTSTART:${d8(start)}T${t4(t)}`, 'DURATION:PT5M', rule,
      `SUMMARY:💊 ${icsEsc(m.name)}${m.dose ? ' — ' + icsEsc(m.dose) : ''}`, `DESCRIPTION:${icsEsc(m.note || 'Відмітьте прийом у додатку «Мама»')}`,
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsEsc(m.name)}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT'].join('\r\n'));
  }
  if (what === 'visits') for (const v of S.visits.filter(x => !x.done && x.date >= today())) {
    ev.push(['BEGIN:VEVENT', `UID:${v.id}@mama`, `DTSTAMP:${stamp}`, `DTSTART:${d8(v.date)}T${t4(v.time || '10:00')}`, 'DURATION:PT1H',
      `SUMMARY:🩺 ${icsEsc(v.spec)}${v.doctor ? ' — ' + icsEsc(v.doctor) : ''}`, `LOCATION:${icsEsc(v.place)}`, `DESCRIPTION:${icsEsc(v.purpose)}`,
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Візит до лікаря', 'TRIGGER:-P1D', 'END:VALARM',
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Візит до лікаря', 'TRIGGER:-PT2H', 'END:VALARM', 'END:VEVENT'].join('\r\n'));
  }
  if (!ev.length) return toast('Немає що додати');
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Mama//UK', 'CALSCALE:GREGORIAN', ...ev, 'END:VCALENDAR'].join('\r\n');
  // iPhone відкриває .ics напряму в Календарі («Додати все»)
  if (/iP(hone|ad)/.test(navigator.userAgent)) location.href = 'data:text/calendar;charset=utf-8,' + encodeURIComponent(ics);
  else download(what === 'meds' ? 'tabletky.ics' : 'vizyty.ics', ics, 'text/calendar');
  toast('📅 Відкрийте файл — і натисніть «Додати все»');
}

// опівночі й при поверненні в додаток — оновлюємо «Сьогодні»
let lastDay = today();
setInterval(() => { if (today() !== lastDay) { lastDay = today(); render(); } }, 60000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') render(); });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
render();
