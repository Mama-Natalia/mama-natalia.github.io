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
const CONTACTS = [['Мій лікар', ''], ['Пологовий будинок', ''], ['Чоловік', ''], ['Таксі', ''], ['Швидка допомога', '103']];
const MEALS = [['Сніданок', '08:00'], ['Перекус', '11:00'], ['Обід', '13:30'], ['Перекус', '16:30'], ['Вечеря', '19:00'], ['Кефір / йогурт', '21:30']];
// що відбувається з малюком на кожному тижні (загальні факти, без медичних порад)
const DEV = { 4: 'Ембріон щойно прикріпився до стінки матки, починає формуватися плацента.', 5: 'Закладаються нервова трубка — майбутні мозок і хребет — та серце.',
  6: 'Серце починає битися, зʼявляються зачатки очей, вушок і ручок.', 7: 'Швидко росте мозок, формуються ручки й ніжки.', 8: 'Зʼявляються пальчики, малюк робить перші рухи — їх ще не відчути.',
  9: 'Формуються повіки й кінчик носика, зникає «хвостик».', 10: 'Усі основні органи вже закладені — далі вони ростуть і дозрівають.', 11: 'Зʼявляються нігтики, малюк уміє потягуватися й гикати.',
  12: 'Пальчики на руках і ногах сформовані, малюк стискає кулачки.', 13: 'Розвиваються голосові звʼязки, зʼявляються відбитки пальців.', 14: 'Малюк уміє морщити лобик і смоктати пальчик.',
  15: 'Кістки міцніють, малюк відчуває світло крізь повіки.', 16: 'Обличчя стає виразнішим, малюк активно рухається.', 17: 'Починає відкладатися жирок, міцніє скелет.',
  18: 'Малюк починає чути — розмовляйте й співайте йому 💗', 19: 'Шкіра вкривається захисним мастилом, розвиваються органи чуття.', 20: 'Половина шляху! Багато мам саме зараз відчувають перші поштовхи.',
  21: 'Малюк ковтає навколоплідні води й «тренує» травлення.', 22: 'Зʼявилися брівки й вії, малюк краще відчуває дотики.', 23: 'Розвиваються легені, малюк чує ваш голос і серцебиття.',
  24: 'Обличчя майже сформоване, мозок швидко росте.', 25: 'Малюк впізнає знайомі голоси, ручки вже вміють хапати.', 26: 'Очі починають відкриватися — малюк кліпає.',
  27: 'У малюка свій режим сну; ритмічні поштовхи — це гикавка.', 28: 'Початок III триместру. Малюк розрізняє світло й темряву.', 29: 'Активно набирає вагу, кісточки міцніють.',
  30: 'Мозок швидко розвивається, малюку стає тісніше — рухи відчутніші.', 31: 'Малюк повертає голівку й тренує дихальні рухи.', 32: 'Нігтики доросли до кінчиків пальців, шкіра стає гладенькою.',
  33: 'Кістки черепа лишаються мʼякими, щоб легше пройти під час пологів.', 34: 'Малюк отримує від вас антитіла — це його перший захист.', 35: 'Швидко набирає вагу; рухів менше через тісноту, але вони є.',
  36: 'Багато малюків уже лежать головкою вниз.', 37: 'Малюк майже готовий: тренує смоктання й дихання.', 38: 'Органи дозріли, малюк просто набирає вагу.',
  39: 'Малюк доношений і може зʼявитися будь-якого дня.', 40: 'Термін! Лише небагато малюків народжуються точно в ПДР — будьте готові 💗' };
const TIPS = [
  ['🥗 Харчування', ['Їжте потроху, 5–6 разів на день — так легше переносити нудоту й печію.', 'У кожен прийом їжі — білок (мʼясо, риба, яйця, бобові, сир) і овочі.',
    'Кава — не більше 1–2 чашок на день.', 'Не їжте сирі мʼясо, рибу, яйця й непастеризовані сири — це ризик інфекцій.', 'Ретельно мийте овочі, фрукти й зелень.',
    'Залізо краще засвоюється з вітаміном C (апельсин, перець, ківі), а чай і кава одразу після їжі заважають.', 'Пийте воду протягом дня, якщо лікар не радив обмежувати.',
    'Риба 1–2 рази на тиждень корисна; великої хижої риби (меч-риба, акула) краще уникати.']],
  ['🤢 Самопочуття', ['Від ранкової нудоти допомагає сухе печиво ще в ліжку, імбирний чай і маленькі порції.', 'При печії не лягайте одразу після їжі й підніміть узголівʼя.',
    'Набряки ніг: частіше піднімайте ноги, більше рухайтеся, менше солі. Різкий набряк обличчя чи рук — одразу до лікаря.',
    'Від болю в спині — зручне взуття без підборів, подушка між колінами, йога для вагітних.', 'Відпочивайте вдень, коли хочеться — втома в I та III триместрі нормальна.']],
  ['😴 Сон', ['З II–III триместру краще спати на боці, особливо на лівому.', 'Подушка для вагітних між колінами й під живіт дуже полегшує сон.', 'Менше рідини за 1–2 години до сну — рідше прокидатиметеся.']],
  ['🚶 Рух', ['30 хвилин прогулянки щодня — найкращий рух для вагітних.', 'Плавання і йога для вагітних знімають навантаження зі спини.',
    'Вправи Кегеля зміцнюють мʼязи тазового дна — це допомагає і в пологах, і після.', 'Пасок безпеки в авто — нижче живота, по стегнах.']],
  ['🚫 Чого уникати', ['Алкоголь і куріння — повністю, включно з пасивним.', 'Гарячі ванни, сауна й лазня.', 'Ліки й трави без погодження з лікарем — навіть знайомі.',
    'Котячий лоток — краще доручити іншим або лише в рукавичках (токсоплазмоз).']],
  ['🎒 Підготовка', ['Зберіть сумку в пологовий до 36 тижня.', 'Оберіть пологовий і лікаря, збережіть їхні номери в «Контактах».', 'Сходіть на курси для майбутніх батьків — разом із татом.',
    'Підготуйте вдома місце для малюка й автокрісло для дороги з пологового.']],
  ['🚨 Коли одразу до лікаря', ['Кровотеча чи підтікання вод.', 'Сильний біль у животі.', 'Сильний головний біль, мушки перед очима, різкі набряки.', 'Температура вище 38°.', 'Малюк рухається значно менше, ніж зазвичай.']]];
const NAME_IDEAS = { g: ['Софія', 'Анна', 'Марія', 'Злата', 'Мирослава', 'Ева', 'Вероніка', 'Соломія', 'Дарина', 'Аліса', 'Катерина', 'Олександра', 'Василина', 'Христина', 'Мілана'],
  b: ['Марк', 'Артем', 'Максим', 'Давид', 'Матвій', 'Олександр', 'Тимофій', 'Назар', 'Богдан', 'Михайло', 'Данило', 'Остап', 'Захар', 'Лев', 'Ярослав'] };
const COLORS = ['#F08A9B', '#F4A261', '#8AB17D', '#7FA7D9', '#B48EDB', '#E9C46A'];
const SPECS = ['Акушер-гінеколог', 'Сімейний лікар / терапевт', 'УЗД', 'Аналізи (лабораторія)', 'Ендокринолог', 'Стоматолог', 'Окуліст', 'Кардіолог', 'Генетик', 'Психолог'];
const MOODS = ['😊', '🥰', '😌', '😴', '🤢', '😣', '😢', '😤'];
const DEF = () => ({ settings: { name: '', partner: '', due: '2027-06-01' }, meds: [], taken: {}, visits: [], weight: [], bp: [], kicks: [], contr: [], diary: [], water: {}, todos: [], dayNote: {},
  labs: [], contacts: CONTACTS.map(([role, phone]) => ({ id: uid(), role, name: '', phone })), questions: [], names: [], photos: {},
  meals: MEALS.map(([name, time]) => ({ id: uid(), name, time })), mealLog: {},
  bag: BAG.flatMap(([g, items]) => items.map(t => ({ id: uid(), g, t, done: false }))), tests: TESTS.map(([w, t]) => ({ id: uid(), w, t, done: false })) });
let S;
try { S = { ...DEF(), ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { S = DEF(); }
S.settings = { ...DEF().settings, ...S.settings };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { toast('⚠️ Не вдалося зберегти — памʼять браузера переповнена'); } };
navigator.storage?.persist?.(); // просимо браузер не стирати дані

// ---------- вагітність ----------
const lmp = () => S.settings.start || addDays(S.settings.due, -280);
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
document.addEventListener('click', e => { const g = e.target.closest('[data-go]'); if (g) { tab = 'more'; more = g.dataset.go; planDay = null; render(); scrollTo(0, 0); } });

function render() {
  const p = preg(), name = S.settings.name;
  $('#hi').textContent = `Привіт${name ? ', ' + name : ''} 💗`;
  $('#sub').innerHTML = (p.left >= 0 ? `${p.w} тиж. ${p.d} дн. · до зустрічі ${p.left} ${plural(p.left, 'день', 'дні', 'днів')}` : 'Малюк уже з вами 🎉') + ' <span class="sub-edit">✏️</span>';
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
    <div class="card hero" data-week="${p.w}" role="button" tabindex="0">
      <div class="hero-top"><div class="fruit">${b[0]}</div><div>
        <p class="kick">${p.w} тиждень ${p.d ? `· ${p.d} ${plural(p.d, 'день', 'дні', 'днів')}` : ''} · ${['I', 'II', 'III'][p.tri]} триместр</p>
        <h2>Малюк завбільшки з ${b[1]}</h2>
        <p class="muted">≈ ${b[2] < 1 ? b[2] * 10 + ' мм' : b[2] + ' см'}${b[3] ? ` · ${b[3] >= 1000 ? (b[3] / 1000).toFixed(1).replace('.', ',') + ' кг' : b[3] + ' г'}` : ''}</p></div></div>
      <div class="prog"><i style="width:${pct}%"></i><b style="left:${pct}%">💗</b></div>
      <div class="prog-l"><span>${fmt(lmp(), { month: 'short', year: 'numeric' })}</span><span>ПДР ${fmt(S.settings.due, { day: 'numeric', month: 'short' })}</span></div>
      ${DEV[Math.max(4, Math.min(40, p.w))] ? `<p class="dev">👶 ${DEV[Math.max(4, Math.min(40, p.w))]} <b>Детальніше →</b></p>` : ''}
    </div>
    <div class="card">
      <div class="card-h"><h3>💊 Таблетки сьогодні</h3>${ds.length ? `<span class="pill ${done === ds.length ? 'ok' : ''}">${done} з ${ds.length}</span>` : ''}</div>
      ${ds.length ? `<div class="doses">${ds.map(x => doseRow(t, x)).join('')}</div>
        ${done === ds.length ? '<p class="all-done">✨ Усе випито — ви молодець!</p>' : nextDose ? `<p class="muted small">Наступна: <b>${esc(nextDose.t)}</b> — ${esc(nextDose.m.name)}</p>` : ''}`
        : empty('💊', 'Додайте ліки й вітаміни — і щодня тут буде список, що й коли випити.', '<button class="btn" data-tab-go="meds">＋ Додати ліки</button>')}
    </div>
    ${plansCard(t)}
    <div class="card">
      <div class="card-h"><h3>🩺 Наступний візит</h3><button class="link" data-tab-go="docs">Усі →</button></div>
      ${next ? visitRow(next) : `<p class="muted">Немає запланованих візитів.</p><button class="btn ghost sm" data-addvisit>＋ Записати візит</button>`}
    </div>
    ${labAlert()}
    ${mealsCard(t)}
    <div class="card">
      <div class="card-h"><h3>💧 Вода</h3><span class="muted small">${water} з 8 склянок</span></div>
      <div class="water">${Array.from({ length: 8 }, (_, i) => `<button class="glass${i < water ? ' on' : ''}" data-water="${i + 1}" aria-label="${i + 1} склянка">${i < water ? '💧' : '○'}</button>`).join('')}</div>
    </div>
    <div class="quick">
      <button data-go="bp"><i>❤️</i>Тиск</button><button data-go="weight"><i>⚖️</i>Вага</button>
      <button data-go="kicks"><i>👣</i>Поштовхи</button><button data-go="diary"><i>📝</i>Щоденник</button>
    </div>
    ${card('tip', `<p class="kick">Порада дня</p><p>${tipOfDay()}</p><button class="link" data-go="tips">Усі поради →</button>`)}
    ${card('tip', `<p class="kick">На ${['I', 'II', 'III'][p.tri]} триместр</p><p>${TRI_TIP[p.tri]}</p>`)}`;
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
  const ds = dosesOn(d), vs = S.visits.filter(v => v.date === d), p = preg(d), notes = S.diary.filter(x => x.date === d), bp = S.bp.filter(x => x.date === d), td = todosOn(d), dn = S.dayNote[d];
  sheet(`<h3>${fmt(d, { weekday: 'long', day: 'numeric', month: 'long' })}</h3><p class="muted small">${p.w} тиж. ${p.d} дн.${d === S.settings.due ? ' · 👶 передбачувана дата пологів' : ''}</p>
    ${d > today() ? '' : ds.length ? `<h4>💊 Таблетки</h4><div class="doses" id="dayDoses">${ds.map(x => doseRow(d, x)).join('')}</div>` : ''}
    ${vs.length ? `<h4>🩺 Візити</h4>${vs.map(visitRow).join('')}` : ''}
    ${bp.length ? `<h4>❤️ Тиск</h4>${bp.map(x => `<p>${x.time} — <b>${x.sys}/${x.dia}</b>${x.pulse ? ` · пульс ${x.pulse}` : ''}</p>`).join('')}` : ''}
    ${td.length || dn ? `<h4>📋 Плани</h4>${td.map(x => `<p>${x.done ? '✅' : '◻️'} ${x.time ? x.time + ' ' : ''}${esc(x.t)}</p>`).join('')}${dn ? `<p class="muted">${esc(dn).replace(/\n/g, '<br>')}</p>` : ''}` : ''}
    ${notes.length ? `<h4>📝 Щоденник</h4>${notes.map(x => `<p>${x.mood || ''} ${esc(x.text)}</p>`).join('')}` : ''}
    <div class="row2"><button class="btn ghost sm" data-addvisit="${d}">＋ Візит у цей день</button><button class="btn ghost sm" data-plan="${d}">📋 Плани дня</button></div>`);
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
    ${S.meds.length ? weekGrid() : ''}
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
  ${v.result ? `<small class="v-res">📋 ${esc(v.result)}</small>` : ''}${v.rx ? `<small class="v-res">💊 ${esc(v.rx)}</small>` : ''}${v.photos?.length ? `<small class="v-res">📷 ${v.photos.length} фото</small>` : ''}</span><span class="v-st">${v.done ? '✅' : v.date < today() ? '❔' : '🗓'}</span></button>`;
function rDocs() {
  const t = today(), up = S.visits.filter(v => !v.done && v.date >= t).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const past = S.visits.filter(v => v.done || v.date < t).sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
  const docs = [...new Set(S.visits.map(v => v.doctor).filter(Boolean))];
  $('#v-docs').innerHTML = `
    <button class="btn wide" data-addvisit>＋ Записати візит до лікаря</button>
    ${card('', `<h3>Заплановані</h3>${up.length ? up.map(visitRow).join('') : '<p class="muted">Немає запланованих візитів.</p>'}`)}
    ${questionsCard()}
    ${card('', `<div class="card-h"><h3>🔬 Результати аналізів</h3>${S.labs.length ? `<span class="pill">${S.labs.length}</span>` : ''}</div>
      ${labsSummary()}<div class="row2"><button class="btn sm" data-addlab>＋ Додати результат</button><button class="btn ghost sm" data-go="labs">Усі →</button></div>`)}
    ${past.length ? card('', `<h3>Історія візитів · ${past.length}</h3>${past.map(visitRow).join('')}`) : ''}
    ${docs.length ? card('', `<h3>Мої лікарі</h3><div class="chips">${docs.map(d => `<span class="tag">👩‍⚕️ ${esc(d)}</span>`).join('')}</div>`) : ''}
    ${up.length ? card('', `<p class="muted small">Додайте заплановані візити в Календар iPhone — нагадає за день і за 2 години.</p><button class="btn ghost" data-ics="visits">📅 Візити в Календар</button>`) : ''}`;
}
document.addEventListener('click', e => {
  const a = e.target.closest('[data-addvisit]'); if (a) return editVisit(null, a.dataset.addvisit || today());
  const v = e.target.closest('[data-visit]'); if (v) editVisit(S.visits.find(x => x.id === v.dataset.visit));
});
function editVisit(v, date) {
  const vid = v?.id || uid(); pendPhotos = [...(v?.photos || [])];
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
    <label>Висновок лікаря<textarea name="result" rows="3" maxlength="1000" placeholder="Що сказав лікар, як усе пройшло">${esc(v?.result)}</textarea></label>
    <label>Призначення<textarea name="rx" rows="2" maxlength="1000" placeholder="Нові ліки, аналізи, коли наступний візит">${esc(v?.rx)}</textarea></label>
    ${photoField('vis-' + vid, 'Фото: рецепт, знімок УЗД, висновок')}
    ${S.questions.some(q => !q.done) ? `<div><p class="lbl">❓ Питання до лікаря — позначайте, що спитали</p>${S.questions.filter(q => !q.done).map(q => `<label class="todo"><input type="checkbox" data-q="${q.id}"><span><b>${esc(q.text)}</b></span></label>`).join('')}</div>` : ''}
    <label class="check"><input type="checkbox" name="done" ${v?.done ? 'checked' : ''}><span>✅ Уже сходила</span></label>
    <button class="btn wide">${v ? 'Зберегти' : 'Записати'}</button>
    ${v ? '<button type="button" class="btn ghost danger-t wide" id="delVisit">Видалити візит</button>' : ''}</form>`, fd => {
    const data = Object.fromEntries(['date', 'time', 'spec', 'doctor', 'place', 'purpose', 'result', 'rx'].map(k => [k, (fd.get(k) || '').trim()]));
    data.done = fd.get('done') === 'on'; data.photos = [...pendPhotos];
    if (v) Object.assign(v, data); else S.visits.push({ id: vid, ...data });
    toast(v ? 'Збережено ✓' : '🩺 Візит записано');
  });
  loadPhotoThumbs();
  if (v) $('#delVisit').onclick = async () => { if (await ask('Видалити цей візит?')) { (v.photos || []).forEach(k => idb.del(k).catch(() => {})); S.visits = S.visits.filter(x => x !== v); save(); render(); } };
}

// ---------- ✨ Ще ----------
const MORE = [['plans', '📋', 'Плани й списки', 'зробити, купити, замітки'], ['labs', '🔬', 'Результати аналізів', 'показники й відхилення'], ['week', '👶', 'Малюк по тижнях', 'що відбувається зараз'], ['photos', '📸', 'Фото животика', 'як росте животик'], ['contacts', '📞', 'Контакти', 'лікар, пологовий, чоловік'],
  ['meals', '🍽', 'Графік їжі', 'коли й що поїсти'], ['tips', '💡', 'Поради', 'для вагітних'], ['names', '💕', 'Імʼя для малюка', 'обираємо разом'], ['bp', '❤️', 'Тиск', 'щоденник тиску й пульсу'], ['weight', '⚖️', 'Вага', 'графік набору ваги'], ['kicks', '👣', 'Поштовхи', 'лічильник рухів малюка'],
  ['contr', '⏱', 'Перейми', 'секундомір переймів'], ['tests', '🧪', 'Аналізи й УЗД', 'план обстежень'], ['bag', '🎒', 'Сумка в пологовий', 'чеклист'],
  ['diary', '📝', 'Щоденник', 'настрій і нотатки'], ['settings', '⚙️', 'Налаштування', 'дата пологів, резервна копія']];
function rMore() {
  const el = $('#v-more');
  if (!more) { el.innerHTML = `<div class="grid">${MORE.map(([k, i, t, s]) => `<button class="tile" data-go="${k}"><i>${i}</i><b>${t}</b><small>${s}</small></button>`).join('')}</div>`; return; }
  const back = `<button class="link back" data-back>‹ Назад</button>`;
  el.innerHTML = back + ({ bp: rBP, weight: rWeight, kicks: rKicks, contr: rContr, tests: rTests, bag: rBag, diary: rDiary, settings: rSettings, plans: rPlans,
    week: rWeek, photos: rPhotos, labs: rLabs, contacts: rContacts, meals: rMeals, tips: rTips, names: rNames })[more]();
  if (more === 'photos') loadThumbs();
  if (more === 'labs') loadPhotoThumbs();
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
  return `<h2 class="pg">⏱ Перейми</h2>${emergencyCard()}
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
    <button class="btn ghost wide" data-go="labs">🔬 Результати аналізів</button>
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
    <label>Імʼя тата (для вибору імені малюку)<input name="partner" maxlength="30" value="${esc(S.settings.partner)}" placeholder="Напр.: Андрій"></label>
    <div class="term-box"><p><b>${preg().w} тиж. ${preg().d} дн.</b><br><small>Початок: ${fmt(lmp(), { day: 'numeric', month: 'long', year: 'numeric' })} · ПДР: ${fmt(S.settings.due, { day: 'numeric', month: 'long', year: 'numeric' })}</small></p>
      <button type="button" class="btn ghost sm" data-term>🗓 Змінити термін</button></div>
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
  else if (f.id === 'setForm') { e.preventDefault(); S.settings.name = fd.get('name').trim(); S.settings.partner = fd.get('partner').trim(); toast('Збережено ✓'); }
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

// ================= v2 =================
// ---------- 👶 малюк по тижнях ----------
let weekView = null;
function rWeek() {
  const now = preg().w, w = Math.max(4, Math.min(40, weekView ?? now)), b = baby(w);
  return `<h2 class="pg">👶 Малюк по тижнях</h2>
    <div class="card week-card"><div class="cal-h"><button class="round" data-wk="${w - 1}" ${w > 4 ? '' : 'disabled'} aria-label="Попередній тиждень">‹</button>
      <h3>${w} тиждень${w === now ? ' · зараз' : ''}</h3><button class="round" data-wk="${w + 1}" ${w < 40 ? '' : 'disabled'} aria-label="Наступний тиждень">›</button></div>
      <div class="week-fruit">${b[0]}</div><p class="center-t"><b>Завбільшки з ${b[1]}</b><br><span class="muted">≈ ${b[2] < 1 ? b[2] * 10 + ' мм' : b[2] + ' см'}${b[3] ? ` · ${b[3] >= 1000 ? (b[3] / 1000).toFixed(1).replace('.', ',') + ' кг' : b[3] + ' г'}` : ''}</span></p>
      <p class="week-dev">${DEV[w]}</p>
      <p class="muted small center-t">${fmt(addDays(lmp(), w * 7), { day: 'numeric', month: 'long' })} – ${fmt(addDays(lmp(), w * 7 + 6), { day: 'numeric', month: 'long' })}</p></div>
    <div class="weeks">${Array.from({ length: 37 }, (_, i) => i + 4).map(k => `<button class="${k === w ? 'on' : ''}${k === now ? ' now' : ''}${k < now ? ' past' : ''}" data-wk="${k}">${k}</button>`).join('')}</div>`;
}
document.addEventListener('click', e => {
  const k = e.target.closest('[data-wk]'); if (k && !k.disabled) { weekView = +k.dataset.wk; render(); return; }
  const h = e.target.closest('[data-week]'); if (h) { weekView = null; tab = 'more'; more = 'week'; render(); scrollTo(0, 0); }
});

// ---------- 💡 поради ----------
const tipOfDay = () => { const all = TIPS.slice(0, -1).flatMap(([, l]) => l); return all[diffDays('2026-01-01', today()) % all.length]; };
const rTips = () => `<h2 class="pg">💡 Поради для вагітних</h2>${TIPS.map(([g, l], i) => card(i === TIPS.length - 1 ? 'note' : '', `<h3>${g}</h3><ul class="tips">${l.map(t => `<li>${t}</li>`).join('')}</ul>`)).join('')}
  ${card('', '<p class="muted small">Загальні поради. Усе, що стосується ліків, харчування при хворобах і навантажень, — погоджуйте зі своїм лікарем.</p>')}`;

// ---------- 🍽 графік їжі ----------
function mealsCard(t) {
  const log = S.mealLog[t] || {}, n = S.meals.filter(m => log[m.id]).length;
  if (!S.meals.length) return '';
  const next = S.meals.find(m => !log[m.id] && m.time >= nowHM());
  return `<div class="card"><div class="card-h"><h3>🍽 Їжа сьогодні</h3><span class="pill ${n === S.meals.length ? 'ok' : ''}">${n} з ${S.meals.length}</span></div>
    <div class="meals">${[...S.meals].sort((a, b) => a.time.localeCompare(b.time)).map(m => `<button class="meal${log[m.id] ? ' on' : ''}${next === m ? ' next' : ''}" data-meal="${m.id}"><small>${m.time}</small><b>${esc(m.name)}</b>${log[m.id] ? '<i>✓</i>' : ''}</button>`).join('')}</div>
    ${next ? `<p class="muted small">Далі: <b>${next.time}</b> — ${esc(next.name)}</p>` : ''}</div>`;
}
document.addEventListener('click', e => {
  const m = e.target.closest('[data-meal]'); if (!m) return;
  const t = today(), log = S.mealLog[t] ||= {};
  if (log[m.dataset.meal]) delete log[m.dataset.meal]; else log[m.dataset.meal] = nowHM();
  save(); render();
});
function rMeals() {
  return `<h2 class="pg">🍽 Графік їжі</h2>${card('', `<p class="muted small">Їсти потроху й часто — найкраще під час вагітності. Налаштуйте свій розклад — він буде на «Сьогодні», щоб відмічати «поїла».</p>
    ${[...S.meals].sort((a, b) => a.time.localeCompare(b.time)).map(m => `<form class="meal-row" data-mealedit="${m.id}"><input type="time" name="time" value="${m.time}"><input name="name" value="${esc(m.name)}" maxlength="30"><button type="button" class="round sm" data-rm="meals:${m.id}" aria-label="Видалити">✕</button></form>`).join('')}
    <form class="add" id="mealAdd"><input type="time" name="time" value="12:00" required><input name="name" maxlength="30" placeholder="Напр.: Фрукти" required><button class="btn sm">＋</button></form>`)}
    ${card('', `<h3>Ідеї корисних перекусів</h3><ul class="tips">${['Йогурт або кефір із жменькою ягід', 'Яблуко чи груша з шматочком сиру', 'Горіхи (жменька) і сухофрукти', 'Хлібець з авокадо чи хумусом', 'Варене яйце й овочі', 'Сирники чи запіканка', 'Банан і склянка молока'].map(x => `<li>${x}</li>`).join('')}</ul>`)}`;
}
document.addEventListener('change', e => {
  const f = e.target.closest('[data-mealedit]'); if (!f) return;
  const m = S.meals.find(x => x.id === f.dataset.mealedit); m.time = f.elements.time.value || m.time; m.name = f.elements.name.value.trim() || m.name; save();
});

// ---------- 📋 таблетки: розклад на тиждень ----------
let gridWeek = 0;
function weekGrid() {
  const t = today(), mon = addDays(t, -((parse(t).getDay() + 6) % 7) + gridWeek * 7), days = Array.from({ length: 7 }, (_, i) => addDays(mon, i));
  const times = [...new Set(days.flatMap(d => dosesOn(d).map(x => x.t)))].sort();
  return `<div class="card"><div class="cal-h"><button class="round sm" data-gw="-1" aria-label="Попередній тиждень">‹</button>
      <h3 class="nc">📋 Розклад на тиждень</h3><button class="round sm" data-gw="1" aria-label="Наступний тиждень">›</button></div>
    <p class="muted small center-t">${fmt(days[0], { day: 'numeric', month: 'short' })} – ${fmt(days[6], { day: 'numeric', month: 'short' })}</p>
    ${times.length ? `<div class="wg-wrap"><table class="wg"><thead><tr><th></th>${days.map(d => `<th class="${d === t ? 'now' : ''}">${WD[parse(d).getDay()]}<small>${parse(d).getDate()}</small></th>`).join('')}</tr></thead><tbody>
      ${times.map(tm => `<tr><th>${tm}</th>${days.map(d => `<td class="${d === t ? 'now' : ''}">${dosesOn(d).filter(x => x.t === tm).map(x => { const at = takenAt(d, x.key), miss = !at && (d < t || (d === t && tm < nowHM()));
        return `<button class="wg-p${at ? ' done' : ''}${miss ? ' miss' : ''}" style="--c:${x.m.color}" ${d > t ? 'disabled' : ''} data-dose="${esc(x.key)}" data-date="${d}" title="${esc(x.m.name)}">${at ? '✓' : ''}<span>${esc(x.m.name)}</span></button>`; }).join('')}</td>`).join('')}</tr>`).join('')}
      </tbody></table></div><p class="muted small">Натисніть на таблетку, щоб позначити прийом (за сьогодні й минулі дні).</p>` : '<p class="muted">Цього тижня прийомів немає.</p>'}</div>`;
}
document.addEventListener('click', e => { const g = e.target.closest('[data-gw]'); if (g) { gridWeek += +g.dataset.gw; render(); } });

// ---------- ❓ питання до лікаря ----------
function questionsCard() {
  const open = S.questions.filter(q => !q.done), done = S.questions.filter(q => q.done);
  return card('', `<div class="card-h"><h3>❓ Питання до лікаря</h3>${open.length ? `<span class="pill">${open.length}</span>` : ''}</div>
    <p class="muted small">Записуйте між візитами все, що хочете спитати, — на прийомі позначайте, що спитали.</p>
    ${open.map(q => `<label class="todo"><input type="checkbox" data-q="${q.id}"><span><b>${esc(q.text)}</b></span><button type="button" class="round sm" data-rm="questions:${q.id}" aria-label="Видалити">✕</button></label>`).join('')}
    <form class="add" id="qAdd"><input name="t" maxlength="200" placeholder="Напр.: Чи можна пити каву?" required><button class="btn sm">＋</button></form>
    ${done.length ? `<details class="done-q"><summary>Уже спитала · ${done.length}</summary>${done.map(q => `<div class="qa"><label class="todo done"><input type="checkbox" data-q="${q.id}" checked><span><b>${esc(q.text)}</b></span></label>
      <input class="qa-ans" data-qa="${q.id}" maxlength="300" value="${esc(q.answer)}" placeholder="Що відповів лікар"></div>`).join('')}</details>` : ''}`);
}
document.addEventListener('change', e => {
  const q = e.target.closest('[data-q]');
  if (q) { const x = S.questions.find(y => y.id === q.dataset.q); if (x) { x.done = q.checked; save(); if (!$('#sheet').open) render(); } }
  const a = e.target.closest('[data-qa]'); if (a) { const x = S.questions.find(y => y.id === a.dataset.qa); if (x) { x.answer = a.value.trim(); save(); } }
});

// ---------- 📞 контакти й «Їду в пологовий» ----------
const tel = ph => String(ph || '').replace(/[^\d+]/g, '');
function rContacts() {
  return `<h2 class="pg">📞 Контакти</h2>${emergencyCard()}
    ${card('', `<h3>Усі контакти</h3>${S.contacts.map(c => `<div class="contact"><div><b>${esc(c.role)}</b><small>${esc(c.name || '')}${c.name && c.phone ? ' · ' : ''}${esc(c.phone || 'номер не вказано')}</small></div>
      ${c.phone ? `<a class="call" href="tel:${tel(c.phone)}" aria-label="Зателефонувати">📞</a>` : ''}<button class="round sm" data-contact="${c.id}" aria-label="Редагувати">✏️</button></div>`).join('')}
      <button class="btn ghost wide" data-contact>＋ Додати контакт</button>`)}`;
}
function emergencyCard() {
  const by = r => S.contacts.find(c => c.role === r && c.phone), hosp = by('Пологовий будинок'), man = by('Чоловік'), taxi = by('Таксі'), doc = by('Мій лікар');
  const btn = (c, ic, label) => c ? `<a class="em-btn" href="tel:${tel(c.phone)}"><i>${ic}</i>${label}</a>` : `<button class="em-btn off" data-go="contacts"><i>${ic}</i>${label}<small>додати номер</small></button>`;
  return `<div class="card emergency"><h3>🚨 Їду в пологовий</h3><div class="em-grid">${btn(hosp, '🏥', 'Пологовий')}${btn(doc, '👩‍⚕️', 'Лікар')}${btn(man, '💑', S.settings.partner || 'Чоловік')}${btn(taxi, '🚕', 'Таксі')}
    <a class="em-btn red" href="tel:103"><i>🚑</i>103</a>${man ? `<a class="em-btn" href="sms:${tel(man.phone)}${/iP(hone|ad)/.test(navigator.userAgent) ? '&' : '?'}body=${encodeURIComponent('Почалось! Їду в пологовий 💗')}"><i>💬</i>SMS чоловіку</a>` : ''}</div>
    <p class="muted small">Не забудьте: паспорт, обмінну карту, телефон і зарядку, сумку 🎒</p></div>`;
}
document.addEventListener('click', e => { const c = e.target.closest('[data-contact]'); if (c) editContact(S.contacts.find(x => x.id === c.dataset.contact)); });
function editContact(c) {
  sheet(`<h3>${c ? 'Контакт' : 'Новий контакт'}</h3><form class="form">
    <label>Хто це<input name="role" required maxlength="40" value="${esc(c?.role)}" placeholder="Напр.: Мама, Доула, Кума" list="roles"></label>
    <datalist id="roles">${CONTACTS.map(([r]) => `<option value="${r}">`).join('')}</datalist>
    <label>Імʼя<input name="name" maxlength="60" value="${esc(c?.name)}" placeholder="Необовʼязково"></label>
    <label>Телефон<input name="phone" type="tel" inputmode="tel" maxlength="20" value="${esc(c?.phone)}" placeholder="+380…"></label>
    <button class="btn wide">Зберегти</button>${c ? '<button type="button" class="btn ghost danger-t wide" id="delC">Видалити контакт</button>' : ''}</form>`, fd => {
    const data = { role: fd.get('role').trim(), name: fd.get('name').trim(), phone: fd.get('phone').trim() };
    if (c) Object.assign(c, data); else S.contacts.push({ id: uid(), ...data });
  });
  if (c) $('#delC').onclick = async () => { if (await ask(`Видалити контакт «${c.role}»?`)) { S.contacts = S.contacts.filter(x => x !== c); save(); render(); } };
}

// ---------- 💕 імʼя для малюка ----------
let nameF = 'all';
function rNames() {
  const pa = S.settings.partner || 'Тато', me = S.settings.name || 'Мама';
  const list = S.names.filter(n => nameF === 'all' || n.g === nameF).sort((a, b) => (b.me + b.him) - (a.me + a.him) || a.name.localeCompare(b.name, 'uk'));
  const both = S.names.filter(n => n.me && n.him);
  return `<h2 class="pg">💕 Імʼя для малюка</h2>
    ${both.length ? card('hero', `<p class="kick">Подобається обом</p><div class="chips">${both.map(n => `<span class="tag big">${n.g === 'b' ? '👦' : '👧'} ${esc(n.name)}</span>`).join('')}</div>`) : ''}
    ${card('', `<form class="add" id="nameAdd"><input name="n" maxlength="30" placeholder="Додати імʼя" required><select name="g"><option value="g">👧</option><option value="b">👦</option></select><button class="btn sm">＋</button></form>
      <div class="seg">${[['all', 'Усі'], ['g', '👧 Дівчинка'], ['b', '👦 Хлопчик']].map(([k, t]) => `<button class="${nameF === k ? 'on' : ''}" data-nf="${k}">${t}</button>`).join('')}</div>
      ${list.length ? list.map(n => `<div class="name-row"><b>${n.g === 'b' ? '👦' : '👧'} ${esc(n.name)}</b>
        <button class="heart${n.me ? ' on' : ''}" data-like="me:${n.id}" title="${esc(me)}">❤️<small>${esc(me)}</small></button>
        <button class="heart blue${n.him ? ' on' : ''}" data-like="him:${n.id}" title="${esc(pa)}">💙<small>${esc(pa)}</small></button>
        <button class="round sm" data-rm="names:${n.id}" aria-label="Видалити">✕</button></div>`).join('') : '<p class="muted">Додайте варіанти — і кожен ставить своє сердечко. Тато може поставити 💙 на цьому ж телефоні.</p>'}`)}
    ${card('', `<h3>💡 Ідеї</h3>${['g', 'b'].map(g => `<div class="chips ideas">${NAME_IDEAS[g].filter(x => !S.names.some(n => n.name === x)).map(x => `<button class="tag" data-idea="${g}:${x}">${g === 'b' ? '👦' : '👧'} ${x}</button>`).join('')}</div>`).join('')}`)}`;
}
document.addEventListener('click', e => {
  const f = e.target.closest('[data-nf]'); if (f) { nameF = f.dataset.nf; return render(); }
  const l = e.target.closest('[data-like]'); if (l) { const [who, id] = l.dataset.like.split(':'), n = S.names.find(x => x.id === id); n[who] = !n[who]; save(); navigator.vibrate?.(15); return render(); }
  const i = e.target.closest('[data-idea]'); if (i) { const [g, name] = i.dataset.idea.split(':'); S.names.push({ id: uid(), name, g, me: false, him: false }); save(); render(); }
});

// ---------- 📸 фото животика (IndexedDB — лише на телефоні) ----------
const idb = (() => {
  let p;
  const open = () => p ||= new Promise((res, rej) => { const r = indexedDB.open('mama', 1); r.onupgradeneeded = () => r.result.createObjectStore('photos'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  const tx = async (mode, fn) => { const db = await open(); return new Promise((res, rej) => { const t = db.transaction('photos', mode), q = fn(t.objectStore('photos')); t.oncomplete = () => res(q?.result); t.onerror = () => rej(t.error); }); };
  return { get: k => tx('readonly', s => s.get(k)), set: (k, v) => tx('readwrite', s => s.put(v, k)), del: k => tx('readwrite', s => s.delete(k)) };
})();
const thumbs = {};
async function shrink(file, max = 1080) {
  const url = URL.createObjectURL(file), img = new Image();
  await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = url; });
  const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
  c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
  return new Promise(res => c.toBlob(res, 'image/jpeg', .82));
}
function rPhotos() {
  const now = preg().w, weeks = Array.from({ length: 40 - 8 + 1 }, (_, i) => i + 8), have = Object.keys(S.photos).map(Number).sort((a, b) => a - b);
  return `<h2 class="pg">📸 Фото животика</h2>
    ${card('center', `<p>Одне фото на тиждень — в одній позі, біля того самого місця. А в кінці — колаж «як ріс животик» 💗</p>
      <label class="btn wide file">📷 Фото за ${now} тиждень${S.photos[now] ? ' (замінити)' : ''}<input type="file" accept="image/*" data-photo="${now}" hidden></label>
      ${have.length > 1 ? `<div class="row2 wide-row"><button class="btn ghost" id="slides">▶ Як ріс животик</button><button class="btn ghost" id="collage">🖼 Колаж</button></div>` : ''}
      <p class="muted small">Фото зберігаються лише на цьому телефоні й не потрапляють у резервну копію — колаж варто зберегти в Фото.</p>`)}
    <div class="photo-grid">${weeks.map(w => `<label class="ph${S.photos[w] ? ' has' : ''}${w === now ? ' now' : ''}${w > now ? ' future' : ''}">${S.photos[w] ? `<img data-thumb="${w}" alt="${w} тиждень">` : `<span>${w > now ? '' : '＋'}</span>`}<b>${w} тиж.</b>${w <= now ? `<input type="file" accept="image/*" data-photo="${w}" hidden>` : ''}</label>`).join('')}</div>`;
}
async function loadThumbs() {
  for (const el of $$('[data-thumb]')) {
    const w = el.dataset.thumb;
    if (!thumbs[w]) { const b = await idb.get('w' + w).catch(() => null); if (b) thumbs[w] = URL.createObjectURL(b); }
    if (thumbs[w]) el.src = thumbs[w];
  }
}
document.addEventListener('change', async e => {
  const inp = e.target.closest('[data-photo]'); if (!inp?.files[0]) return;
  const w = +inp.dataset.photo;
  try {
    const blob = await shrink(inp.files[0]);
    await idb.set('w' + w, blob);
    if (thumbs[w]) URL.revokeObjectURL(thumbs[w]);
    thumbs[w] = URL.createObjectURL(blob);
    S.photos[w] = today(); save(); render(); toast(`📸 Фото за ${w} тиждень збережено`);
  } catch { toast('⚠️ Не вдалося зберегти фото'); }
  inp.value = '';
});
async function photoList() {
  const out = [];
  for (const w of Object.keys(S.photos).map(Number).sort((a, b) => a - b)) { const b = await idb.get('w' + w).catch(() => null); if (b) out.push([w, thumbs[w] ||= URL.createObjectURL(b)]); }
  return out;
}
document.addEventListener('click', async e => {
  if (e.target.closest('#slides')) {
    const list = await photoList(); let i = 0;
    sheet(`<div class="slide"><img id="slImg" alt=""><p class="sl-w" id="slW"></p></div><div class="row2"><button type="button" class="btn ghost" id="slPrev">‹</button><button type="button" class="btn ghost" id="slNext">›</button></div>`);
    const show = () => { const [w, u] = list[i]; $('#slImg').src = u; $('#slW').textContent = `${w} тиждень`; };
    show();
    const tm = setInterval(() => { if (!$('#sheet').open) return clearInterval(tm); i = (i + 1) % list.length; show(); }, 1300);
    $('#slPrev').onclick = () => { i = (i - 1 + list.length) % list.length; show(); }; $('#slNext').onclick = () => { i = (i + 1) % list.length; show(); };
  }
  if (e.target.closest('#collage')) {
    const list = await photoList(), cols = list.length > 9 ? 4 : 3, cell = 360, gap = 12, head = 130, rows = Math.ceil(list.length / cols);
    const c = document.createElement('canvas'); c.width = cols * cell + (cols + 1) * gap; c.height = head + rows * (cell + gap) + gap + 40;
    const g = c.getContext('2d'); g.fillStyle = '#FFF4F1'; g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = '#4A2F3B'; g.font = '800 54px -apple-system, Segoe UI, sans-serif'; g.textAlign = 'center';
    g.fillText(`Як ріс животик 💗`, c.width / 2, 78); g.font = '500 28px -apple-system, Segoe UI, sans-serif'; g.fillStyle = '#9C8590';
    g.fillText(`${S.settings.name ? S.settings.name + ' · ' : ''}${list[0][0]}–${list.at(-1)[0]} тиждень`, c.width / 2, 116);
    for (const [k, [w, u]] of list.entries()) {
      const img = new Image(); img.src = u; await img.decode().catch(() => {});
      const x = gap + (k % cols) * (cell + gap), y = head + Math.floor(k / cols) * (cell + gap), s = Math.min(img.naturalWidth, img.naturalHeight) || 1;
      g.save(); g.beginPath(); g.roundRect(x, y, cell, cell, 22); g.clip();
      g.drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, x, y, cell, cell);
      g.fillStyle = 'rgba(74,47,59,.55)'; g.fillRect(x, y + cell - 54, cell, 54); g.fillStyle = '#fff'; g.font = '700 30px -apple-system, Segoe UI, sans-serif'; g.fillText(`${w} тиждень`, x + cell / 2, y + cell - 17); g.restore();
    }
    g.fillStyle = '#C9A9B4'; g.font = '500 22px -apple-system, Segoe UI, sans-serif'; g.fillText('Мама · щоденник вагітності', c.width / 2, c.height - 16);
    // спершу показуємо готовий колаж; «Поділитися» — окремим натиском (iPhone дозволяє меню лише одразу після дотику)
    c.toBlob(blob => {
      const file = new File([blob], `zhyvotyk-${today()}.jpg`, { type: 'image/jpeg' }), u = URL.createObjectURL(blob), canShare = navigator.canShare?.({ files: [file] });
      sheet(`<h3>🖼 Колаж</h3><img src="${u}" class="collage" alt="Колаж">${canShare ? '<button type="button" class="btn wide" id="shareCol">📤 Зберегти / поділитися</button>' : ''}
        <p class="muted small">Або натисніть і утримуйте картинку → «Зберегти в Фото».</p>`);
      if (canShare) $('#shareCol').onclick = () => navigator.share({ files: [file], title: 'Як ріс животик' }).catch(() => {});
    }, 'image/jpeg', .9);
  }
});
document.addEventListener('submit', e => {
  const f = e.target, fd = new FormData(f);
  if (f.id === 'qAdd') { e.preventDefault(); S.questions.push({ id: uid(), text: fd.get('t').trim(), done: false, answer: '' }); toast('❓ Питання записано'); }
  else if (f.id === 'mealAdd') { e.preventDefault(); S.meals.push({ id: uid(), name: fd.get('name').trim(), time: fd.get('time') }); }
  else if (f.id === 'nameAdd') { e.preventDefault(); const n = fd.get('n').trim(); if (!S.names.some(x => x.name.toLowerCase() === n.toLowerCase())) S.names.push({ id: uid(), name: n[0].toUpperCase() + n.slice(1), g: fd.get('g'), me: false, him: false }); }
  else if (f.dataset.mealedit) { e.preventDefault(); return; }
  else return;
  save(); render();
});

// ================= v3: результати аналізів =================
// Орієнтовні норми для вагітних (за триместром t = 0/1/2); бланк лабораторії й лікар мають пріоритет — межі можна змінити
const LAB = {
  hb: ['Гемоглобін', 'г/л', t => [t === 1 ? 105 : 110, 150], 'Нижче норми — можлива анемія (нестача заліза). Обговоріть з лікарем.'],
  rbc: ['Еритроцити', '×10¹²/л', () => [3.5, 5.0], ''],
  plt: ['Тромбоцити', '×10⁹/л', () => [150, 400], 'Відхилення тромбоцитів покажіть лікарю.'],
  wbc: ['Лейкоцити', '×10⁹/л', () => [4, 15], 'Під час вагітності лейкоцити бувають трохи вищими, але відхилення варто показати лікарю.'],
  esr: ['ШОЕ', 'мм/год', t => [0, t === 0 ? 25 : 45], 'ШОЕ під час вагітності зазвичай підвищена; значне підвищення — до лікаря.'],
  fe: ['Залізо сироваткове', 'мкмоль/л', () => [9, 30], 'Низьке залізо — ознака його нестачі. Обговоріть з лікарем.'],
  ferr: ['Феритин', 'нг/мл', () => [30, 150], 'Низький феритин — запаси заліза малі. Обговоріть з лікарем.'],
  glu: ['Глюкоза натще', 'ммоль/л', () => [3.3, 5.0], 'Глюкоза натще 5,1 і вище під час вагітності потребує уваги лікаря.'],
  ogtt1: ['ГТТ: через 1 год', 'ммоль/л', () => [0, 9.9], '10,0 і вище — ознака гестаційного діабету, потрібна консультація.'],
  ogtt2: ['ГТТ: через 2 год', 'ммоль/л', () => [0, 8.4], '8,5 і вище — ознака гестаційного діабету, потрібна консультація.'],
  tsh: ['ТТГ', 'мМО/л', t => t === 0 ? [0.1, 2.5] : [0.2, 3.0], 'Відхилення ТТГ — привід звернутися до ендокринолога.'],
  ft4: ['Т4 вільний', 'пмоль/л', () => [10, 22], ''],
  vitd: ['Вітамін D (25-OH)', 'нг/мл', () => [30, 100], 'Нижче 30 — недостатньо вітаміну D. Обговоріть дозу з лікарем.'],
  b12: ['Вітамін B12', 'пг/мл', () => [200, 900], ''],
  uprot: ['Білок у сечі', 'г/л', () => [0, 0.29], 'Білок у сечі 0,3 і вище — обовʼязково покажіть лікарю, особливо разом з високим тиском чи набряками.'],
  uleu: ['Лейкоцити в сечі', 'в п/з', () => [0, 5], 'Підвищені лейкоцити в сечі можуть бути ознакою запалення — до лікаря.'],
  uglu: ['Глюкоза в сечі', 'ммоль/л', () => [0, 0.8], ''],
};
const PANELS = [['Загальний аналіз крові', ['hb', 'rbc', 'plt', 'wbc', 'esr']], ['Аналіз на залізо', ['fe', 'ferr']], ['Глюкоза крові', ['glu']], ['Глюкозотолерантний тест', ['glu', 'ogtt1', 'ogtt2']],
  ['Гормони щитоподібної залози', ['tsh', 'ft4']], ['Вітаміни', ['vitd', 'b12']], ['Загальний аналіз сечі', ['uprot', 'uleu', 'uglu']], ['Інший аналіз', []]];
const num = v => { const n = parseFloat(String(v ?? '').replace(',', '.')); return isFinite(n) ? n : null; };
const flagOf = r => { const v = num(r.value), lo = num(r.min), hi = num(r.max); return v === null ? '' : lo !== null && v < lo ? 'low' : hi !== null && v > hi ? 'high' : 'ok'; };
const fmtN = v => String(v).replace('.', ',');
console.assert(flagOf({ value: '98', min: 110, max: 150 }) === 'low' && flagOf({ value: '5,4', min: 3.3, max: 5 }) === 'high' && flagOf({ value: '120', min: 110, max: 150 }) === 'ok', 'flagOf');
const labFlags = l => l.items.filter(r => ['low', 'high'].includes(flagOf(r)));

// ---------- фото (IndexedDB): поле в формі, мініатюри, перегляд ----------
let pendPhotos = [];
const photoUrls = {};
const photoUrl = async k => photoUrls[k] ||= await idb.get(k).then(b => b ? URL.createObjectURL(b) : '').catch(() => '');
const photoField = (prefix, label) => `<div class="pf" data-prefix="${prefix}"><p class="lbl">${label}</p><div class="pf-list">${pendPhotos.map(k => `<button type="button" class="pf-th" data-photoview="${k}"><img data-pk="${k}" alt=""></button>`).join('')}
  <label class="pf-add">📷<small>Додати</small><input type="file" accept="image/*" multiple data-pfadd hidden></label></div></div>`;
async function loadPhotoThumbs() { for (const el of $$('[data-pk]')) { const u = await photoUrl(el.dataset.pk); if (u) el.src = u; } }
document.addEventListener('change', async e => {
  const inp = e.target.closest('[data-pfadd]'); if (!inp) return;
  const box = inp.closest('.pf'), prefix = box.dataset.prefix;
  for (const f of inp.files) {
    try { const k = `${prefix}-${uid()}`, b = await shrink(f, 1600); await idb.set(k, b); photoUrls[k] = URL.createObjectURL(b); pendPhotos.push(k);
      inp.closest('.pf-add').insertAdjacentHTML('beforebegin', `<button type="button" class="pf-th" data-photoview="${k}"><img src="${photoUrls[k]}" alt=""></button>`); }
    catch { toast('⚠️ Не вдалося додати фото'); }
  }
  inp.value = '';
});
// перегляд фото поверх форми — окремим шаром, щоб не закривати незбережену форму
document.addEventListener('click', async e => {
  const t = e.target.closest('[data-photoview]'); if (!t) return;
  e.preventDefault();
  const k = t.dataset.photoview, u = await photoUrl(k), inForm = !!t.closest('.pf');
  ($('#sheet').open ? $('#sheetBody') : document.body).insertAdjacentHTML('beforeend', `<div class="viewer" id="viewer"><img src="${u}" alt=""><div class="viewer-b">${inForm ? `<button class="btn danger sm" data-pfdel="${k}">🗑 Прибрати</button>` : ''}<button class="btn sm" data-viewclose>Закрити</button></div></div>`);
});
document.addEventListener('click', e => {
  if (e.target.closest('[data-viewclose]') || e.target.id === 'viewer') $('#viewer')?.remove();
  const d = e.target.closest('[data-pfdel]');
  if (d) { const k = d.dataset.pfdel; pendPhotos = pendPhotos.filter(x => x !== k); $(`.pf [data-photoview="${k}"]`)?.remove(); $('#viewer')?.remove(); idb.del(k).catch(() => {}); }
});

// ---------- список, підсумок, попередження ----------
const labRow = l => { const f = labFlags(l);
  return `<button class="lab" data-lab="${l.id}"><span class="v-date"><b>${parse(l.date).getDate()}</b><small>${parse(l.date).toLocaleDateString('uk', { month: 'short' }).replace('.', '')}</small></span>
    <span class="v-t"><b>${esc(l.title)}</b><small>${l.items.length} ${plural(l.items.length, 'показник', 'показники', 'показників')}${l.lab ? ' · ' + esc(l.lab) : ''}${l.photos?.length ? ` · 📷 ${l.photos.length}` : ''}</small></span>
    <span class="lab-st ${f.length ? 'bad' : 'ok'}">${f.length ? `⚠️ ${f.length}` : '✓'}</span></button>`; };
const labsSummary = () => S.labs.length ? [...S.labs].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3).map(labRow).join('') : '<p class="muted">Додавайте результати — додаток підсвітить показники поза нормою.</p>';
function labAlert() {
  const recent = S.labs.filter(l => diffDays(l.date, today()) <= 45 && labFlags(l).length && !l.seen).sort((a, b) => b.date.localeCompare(a.date))[0];
  if (!recent) return '';
  return `<div class="card lab-alert"><div class="card-h"><h3>⚠️ Відхилення в аналізах</h3><button class="round sm" data-labseen="${recent.id}" aria-label="Прибрати">✕</button></div>
    <p>${esc(recent.title)} від ${fmt(recent.date, { day: 'numeric', month: 'short' })}: ${labFlags(recent).map(r => `<b>${esc(r.name)} ${flagOf(r) === 'low' ? '⬇' : '⬆'}</b>`).join(', ')}</p>
    <p class="muted small">Покажіть результати лікарю. <button class="link" data-lab="${recent.id}">Переглянути →</button></p></div>`;
}
document.addEventListener('click', e => { const s2 = e.target.closest('[data-labseen]'); if (s2) { S.labs.find(l => l.id === s2.dataset.labseen).seen = true; save(); render(); } });
function rLabs() {
  const list = [...S.labs].sort((a, b) => b.date.localeCompare(a.date));
  // динаміка: показники, що здавалися 2+ рази
  const series = {};
  for (const l of [...list].reverse()) for (const r of l.items) { const v = num(r.value); if (v !== null) (series[r.name] ||= []).push({ d: l.date, v, f: flagOf(r), u: r.unit }); }
  const trends = Object.entries(series).filter(([, a]) => a.length > 1);
  return `<h2 class="pg">🔬 Результати аналізів</h2><button class="btn wide" data-addlab>＋ Додати результат аналізу</button>
    ${card('', list.length ? list.map(labRow).join('') : empty('🔬', 'Тут зберігатимуться всі аналізи: показники, фото бланків і відхилення від норми.'))}
    ${trends.length ? card('', `<h3>📈 Динаміка</h3>${trends.map(([n, a]) => { const vs = a.map(x => x.v), lo = Math.min(...vs), hi = Math.max(...vs), W = 120, H = 30;
      const pts = a.map((x, i) => `${(i / (a.length - 1) * (W - 6) + 3).toFixed(1)},${(H - 4 - (hi === lo ? .5 : (x.v - lo) / (hi - lo)) * (H - 8)).toFixed(1)}`).join(' ');
      return `<div class="trend"><span><b>${esc(n)}</b><small>${a.map(x => `<i class="${x.f}">${fmtN(x.v)}</i>`).join(' → ')} ${esc(a[0].u || '')}</small></span><svg viewBox="0 0 ${W} ${H}"><polyline points="${pts}" fill="none" stroke="#F08A9B" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg></div>`; }).join('')}`) : ''}
    ${card('note', 'Норми в додатку орієнтовні й залежать від лабораторії та терміну. Звіряйтеся з нормами на бланку — їх можна вписати замість наших. Висновки робить лише лікар.')}`;
}
document.addEventListener('click', e => {
  if (e.target.closest('[data-addlab]')) return editLab(null);
  const l = e.target.closest('[data-lab]'); if (l) viewLab(S.labs.find(x => x.id === l.dataset.lab));
});

// ---------- перегляд одного аналізу ----------
function viewLab(l) {
  if (!l) return;
  const f = labFlags(l);
  sheet(`<h3>🔬 ${esc(l.title)}</h3><p class="muted small">${fmt(l.date, { day: 'numeric', month: 'long', year: 'numeric' })} · ${preg(l.date).w} тиж.${l.lab ? ' · ' + esc(l.lab) : ''}</p>
    ${f.length ? `<div class="flags">${f.map(r => { const k = Object.keys(LAB).find(x => LAB[x][0] === r.name); return `<div class="flag ${flagOf(r)}"><b>${flagOf(r) === 'low' ? '⬇' : '⬆'} ${esc(r.name)}: ${fmtN(r.value)} ${esc(r.unit)}</b>
      <small>${flagOf(r) === 'low' ? 'нижче' : 'вище'} норми (${fmtN(r.min ?? '…')}–${fmtN(r.max ?? '…')})${k && LAB[k][3] ? ' · ' + LAB[k][3] : ''}</small></div>`; }).join('')}</div>`
      : '<p class="all-ok">✅ Усі показники в межах норми</p>'}
    <table class="lab-t"><thead><tr><th>Показник</th><th>Результат</th><th>Норма</th></tr></thead><tbody>${l.items.map(r => `<tr class="${flagOf(r)}"><td>${esc(r.name)}</td><td><b>${fmtN(r.value)}</b> ${esc(r.unit)}</td><td>${r.min !== '' && r.min != null ? fmtN(r.min) : '…'}–${r.max !== '' && r.max != null ? fmtN(r.max) : '…'}</td></tr>`).join('')}</tbody></table>
    ${l.note ? `<p class="lab-note">📝 ${esc(l.note)}</p>` : ''}
    ${l.photos?.length ? `<div class="pf-list">${l.photos.map(k => `<button type="button" class="pf-th" data-photoview="${k}"><img data-pk="${k}" alt=""></button>`).join('')}</div>` : ''}
    <div class="row2"><button class="btn ghost" id="labEdit">✏️ Редагувати</button><button class="btn ghost danger-t" id="labDel">Видалити</button></div>`);
  loadPhotoThumbs();
  $('#labEdit').onclick = () => editLab(l);
  $('#labDel').onclick = async () => { if (await ask(`Видалити «${l.title}» від ${fmt(l.date, { day: 'numeric', month: 'short' })}?`)) { (l.photos || []).forEach(k => idb.del(k).catch(() => {})); S.labs = S.labs.filter(x => x !== l); save(); render(); } };
}

// ---------- додавання / редагування ----------
const labItemRow = r => `<div class="li"><div class="li-top"><input name="iname" list="labNames" value="${esc(r.name)}" placeholder="Показник" required><button type="button" class="round sm" data-lirm aria-label="Прибрати">✕</button></div>
  <div class="li-grid"><label>Результат<input name="ival" inputmode="decimal" value="${esc(r.value ?? '')}" placeholder="—"></label><label>Од.<input name="iunit" value="${esc(r.unit)}"></label>
  <label>Норма від<input name="imin" inputmode="decimal" value="${esc(r.min ?? '')}"></label><label>до<input name="imax" inputmode="decimal" value="${esc(r.max ?? '')}"></label></div></div>`;
const itemFor = (k, date) => { const [name, unit, rng] = LAB[k], [min, max] = rng(preg(date).tri); return { name, unit, min, max, value: '' }; };
function editLab(l) {
  const id = l?.id || uid(), date = l?.date || today(); pendPhotos = [...(l?.photos || [])];
  sheet(`<h3>${l ? 'Редагувати аналіз' : 'Новий результат аналізу'}</h3><form class="form" id="labForm">
    <div class="row2"><label>Дата<input type="date" name="date" value="${date}" required></label><label>Лабораторія<input name="lab" maxlength="60" value="${esc(l?.lab)}" placeholder="Сінево, Діла…"></label></div>
    <label>Аналіз<select name="panel">${PANELS.map(([t], i) => `<option value="${i}"${l?.title === t ? ' selected' : ''}>${t}</option>`).join('')}${l && !PANELS.some(([t]) => t === l.title) ? `<option value="x" selected>${esc(l.title)}</option>` : ''}</select></label>
    <label id="ownTitle" ${l && !PANELS.slice(0, -1).some(([t]) => t === l.title) ? '' : 'hidden'}>Назва аналізу<input name="title" maxlength="60" value="${esc(l?.title)}" placeholder="Напр.: Коагулограма"></label>
    <div><p class="lbl">Показники — впишіть результати з бланка</p><div id="items">${(l ? l.items : PANELS[0][1].map(k => itemFor(k, date))).map(labItemRow).join('')}</div>
      <button type="button" class="link" id="addItem">＋ показник</button></div>
    <datalist id="labNames">${Object.values(LAB).map(x => `<option value="${x[0]}">`).join('')}</datalist>
    ${photoField('lab-' + id, 'Фото бланка')}
    <label>Нотатка<textarea name="note" rows="2" maxlength="500" placeholder="Що сказав лікар про результати">${esc(l?.note)}</textarea></label>
    <p class="muted small">Норми підставлені орієнтовні — якщо на бланку інші, виправте.</p>
    <button class="btn wide">Зберегти й перевірити</button></form>`, fd => {
    const names = fd.getAll('iname'), vals = fd.getAll('ival'), units = fd.getAll('iunit'), mins = fd.getAll('imin'), maxs = fd.getAll('imax');
    const items = names.map((n, i) => ({ name: n.trim(), value: vals[i].trim(), unit: units[i].trim(), min: num(mins[i]) ?? '', max: num(maxs[i]) ?? '' })).filter(r => r.name && r.value !== '');
    if (!items.length) { toast('Впишіть хоча б один результат'); return false; }
    const pi = fd.get('panel'), title = pi === 'x' || +pi === PANELS.length - 1 ? (fd.get('title') || '').trim() || 'Аналіз' : PANELS[+pi][0];
    const data = { date: fd.get('date'), lab: fd.get('lab').trim(), title, items, note: fd.get('note').trim(), photos: [...pendPhotos], seen: false };
    let saved = l; if (l) Object.assign(l, data); else S.labs.push(saved = { id, ...data });
    setTimeout(() => { more = 'labs'; tab = 'more'; render(); viewLab(saved); }, 50); // одразу показуємо підсумок і відхилення
  });
  loadPhotoThumbs();
  const f = $('#labForm');
  f.elements.panel.onchange = () => {
    const i = f.elements.panel.value, own = i === 'x' || +i === PANELS.length - 1;
    $('#ownTitle').hidden = !own;
    if (i !== 'x') $('#items').innerHTML = (PANELS[+i][1].length ? PANELS[+i][1].map(k => itemFor(k, f.elements.date.value)) : [{ name: '', unit: '', min: '', max: '', value: '' }]).map(labItemRow).join('');
  };
  $('#addItem').onclick = () => $('#items').insertAdjacentHTML('beforeend', labItemRow({ name: '', unit: '', min: '', max: '', value: '' }));
  $('#items').onclick = e => { if (e.target.closest('[data-lirm]') && $$('#items .li').length > 1) e.target.closest('.li').remove(); };
  // вибрали показник з довідника — підставляємо одиниці й норму
  $('#items').onchange = e => {
    if (e.target.name !== 'iname') return;
    const k = Object.keys(LAB).find(x => LAB[x][0] === e.target.value.trim()); if (!k) return;
    const row = e.target.closest('.li'), it = itemFor(k, f.elements.date.value);
    if (!row.querySelector('[name=iunit]').value) row.querySelector('[name=iunit]').value = it.unit;
    if (!row.querySelector('[name=imin]').value) row.querySelector('[name=imin]').value = it.min;
    if (!row.querySelector('[name=imax]').value) row.querySelector('[name=imax]').value = it.max;
  };
}

// ---------- 🗓 термін вагітності: будь-яке одне поле — решта перераховуються ----------
function termSheet() {
  const p = preg();
  sheet(`<h3>🗓 Термін вагітності</h3><form class="form" id="termForm">
    <p class="muted small">Змініть будь-що одне — решта перерахується. Якщо лікар назвав термін за УЗД, просто впишіть тиждень і день.</p>
    <div><p class="lbl">Термін сьогодні</p><div class="row2"><label>Тиждень<input type="number" name="w" min="0" max="42" inputmode="numeric" value="${p.w}" required></label>
      <label>День (0–6)<input type="number" name="d" min="0" max="6" inputmode="numeric" value="${p.d}" required></label></div></div>
    <label>Початок вагітності<small class="hint">перший день останніх місячних</small><input type="date" name="start" value="${lmp()}" required></label>
    <label>Передбачувана дата пологів (ПДР)<input type="date" name="due" value="${S.settings.due}" required></label>
    <div class="term-sum" id="termSum"></div>
    <button class="btn wide">Зберегти</button></form>`, fd => {
    const start = fd.get('start'), due = fd.get('due');
    if (start > today()) { toast('Початок не може бути в майбутньому'); return false; }
    if (diffDays(start, due) < 140 || diffDays(start, due) > 320) { toast('Дата пологів не схожа на правду — перевірте'); return false; }
    S.settings.start = start; S.settings.due = due; calMonth = null; weekView = null;
    toast('🗓 Термін оновлено');
  });
  const f = $('#termForm'), el = n => f.elements[n];
  const show = () => {
    const st = el('start').value, due = el('due').value; if (!st || !due) return;
    const days = diffDays(st, today()), w = Math.floor(days / 7), d = ((days % 7) + 7) % 7, left = diffDays(today(), due);
    $('#termSum').innerHTML = `<p>Зараз <b>${w} тиж. ${d} дн.</b> · ${['I', 'II', 'III'][days < 98 ? 0 : days < 196 ? 1 : 2]} триместр</p>
      <p>Пологи орієнтовно <b>${fmt(due, { day: 'numeric', month: 'long', year: 'numeric' })}</b>${left >= 0 ? ` · через ${left} ${plural(left, 'день', 'дні', 'днів')}` : ''}</p>
      <p class="muted small">Доношена вагітність — з 37 до 42 тижня: ${fmt(addDays(st, 259), { day: 'numeric', month: 'short' })} – ${fmt(addDays(st, 294), { day: 'numeric', month: 'short', year: 'numeric' })}</p>`;
  };
  el('w').oninput = el('d').oninput = () => {
    const w = Math.max(0, Math.min(42, +el('w').value || 0)), d = Math.max(0, Math.min(6, +el('d').value || 0)), st = addDays(today(), -(w * 7 + d));
    el('start').value = st; el('due').value = addDays(st, 280); show();
  };
  el('start').oninput = () => { if (!el('start').value) return; el('due').value = addDays(el('start').value, 280); syncWD(); show(); };
  el('due').oninput = () => { if (!el('due').value) return; el('start').value = addDays(el('due').value, -280); syncWD(); show(); };
  const syncWD = () => { const days = diffDays(el('start').value, today()); el('w').value = Math.floor(days / 7); el('d').value = ((days % 7) + 7) % 7; };
  show();
}
document.addEventListener('click', e => { if (e.target.closest('[data-term], #sub')) termSheet(); });

// ---------- 📋 плани й списки на день ----------
const LISTS = [['do', '✅', 'Зробити', 'Що зробити…'], ['buy', '🛒', 'Купити', 'Що купити…']];
let planDay = null;
// на сьогодні показуємо ще й незроблене з минулих днів
const todosOn = d => S.todos.filter(x => x.date === d || (d === today() && !x.done && x.date < d))
  .sort((a, b) => a.done - b.done || (a.time || '99').localeCompare(b.time || '99'));
const todoRow = x => `<label class="todo${x.done ? ' done' : ''}"><input type="checkbox" data-todo="${x.id}" ${x.done ? 'checked' : ''}><span><b>${x.time ? `<em class="tt">${x.time}</em>` : ''}${esc(x.t)}</b>${!x.done && x.date < today() ? `<small>перенесено з ${fmt(x.date, { day: 'numeric', month: 'short' })}</small>` : ''}</span><button type="button" class="round sm" data-rm="todos:${x.id}" aria-label="Видалити">✕</button></label>`;
function plansCard(t) {
  const xs = todosOn(t), open = xs.filter(x => !x.done), n = xs.length - open.length;
  return card('', `<div class="card-h"><h3>📋 Плани на сьогодні</h3>${xs.length ? `<span class="pill ${open.length ? '' : 'ok'}">${n} з ${xs.length}</span>` : ''}</div>
    ${open.slice(0, 6).map(x => todoRow(x).replace('<b>', `<b>${x.list === 'buy' ? '🛒 ' : ''}`)).join('')}
    ${xs.length && !open.length ? '<p class="all-done">✨ Усе зроблено!</p>' : ''}${open.length > 6 ? `<p class="muted small">і ще ${open.length - 6}…</p>` : ''}
    ${S.dayNote[t] ? `<p class="day-note">📝 ${esc(S.dayNote[t]).replace(/\n/g, '<br>')}</p>` : ''}
    ${xs.length || S.dayNote[t] ? '<button class="link" data-go="plans">Відкрити →</button>' : `<p class="muted small">Що зробити, що купити, замітки на день.</p><button class="btn ghost sm" data-go="plans">＋ Записати план</button>`}`);
}
function rPlans() {
  const d = planDay || today(), items = todosOn(d);
  return `<h2 class="pg">📋 Плани й списки</h2>
    <div class="card day-nav"><button class="round" data-pday="-1" aria-label="Попередній день">‹</button>
      <label><b>${d === today() ? 'Сьогодні' : fmt(d, { weekday: 'long' })}</b><small>${fmt(d, { day: 'numeric', month: 'long' })} ✏️</small><input type="date" id="pdayPick" value="${d}"></label>
      <button class="round" data-pday="1" aria-label="Наступний день">›</button></div>
    ${d !== today() ? '<button class="link" data-pday="0">↩ До сьогодні</button>' : ''}
    ${LISTS.map(([k, i, t, ph]) => { const xs = items.filter(x => x.list === k), n = xs.filter(x => x.done).length;
      return card('', `<div class="card-h"><h3>${i} ${t}</h3>${xs.length ? `<span class="pill ${n === xs.length ? 'ok' : ''}">${n} з ${xs.length}</span>` : ''}</div>${xs.map(todoRow).join('')}
        <form class="add" data-todoadd="${k}"><input name="t" maxlength="100" placeholder="${ph}" required>${k === 'do' ? '<input name="time" type="time" aria-label="Час (необовʼязково)">' : ''}<button class="btn sm">＋</button></form>`); }).join('')}
    ${card('', `<h3>📝 Замітка на день</h3><textarea id="dayNote" rows="4" maxlength="3000" placeholder="Думки, ідеї, що не забути…">${esc(S.dayNote[d] || '')}</textarea><p class="muted small">Зберігається сама.</p>`)}
    ${card('note', 'Незроблене з минулих днів саме переходить на «Сьогодні».')}`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-pday]'); if (b) { const n = +b.dataset.pday; planDay = n ? addDays(planDay || today(), n) : null; render(); return; }
  const pl = e.target.closest('[data-plan]'); if (pl) { $('#sheet').close(); planDay = pl.dataset.plan; tab = 'more'; more = 'plans'; render(); scrollTo(0, 0); }
});
document.addEventListener('submit', e => {
  const f = e.target.closest('[data-todoadd]'); if (!f) return;
  e.preventDefault(); const fd = new FormData(f);
  S.todos.push({ id: uid(), date: planDay || today(), list: f.dataset.todoadd, t: fd.get('t').trim(), time: fd.get('time') || '', done: false });
  save(); render(); $(`[data-todoadd="${f.dataset.todoadd}"] input`)?.focus(); // одразу можна вписати наступне
});
document.addEventListener('change', e => {
  const c = e.target.closest('[data-todo]');
  if (c) { const x = S.todos.find(y => y.id === c.dataset.todo); x.done = c.checked; if (x.done && x.date < today() && (planDay || today()) === today()) x.date = today(); save(); render(); }
  if (e.target.id === 'pdayPick' && e.target.value) { planDay = e.target.value === today() ? null : e.target.value; render(); }
});
document.addEventListener('input', e => {
  if (e.target.id !== 'dayNote') return;
  const d = planDay || today(), v = e.target.value; if (v.trim()) S.dayNote[d] = v; else delete S.dayNote[d]; save();
});

// опівночі й при поверненні в додаток — оновлюємо «Сьогодні»
let lastDay = today();
setInterval(() => { if (today() !== lastDay) { lastDay = today(); render(); } }, 60000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') render(); });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
render();
