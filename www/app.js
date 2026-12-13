// «Читалка» — интерфейс: полка, книга, чтение, цитаты, профиль, импорт.
{
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // размер названия на обложке подбирается по настоящей ширине слов: слово не рвётся посередине,
  // всё название укладывается максимум в 4 строки
  function fitT(t, base) {
    const words = String(t || '').split(/\s+/), long = Math.max(1, ...words.map((x) => x.length));
    const fs = Math.max(12, Math.min(base, Math.round(base * 9 / Math.max(9, long))));
    return `data-fs="${base}" style="font-size:${fs}px;line-height:${Math.round(fs * 1.16)}px"`;
  }
  function fitTitles(root) {
    for (const el of $$('.ft b[data-fs]', root || document)) {
      const w = el.clientWidth; if (!w) continue;
      let fs = +el.dataset.fs;
      el.classList.remove('brk');
      const set = () => { el.style.fontSize = fs + 'px'; el.style.lineHeight = Math.round(fs * 1.16) + 'px'; };
      set();
      const min = Math.round(+el.dataset.fs * 0.64);
      const tall = () => el.offsetHeight > Math.round(fs * 1.16) * 4 + 2;
      while (fs > min && (el.scrollWidth > w + 1 || tall())) { fs--; set(); }
      // слово длиннее строки даже мелким шрифтом — переносим его по слогам
      if (el.scrollWidth > w + 1) { el.classList.add('brk'); while (fs > 11 && tall()) { fs--; set(); } }
    }
  }
  // узор на обложке: тон в тон, у каждой книги свой
  const ARTS = 19;
  const ARTN = ['Солнце', 'Волны', 'Хребты', 'Орбиты', 'Арки', 'Точки', 'Луна', 'Звёзды', 'Ветка', 'Окна', 'Полосы', 'Горы', 'Розетка', 'Спираль', 'Зигзаг', 'Облака', 'Птицы', 'Созвездие', 'Ромбы'];
  // у старых книг без выбранного узора он остаётся прежним (из первых семи)
  const artOf = (b) => b.art != null ? b.art % ARTS : hash(b.id + 'art') % 7;
  function artSVG(b) {
    const k = artOf(b);
    const D = 'rgba(30,34,48,.13)', L = 'rgba(255,255,255,.34)';
    const f1 = (x) => x.toFixed(1);
    let g = '';
    if (k === 0) { // солнце
      g = `<circle cx="50" cy="44" r="20" fill="${L}"/>` + Array.from({ length: 16 }, (_, i) => { const a = i * Math.PI / 8, c = Math.cos(a), s2 = Math.sin(a); return `<line x1="${(50 + c * 26).toFixed(1)}" y1="${(44 + s2 * 26).toFixed(1)}" x2="${(50 + c * 33).toFixed(1)}" y2="${(44 + s2 * 33).toFixed(1)}" stroke="${D}" stroke-width="1.6" stroke-linecap="round"/>`; }).join('');
    } else if (k === 1) { // волны
      g = [30, 40, 50, 60, 70].map((y, i) => `<path d="M-5 ${y} q 7.5 -6 15 0 t 15 0 t 15 0 t 15 0 t 15 0 t 15 0 t 15 0" fill="none" stroke="${i % 2 ? L : D}" stroke-width="2.2"/>`).join('');
    } else if (k === 2) { // хребты
      g = `<circle cx="70" cy="30" r="8" fill="${L}"/>` + [[62, D, 0], [72, L, 9], [82, D, 4]].map(([y, c, o]) => `<path d="M-5 ${y} L${12 + o} ${y - 16} L${28 + o} ${y - 4} L${48 + o} ${y - 24} L${70 + o} ${y - 2} L${86 + o} ${y - 14} L105 ${y - 4}" fill="none" stroke="${c}" stroke-width="2" stroke-linejoin="round"/>`).join('');
    } else if (k === 3) { // орбиты
      g = [9, 17, 25, 33, 41].map((r, i) => `<circle cx="50" cy="44" r="${r}" fill="none" stroke="${i % 2 ? L : D}" stroke-width="1.4"/>`).join('') + `<circle cx="75" cy="44" r="2.6" fill="${D}"/>`;
    } else if (k === 4) { // арки
      g = [34, 26, 18, 10].map((w, i) => `<path d="M${50 - w} 82 V${48 - w * 0.2} a${w} ${w} 0 0 1 ${w * 2} 0 V82" fill="${i % 2 ? L : D}"/>`).join('');
    } else if (k === 5) { // точки
      for (let y = 0; y < 7; y++) for (let x = 0; x < 7; x++) { const r = 0.8 + 2.4 * (1 - Math.hypot(x - 3, y - 3) / 4.3); if (r > 0.5) g += `<circle cx="${17 + x * 11}" cy="${11 + y * 11}" r="${r.toFixed(2)}" fill="${D}"/>`; }
    } else if (k === 6) { // луна
      g = `<circle cx="50" cy="44" r="24" fill="${L}"/><circle cx="61" cy="38" r="21" fill="rgba(30,34,48,.09)"/>` + [[18, 20], [82, 26], [26, 70], [78, 66], [14, 48]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.4" fill="${L}"/>`).join('');
    } else if (k === 7) { // звёзды-искры
      g = [[30, 26, 8, L], [64, 17, 4.5, D], [70, 47, 10, L], [38, 58, 4.5, D], [20, 46, 3.5, L], [56, 75, 6, D], [82, 70, 3.5, L], [47, 36, 3, D], [24, 82, 4, L]].map(([x, y, r, c]) => `<path d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z" fill="${c}"/>`).join('');
    } else if (k === 8) { // ветка
      g = `<path d="M52 96 C47 74 55 50 49 8" fill="none" stroke="${D}" stroke-width="1.8" stroke-linecap="round"/>` + [0, 1, 2, 3, 4, 5].map((i) => { const y = 84 - i * 13, sd = i % 2 ? 1 : -1, cx = 51 + sd * 9 - i * 0.3; return `<ellipse cx="${f1(cx)}" cy="${y}" rx="9.5" ry="3.8" transform="rotate(${sd * -28} ${f1(cx)} ${y})" fill="${i % 2 ? L : D}"/>`; }).join('') + `<ellipse cx="49" cy="8" rx="3.4" ry="7" fill="${L}"/>`;
    } else if (k === 9) { // окна
      for (let i = 0; i <= 8; i++) g += `<path d="M${2 + i * 12} -5V105M-5 ${2 + i * 12}H105" stroke="${D}" stroke-width="1"/>`;
      g += [[2, 1], [5, 2], [1, 4], [4, 5], [6, 4], [3, 3], [2, 6]].map(([x, y]) => `<rect x="${3 + x * 12}" y="${3 + y * 12}" width="10" height="10" fill="${L}"/>`).join('');
    } else if (k === 10) { // полосы
      for (let i = -9; i <= 8; i++) g += `<path d="M${i * 12} -5 L${i * 12 + 110} 105" stroke="${i % 2 ? L : D}" stroke-width="${i % 3 ? 3 : 1.2}"/>`;
    } else if (k === 11) { // горы
      g = `<circle cx="28" cy="28" r="7" fill="${L}"/>` + [[-6, 34, D], [14, 26, L], [36, 40, D], [60, 28, L], [80, 36, D]].map(([x, h, c]) => `<path d="M${x} 84 L${x + 16} ${84 - h} L${x + 32} 84Z" fill="${c}"/>`).join('') + `<path d="M-5 84H105" stroke="${D}" stroke-width="1.4"/>`;
    } else if (k === 12) { // розетка
      g = Array.from({ length: 8 }, (_, i) => `<ellipse cx="50" cy="29" rx="6.5" ry="15" transform="rotate(${i * 45} 50 44)" fill="${i % 2 ? L : D}"/>`).join('') + `<circle cx="50" cy="44" r="5.5" fill="${L}"/><circle cx="50" cy="44" r="36" fill="none" stroke="${D}" stroke-width="1" stroke-dasharray="2 3"/>`;
    } else if (k === 13) { // спираль
      let d = '';
      for (let t = 0; t <= Math.PI * 7; t += 0.12) { const r = 1.5 + 1.75 * t; d += (d ? 'L' : 'M') + f1(50 + r * Math.cos(t)) + ' ' + f1(44 + r * Math.sin(t)); }
      g = `<path d="${d}" fill="none" stroke="${L}" stroke-width="2.2" stroke-linecap="round"/><circle cx="50" cy="44" r="2.4" fill="${D}"/>`;
    } else if (k === 14) { // зигзаг
      g = [20, 32, 44, 56, 68, 80].map((y, i) => `<path d="M-5 ${y + 7} L12 ${y} L29 ${y + 7} L46 ${y} L63 ${y + 7} L80 ${y} L97 ${y + 7} L114 ${y}" fill="none" stroke="${i % 2 ? L : D}" stroke-width="2.4" stroke-linejoin="round"/>`).join('');
    } else if (k === 15) { // облака
      g = [[10, 34, 1.4, L], [56, 22, 1, D], [44, 60, 1.7, L], [6, 80, 1, D], [70, 86, 1.15, D], [74, 46, 0.8, D]].map(([x, y, s2, c]) => `<path transform="translate(${x} ${y}) scale(${s2})" d="M0 0a6 6 0 0 1 5-9a8 8 0 0 1 15-1a6 6 0 0 1 4 10z" fill="${c}"/>`).join('');
    } else if (k === 16) { // птицы над морем
      g = `<circle cx="66" cy="44" r="13" fill="${L}"/>` + [[28, 30], [40, 23], [22, 44], [46, 37], [34, 52]].map(([x, y]) => `<path d="M${x - 5} ${y}q2.5-3 5 0q2.5-3 5 0" fill="none" stroke="${D}" stroke-width="1.6" stroke-linecap="round"/>`).join('') + [62, 70, 78].map((y, i) => `<path d="M-5 ${y} q 6 -3 12 0 t 12 0 t 12 0 t 12 0 t 12 0 t 12 0 t 12 0 t 12 0 t 12 0" fill="none" stroke="${i % 2 ? L : D}" stroke-width="1.6"/>`).join('');
    } else if (k === 17) { // созвездие
      const pts = [[20, 24], [36, 32], [52, 22], [66, 36], [58, 54], [78, 62], [42, 64], [28, 80], [72, 82]];
      g = `<path d="M${pts.slice(0, 6).map((p) => p.join(' ')).join('L')}M58 54L42 64L28 80M78 62L72 82" fill="none" stroke="${L}" stroke-width="1"/>` + pts.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 3 ? 1.8 : 2.8}" fill="${i % 2 ? D : L}"/>`).join('');
    } else { // ромбы
      for (let j = 0; j < 7; j++) for (let i = 0; i < 9; i++) { const x = i * 12.5 - 2, y = j * 18 - 4; if ((i + j) % 2) continue; g += `<path d="M${f1(x)} ${y - 9}L${f1(x + 6.25)} ${y}L${f1(x)} ${y + 9}L${f1(x - 6.25)} ${y}Z" fill="${(i + j) % 4 ? D : L}"/>`; }
      g += `<path d="M0 -5L60 105M25 -5L85 105M50 -5L110 105M100 -5L40 105M75 -5L15 105M50 -5L-10 105" stroke="${L}" stroke-width=".7" stroke-dasharray="2 2"/>`;
    }
    return `<svg class="art" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${g}</svg>`;
  }
  const coverDeco = (b) => `${artSVG(b)}<i class="frm" aria-hidden="true"></i>`;
  const COLORS = ['#F4B6A6', '#F2B8D2', '#F3D58C', '#B9D7A0', '#A8DCC3', '#A9CBEA', '#C9B8F0'];
  // знаки на корешке и обложке
  const MARKS = ['dot', 'diamond', 'band', 'band2', 'star', 'moon', 'heart', 'ring', 'tri', 'cross', 'leaf', 'drop', 'sun', 'flower', 'wave'];
  const MARKN = { dot: 'Точка', diamond: 'Ромб', band: 'Полоса', band2: 'Две полосы', star: 'Звезда', moon: 'Луна', heart: 'Сердце', ring: 'Кольцо', tri: 'Треугольник', cross: 'Крест', leaf: 'Лист', drop: 'Капля', sun: 'Солнце', flower: 'Цветок', wave: 'Волна' };
  const isBand = (m) => m === 'band' || m === 'band2';
  // размер знака на маленьких обложках (карточка книги, тумбочка)
  const mkSt = (m, s) => isBand(m) ? (m === 'band' ? `height:${Math.round(s * 0.6)}px` : '') : m === 'diamond' ? `width:${s - 2}px;height:${s - 2}px;margin-left:-${(s - 2) / 2}px` : `width:${s}px;height:${s}px;margin-left:-${s / 2}px`;
  // воск: парафиновая свеча теряет ~7 г в час (лабораторные замеры 7,08–7,13 г/ч),
  // обычная хозяйственная свеча весит ~55 г — это около 8 часов чтения
  const WAX = { gph: 7, candle: 55 };
  const waxOf = (min) => (min || 0) / 60 * WAX.gph;
  const gText = (g) => (g < 10 ? (Math.round(g * 10) / 10).toFixed(1).replace('.', ',').replace(',0', '') : num(g)) + ' г';
  // подборки классики
  const COLS = [
    { k: 'ru', t: 'Русская классика', s: 'Пушкин, Гоголь, Тургенев, Толстой, Достоевский, Чехов', c: '#A8473A', e: 'feather' },
    { k: 'uk', t: 'Украинская классика', s: 'на украинском: Квитка-Основьяненко, Франко, Леся Украинка, Коцюбинский', c: '#2F5C8A', e: 'sun' },
    { k: 'es', t: 'Испанская классика', s: 'на испанском: Сервантес, Гальдос, Кларин, Унамуно', c: '#B07A1E', e: 'mill' }
  ];
  const num = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  const pl = (n, a, b, c) => { const m10 = n % 10, m100 = n % 100; return m10 === 1 && m100 !== 11 ? a : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? b : c; };
  const MON = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
  const MONS = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
  const pday = (s) => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); };
  const dayText = (s, year) => { if (!s) return ''; const d = pday(s); return d.getDate() + ' ' + MON[d.getMonth()] + (year ? ' ' + d.getFullYear() : ''); };
  // толщина книги в твёрдом переплёте, см: ~0,046 мм на страницу + ~6 мм на крышки
  // (по карточкам изданий: 160 с. — 13 мм, 256 с. — 17–23,5 мм, 864 с. — 40–51 мм)
  const cmOf = (p) => 0.6 + p * 0.0046;
  const cmText = (x) => (x < 10 ? x.toFixed(1) : String(Math.round(x))).replace('.', ',');
  const hash = (s) => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  const newId = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const ls = {
    get(k, d) { try { const v = localStorage.getItem('chitalka:' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('chitalka:' + k, JSON.stringify(v)); } catch (e) {} }
  };
  const ORD = ['', 'первый', 'второй', 'третий', 'четвёртый', 'пятый', 'шестой', 'седьмой', 'восьмой', 'девятый', 'десятый'];
  const ORDF = ['', 'Первая', 'Вторая', 'Третья', 'Четвёртая', 'Пятая', 'Шестая', 'Седьмая', 'Восьмая', 'Девятая', 'Десятая'];
  const fmtMin = (m) => m < 60 ? m + ' мин' : Math.floor(m / 60) + ' ч' + (m % 60 ? ' ' + (m % 60) + ' мин' : '');
  const trunc = (s, n) => s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s;
  const surname = (a) => (a || '').trim().split(/\s+/).pop() || 'Без автора';

  const svg = (d, size = 22, sw = 1.8) => `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
  const I = {
    plus: svg('M12 5v14M5 12h14', 20, 2), back: svg('M15 6l-6 6 6 6', 22, 2), fwd: svg('M9 6l6 6-6 6', 18, 2), prev: svg('M15 6l-6 6 6 6', 18, 2),
    close: svg('M6 6l12 12M18 6L6 18', 20, 2), share: svg('M12 3v13M7 8l5-5 5 5M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5', 16, 2),
    edit: svg('M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4', 20, 1.8), upload: '<svg aria-hidden="true" width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#F3D58C" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3M7 8l5-5 5 5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/></svg>',
    shelf: '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4v16M8 6v14M12 4v16M16.5 5l3.5 14.5"/><path d="M2 20h20"/></svg>',
    read: svg('M3 5h6a3 3 0 0 1 3 3v12a2 2 0 0 0-2-2H3zM21 5h-6a3 3 0 0 0-3 3v12a2 2 0 0 1 2-2h7z'),
    quote: svg('M7 8h4v5c0 2.5-1.5 4-4 5M15 8h4v5c0 2.5-1.5 4-4 5'),
    user: '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>'
  };
  // свеча; level — сколько воска осталось (1 — целая, 0 — огарок)
  const candle = (lit, w = 26, h = 40, level = 1) => {
    const sh = Math.round((1 - Math.max(0, Math.min(1, level))) * 15 * 10) / 10;
    return `<svg aria-hidden="true" width="${w}" height="${h}" viewBox="0 0 26 40"><g${sh ? ` transform="translate(0 ${sh})"` : ''}>${lit ? '<circle class="halo2" cx="13" cy="10" r="11" fill="#F3D58C"/><path class="flame" d="M13 2 C16.5 6.5 17.5 9.5 15.8 12.6 C15 14 11 14 10.2 12.6 C8.5 9.5 9.5 6.5 13 2 Z" fill="#F7C26B"/>' : ''}<path d="M13 13.5 V16" stroke="#3D3A36" stroke-width="1.4" stroke-linecap="round"/></g><rect x="8" y="${16 + sh}" width="10" height="${22 - sh}" rx="2.5" fill="${lit ? '#F2EFE8' : '#555B70'}"/><path d="M8 ${21 + sh} C10 ${22.5 + sh} 11 ${20 + sh} 13 ${21.5 + sh}" stroke="${lit ? '#DCD6CA' : '#474C60'}" stroke-width="1.2" fill="none"/>${sh > 2 ? `<path d="M5 38.5 H21" stroke="${lit ? '#DCD6CA' : '#474C60'}" stroke-width="1.4" stroke-linecap="round"/><path d="M8.5 37.5 C7 36 6.5 37.5 5.5 38.5" stroke="${lit ? '#E8E2D6' : '#555B70'}" stroke-width="1.3" fill="none" stroke-linecap="round"/>` : ''}</svg>`;
  };
  // значок подборки — сургучная печать
  const EMB = {
    feather: '<path d="M64 27C47 29 36 43 35 66C51 63 63 50 64 27Z" fill="#F2EFE8" opacity=".92"/><path d="M33 72L58 36" stroke="rgba(30,34,48,.35)" stroke-width="2" stroke-linecap="round"/>',
    sun: Array.from({ length: 12 }, (_, i) => `<ellipse cx="50" cy="33" rx="4.2" ry="8.5" transform="rotate(${i * 30} 50 50)" fill="#F3D58C"/>`).join('') + '<circle cx="50" cy="50" r="9" fill="#6B4A2B"/><circle cx="50" cy="50" r="9" fill="none" stroke="rgba(255,255,255,.25)" stroke-width="1" stroke-dasharray="1.5 2"/>',
    mill: '<path d="M44 76L47 52H53L56 76Z" fill="#F2EFE8" opacity=".92"/>' + [45, 135, 225, 315].map((a) => `<path d="M50 50L50 27L56 29L54.5 50Z" transform="rotate(${a} 50 50)" fill="#F2EFE8" opacity=".85"/>`).join('') + '<circle cx="50" cy="50" r="3" fill="rgba(30,34,48,.45)"/>'
  };
  function badgeSVG(col, on, size) {
    let d = '';
    for (let i = 0; i <= 48; i++) { const a = i / 48 * Math.PI * 2, r = 44 + (i % 2 ? 2.6 : 0); d += (i ? 'L' : 'M') + (50 + r * Math.cos(a)).toFixed(1) + ' ' + (50 + r * Math.sin(a)).toFixed(1); }
    return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 100 100" class="badge${on ? ' on' : ''}"><path d="${d}Z" fill="${on ? col.c : '#2C3248'}"${on ? '' : ' stroke="#4A5170" stroke-width="1.5" stroke-dasharray="3 3"'}/><circle cx="50" cy="50" r="35" fill="none" stroke="${on ? 'rgba(255,255,255,.28)' : '#3B4260'}" stroke-width="1.6"/>${on ? `<circle cx="50" cy="50" r="31" fill="rgba(0,0,0,.08)"/>` : ''}<g${on ? '' : ' opacity=".28"'}>${EMB[col.e]}</g>${on ? '<path d="M24 30C30 20 40 15 50 15" stroke="rgba(255,255,255,.3)" stroke-width="3" fill="none" stroke-linecap="round"/>' : ''}</svg>`;
  }
  const PLANT = '<svg class="plant" aria-hidden="true" width="44" height="70" viewBox="0 0 44 70"><path d="M22 44 C18 30 8 26 4 16 C14 18 20 28 22 40 Z" fill="#7FBF9A"/><path d="M22 44 C26 28 36 22 40 10 C30 14 24 26 22 40 Z" fill="#94D1AE"/><path d="M22 44 C21 32 22 20 22 6 C25 18 25 32 22 44 Z" fill="#6AAE88"/><path d="M10 44 H34 L31 70 H13 Z" fill="#E59A7E"/><rect x="8" y="42" width="28" height="6" rx="2" fill="#F0B095"/></svg>';
  const INK = { clay: ['#A8473A', 'Терракота'], graphite: ['#3D4152', 'Графит'], blue: ['#2F5C8A', 'Синие'], green: ['#3E7A5A', 'Зелёные'] };
  const SYM = {
    star: { label: 'Звезда', d: 'M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7-6.2-3.7-6.2 3.7 1.6-7L2 9.2l7.1-.6z', solid: true },
    moon: { label: 'Луна', d: 'M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z', solid: true },
    wave: { label: 'Волна', d: 'M2 10c2.5-3 5-3 7.5 0s5 3 7.5 0 3.5-2 5-1M2 16c2.5-3 5-3 7.5 0s5 3 7.5 0 3.5-2 5-1', solid: false },
    leaf: { label: 'Лист', d: 'M5 19C5 10 10 5 20 4c-1 10-6 15-15 15zM5 19l8-8', solid: false }
  };
  const symSVG = (s, c, size) => `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${s.d}" fill="${s.solid ? c : 'none'}" stroke="${s.solid ? 'none' : c}"/></svg>`;
  const TH = {
    night: { bg: '#1B1E2B', fg: '#E8E4DA', m: '#8A8FA3', pencil: '#A9A49A', track: '#2C3144', chip: '#262B3E', hl: 'rgba(169,203,234,.28)', sel: 'rgba(169,203,234,.4)', selc: '#A9CBEA', label: 'Ночь' },
    sepia: { bg: '#F3E8D6', fg: '#3B3128', m: '#6F604E', pencil: '#6E6355', track: '#E2D4BD', chip: '#E8DAC3', hl: 'rgba(214,160,90,.3)', sel: 'rgba(214,160,90,.42)', selc: '#B9792E', label: 'Сепия' },
    paper: { bg: '#FAF8F3', fg: '#24262E', m: '#6B6E78', pencil: '#6E6E74', track: '#E7E4DC', chip: '#EFECE4', hl: 'rgba(169,203,234,.5)', sel: 'rgba(120,170,225,.45)', selc: '#2F5C8A', label: 'Бумага' }
  };
  const SOUNDS = [
    ['none', 'Тишина', 'M11 5L6 9H3v6h3l5 4zM22 9l-6 6M16 9l6 6'],
    ['rain', 'Дождь', 'M7 15a4 4 0 1 1 1-7.9A5 5 0 0 1 18 9a3.5 3.5 0 0 1 0 7M9 18l-1 2M13 18l-1 2M17 18l-1 2'],
    ['fire', 'Камин', 'M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-3.5 2.5-5 .5 1.5 1.5 2 2.5 2-1-2.5-1-4.5 0-7zM5 21h14'],
    ['cafe', 'Кафе', 'M4 9h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 10h1.5a2.5 2.5 0 0 1 0 5H17M8 3v3M12 3v3']
  ];

  const app = $('#app');
  const V = { name: 'shelf', id: null, flipped: false, imp: null, fin: null };
  const ui = { sort: ls.get('sort', 'year'), sel: null, qf: 'all', col: 'ru' };
  let readerOpen = false, classics = null, bootAt = Date.now();

  const P = () => Store.S.profile;
  // книга на полке, если дочитана хотя бы раз; при перечитывании она остаётся на полке и заодно лежит на тумбочке
  const isShelf = (b) => b.status === 'shelf' || (b.reads || 0) > 0;
  const isRe = (b) => isShelf(b) && (b.re || b.status !== 'shelf');
  const shelfBooks = () => Store.books().filter(isShelf);
  const nightBooks = () => Store.books().filter((b) => !isShelf(b) || isRe(b)).sort((a, b) => (b.opened || 0) - (a.opened || 0));
  const quotesOf = (id) => Store.marksOf(id).filter((m) => m.kind === 'q');
  const spSc = () => ((app.clientWidth || 390) >= 700 ? 1.4 : 1);
  const spW = (p) => Math.round((8 + 9 * Math.min(cmOf(p), 8)) * spSc());
  const spH = (b) => Math.round((112 + (hash(b.id) % 5) * 6) * spSc());
  const wide = () => (app.clientWidth || 390) >= 700;
  const contentW = () => { const w = app.clientWidth || 390; return w >= 700 ? Math.min(w - 2 * Math.max(40, (w - 1040) / 2), 1040) : Math.min(w, 560) - 48; };
  const shelfW = () => contentW() - 24;
  const pctOf = (b) => Math.round(Math.min(1, Math.max(0, (b.pos && b.pos.pct) || 0)) * 100);
  const today = () => Store.today();
  // минуты чтения за всё время и воск
  const totalMin = () => Math.max(P().totalMin || 0, Object.values(P().days || {}).reduce((s, x) => s + x, 0), Store.books().reduce((s, b) => s + (b.minutes || 0), 0));
  function waxState(extraMin = 0) { const g = waxOf(totalMin() + extraMin), n = Math.floor(g / WAX.candle); return { g, n, level: 1 - (g - n * WAX.candle) / WAX.candle }; }
  const readMin = (b) => Math.max(0, (b.minutes || 0) - (isRe(b) ? b.reMin0 || 0 : 0));
  const waxLine = (min) => `свеча горела ${fmtMin(min)} · растаяло ${gText(waxOf(min))} воска`;
  // подборки
  function colStat(k) {
    const list = (classics || []).filter((c) => (c.col || 'ru') === k);
    const by = new Map(Store.books().filter((b) => b.classic).map((b) => [b.classic, b]));
    const done = list.filter((c) => { const b = by.get(c.id); return b && (b.reads || 0) > 0; }).length;
    return { list, done, all: list.length, by };
  }
  const badgeOn = (k) => { const st = colStat(k); return (st.all > 0 && st.done === st.all) || !!(P().badges || {})[k]; };

  // ---------- оболочка ----------
  function render() {
    if (readerOpen) return;
    let scr = $('#screen');
    if (!scr) { scr = document.createElement('div'); scr.id = 'screen'; scr.style.cssText = 'flex:1 1 auto;display:flex;flex-direction:column;min-height:0'; app.prepend(scr); const bt = $('#boot'); if (bt) bt.remove(); }
    const old = $('.scr', scr); const keep = old && scr.dataset.v === V.name + (V.id || '') ? old.scrollTop : 0;
    const f = { shelf: rShelf, book: rBook, quotes: rQuotes, profile: rProfile, import: rImport, finished: rFinished }[V.name] || rShelf;
    scr.innerHTML = f();
    fitTitles(scr);
    scr.dataset.v = V.name + (V.id || '');
    const nw = $('.scr', scr); if (nw && keep) nw.scrollTop = keep;
    pendingRender = false;
  }
  let pendingRender = false;
  function go(name, extra = {}) {
    Object.assign(V, { id: null, flipped: false }, extra, { name });
    const h = name === 'quotes' || name === 'profile' ? name : '';
    if (location.hash.slice(1) !== h && !readerOpen) { try { history.replaceState(null, '', h ? '#' + h : location.pathname + location.search); } catch (e) {} }
    render();
    const s = $('.scr'); if (s && !extra.keepScroll) s.scrollTop = 0;
  }
  const tabs = (cur) => `<nav class="tabs" aria-label="Разделы">${[['shelf', 'Полка', I.shelf], ['read', 'Читаю', I.read], ['quotes', 'Цитаты', I.quote], ['profile', 'Профиль', I.user]].map(([k, l, ic]) => `<button data-act="tab" data-tab="${k}"${k === cur ? ' aria-current="page"' : ''}>${ic}${l}</button>`).join('')}</nav>`;
  function noteHTML() {
    const S = Store.S; let h = '';
    if (S.note) h += `<div class="note" role="status">${esc(S.note)}</div>`;
    if (S.mode === 'cloud' && S.leftovers > 0) h += `<div class="note"><span>На этом устройстве ${S.leftovers} ${pl(S.leftovers, 'книга сохранена', 'книги сохранены', 'книг сохранено')} без облака</span><button data-act="migrate">Перенести</button></div>`;
    return h;
  }

  // ---------- полка ----------
  function spineHTML(b, sel) {
    const w = spW(b.pages), h = spH(b), q = quotesOf(b.id).length;
    return `<button class="spine${sel ? ' sel' : ''}" data-act="pick" data-id="${esc(b.id)}" aria-label="${esc(b.title)}, ${num(b.pages)} стр." aria-pressed="${sel}" style="width:${w}px;height:${h}px;background:${esc(b.color)}"><i class="mk ${esc(b.mark)}"></i>${(b.reads || 0) > 1 ? '<i class="gold t"></i><i class="gold b"></i>' : ''}${q ? '<i class="rib"></i>' : ''}<span class="st" style="font-size:${w >= 30 ? 10.5 : 9}px;max-height:${h - 44}px">${esc(b.title)}</span></button>`;
  }
  function pack(list, W) {
    const rows = []; let cur = [], used = 0;
    for (const b of list) { const w = spW(b.pages) + 3; if (cur.length && used + w > W) { rows.push({ books: cur, used }); cur = []; used = 0; } cur.push(b); used += w; }
    if (cur.length) rows.push({ books: cur, used });
    return rows;
  }
  const metaOf = (list) => list.length + ' ' + pl(list.length, 'книга', 'книги', 'книг') + ' · ' + num(list.reduce((s, b) => s + b.pages, 0)) + ' стр.';
  function shelvesHTML(sh) {
    const W = shelfW();
    const groups = [];
    if (ui.sort === 'year') {
      const years = [...new Set(sh.map((b) => b.year || pday(b.finished || today()).getFullYear()))].sort((a, b) => b - a);
      for (const y of years) {
        const list = sh.filter((b) => (b.year || pday(b.finished || today()).getFullYear()) === y).sort((a, b) => String(a.finished).localeCompare(String(b.finished)) || a.addedAt - b.addedAt);
        groups.push({ rows: pack(list, W), head: String(y), meta: metaOf(list) });
      }
    } else {
      const sorted = [...sh].sort(ui.sort === 'size' ? (a, b) => b.pages - a.pages : (a, b) => COLORS.indexOf(a.color) - COLORS.indexOf(b.color) || b.pages - a.pages);
      const rows = pack(sorted, W);
      rows.forEach((r, k) => groups.push({ rows: [r], head: rows.length === 1 ? 'Полка' : k === 0 ? 'Верхняя полка' : k === rows.length - 1 ? 'Нижняя полка' : rows.length === 3 ? 'Средняя полка' : 'Полка ' + (k + 1), meta: metaOf(r.books) }));
    }
    let first = true;
    return groups.map((g, gi) => `<div class="shelf"><div class="shead"><b>${esc(g.head)}</b><span>${esc(g.meta)}</span></div>${g.rows.map((r, ri) => {
      const plant = first && r.used + 48 <= W; first = false;
      const end = ri === g.rows.length - 1 && gi === groups.length - 1 && !plant && r.used + 17 <= W;
      return `<div><div class="row">${r.books.map((b) => spineHTML(b, b.id === ui.sel)).join('')}${plant ? PLANT : ''}${end ? '<div class="bookend"></div>' : ''}</div><div class="board"></div></div>`;
    }).join('<div style="height:12px"></div>')}</div>`).join('');
  }
  function selCardHTML(b) {
    if (!b) return '';
    const q = quotesOf(b.id).length;
    return `<button class="selcard" id="selcard" data-act="open-book" data-id="${esc(b.id)}"><div class="cv" style="background:${esc(b.color)}"><i class="mk ${esc(b.mark)}" style="top:14px;${mkSt(b.mark, 12)}"></i></div>
      <div style="flex:1 1 auto;display:flex;flex-direction:column;gap:3px"><div class="t">${esc(b.title)}</div><div class="i">${esc([b.author, num(b.pages) + ' стр.', b.finished ? 'дочитано ' + dayText(b.finished) : ''].filter(Boolean).join(' · '))}</div>
      <div class="chips">${(b.reads || 0) > 1 ? '<span class="chip g">Золотое издание</span>' : ''}<span class="chip">${q ? q + ' ' + pl(q, 'цитата', 'цитаты', 'цитат') : 'Без цитат'}</span></div></div>
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#5A5F70" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex:none"><path d="M9 6l6 6-6 6"/></svg></button>`;
  }
  function standHTML(night) {
    const b = night[0], lit = b.lastDay === today() && (b.dayMin || 0) > 0;
    const pct = pctOf(b);
    return `<button class="stand" data-act="read" data-id="${esc(b.id)}"><div class="mini" style="background:${esc(b.color)}"><i class="mk ${esc(b.mark)}" style="top:12px;${mkSt(b.mark, 10)}"></i></div>
      <div class="info"><div class="lab">${isRe(b) ? 'Перечитываю' : 'На тумбочке'}</div><div class="bt">${esc(b.title)}</div><div class="bar"><i><b style="width:${pct}%"></b></i><span>${pct}%</span></div></div>
      <div class="cdl" role="img" aria-label="${lit ? 'Свеча горит: сегодня читал' : 'Свеча не горит: сегодня ещё не читал'}">${candle(lit)}<span>${lit ? b.dayMin + ' мин' : 'не зажжена'}</span></div></button>
      ${night.length > 1 ? `<button class="more" data-act="stand-list">Ещё на тумбочке: ${night.length - 1} ›</button>` : ''}`;
  }
  const ghostRows = (rows) => rows.map((r, k) => `<div><div class="row" style="height:120px;gap:4px">${r.map(([w, h]) => `<div class="ghost" aria-hidden="true" style="width:${w}px;height:${h}px"></div>`).join('')}${k === 0 ? PLANT : ''}</div><div class="board"></div></div>`).join('<div style="height:26px"></div>');
  const GHOSTS = [[[40, 104], [22, 92], [30, 110], [18, 86]], [[26, 98], [48, 112], [20, 90], [34, 106], [24, 94], [16, 84]]];
  function rEmpty() {
    if ((Store.S.mode === 'wait' || Store.S.mode === 'boot') && Date.now() - bootAt < 5000) {
      setTimeout(() => { if (V.name === 'shelf' && !Store.books().length) render(); }, 5100 - (Date.now() - bootAt));
      return `<div class="scr"><h1 class="h1">Моя полка</h1><p class="sub">Достаю книги…</p></div>`;
    }
    return `<div class="scr" style="gap:28px"><div class="top"><div><h1 class="h1">Моя полка</h1><p class="sub">Пока пусто, и это хорошее начало</p></div></div>${noteHTML()}
      <div>${ghostRows(GHOSTS)}</div>
      <div class="empty"><b>Здесь будет твоя библиотека</b><span>Книга встаёт на полку, когда ты её дочитаешь. Толщина корешка зависит от числа страниц</span></div>
      <div class="col"><button class="btn p" data-act="import">Добавить первую книгу</button><button class="btn s" data-act="import" data-focus="classics">Взять классику бесплатно</button></div></div>`;
  }
  function rShelf() {
    const all = Store.books();
    if (!all.length) return rEmpty();
    const sh = shelfBooks(), night = nightBooks();
    if (!sh.find((b) => b.id === ui.sel)) ui.sel = sh.slice().sort((a, b) => String(b.finished).localeCompare(String(a.finished)))[0]?.id || null;
    const pages = sh.reduce((s, b) => s + b.pages, 0), stack = sh.reduce((s, b) => s + cmOf(b.pages), 0);
    let h = `<div class="scr" id="scr"><div class="top"><div><h1 class="h1">Моя полка</h1><p class="sub">${sh.length ? `${sh.length} ${pl(sh.length, 'книга', 'книги', 'книг')} · ${num(pages)} стр. · стопка ${cmText(stack)} см` : 'Дочитанных книг пока нет'}</p></div><button class="round" data-act="import" aria-label="Добавить книгу">${I.plus}</button></div>${noteHTML()}`;
    if (sh.length > 1) h += `<div class="seg" role="group" aria-label="Сортировка">${[['year', 'По году'], ['size', 'По толщине'], ['color', 'По цвету']].map(([k, l]) => `<button data-act="sort" data-k="${k}" aria-pressed="${ui.sort === k}">${l}</button>`).join('')}</div>`;
    if (night.length) h += standHTML(night);
    if (sh.length) h += shelvesHTML(sh) + selCardHTML(sh.find((b) => b.id === ui.sel));
    else h += `<div>${ghostRows(GHOSTS.slice(0, 1))}</div><div class="empty"><b>Полка ждёт первую книгу</b><span>Книга встаёт на полку, когда ты её дочитаешь. Толщина корешка зависит от числа страниц</span></div>`;
    return h + '</div>' + tabs('shelf');
  }

  // ---------- книга ----------
  function stampHTML(size) {
    const p = P(), ink = (INK[p.ink] || INK.clay)[0], sym = SYM[p.sym] || SYM.star;
    return `<div class="stamp" aria-hidden="true" style="width:${size}px;height:${size}px;color:${ink}"><div>${symSVG(sym, ink, Math.round(size * 0.16))}${p.initials ? `<b style="font-size:${Math.round(size * 0.19)}px">${esc(p.initials)}</b>` : ''}<small style="font-size:${Math.max(6.5, size * 0.085).toFixed(1)}px">EX LIBRIS</small></div></div>`;
  }
  function rBook() {
    const b = Store.book(V.id);
    if (!b) { V.name = 'shelf'; return rShelf(); }
    const q = quotesOf(b.id).length, shelf = isShelf(b), re = isRe(b);
    const dots = [1, 2, 3, 4, 5].map((i) => `<i class="${i <= (b.rating || 0) ? 'on' : ''}"></i>`).join('');
    const sign = P().sign ? 'Из библиотеки<br>' + esc(P().sign) : 'Из моей<br>библиотеки';
    return `<div class="bhead"><button class="back" data-act="go-shelf">${I.back}Полка</button><h1>${shelf ? esc(b.year || '') + ' · дочитано' : 'На тумбочке'}</h1><button class="ico" data-act="edit-book" data-id="${esc(b.id)}" aria-label="Изменить книгу">${I.edit}</button></div>
    <div class="bwrap"><div class="pull"><div class="breathe"><button class="flipbtn" data-act="flip" aria-label="${V.flipped ? 'Показать обложку' : 'Перевернуть книгу'}"><div class="flip${V.flipped ? ' on' : ''}">
      <div class="face front" style="background-color:${esc(b.color)}">${coverDeco(b)}${(b.reads || 0) > 1 ? '<i class="gold t"></i><i class="gold b"></i>' : ''}<i class="cmk ${esc(b.mark)}"></i>${q ? '<i class="rib"></i>' : ''}<div class="ft"><b ${fitT(b.title, 26)}>${esc(b.title)}</b><span>${esc(b.author)}</span></div></div>
      <div class="face backf" style="background:${esc(b.color)}"><div class="review"><div class="rt"><span class="k">Моя оценка</span><span class="dots" role="img" aria-label="${b.rating || 0} из 5">${dots}</span></div>
        <p class="${b.review ? '' : 'ph'}">${b.review ? esc(b.review) : shelf ? 'Отзыва пока нет. Нажми на карандаш вверху, чтобы написать пару слов.' : 'Книга ещё читается.'}</p>
        <div class="d">${b.finished ? 'Дочитано ' + dayText(b.finished, true) + ((b.reads || 0) > 1 && b.last ? '<br>Перечитано ' + dayText(b.last, true) + ' · прочитана ' + b.reads + ' ' + pl(b.reads, 'раз', 'раза', 'раз') : '') + (re ? '<br>Сейчас перечитываю · ' + pctOf(b) + '%' : '') : 'Начато ' + dayText(b.started || b.added, true)}${(b.minutes || 0) > 0 ? '<br>' + waxLine(b.minutes).replace('свеча', 'Свеча') : ''}</div></div>
        <div class="lib">${stampHTML(74)}<span>${sign}</span></div></div>
    </div></button></div><div class="shade" aria-hidden="true"></div></div>
    <div class="bmeta"><span>${V.flipped ? 'Нажми ещё раз, чтобы вернуть обложку' : 'Нажми на книгу, чтобы перевернуть'}</span><small>${num(b.pages)} стр. · ${q} ${pl(q, 'цитата', 'цитаты', 'цитат')} · ${shelf ? '+' : ''}${cmText(cmOf(b.pages))} см${shelf ? ' к стопке' : ' толщина'}</small></div></div>
    <div class="bfoot btns">${shelf ? `<button class="btn s" data-act="reread" data-id="${esc(b.id)}">${re ? 'Продолжить' : 'Читать снова'}</button><button class="btn p" data-act="go-shelf">На полку</button>` : `<button class="btn s" data-act="go-shelf">На полку</button><button class="btn p" data-act="read" data-id="${esc(b.id)}">${b.pos && b.pos.pct > 0.01 ? 'Продолжить' : 'Начать читать'}</button>`}</div>`;
  }

  // ---------- цитаты ----------
  function rQuotes() {
    const marks = Store.marks().filter((m) => Store.book(m.book));
    const qs = marks.filter((m) => m.kind === 'q'), ns = marks.filter((m) => m.kind === 'n');
    const nb = new Set(qs.map((m) => m.book)).size;
    const authors = {};
    for (const m of qs) { const a = surname(Store.book(m.book).author); authors[a] = (authors[a] || 0) + 1; }
    const chips = [['all', 'Все']].concat(ns.length ? [['notes', 'Заметки']] : [], Object.entries(authors).sort((a, b) => b[1] - a[1]).map(([a]) => ['a:' + a, a]));
    if (!chips.find((c) => c[0] === ui.qf)) ui.qf = 'all';
    const list = (ui.qf === 'notes' ? ns : ui.qf === 'all' ? qs : qs.filter((m) => 'a:' + surname(Store.book(m.book).author) === ui.qf)).sort((a, b) => b.at - a.at);
    const nc = contentW() >= 900 ? 4 : contentW() >= 600 ? 3 : 2;
    const cols = Array.from({ length: nc }, () => []), hgt = cols.map(() => 0);
    for (const m of list) { const k = hgt.indexOf(Math.min(...hgt)); cols[k].push(m); hgt[k] += Math.min(400, m.text.length) + (m.note ? m.note.length * 0.8 : 0) + 90; }
    const card = (m) => {
      const b = Store.book(m.book), rot = ((hash(m.id) % 5) - 2) * 0.5;
      const bg = m.kind === 'n' ? '#F2EFE8' : b.color;
      return `<button class="qc" data-act="quote" data-id="${esc(m.id)}" style="background:${esc(bg)};transform:rotate(${rot}deg)">${m.kind === 'n' ? `<span class="nt">${esc(trunc(m.note || '', 240))}</span><blockquote style="font-size:13px;line-height:18px;opacity:.75">«${esc(trunc(m.text, 140))}»</blockquote>` : `<blockquote>${esc(trunc(m.text, 400))}</blockquote>`}<figcaption><span>${esc(b.title)}</span>${I.share}</figcaption></button>`;
    };
    return `<div class="scr"><div class="top"><div><h1 class="h1">Цитаты</h1><p class="sub">${qs.length ? `${qs.length} ${pl(qs.length, 'цитата', 'цитаты', 'цитат')} из ${nb} ${pl(nb, 'книги', 'книг', 'книг')}` : 'Пока ни одной цитаты'}${ns.length ? ` · ${ns.length} ${pl(ns.length, 'заметка', 'заметки', 'заметок')}` : ''}</p></div></div>
      ${marks.length ? `<div class="chipsrow" role="group" aria-label="Фильтр">${chips.map(([k, l]) => `<button class="fchip" data-act="qf" data-k="${esc(k)}" aria-pressed="${ui.qf === k}">${esc(l)}</button>`).join('')}</div>
      <div class="wall" style="grid-template-columns:repeat(${nc},minmax(0,1fr))">${cols.map((c) => `<div>${c.map(card).join('')}</div>`).join('')}</div>` : `<div class="empty" style="margin-top:40px"><b>Здесь соберутся цитаты</b><span>Выдели фразу в книге и нажми «Сохранить». На корешке книги появится красная ленточка</span></div>`}
    </div>${tabs('quotes')}`;
  }

  // ---------- профиль ----------
  function candlesHTML() {
    const days = P().days || {}; const now = new Date();
    const list = []; for (let i = 13; i >= 0; i--) { const d = new Date(now); d.setDate(now.getDate() - i); list.push(days[Store.today(d)] || 0); }
    const week = list.slice(7).reduce((s, x) => s + x, 0), t = list[13];
    return `<div class="candles"><div class="shead"><b style="font-family:var(--tx);font-weight:800;font-size:14px">Свечи за две недели</b><span>сегодня ${fmtMin(t)} · за неделю ${fmtMin(week)}</span></div>
      <div class="bars" role="img" aria-label="Минуты чтения по дням за 14 дней">${list.map((m) => `<div>${m ? `<em class="flame"></em><i style="height:${Math.min(56, 6 + m * 1.1)}px"></i>` : '<i class="off"></i>'}</div>`).join('')}</div>
      <div class="dl"><span>две недели назад</span><span>сегодня</span></div>${waxHTML(week)}</div>`;
  }
  function waxHTML(week) {
    const w = waxState(), stub = candle(false, 12, 18, 0);
    return `<div class="wax"><div class="wc">${candle(true, 30, 46, w.level)}</div><div class="wt"><b>${gText(w.g)} воска</b><span>${w.n ? `${w.n} ${pl(w.n, 'свеча сгорела', 'свечи сгорели', 'свечей сгорело')} целиком, сейчас горит ${w.n + 1}-я — осталось ${Math.round(w.level * 100)}%` : `первая свеча — осталось ${Math.round(w.level * 100)}%`}${week ? ` · за неделю ${gText(waxOf(week))}` : ''}</span></div></div>
      ${w.n ? `<div class="stubs" role="img" aria-label="Сгоревшие свечи: ${w.n}">${stub.repeat(Math.min(w.n, 30))}${w.n > 30 ? `<span>+${w.n - 30}</span>` : ''}</div>` : ''}
      <div class="dl"><span>свеча — 55 г парафина, горит около 8 часов</span></div>`;
  }
  function badgesHTML() {
    if (!classics) { loadClassics().then(() => { if (V.name === 'profile') render(); }); return ''; }
    const bd = P().badges || {};
    return `<div class="badges"><div class="shead"><b style="font-family:var(--tx);font-weight:800;font-size:14px">Значки</b><span>за прочитанные подборки</span></div>
      <div class="bdg">${COLS.map((c) => { const st = colStat(c.k), on = badgeOn(c.k); return `<button class="bdgi" data-act="import-col" data-k="${c.k}">${badgeSVG(c, on, 64)}<b>${esc(c.t)}</b><small>${on ? (bd[c.k] ? 'получен ' + dayText(bd[c.k], true) : 'получен') : `${st.done} из ${st.all}`}</small></button>`; }).join('')}</div></div>`;
  }
  function rProfile() {
    const p = P(), sh = shelfBooks(), qn = Store.marks().filter((m) => m.kind === 'q').length;
    const stack = sh.reduce((s, b) => s + cmOf(b.pages), 0);
    const ink = (INK[p.ink] || INK.clay)[0];
    const S = Store.S;
    const sync = S.mode === 'cloud' ? (S.note ? 'Нет связи' : 'В облаке Claude') : S.mode === 'wait' ? 'Подключаю…' : 'Только это устройство';
    return `<div class="scr"><div class="top"><div><h1 class="h1">Профиль</h1></div><claude-share></claude-share></div>${noteHTML()}
      <div class="tiles"><div class="tile"><b>${sh.length}</b><span>${pl(sh.length, 'книга на полке', 'книги на полке', 'книг на полке')}</span></div><div class="tile"><b>${cmText(stack)} см</b><span>высота стопки</span></div><div class="tile"><b>${qn}</b><span>${pl(qn, 'цитата', 'цитаты', 'цитат')}</span></div></div>
      <div class="pgrid"><div class="exl"><div class="hd"><div id="stamp">${stampHTML(112)}</div><div><h2>Мой экслибрис</h2><p>Ставится на обратную сторону каждой прочитанной книги</p></div></div>
        <label class="fld">Инициалы<input id="p-ini" value="${esc(p.initials)}" maxlength="4" placeholder="А.Б." autocomplete="off" style="font-family:var(--hd);font-size:16px"></label>
        <label class="fld">Подпись<input id="p-sign" value="${esc(p.sign)}" maxlength="40" placeholder="Марии К." autocomplete="off"></label>
        <div class="opt"><span>Знак</span><div role="group" aria-label="Знак">${Object.entries(SYM).map(([k, s]) => `<button class="sym" data-act="sym" data-k="${k}" aria-label="${s.label}" aria-pressed="${p.sym === k}">${symSVG(s, p.sym === k ? '#F2EFE8' : '#3D4152', 20)}</button>`).join('')}</div></div>
        <div class="opt"><span>Чернила</span><div role="group" aria-label="Чернила">${Object.entries(INK).map(([k, v]) => `<button class="ink" data-act="ink" data-k="${k}" aria-label="${v[1]}" aria-pressed="${p.ink === k}"><i style="background:${v[0]};${p.ink === k ? `box-shadow:0 0 0 3px #F2EFE8,0 0 0 5px ${v[0]}` : ''}"></i></button>`).join('')}</div></div>
      </div>
      ${candlesHTML()}</div>
      ${badgesHTML()}
      <div class="list"><button data-act="aa">Тема чтения<span>${(TH[p.theme] || TH.night).label} · ${p.size} пт · ${p.flowMode === 'scroll' ? 'прокрутка' : 'листание'} ›</span></button><button data-act="export">Экспорт цитат<span>${qn ? 'Markdown ›' : 'пока пусто'}</span></button><div>Синхронизация<span>${sync}</span></div></div>
      <p class="sub" style="text-align:center;padding:4px 10px 8px">Классика в приложении — тексты в общественном достоянии</p>
    </div>${tabs('profile')}`;
  }

  // ---------- импорт ----------
  async function loadClassics() {
    if (classics) return classics;
    try { const r = await fetch('classics/index.json'); classics = await r.json(); } catch (e) { classics = []; }
    return classics;
  }
  function rImport() {
    const s = V.imp || { stage: 'pick' };
    const head = `<div class="top"><h1 class="h1" style="font-size:24px;line-height:30px">Новая книга</h1><button class="ico" data-act="imp-close" aria-label="Закрыть" style="margin-right:-10px">${I.close}</button></div>`;
    if (s.stage === 'parse') return `<div class="scr" style="gap:20px">${head}<div class="making"><div class="bigcover grow" style="background:#2C3248"></div><div class="sub" style="font-size:14px">Читаю файл <span id="impp">${s.p ? Math.round(s.p * 100) + '%' : ''}</span><span class="dotsa">…</span></div><div class="sub">${esc(s.name || '')}</div></div></div>`;
    const b = s.id && Store.book(s.id);
    if ((s.stage === 'making' || s.stage === 'done') && b) {
      const mk = `<i class="cmk ${esc(b.mark)}${s.stage === 'making' ? ' drawm' : ''}"></i>`;
      const cover = `<div class="bigcover${s.stage === 'making' ? ' grow' : ''}" id="bigc" style="background-color:${esc(b.color)}">${coverDeco(b)}${mk}<div class="ft"><b class="${s.stage === 'making' ? 't1' : ''}" id="bc-t" ${fitT(b.title, 22)}>${esc(b.title)}</b><span class="${s.stage === 'making' ? 't2' : ''}" id="bc-a">${esc(b.author)}</span></div></div>`;
      if (s.stage === 'making') return `<div class="scr" style="gap:20px">${head}<div class="making">${cover}<div class="sub" style="font-size:14px">Собираю обложку<span class="dotsa">…</span></div></div></div>`;
      return `<div class="scr" style="gap:18px">${head}<div class="pair">${cover}<div class="spv"><div class="s" id="bigs" style="background:${esc(b.color)}"><i class="mk ${esc(b.mark)}"></i></div><i></i><span>корешок<br>${num(b.pages)} стр.</span></div></div>
        <div class="col"><div class="sub" style="text-align:center">Нравится обложка? Её можно перебрать</div><div class="btns"><button class="btn s sm" data-act="imp-color">Другой цвет</button><button class="btn s sm" data-act="imp-mark">Другой знак</button><button class="btn s sm" data-act="imp-art">Другой узор</button></div></div>
        <div class="edit2"><input id="imp-t" value="${esc(b.title)}" aria-label="Название" placeholder="Название"><input id="imp-a" value="${esc(b.author)}" aria-label="Автор" placeholder="Автор"></div>
        <div class="btns"><button class="btn s" data-act="imp-stand">На тумбочку</button><button class="btn p" data-act="read" data-id="${esc(b.id)}">Начать читать</button></div></div>`;
    }
    if (!classics) loadClassics().then(() => { if (V.name === 'import') render(); });
    let cl = '';
    if (classics) {
      const col = COLS.find((c) => c.k === ui.col) || COLS[0], st = colStat(col.k), on = badgeOn(col.k);
      cl = `<div class="colsel" role="group" aria-label="Подборки">${COLS.map((c) => { const s2 = colStat(c.k); return `<button class="colc" data-act="col" data-k="${c.k}" aria-pressed="${c.k === col.k}">${badgeSVG(c, badgeOn(c.k), 38)}<b>${esc(c.t)}</b><small>${s2.done} из ${s2.all}</small></button>`; }).join('')}</div>
        <div class="colhead"><div><b>${esc(col.t)}</b><small>${esc(col.s)}</small></div><span>${on ? 'Значок получен' : `прочитано ${st.done} из ${st.all}`}</span></div>
        <div class="colbar" aria-hidden="true"><i style="width:${st.all ? Math.round(st.done / st.all * 100) : 0}%;background:${col.c}"></i></div>
        ${on ? '' : `<div class="sub" style="margin:-2px 0 4px">Дочитай все книги подборки — на профиле появится значок</div>`}` +
        st.list.map((c) => {
          const b = st.by.get(c.id), pages = Math.max(1, Math.round(c.chars / 1800)), done = b && (b.reads || 0) > 0;
          const em = !b ? 'Добавить' : done ? 'Прочитана' : isShelf(b) ? 'На полке' : pctOf(b) ? pctOf(b) + '%' : 'На тумбочке';
          return `<button class="cl${done ? ' done' : ''}" ${b ? `data-act="open-book" data-id="${esc(b.id)}"` : `data-act="classic" data-k="${esc(c.id)}"`}><span class="sp" aria-hidden="true" style="background:${esc(b ? b.color : COLORS[hash(c.title + c.author) % 7])}"></span><span><b>${esc(c.title)}</b><small>${esc(c.author)}${c.year ? ' · ' + c.year : ''} · ${num(pages)} стр.</small></span><em>${done ? '✓ ' : ''}${em}</em></button>`;
        }).join('');
    }
    return `<div class="scr" style="gap:22px">${head}
      ${s.err ? `<div class="err" role="alert">${esc(s.err)}</div>` : ''}
      <button class="drop" data-act="pick-file">${I.upload}<b>Выбрать файл</b><span>EPUB · FB2 · TXT · PDF — или перетащи сюда</span></button>
      <div class="cls" id="classics"><div class="lab" style="margin-bottom:6px">Бесплатная классика · подборки</div>${classics ? cl : '<div class="sub">Загружаю список…</div>'}</div>
      <p class="sub">Файлы читаются прямо здесь. Текст книги хранится ${Store.S.mode === 'cloud' ? 'в облаке Claude, вместе с твоей полкой' : 'на этом устройстве'}.</p></div>`;
  }
  function newBook(meta) {
    const h = hash(meta.title + '|' + meta.author);
    return { id: newId('b'), title: meta.title, author: meta.author || '', chars: meta.chars, pages: Math.max(1, Math.round(meta.chars / 1800)), color: COLORS[h % 7], mark: MARKS[(h >>> 4) % MARKS.length], art: (h >>> 9) % ARTS, status: 'night', added: today(), addedAt: Date.now(), started: null, finished: null, year: null, reads: 0, rating: 0, review: '', pos: { c: 0, i: 0, pct: 0 }, minutes: 0, lastDay: '', dayMin: 0, asset: null, fmt: meta.fmt || 'txt', classic: meta.classic || null, opened: Date.now() };
  }
  function makeCover(b) {
    V.imp = { stage: 'making', id: b.id }; V.name = 'import'; render();
    setTimeout(() => { if (V.name === 'import' && V.imp && V.imp.id === b.id) { V.imp.stage = 'done'; render(); } }, 2400);
  }
  async function importFile(file) {
    if (!file) return;
    if (file.size > 60 * 1024 * 1024) { V.imp = { stage: 'pick', err: 'Файл больше 60 МБ — такой книге здесь тесно' }; render(); return; }
    V.imp = { stage: 'parse', p: 0, name: file.name }; V.name = 'import'; render();
    try {
      const data = await Parse.file(file, (p) => { const el = $('#impp'); if (el) el.textContent = Math.round(p * 100) + '%'; });
      const fmt = (file.name.match(/\.(epub|fb2|txt|pdf)(\.zip)?$/i) || [, 'txt'])[1].toLowerCase();
      const b = newBook({ title: data.title, author: data.author, chars: data.chars, fmt });
      const content = { v: 1, title: data.title, author: data.author, chapters: data.chapters };
      await Store.putContent(b.id, content);
      Store.saveBook(b);
      Store.uploadContent(b.id, content);
      makeCover(b);
    } catch (e) {
      console.error(e);
      V.imp = { stage: 'pick', err: (e && e.message) || 'Не получилось прочитать файл' }; render();
    }
  }

  // ---------- дочитано ----------
  function rFinished() {
    const f = V.fin || {}, b = Store.book(f.id);
    if (!b) { V.name = 'shelf'; return rShelf(); }
    if (!f.placed) {
      const start = pday((isRe(b) && b.reStart) || b.started || b.added), n = Math.max(1, Math.round((pday(today()) - start) / 864e5) + 1);
      return `<div class="fin"><div style="flex:1 1 auto;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;text-align:center">
        <div class="bigcover sm" style="width:120px;height:176px;background-color:${esc(b.color)}">${coverDeco(b)}<i class="cmk ${esc(b.mark)}" style="top:22px"></i></div>
        <h1 style="margin-top:12px;font:italic 500 34px/40px var(--bk)">Конец</h1>
        <div class="sub" style="font-size:14px;line-height:20px">${esc(b.title)} · ${num(b.pages)} стр.<br>прочитано за ${n} ${pl(n, 'день', 'дня', 'дней')}${readMin(b) ? '<br>' + waxLine(readMin(b)) : ''}</div></div>
        <button class="btn p" style="flex:none" data-act="place">Поставить на полку</button></div>`;
    }
    const y = b.year, W = shelfW() - spW(b.pages) - 3;
    const others = shelfBooks().filter((x) => x.year === y && x.id !== b.id).sort((a, c) => String(a.finished).localeCompare(String(c.finished)));
    const row = []; let used = 0;
    for (let i = others.length - 1; i >= 0; i--) { const w = spW(others[i].pages) + 3; if (used + w > W) break; row.unshift(others[i]); used += w; }
    const all = others.length + 1, pages = others.reduce((s, x) => s + x.pages, 0) + b.pages;
    const dots = [1, 2, 3, 4, 5].map((i) => `<button data-act="rate" data-k="${i}" aria-label="${i} из 5"><i class="${i <= (b.rating || 0) ? 'on' : ''}"></i></button>`).join('');
    return `<div class="fin" style="gap:28px;padding-top:40px"><div class="shelf"><div class="shead"><b>${y}</b><span class="r1">${all} ${pl(all, 'книга', 'книги', 'книг')} · ${num(pages)} стр.</span></div>
      <div><div class="row" style="height:${Math.round(160 * spSc())}px">${row.map((x) => spineHTML(x, false).replace('data-act="pick"', 'tabindex="-1"')).join('')}<div style="position:relative;flex:none"><div class="halo" aria-hidden="true"></div><div class="land" role="img" aria-label="${esc(b.title)} на полке">${spineHTML(b, false).replace('data-act="pick"', 'tabindex="-1"')}</div></div></div><div class="board"></div></div></div>
      <div class="r1" style="text-align:center;display:flex;flex-direction:column;gap:6px"><h1 style="font:700 22px/28px var(--hd)">${f.again ? 'Снова на полке' : 'Книга на полке'}</h1><div class="sub">${f.again ? `Прочитана ${b.reads} ${pl(b.reads, 'раз', 'раза', 'раз')} · золотое издание` : `${ORDF[all] || all + '-я'} в этом году · +${cmText(cmOf(b.pages))} см к стопке`}</div></div>
      ${f.badge ? (() => { const c = COLS.find((x) => x.k === f.badge); return `<div class="newbadge r2">${badgeSVG(c, true, 72)}<div><b>Новый значок</b><span>${esc(c.t)} прочитана целиком — ${f.col.all} ${pl(f.col.all, 'книга', 'книги', 'книг')}</span></div></div>`; })() : f.col ? `<div class="sub r1" style="text-align:center;margin-top:-16px">${esc((COLS.find((x) => x.k === f.col.k) || COLS[0]).t)}: ${f.col.done} из ${f.col.all} до значка</div>` : ''}
      <div class="card2 r2"><div class="opt" style="font-size:14px"><span>Оценка</span><div class="rate" role="group" aria-label="Оценка">${dots}</div></div>
        <label class="flab">Пара слов о книге<textarea id="fin-rev" class="txa" rows="2" maxlength="300" placeholder="Появится на обратной стороне обложки">${esc(b.review || '')}</textarea></label></div>
      <button class="btn p r2" style="flex:none;margin-top:auto" data-act="fin-done">Готово</button></div>`;
  }

  // ---------- листы и уведомления ----------
  function sheet(html, label) {
    closeSheet();
    $$('#rpop,#selbar').forEach((x) => x.remove());
    const ov = document.createElement('div'); ov.className = 'ov';
    ov.innerHTML = `<div class="scrim" data-act="sheet-close"></div><div class="sheet" role="dialog" aria-label="${esc(label || '')}"><i class="grip" aria-hidden="true"></i>${html}</div>`;
    app.appendChild(ov);
    const f = ov.querySelector('.sheet button:not([disabled]), .sheet input, .sheet textarea');
    return ov.querySelector('.sheet');
  }
  function closeSheet() { const had = $('.ov'); $$('.ov').forEach((x) => x.remove()); if (had && readerOpen && SEL.a) clearSel(); if (CARD.url) { URL.revokeObjectURL(CARD.url); CARD.url = null; } if (pendingRender) render(); }
  function toast(text, rib) {
    $$('.toast').forEach((x) => x.remove());
    const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status');
    t.innerHTML = (rib ? '<i aria-hidden="true"></i>' : '') + esc(text);
    app.appendChild(t); setTimeout(() => t.remove(), 3500);
  }
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); toast('Скопировано'); return true; }
    catch (e) {
      sheet(`<h2>Скопируй текст</h2><textarea class="txa" rows="8" readonly id="cpy">${esc(text)}</textarea><button class="btn s sm" data-act="sheet-close">Готово</button>`, 'Текст');
      const ta = $('#cpy'); ta.focus(); ta.select(); return false;
    }
  }
  async function saveFile(filename, data) {
    const d = Store.S.downloads;
    if (!d) return false;
    try { const r = await d.save({ filename, data }); if (r && r.status === 'saved') toast('Файл сохранён'); return true; }
    catch (e) {
      if (e && e.code === 'declined') return true;
      if (e && e.code === 'host_unavailable') { toast('Здесь файлы не сохраняются — открой приложение в браузере'); return true; }
      return false;
    }
  }

  // ---------- карточка цитаты ----------
  const CARD = { o: null, tpl: ls.get('tpl', 'cover'), fmt: ls.get('fmt', 'story'), url: null, blob: null };
  async function drawCard() {
    const cv = document.createElement('canvas');
    await Card.draw(cv, { ...CARD.o, tpl: CARD.tpl, fmt: CARD.fmt });
    CARD.blob = await Card.blob(cv);
    const img = $('#cardimg'); if (!img) return;
    if (CARD.url) URL.revokeObjectURL(CARD.url);
    CARD.url = URL.createObjectURL(CARD.blob);
    img.src = CARD.url; img.className = CARD.fmt === 'square' ? 'sq' : '';
  }
  function cardSheet(o) {
    CARD.o = o;
    const on = (a) => a ? 'border:1px solid #F2EFE8;background:#2C3248;color:#F2EFE8' : 'border:1px solid #333A52;color:#A3A8B8';
    const sw = { cover: o.color, paper: '#F2EFE8', night: '#171A26' };
    sheet(`<h2>Карточка цитаты</h2><div class="cardprev"><img id="cardimg" alt="Карточка с цитатой «${esc(trunc(o.text, 80))}»" style="border-radius:14px;box-shadow:0 12px 28px rgba(0,0,0,.4);width:171px"></div>
      <div class="btns" role="group" aria-label="Стиль карточки">${[['cover', 'Обложка'], ['paper', 'Бумага'], ['night', 'Ночь']].map(([k, l]) => `<button class="btn sm" data-act="card-tpl" data-k="${k}" aria-pressed="${CARD.tpl === k}" style="gap:8px;${on(CARD.tpl === k)}"><span aria-hidden="true" style="width:14px;height:14px;border-radius:50%;background:${esc(sw[k])};box-shadow:inset 0 0 0 1px rgba(255,255,255,.3)"></span>${l}</button>`).join('')}</div>
      <div class="btns" style="align-items:center"><div class="pill" style="flex:none" role="group" aria-label="Формат">${[['story', '9:16'], ['square', '1:1']].map(([k, l]) => `<button data-act="card-fmt" data-k="${k}" aria-pressed="${CARD.fmt === k}" style="padding:0 14px">${l}</button>`).join('')}</div>
      ${Store.S.downloads ? '<button class="btn p sm" data-act="card-save">Сохранить картинку</button>' : '<span class="sub" style="flex:1">Зажми картинку, чтобы сохранить её</span>'}</div>
      <button class="btn s sm" data-act="card-copy">Скопировать текст цитаты</button>`, 'Карточка цитаты');
    drawCard();
  }
  const quoteText = (o) => `«${o.text}»\n— ${o.author ? o.author + ', ' : ''}«${o.title}»`;

  // ---------- профиль: экспорт ----------
  function exportMd() {
    const marks = Store.marks().filter((m) => Store.book(m.book));
    if (!marks.length) { toast('Цитат пока нет'); return; }
    const by = {};
    for (const m of marks.sort((a, b) => a.c - b.c || a.i - b.i)) (by[m.book] = by[m.book] || []).push(m);
    let md = '# Мои цитаты\n\n';
    for (const id of Object.keys(by)) {
      const b = Store.book(id);
      md += `## ${b.title}${b.author ? ' — ' + b.author : ''}\n\n`;
      for (const m of by[id]) md += `> ${m.text.replace(/\n/g, ' ')}\n` + (m.note ? `\n✎ ${m.note}\n` : '') + '\n';
    }
    saveFile('Мои цитаты.md', md).then((ok) => { if (!ok) copy(md); });
  }

  // ---------- правка книги ----------
  const EB = {};
  function editSheet(id) {
    const b = Store.book(id); if (!b) return;
    Object.assign(EB, { id, color: b.color, mark: b.mark, art: b.art, rating: b.rating || 0, armed: false });
    const shelf = isShelf(b);
    sheet(`<h2>Книга</h2><div class="edit2"><input id="eb-t" value="${esc(b.title)}" aria-label="Название" placeholder="Название"><input id="eb-a" value="${esc(b.author)}" aria-label="Автор" placeholder="Автор"></div>
      ${shelf ? `<div class="opt"><span>Оценка</span><div class="rate" role="group" aria-label="Оценка">${[1, 2, 3, 4, 5].map((i) => `<button data-act="eb-rate" data-k="${i}" aria-label="${i} из 5"><i class="${i <= EB.rating ? 'on' : ''}"></i></button>`).join('')}</div></div>
      <label class="flab">Отзыв на обороте<textarea id="eb-r" class="txa" rows="2" maxlength="300">${esc(b.review || '')}</textarea></label>` : ''}
      <div class="opt"><span>Цвет</span><div class="swatches" role="group" aria-label="Цвет">${COLORS.map((c) => `<button data-act="eb-color" data-k="${c}" aria-label="Цвет ${c}" aria-pressed="${c === EB.color}" style="background:${c}"></button>`).join('')}</div></div>
      <div class="flab">Знак на корешке<div class="mkgrid" role="group" aria-label="Знак">${MARKS.map((k) => `<button class="mkb" data-act="eb-mark" data-k="${k}" aria-label="${MARKN[k]}" aria-pressed="${k === EB.mark}" style="background:${esc(b.color)}"><i class="mk ${k}"></i></button>`).join('')}</div></div>
      <div class="opt"><span>Узор<small class="artn" id="eb-artn">${ARTN[artOf(b)]}</small></span><div style="display:flex;gap:6px;align-items:center"><button class="round sm" data-act="eb-art" data-k="-1" aria-label="Предыдущий узор">${I.prev}</button><button class="artbtn" data-act="eb-art" data-k="1" aria-label="Следующий узор" style="background:${esc(b.color)}">${artSVG(b)}</button><button class="round sm" data-act="eb-art" data-k="1" aria-label="Следующий узор">${I.fwd}</button></div></div>
      <button class="btn p sm" data-act="eb-save">Сохранить</button>
      ${shelf ? '<button class="btn s sm" data-act="eb-unshelf">Снять с полки на тумбочку</button>' : '<button class="btn s sm" data-act="eb-finish">Отметить дочитанной</button>'}
      <button class="btn s sm danger" data-act="eb-del">Удалить книгу</button>`, 'Правка книги');
  }

  function aaSheet() {
    const p = P();
    sheet(`<h2>Текст</h2><div class="grid3" role="group" aria-label="Тема">${Object.entries(TH).map(([k, t]) => `<button class="thm" data-act="th" data-k="${k}" aria-pressed="${p.theme === k}" style="background:${t.bg};color:${t.fg}"><b>Аа</b><span>${t.label}</span></button>`).join('')}</div>
      <div class="btns"><div class="pill"><button class="b" data-act="fs" data-k="-1" aria-label="Меньше">A−</button><span style="font-size:14px;font-weight:700" id="fsv">${p.size}</span><button class="b" data-act="fs" data-k="1" aria-label="Больше" style="font-size:17px">A+</button></div>
      <div class="pill" role="group" aria-label="Шрифт">${[['serif', 'var(--bk)'], ['sans', 'var(--tx)']].map(([k, f]) => `<button data-act="font" data-k="${k}" aria-pressed="${p.font === k}" style="flex:1 1 0;font-family:${f};font-size:15px;font-weight:500">Аа</button>`).join('')}</div></div>
      <div class="opt"><span>Чтение</span><div class="pill" style="flex:none" role="group" aria-label="Режим чтения">${[['page', 'Листать'], ['scroll', 'Прокрутка']].map(([k, l]) => `<button data-act="flowm" data-k="${k}" aria-pressed="${(p.flowMode === 'scroll' ? 'scroll' : 'page') === k}" style="padding:0 16px">${l}</button>`).join('')}</div></div>`, 'Настройки текста');
  }

  // ======================= ЧТЕНИЕ =======================
  const R = { b: null, data: null, c: 0, page: 0, pages: 1, step: 1, gap: 0, colW: 300, lh: 27, pp: [], ppe: [], chStart: [], chLen: [], total: 1, sess: 0, acc: 0, lastAct: 0, timer: 0, sel: null, selRect: null, ro: null, noClick: 0, busy: false, mode: 'page', lang: 'ru', drag: null, waxN: 0, lastPtr: '' };
  const reduceMo = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const EASE = 'cubic-bezier(.2,.75,.25,1)';
  const isScroll = () => R.mode === 'scroll';
  function rdShell(b) {
    return `<div class="reader" id="rd" role="region" aria-label="Чтение"><header class="rh"><button class="ico" data-act="rd-close" aria-label="На полку">${I.back}</button><button class="rt" data-act="rd-toc" aria-label="Оглавление">${esc(b.title)}</button>
      <button class="ico" id="rcandle" data-act="rd-sound" aria-label="Свеча и атмосфера">${candle(true, 16, 26, waxState().level)}</button><button class="ico aa" data-act="aa" aria-label="Настройки текста">Аа</button></header>
      <div class="vp" id="vp"><div class="sell" id="sell" aria-hidden="true"></div><div class="flow" id="flow" lang="ru"></div><div class="selh" id="selh"></div><div class="rload" id="rload">Открываю книгу…</div></div>
      <footer class="rf"><div class="rtrack"><i id="rbar" style="width:0"></i></div><div class="rnav"><button data-act="rd-prev" aria-label="Назад">${I.prev}</button><span id="rlabel" aria-live="polite"></span><button data-act="rd-next" aria-label="Дальше">${I.fwd}</button></div></footer></div>`;
  }
  function applyTheme() {
    const t = TH[P().theme] || TH.night, el = $('#rd'); if (!el) return;
    el.style.cssText = `background:${t.bg};color:${t.fg};--rm:${t.m};--pencil:${t.pencil};--rtrack:${t.track};--hl:${t.hl};--sel:${t.sel};--selc:${t.selc};--chip:${t.chip}`;
  }
  async function openReader(id) {
    const b = Store.book(id); if (!b) return;
    closeSheet();
    if (P().sound && P().sound !== 'none') Ambience.play(P().sound);
    readerOpen = true; R.b = b; R.sess = 0; R.acc = 0; R.lastAct = Date.now(); R.data = null; R.busy = false; R.drag = null;
    R.mode = P().flowMode === 'scroll' ? 'scroll' : 'page'; R.waxN = waxState().n;
    SEL.a = SEL.f = SEL.w = null; R.sel = null;
    b.opened = Date.now(); if (!b.started) b.started = today();
    Store.saveBook(b, { quiet: true });
    $$('#rd').forEach((x) => x.remove());
    app.insertAdjacentHTML('beforeend', rdShell(b));
    applyTheme();
    if (location.hash !== '#reading') { try { history.pushState(null, '', '#reading'); } catch (e) {} }
    bindReader();
    try { R.data = await Store.getContent(b); }
    catch (e) { const l = $('#rload'); if (l) l.innerHTML = `<div>${esc(e.message)}<div style="margin-top:16px"><button class="btn s sm" data-act="rd-close" style="display:inline-flex">На полку</button></div></div>`; return; }
    if (!readerOpen || R.b !== b) return;
    R.lang = R.data.lang || 'ru';
    const fl = $('#flow'); if (fl) fl.lang = R.lang;
    let acc = 0; R.chStart = []; R.chLen = [];
    for (const ch of R.data.chapters) { const n = ch.p.reduce((s, x) => s + x.length, 0); R.chStart.push(acc); R.chLen.push(n); acc += n; }
    R.total = Math.max(1, acc);
    const pos = b.pos || {};
    R.c = Math.min(Math.max(0, pos.c || 0), R.data.chapters.length - 1);
    await fontsReady();
    setupFlow();
    await renderChapter(R.c, { para: pos.i || 0 });
    const l = $('#rload'); if (l) l.remove();
    clearInterval(R.timer);
    R.timer = setInterval(tick, 10000);
  }
  function tick() {
    if (!readerOpen || document.visibilityState !== 'visible' || Date.now() - R.lastAct > 180000) return;
    R.acc += 10; R.sess += 10;
    if (R.acc >= 60) {
      R.acc -= 60; Store.addMinutes(R.b.id, 1);
      // свеча в шапке тает вместе с чтением
      const w = waxState(), el = $('#rcandle');
      if (el) el.innerHTML = candle(true, 16, 26, w.level);
      if (w.n > R.waxN) { R.waxN = w.n; toast(`Свеча догорела — зажигаю новую. Сгорело свечей: ${w.n}`); }
    }
  }
  function closeReader(toShelf = true) {
    if (!readerOpen) return;
    if (R.acc >= 30 && R.b) Store.addMinutes(R.b.id, 1);
    clearInterval(R.timer); Ambience.stop();
    if (R.ro) { R.ro.disconnect(); R.ro = null; }
    readerOpen = false; R.acc = 0; SEL.a = SEL.f = SEL.w = null; R.sel = null;
    $$('#rd').forEach((x) => x.remove()); closeSheet();
    Store.flush();
    if (location.hash === '#reading') { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {} }
    if (toShelf) go('shelf');
  }
  let fontsP = null;
  function fontsReady() {
    fontsP = fontsP || Promise.race([Promise.all(['400 17px Lora', '500 17px Lora', '400 17px Manrope', '800 11px Manrope'].map((f) => document.fonts.load(f, 'Ая'))).catch(() => {}), new Promise((r) => setTimeout(r, 1800))]);
    return fontsP;
  }
  function setupFlow() {
    const vp = $('#vp'), flow = $('#flow'); if (!vp || !flow) return;
    const p = P(), r = vp.getBoundingClientRect();
    const pad = r.width < 420 ? 28 : r.width < 520 ? 34 : r.width < 700 ? 44 : 64;
    const lh = Math.round(p.size * 1.62);
    R.lh = lh;
    vp.classList.toggle('scroll', isScroll());
    if (isScroll()) {
      // прокрутка: одна колонка, глава целиком
      R.spread = false; vp.classList.remove('spread');
      R.colW = Math.floor(Math.min(r.width - pad * 2, 660)); R.gap = 0; R.step = r.width;
      flow.className = 'flow nomo' + (p.font === 'sans' ? ' sans' : '');
      flow.style.cssText = `width:${R.colW}px;font-size:${p.size}px;line-height:${lh}px`;
      return;
    }
    R.spread = r.width >= 900 && r.width > r.height * 1.15;
    let colW;
    if (R.spread) { const g = Math.max(88, Math.round(r.width / 2 - 560)); colW = Math.floor(r.width / 2 - g); R.gap = r.width / 2 - colW; }
    else { colW = Math.floor(Math.min(r.width - pad * 2, 660)); R.gap = r.width - colW; }
    R.colW = colW; R.step = r.width;
    vp.classList.toggle('spread', R.spread);
    const H = Math.max(lh * 3, Math.floor(r.height - 30 - 14));
    flow.className = 'flow nomo' + (p.font === 'sans' ? ' sans' : '');
    flow.style.cssText = `left:${(R.gap / 2).toFixed(2)}px;width:${R.spread ? 2 * colW + R.gap : colW}px;height:${H}px;column-width:${colW}px;column-gap:${R.gap.toFixed(2)}px;column-count:auto;font-size:${p.size}px;line-height:${lh}px`;
  }
  function measure() {
    const flow = $('#flow'); if (!flow) return;
    R.pp = []; R.ppe = [];
    if (isScroll()) { R.pages = 1; return; }
    const fl = flow.getBoundingClientRect().left;
    R.pages = Math.max(1, Math.ceil((flow.scrollWidth + R.gap) / R.step - 0.05));
    for (const el of flow.querySelectorAll('[data-i]')) {
      const rs = el.getClientRects();
      if (!rs.length) { R.pp.push(R.pp.length ? R.pp[R.pp.length - 1] : 0); R.ppe.push(R.pp[R.pp.length - 1]); continue; }
      R.pp.push(Math.max(0, Math.floor((rs[0].left - fl + 2) / R.step)));
      R.ppe.push(Math.max(0, Math.floor((rs[rs.length - 1].left - fl + 2) / R.step)));
    }
    R.pages = Math.max(R.pages, (R.ppe[R.ppe.length - 1] || 0) + 1);
  }
  function topPara(page) {
    for (let i = 0; i < R.ppe.length; i++) if (R.ppe[i] >= page) return i;
    return Math.max(0, R.ppe.length - 1);
  }
  function scrollPara() {
    const vp = $('#vp'), flow = $('#flow'); if (!vp || !flow) return 0;
    const top = vp.scrollTop - flow.offsetTop + 8;
    for (const el of flow.querySelectorAll('[data-i]')) if (el.offsetTop + el.offsetHeight > top) return +el.dataset.i;
    return 0;
  }
  const curPara = () => isScroll() ? scrollPara() : topPara(R.page);
  function scrollToPara(i) {
    const vp = $('#vp'), flow = $('#flow'); if (!vp || !flow) return;
    const el = flow.querySelector(`[data-i="${i}"]`);
    vp.scrollTop = el && i > 0 ? el.offsetTop + flow.offsetTop - 18 : 0;
  }
  function chapterHTML(c) {
    const ch = R.data.chapters[c];
    const marks = Store.marksOf(R.b.id).filter((m) => m.c === c);
    const used = new Set();
    let h = ch.t ? `<div class="chl">${esc(ch.t)}</div>` : '';
    ch.p.forEach((raw, i) => {
      const code = raw.charCodeAt(0), kind = code >= 1 && code <= 3 ? code : 0;
      const text = kind ? raw.slice(1) : raw;
      const inner = paraInner(text, i, marks, used);
      h += kind === 1 ? `<h3 data-i="${i}">${inner}</h3>` : text === '* * *' ? `<p data-i="${i}" class="sep">${inner}</p>` : `<p data-i="${i}"${kind === 2 || text.includes('\n') ? ' class="v"' : kind === 3 ? ' class="e"' : ''}>${inner}</p>`;
    });
    return h;
  }
  // в режиме прокрутки внизу главы — переход дальше
  function chnavHTML(c) {
    const n = R.data.chapters.length, nx = R.data.chapters[c + 1];
    return `<div class="chnav">${c < n - 1 ? `<button class="btn p sm" data-act="rd-ch" data-k="1">Дальше${nx && nx.t ? ': ' + esc(trunc(nx.t, 34)) : ''}</button>` : '<button class="btn p sm" data-act="rd-finish">Книга дочитана</button>'}${c > 0 ? '<button class="btn s sm" data-act="rd-ch" data-k="-1">Предыдущая глава</button>' : ''}</div>`;
  }
  function paraInner(text, i, marks, used) {
    const rs = [];
    for (const m of marks) {
      const i1 = m.i, i2 = m.i2 ?? m.i;
      if (i < i1 || i > i2) continue;
      const s = i === i1 ? m.off : 0, e = i === i2 ? (m.off2 ?? m.off + (m.len || 0)) : text.length;
      if (e > s) rs.push({ s: Math.max(0, s), e: Math.min(text.length, e), cls: m.kind === 'n' ? 'hn' : 'hq', id: m.id, end: m.kind === 'n' && i === i2 });
    }
    const ds = [];
    if (R.lang === 'ru') for (const d of Dict.find(text)) { if (used.has(d.k) || rs.some((r) => d.s < r.e && d.e > r.s)) continue; used.add(d.k); ds.push(d); }
    if (!rs.length && !ds.length) return esc(text);
    const pts = new Set([0, text.length]);
    for (const r of rs) { pts.add(r.s); pts.add(r.e); }
    for (const d of ds) { pts.add(d.s); pts.add(d.e); }
    const Pt = [...pts].sort((a, b) => a - b);
    let out = '';
    for (let k = 0; k < Pt.length - 1; k++) {
      const a = Pt[k], b = Pt[k + 1];
      let seg = esc(text.slice(a, b));
      const d = ds.find((x) => x.s <= a && x.e >= b);
      if (d) seg = `<span class="ow" data-w="${d.k}">${seg}</span>`;
      for (const r of rs) if (r.s <= a && r.e >= b) seg = `<span class="${r.cls}" data-m="${esc(r.id)}">${seg}</span>`;
      out += seg;
      for (const r of rs) if (r.end && r.e === b) out += `<i class="pn" data-m="${esc(r.id)}"></i>`;
    }
    return out;
  }
  async function renderChapter(c, o = {}) {
    const flow = $('#flow'), vp = $('#vp'); if (!flow || !R.data) return;
    R.c = c; clearSel(); hidePops();
    flow.innerHTML = chapterHTML(c) + (isScroll() ? chnavHTML(c) : '');
    measure();
    if (isScroll()) {
      if (o.last) vp.scrollTop = vp.scrollHeight; else scrollToPara(o.para || 0);
      progress();
    } else {
      let p = 0;
      if (o.last) p = R.pages - 1;
      else if (o.para != null) p = R.pp[Math.min(o.para, R.pp.length - 1)] || 0;
      else if (o.page != null) p = o.page;
      goPage(p, false);
    }
    if (flow.animate && !reduceMo()) {
      if (o.enter && !isScroll()) {
        // новая глава въезжает с той стороны, куда листали
        const base = -R.page * R.step;
        flow.animate([{ transform: `translateX(${(base + o.enter * R.step * 0.28).toFixed(1)}px)`, opacity: 0 }, { transform: `translateX(${base.toFixed(1)}px)`, opacity: 1 }], { duration: 420, easing: EASE });
      } else flow.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 280 });
    }
  }
  function rerenderSame() {
    if (!readerOpen || !R.data) return;
    const flow = $('#flow'), vp = $('#vp');
    clearSel();
    if (isScroll()) { const st = vp.scrollTop; flow.innerHTML = chapterHTML(R.c) + chnavHTML(R.c); vp.scrollTop = st; return; }
    const p = R.page;
    flow.innerHTML = chapterHTML(R.c); measure(); goPage(Math.min(p, R.pages - 1), false);
  }
  function relayoutKeep() {
    if (!readerOpen || !R.data) return;
    const i = curPara();
    clearSel();
    setupFlow(); measure();
    if (isScroll()) { scrollToPara(i); progress(); } else goPage(R.pp[i] || 0, false);
  }
  function setMode(m) {
    if (!readerOpen || !R.data || R.mode === m) { R.mode = m; return; }
    const i = curPara();
    R.mode = m; setupFlow();
    renderChapter(R.c, { para: i });
  }
  let saveT = 0;
  function progress() {
    if (!R.data) return;
    const nch = R.data.chapters.length, vp = $('#vp');
    let frac, atEnd;
    if (isScroll()) {
      const max = vp.scrollHeight - vp.clientHeight;
      atEnd = max <= 4 || vp.scrollTop >= max - 4;
      frac = max <= 4 ? 1 : Math.min(1, (vp.scrollTop + vp.clientHeight) / vp.scrollHeight);
    } else { frac = (R.page + 1) / R.pages; atEnd = R.page === R.pages - 1; }
    const last = R.c === nch - 1 && atEnd;
    const pct = last ? 1 : (R.chStart[R.c] + R.chLen[R.c] * frac) / R.total;
    const N = R.b.pages;
    const left = atEnd ? (R.c === nch - 1 ? 'последняя страница' : 'конец главы')
      : (() => { const m = Math.round(R.chLen[R.c] * (1 - frac) / 1100); return 'до конца главы ' + (m < 1 ? 'меньше минуты' : m + ' мин'); })();
    const lab = $('#rlabel'); if (lab) lab.textContent = `стр. ${Math.max(1, Math.min(N, Math.round(pct * N)))} из ${num(N)} · ${left}`;
    const bar = $('#rbar'); if (bar) bar.style.width = (pct * 100).toFixed(1) + '%';
    clearTimeout(saveT);
    saveT = setTimeout(() => {
      if (!readerOpen) return;
      const b = Store.book(R.b.id); if (!b) return;
      R.b = b;
      b.pos = { c: R.c, i: curPara(), pct: Math.round(pct * 10000) / 10000 };
      Store.saveBook(b, { soft: true, quiet: true });
    }, 600);
  }
  function goPage(p, anim = true, dur) {
    const flow = $('#flow'); if (!flow || isScroll()) return;
    R.page = Math.max(0, Math.min(R.pages - 1, p));
    const still = !anim || reduceMo();
    flow.classList.toggle('nomo', still);
    flow.style.transitionDuration = !still && dur ? dur + 'ms' : '';
    flow.style.transform = `translateX(${(-R.page * R.step).toFixed(2)}px)`;
    hidePops(); clearSel();
    progress();
  }
  // смена главы при листании: страница уезжает, новая глава въезжает следом
  async function turnChapter(dir) {
    if (R.busy) return; R.busy = true;
    const flow = $('#flow');
    try {
      clearSel(); hidePops();
      if (!reduceMo()) {
        flow.classList.remove('nomo');
        flow.style.transitionDuration = '230ms';
        flow.style.transform = `translateX(${(-R.page * R.step - dir * R.step * 0.42).toFixed(2)}px)`;
        flow.style.opacity = '0';
        await new Promise((r) => setTimeout(r, 220));
      }
      await renderChapter(R.c + dir, dir > 0 ? { page: 0, enter: 1 } : { last: true, enter: -1 });
    } finally { if (flow) flow.style.opacity = ''; R.busy = false; }
  }
  function next(dur) {
    R.lastAct = Date.now();
    if (R.busy || !R.data) return;
    const n = R.data.chapters.length;
    if (isScroll()) {
      const vp = $('#vp');
      if (vp.scrollTop + vp.clientHeight < vp.scrollHeight - 4) { vp.scrollBy({ top: vp.clientHeight - R.lh * 2, behavior: reduceMo() ? 'auto' : 'smooth' }); return; }
      if (R.c < n - 1) renderChapter(R.c + 1, { page: 0 }); else finishBook();
      return;
    }
    if (R.page < R.pages - 1) goPage(R.page + 1, true, dur);
    else if (R.c < n - 1) turnChapter(1);
    else finishBook();
  }
  function prev(dur) {
    R.lastAct = Date.now();
    if (R.busy || !R.data) return;
    if (isScroll()) {
      const vp = $('#vp');
      if (vp.scrollTop > 4) { vp.scrollBy({ top: -(vp.clientHeight - R.lh * 2), behavior: reduceMo() ? 'auto' : 'smooth' }); return; }
      if (R.c > 0) renderChapter(R.c - 1, { last: true });
      return;
    }
    if (R.page > 0) goPage(R.page - 1, true, dur);
    else if (R.c > 0) turnChapter(-1);
    else goPage(0, true, 260);
  }
  // страница идёт за пальцем
  function dragStart() {
    const flow = $('#flow'); if (!flow) return;
    flow.classList.add('nomo'); flow.style.transitionDuration = '';
    hidePops(); clearSel();
    R.drag = { base: -R.page * R.step, d: 0 };
  }
  function dragMove(dx) {
    if (!R.drag) return;
    let d = dx;
    if (dx < 0 && R.page >= R.pages - 1) d = dx * (R.c === R.data.chapters.length - 1 ? 0.22 : 0.5);
    if (dx > 0 && R.page <= 0) d = dx * (R.c === 0 ? 0.22 : 0.5);
    R.drag.d = d;
    $('#flow').style.transform = `translateX(${(R.drag.base + d).toFixed(1)}px)`;
  }
  function dragEnd(dx, v) {
    const dr = R.drag; R.drag = null; if (!dr || !R.data) return;
    const fwd = dx < 0, goOn = Math.abs(dx) > R.step * 0.16 || (Math.abs(dx) > 24 && Math.abs(v) > 0.35 && (v < 0) === fwd);
    if (!goOn) { goPage(R.page, true, 300); return; }
    const rest = Math.max(0, R.step - Math.abs(dr.d));
    const dur = Math.round(Math.max(170, Math.min(420, rest / Math.max(Math.abs(v), 1.2))));
    fwd ? next(dur) : prev(dur);
  }
  function finishBook() {
    const id = R.b.id, b = Store.book(id) || R.b;
    if (isShelf(b) && !isRe(b)) { closeReader(false); go('book', { id }); return; }
    b.pos = { c: R.c, i: curPara(), pct: 1 };
    Store.saveBook(b, { quiet: true });
    closeReader(false);
    go('finished', { fin: { id, placed: false } });
  }
  // попапы в тексте
  function hidePops() { $$('#rpop,#selbar').forEach((x) => x.remove()); }
  function placeAt(el, rect, h) {
    const rd = $('#rd').getBoundingClientRect();
    let top = rect.bottom - rd.top + 10;
    if (top + h > rd.height - 70) top = Math.max(60, rect.top - rd.top - h - 10);
    el.style.top = top + 'px';
  }
  function popAt(target, html) {
    hidePops();
    const t = TH[P().theme] || TH.night;
    const el = document.createElement('div'); el.id = 'rpop'; el.className = 'rpop'; el.setAttribute('role', 'note');
    el.style.background = t.chip; el.style.color = t.fg;
    el.innerHTML = html;
    $('#rd').appendChild(el);
    placeAt(el, target.getBoundingClientRect(), el.offsetHeight || 90);
  }
  function popDict(w) {
    const k = +w.dataset.w;
    popAt(w, `<b>${esc(Dict.word(k))}</b> — ${esc(Dict.def(k))}. <span style="opacity:.65">Словарь старых слов</span>`);
  }
  function popMark(id, target) {
    const m = Store.S.marks.get(id); if (!m) return;
    const d = new Date(m.at || Date.now()), date = d.getDate() + ' ' + MONS[d.getMonth()];
    if (m.kind === 'n') popAt(target, `<div class="hw" style="color:var(--pencil)">${esc(m.note)}</div><div style="font:500 16px/20px var(--hand);opacity:.8;color:var(--pencil)">— моя заметка, ${date}</div><div class="acts"><button data-act="mk-edit" data-id="${esc(m.id)}">Изменить</button><button data-act="mk-del" data-id="${esc(m.id)}">Стереть</button></div>`);
    else popAt(target, `<span style="opacity:.7">Цитата сохранена ${date}</span><div class="acts"><button data-act="mk-card" data-id="${esc(m.id)}">Карточка</button><button data-act="mk-copy" data-id="${esc(m.id)}">Скопировать</button><button data-act="mk-del" data-id="${esc(m.id)}">Удалить</button></div>`);
  }

  // ---------- своё выделение текста (вместо системного) ----------
  // позиция в тексте — номер абзаца и смещение в нём; подсветка рисуется отдельным слоем
  const SEL = { a: null, f: null, w: null, drag: null, dx: 0, dy: 0 };
  const cmpPos = (p, q) => p.i - q.i || p.off - q.off;
  const selOrd = () => cmpPos(SEL.a, SEL.f) <= 0 ? [SEL.a, SEL.f] : [SEL.f, SEL.a];
  const paraOf = (i) => $(`#flow [data-i="${i}"]`);
  function tnodes(el) { const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); const out = []; let n; while ((n = w.nextNode())) out.push(n); return out; }
  function locate(el, off, forChar) {
    let acc = 0; const ns = tnodes(el);
    for (const n of ns) { const L = n.data.length; if (forChar ? off < acc + L : off <= acc + L) return [n, off - acc]; acc += L; }
    const n = ns[ns.length - 1]; return n ? [n, n.data.length] : [el, 0];
  }
  function charBox(el, k, len) {
    for (const kk of [k, k - 1, k + 1, k - 2, k + 2]) {
      if (kk < 0 || kk >= len) continue;
      const [n, o] = locate(el, kk, true);
      if (n.nodeType !== 3) continue;
      const r = document.createRange(); r.setStart(n, o); r.setEnd(n, Math.min(n.data.length, o + 1));
      const rs = r.getClientRects();
      if (rs.length) { const b = rs[rs.length - 1]; if (b.width || b.height) return b; }
    }
    return null;
  }
  // место в тексте под точкой экрана: ищем абзац, затем символ — двоичным поиском
  function caretAt(x, y) {
    const flow = $('#flow'), vp = $('#vp'); if (!flow || !vp) return null;
    let el = null;
    const hit = document.elementFromPoint(x, y);
    if (hit && flow.contains(hit)) el = hit.closest('[data-i]');
    if (!el) {
      const vr = vp.getBoundingClientRect(); let best = Infinity;
      for (const p of flow.querySelectorAll('[data-i]')) for (const r of p.getClientRects()) {
        if (r.right < vr.left || r.left > vr.right || r.bottom < vr.top - 40 || r.top > vr.bottom + 40) continue;
        const dx = x < r.left ? r.left - x : x > r.right ? x - r.right : 0, dy = y < r.top ? r.top - y : y > r.bottom ? y - r.bottom : 0;
        const d = dx * 3 + dy; if (d < best) { best = d; el = p; }
      }
    }
    if (!el) return null;
    const len = el.textContent.length, fl = flow.getBoundingClientRect().left, pitch = R.colW + R.gap;
    const col = (xx) => isScroll() ? 0 : Math.floor((xx - fl + R.gap / 2) / pitch);
    const pc = col(x);
    const before = (k) => {
      const b = charBox(el, k, len); if (!b) return true;
      const cc = col((b.left + b.right) / 2);
      if (cc !== pc) return cc < pc;
      if (b.bottom <= y) return true;
      if (b.top > y) return false;
      return (b.left + b.right) / 2 < x;
    };
    let lo = 0, hi = len;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (before(mid)) lo = mid + 1; else hi = mid; }
    return { i: +el.dataset.i, off: lo };
  }
  const WCH = /[\p{L}\p{N}\p{M}'’ʼ­-]/u;
  function wordAt(pos) {
    const el = paraOf(pos.i); if (!el) return null;
    const t = el.textContent; let s = Math.min(pos.off, Math.max(0, t.length - 1));
    if (!WCH.test(t[s] || '') && WCH.test(t[s - 1] || '')) s--;
    if (!WCH.test(t[s] || '')) return { s: { i: pos.i, off: s }, e: { i: pos.i, off: Math.min(t.length, s + 1) } };
    let e = s;
    while (s > 0 && WCH.test(t[s - 1])) s--;
    while (e < t.length && WCH.test(t[e])) e++;
    while (e > s + 1 && /[-'’]/.test(t[e - 1])) e--;
    while (s < e - 1 && /[-'’]/.test(t[s])) s++;
    return { s: { i: pos.i, off: s }, e: { i: pos.i, off: e } };
  }
  function rangeOf(s, e) {
    const a = paraOf(s.i), b = paraOf(e.i); if (!a || !b) return null;
    const r = document.createRange(); const [n1, o1] = locate(a, s.off, false); const [n2, o2] = locate(b, e.off, false);
    try { r.setStart(n1, o1); r.setEnd(n2, o2); } catch (err) { return null; }
    return r;
  }
  function selRects(s, e) {
    const out = [];
    for (let i = s.i; i <= e.i; i++) {
      const el = paraOf(i); if (!el) continue;
      const len = el.textContent.length, a = i === s.i ? s.off : 0, b = i === e.i ? e.off : len;
      if (b <= a) continue;
      let acc = 0;
      for (const n of tnodes(el)) {
        const L = n.data.length, x1 = Math.max(a, acc), x2 = Math.min(b, acc + L);
        if (x2 > x1) {
          const r = document.createRange(); r.setStart(n, x1 - acc); r.setEnd(n, x2 - acc);
          for (const q of r.getClientRects()) {
            if (q.width < 0.5) continue;
            const p = out[out.length - 1];
            if (p && Math.abs(p.t - q.top) < 3 && Math.abs(p.b - q.bottom) < 3 && q.left <= p.r + 3 && q.right >= p.l - 3) { p.l = Math.min(p.l, q.left); p.r = Math.max(p.r, q.right); }
            else out.push({ l: q.left, t: q.top, r: q.right, b: q.bottom });
          }
        }
        acc += L;
      }
    }
    return out;
  }
  function drawSel() {
    const L = $('#sell'), H = $('#selh'), vp = $('#vp'); if (!L || !H || !vp) return;
    if (!SEL.a) { L.innerHTML = ''; H.innerHTML = ''; R.selRect = null; return; }
    const [s, e] = selOrd(), vr = vp.getBoundingClientRect(), ox = vp.scrollLeft - vr.left, oy = vp.scrollTop - vr.top;
    const rs = selRects(s, e);
    const box = (q) => `left:${(q.l + ox - 1).toFixed(1)}px;top:${(q.t + oy - 1).toFixed(1)}px;width:${(q.r - q.l + 2).toFixed(1)}px;height:${(q.b - q.t + 2).toFixed(1)}px`;
    L.innerHTML = rs.map((q) => `<i style="${box(q)}"></i>`).join('');
    if (!rs.length) { H.innerHTML = ''; R.selRect = null; return; }
    const f = rs[0], l = rs[rs.length - 1];
    // ручки не пересоздаются: палец, который их тянет, должен оставаться на том же элементе
    if (H.children.length !== 2) H.innerHTML = '<b class="shd s"></b><b class="shd e"></b>';
    const [hs, he] = H.children;
    hs.style.cssText = `left:${(f.l + ox - 1).toFixed(1)}px;top:${(f.t + oy - 1).toFixed(1)}px;height:${(f.b - f.t + 2).toFixed(1)}px`;
    he.style.cssText = `left:${(l.r + ox + 1).toFixed(1)}px;top:${(l.t + oy - 1).toFixed(1)}px;height:${(l.b - l.t + 2).toFixed(1)}px`;
    R.selRect = { left: Math.min(...rs.map((q) => q.l)), right: Math.max(...rs.map((q) => q.r)), top: Math.min(...rs.map((q) => q.t)), bottom: Math.max(...rs.map((q) => q.b)) };
  }
  function clearSel() {
    SEL.a = SEL.f = SEL.w = null; SEL.drag = null; R.sel = null; R.selRect = null;
    const L = $('#sell'), H = $('#selh'); if (L) L.innerHTML = ''; if (H) H.innerHTML = '';
    $$('#selbar').forEach((x) => x.remove());
  }
  function selModel() {
    if (!SEL.a) return null;
    let [s, e] = selOrd(); s = { ...s }; e = { ...e };
    const textOf = (k) => (paraOf(k) || {}).textContent || '';
    while (e.off === 0 && e.i > s.i) { e.i--; e.off = textOf(e.i).length; }
    const tA = textOf(s.i), tB = textOf(e.i);
    while (s.off < tA.length && /\s/.test(tA[s.off])) s.off++;
    while (e.off > 0 && /\s/.test(tB[e.off - 1])) e.off--;
    if (s.i === e.i && e.off <= s.off) return null;
    const r = rangeOf(s, e); if (!r) return null;
    const text = r.toString().replace(/­/g, '').replace(/\s+/g, ' ').trim();
    if (!text) return null;
    return { c: R.c, i: s.i, off: s.off, i2: e.i, off2: e.off, text };
  }
  function selStart(x, y, word) {
    const p = caretAt(x, y); if (!p) return false;
    hidePops();
    if (word) { const w = wordAt(p); if (!w) return false; SEL.w = w; SEL.a = w.s; SEL.f = w.e; }
    else { SEL.w = null; SEL.a = p; SEL.f = p; }
    drawSel(); return true;
  }
  function selExtend(x, y, snap) {
    const p = caretAt(x, y); if (!p || !SEL.a) return;
    if (SEL.w) {
      // слово, с которого начали, остаётся выделенным; дальше — по словам
      const w = snap ? wordAt(p) : null;
      if (cmpPos(p, SEL.w.s) < 0) { SEL.a = SEL.w.e; SEL.f = w ? w.s : p; }
      else { SEL.a = SEL.w.s; const q = w ? w.e : p; SEL.f = cmpPos(q, SEL.w.e) > 0 ? q : SEL.w.e; }
    } else SEL.f = p;
    drawSel();
  }
  function handleMove(x, y) {
    const p = caretAt(x, y); if (!p || !SEL.a) return;
    const [s, e] = selOrd();
    if (SEL.drag === 's') { if (cmpPos(p, e) >= 0) return; SEL.a = e; SEL.f = p; }
    else { if (cmpPos(p, s) <= 0) return; SEL.a = s; SEL.f = p; }
    SEL.w = null; drawSel();
  }
  function grabHandle(hd, x, y) {
    SEL.drag = hd.classList.contains('s') ? 's' : 'e';
    const hr = hd.getBoundingClientRect();
    SEL.dx = (SEL.drag === 's' ? hr.left + 2 : hr.right - 3) - x; SEL.dy = hr.top + hr.height / 2 - y;
    $$('#selbar').forEach((z) => z.remove());
  }
  function autoScroll(y) {
    if (!isScroll()) return;
    const vp = $('#vp'), vr = vp.getBoundingClientRect();
    if (y > vr.bottom - 44) vp.scrollTop += 12; else if (y < vr.top + 44) vp.scrollTop -= 12;
  }
  function placeSelBar(el) {
    const rd = $('#rd'), q = R.selRect; if (!rd || !q) return;
    const rr = rd.getBoundingClientRect(), w = el.offsetWidth || 300;
    el.style.left = Math.max(12, Math.min(rr.width - w - 12, (q.left + q.right) / 2 - w / 2 - rr.left)) + 'px';
    placeAt(el, q, 46);
  }
  function showSelBar() {
    if (!readerOpen || $('.ov')) return;
    $$('#selbar').forEach((x) => x.remove());
    const info = selModel(); drawSel();
    if (!info || !R.selRect) { clearSel(); return; }
    R.sel = info; R.lastAct = Date.now();
    $$('#rpop').forEach((x) => x.remove());
    const el = document.createElement('div'); el.id = 'selbar'; el.className = 'selbar'; el.setAttribute('role', 'toolbar'); el.setAttribute('aria-label', 'Действия с выделенным текстом');
    el.innerHTML = '<button data-act="sel-save">Сохранить</button><button class="d" data-act="sel-share">Поделиться</button><button data-act="sel-note">Заметка</button><button data-act="sel-copy" aria-label="Скопировать">Копия</button>';
    $('#rd').appendChild(el);
    placeSelBar(el);
  }
  // мышь и трекпад: выделение протяжкой и двойным щелчком (одни обработчики на всё время)
  let M = null;
  window.addEventListener('pointermove', (e) => {
    if (!M || e.pointerType !== 'mouse' || !readerOpen) return;
    if (M.mode === 'handle') { handleMove(e.clientX + SEL.dx, e.clientY + SEL.dy); autoScroll(e.clientY); return; }
    if (!(e.buttons & 1)) { M = null; return; }
    if (M.mode === 'sel') { selExtend(e.clientX, e.clientY, false); autoScroll(e.clientY); return; }
    if (Math.hypot(e.clientX - M.x, e.clientY - M.y) > 6) { if (selStart(M.x, M.y, false)) { M.mode = 'sel'; R.noClick = Date.now() + 1e4; selExtend(e.clientX, e.clientY, false); } else M = null; }
  });
  window.addEventListener('pointerup', (e) => {
    if (!M || e.pointerType !== 'mouse') return;
    const m = M; M = null;
    if (m.mode === 'handle' || m.mode === 'sel') { SEL.drag = null; R.noClick = Date.now(); showSelBar(); }
  });

  function bindReader() {
    const vp = $('#vp');
    R.ro = new ResizeObserver(() => { clearTimeout(R.rot); R.rot = setTimeout(relayoutKeep, 160); });
    R.ro.observe(vp);
    vp.addEventListener('click', (e) => {
      if (Date.now() - R.noClick < 450 || !R.data) return;
      if (e.target.closest('[data-act],.shd')) return;
      if (SEL.a) { clearSel(); return; }
      const w = e.target.closest('.ow'); if (w) { popDict(w); return; }
      const m = e.target.closest('[data-m]'); if (m) { popMark(m.dataset.m, m); return; }
      if ($('#rpop')) { hidePops(); return; }
      if (isScroll()) return;
      const r = vp.getBoundingClientRect(), x = e.clientX - r.left;
      if (x < r.width * 0.3) prev(); else if (x > r.width * 0.7) next();
    });
    // касания: долгое нажатие выделяет слово, Apple Pencil выделяет сразу, горизонтальный жест листает
    let T = null;
    vp.addEventListener('touchstart', (e) => {
      if (e.touches.length > 1) { if (T) { clearTimeout(T.lp); if (T.mode === 'page') dragEnd(0, 0); } T = null; return; }
      if (!R.data || R.busy) { T = null; return; }
      const t = e.touches[0], hd = e.target.closest('.shd');
      if (hd && SEL.a) { grabHandle(hd, t.clientX, t.clientY); T = { mode: 'handle' }; R.noClick = Date.now() + 1e4; return; }
      T = { x: t.clientX, y: t.clientY, px: t.clientX, pt: Date.now(), v: 0, mode: null, pen: t.touchType === 'stylus' };
      const T0 = T;
      if (!T.pen) T.lp = setTimeout(() => {
        if (T !== T0 || T.mode) return;
        if (selStart(T.x, T.y, true)) { T.mode = 'sel'; R.noClick = Date.now() + 1e4; if (navigator.vibrate) try { navigator.vibrate(8); } catch (err) {} }
      }, 430);
    }, { passive: true });
    vp.addEventListener('touchmove', (e) => {
      if (!T) return;
      const t = e.touches[0];
      if (T.mode === 'handle') { e.preventDefault(); handleMove(t.clientX + SEL.dx, t.clientY + SEL.dy); autoScroll(t.clientY); return; }
      const dx = t.clientX - T.x, dy = t.clientY - T.y, now = Date.now();
      if (now > T.pt) { T.v = 0.6 * ((t.clientX - T.px) / (now - T.pt)) + 0.4 * T.v; T.px = t.clientX; T.pt = now; }
      if (T.mode === 'sel') { e.preventDefault(); selExtend(t.clientX, t.clientY, !T.pen); autoScroll(t.clientY); return; }
      if (T.mode === 'page') { e.preventDefault(); dragMove(dx); return; }
      if (T.mode === 'scroll') return;
      if (Math.hypot(dx, dy) > 9) {
        clearTimeout(T.lp);
        if (T.pen) { if (selStart(T.x, T.y, false)) { T.mode = 'sel'; R.noClick = now + 1e4; e.preventDefault(); selExtend(t.clientX, t.clientY, false); } else T.mode = 'scroll'; return; }
        if (!isScroll() && Math.abs(dx) > Math.abs(dy) * 1.1) { T.mode = 'page'; R.noClick = now + 1e4; e.preventDefault(); dragStart(); dragMove(dx); }
        else T.mode = 'scroll';
      }
    }, { passive: false });
    const tend = (e) => {
      const s0 = T; T = null; if (!s0) return;
      clearTimeout(s0.lp);
      if (s0.mode === 'handle' || s0.mode === 'sel') { SEL.drag = null; R.noClick = Date.now(); showSelBar(); return; }
      if (s0.mode === 'page') { R.noClick = Date.now(); const t = e.changedTouches && e.changedTouches[0]; dragEnd(e.type === 'touchcancel' || !t ? 0 : t.clientX - s0.x, s0.v); }
    };
    vp.addEventListener('touchend', tend);
    vp.addEventListener('touchcancel', tend);
    vp.addEventListener('pointerdown', (e) => {
      R.lastPtr = e.pointerType;
      if (e.pointerType !== 'mouse' || e.button !== 0 || !R.data) return;
      const hd = e.target.closest('.shd');
      if (hd && SEL.a) { grabHandle(hd, e.clientX, e.clientY); M = { mode: 'handle' }; e.preventDefault(); return; }
      if (e.target.closest('[data-act]')) return;
      M = { x: e.clientX, y: e.clientY, mode: null };
    });
    vp.addEventListener('dblclick', (e) => { if (R.lastPtr !== 'mouse' || !R.data) return; if (selStart(e.clientX, e.clientY, true)) { R.noClick = Date.now(); showSelBar(); } });
    vp.addEventListener('contextmenu', (e) => { if (T || SEL.a || R.lastPtr !== 'mouse') e.preventDefault(); });
    let wl = 0;
    vp.addEventListener('wheel', (e) => {
      if (isScroll()) return;
      const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (Math.abs(d) < 25 || Date.now() - wl < 550 || !R.data) return;
      wl = Date.now(); d > 0 ? next() : prev();
    }, { passive: true });
    let sf = 0;
    vp.addEventListener('scroll', () => {
      if (!isScroll() || sf) return;
      sf = requestAnimationFrame(() => {
        sf = 0; if (!R.data) return;
        R.lastAct = Date.now(); $$('#rpop').forEach((x) => x.remove());
        progress();
        if (SEL.a) { drawSel(); const sb = $('#selbar'); if (sb) placeSelBar(sb); }
      });
    }, { passive: true });
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { if ($('.ov')) { closeSheet(); return; } if (SEL.a) { clearSel(); return; } if ($('#rpop,#selbar')) { hidePops(); return; } }
    if (!readerOpen || $('.ov') || /INPUT|TEXTAREA/.test((document.activeElement || {}).tagName || '') || !R.data) return;
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'c' && R.sel) { e.preventDefault(); copy(R.sel.text); return; }
    if (['ArrowRight', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); next(); }
    else if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); prev(); }
  });
  function soundSheet() {
    const min = Math.floor(R.sess / 60), cur = Ambience.kind !== 'none' ? Ambience.kind : 'none', w = waxState(), b = Store.book(R.b.id) || R.b;
    sheet(`<div style="display:flex;gap:16px;align-items:center">${candle(true, 34, 52, w.level)}<div style="display:flex;flex-direction:column;gap:3px"><h2>${min ? `Свеча горит ${min} ${pl(min, 'минуту', 'минуты', 'минут')}` : 'Свеча зажжена'}</h2><p class="sub">${min ? `Растаяло ${gText(waxOf(min))} воска · ` : ''}от свечи осталось ${Math.round(w.level * 100)}%</p></div></div>
      <div class="waxrow"><div><b>${gText(waxOf(b.minutes))}</b><span>за эту книгу</span></div><div><b>${gText(w.g)}</b><span>всего воска</span></div><div><b>${w.n}</b><span>${pl(w.n, 'свеча сгорела', 'свечи сгорели', 'свечей сгорело')}</span></div></div>
      <div class="grid4" role="group" aria-label="Звук">${SOUNDS.map(([k, l, d]) => `<button class="tbtn" data-act="snd" data-k="${k}" aria-pressed="${cur === k}">${svg(d)}${l}</button>`).join('')}</div>
      <p class="sub">Свеча — 55 г парафина и тает около 7 г за час чтения. Погаснет, когда закроешь книгу</p>`, 'Свеча и атмосфера');
  }
  function tocSheet() {
    if (!R.data) return;
    const ch = R.data.chapters;
    sheet(`<h2>${esc(R.b.title)}</h2><p class="sub">${esc(R.b.author)}${R.b.author ? ' · ' : ''}${ch.length} ${pl(ch.length, 'глава', 'главы', 'глав')}</p>
      <div class="toc">${ch.map((c, i) => `<button data-act="toc" data-k="${i}" aria-current="${i === R.c}"><span>${esc(c.t || (i === 0 ? 'Начало' : 'Глава ' + (i + 1)))}</span><small>${Math.round(R.chStart[i] / R.total * 100)}%</small></button>`).join('')}</div>
      <button class="btn s sm" data-act="rd-finish">Книга дочитана — поставить на полку</button>`, 'Оглавление');
    const cur = $('.toc [aria-current=true]'); if (cur) cur.scrollIntoView({ block: 'center' });
  }
  function noteSheet(sel, mark) {
    R.noteFor = { sel, mark };
    sheet(`<h2>Заметка на полях</h2><p style="font:500 15px/21px var(--bk);opacity:.8">«${esc(trunc((mark || sel).text, 220))}»</p>
      <textarea id="nt" class="txa" rows="3" maxlength="500" style="font:500 22px/26px var(--hand)" placeholder="Пиши, как карандашом…">${esc(mark ? mark.note : '')}</textarea>
      <div class="btns"><button class="btn s sm" data-act="sheet-close">Отмена</button><button class="btn p sm" data-act="note-save">Сохранить</button></div>`, 'Заметка');
    setTimeout(() => { const t = $('#nt'); if (t) t.focus(); }, 50);
  }

  // ======================= ДЕЙСТВИЯ =======================
  const fileIn = $('#file');
  const ACT = {
    tab(a) {
      const t = a.dataset.tab;
      if (t === 'read') { const n = nightBooks(); if (n.length) openReader(n[0].id); else go('import', { imp: { stage: 'pick' } }); return; }
      go(t);
    },
    import(a) { go('import', { imp: { stage: 'pick' } }); if (a.dataset.focus) setTimeout(() => { const c = $('#classics'); if (c) c.scrollIntoView({ behavior: 'smooth' }); }, 300); },
    'import-col'(a) { ui.col = a.dataset.k; go('import', { imp: { stage: 'pick' } }); loadClassics().then(() => setTimeout(() => { const c = $('#classics'); if (c) c.scrollIntoView({ behavior: 'smooth' }); }, 200)); },
    col(a) { ui.col = a.dataset.k; render(); },
    'imp-close'() { go('shelf'); },
    'imp-stand'() { go('shelf'); },
    'pick-file'() { fileIn.value = ''; fileIn.click(); },
    async classic(a) {
      const list = await loadClassics(), c = list.find((x) => x.id === a.dataset.k); if (!c) return;
      if (Store.books().some((b) => b.classic === c.id)) return;
      const b = newBook({ title: c.title, author: c.author, chars: c.chars, fmt: 'classic', classic: c.id });
      Store.saveBook(b); makeCover(b);
    },
    'imp-color'() { const b = Store.book(V.imp.id); if (!b) return; b.color = COLORS[(COLORS.indexOf(b.color) + 1) % 7]; Store.saveBook(b, { soft: true, quiet: true }); $('#bigc').style.backgroundColor = b.color; $('#bigs').style.background = b.color; },
    'imp-art'() { const b = Store.book(V.imp.id); if (!b) return; b.art = (artOf(b) + 1) % ARTS; Store.saveBook(b, { soft: true, quiet: true }); const a = $('#bigc .art'); if (a) a.outerHTML = artSVG(b); },
    'imp-mark'() { const b = Store.book(V.imp.id); if (!b) return; b.mark = MARKS[(MARKS.indexOf(b.mark) + 1) % MARKS.length]; Store.saveBook(b, { soft: true, quiet: true }); $('#bigc .cmk').className = 'cmk ' + b.mark; $('#bigs .mk').className = 'mk ' + b.mark; },
    sort(a) { ui.sort = a.dataset.k; ls.set('sort', ui.sort); render(); },
    pick(a) {
      const id = a.dataset.id;
      if (ui.sel === id) { go('book', { id }); return; }
      ui.sel = id;
      $$('.spine').forEach((s) => { const on = s.dataset.id === id; s.classList.toggle('sel', on); s.setAttribute('aria-pressed', on); });
      const card = $('#selcard'); if (card) card.outerHTML = selCardHTML(Store.book(id));
    },
    'open-book'(a) { go('book', { id: a.dataset.id }); },
    'go-shelf'() { go('shelf'); },
    flip() { V.flipped = !V.flipped; const f = $('.flip'); if (f) { f.classList.toggle('on', V.flipped); const m = $('.bmeta span'); if (m) m.textContent = V.flipped ? 'Нажми ещё раз, чтобы вернуть обложку' : 'Нажми на книгу, чтобы перевернуть'; $('.flipbtn').setAttribute('aria-label', V.flipped ? 'Показать обложку' : 'Перевернуть книгу'); } },
    read(a) { openReader(a.dataset.id); },
    reread(a) {
      const b = Store.book(a.dataset.id); if (!b) return;
      if (!isRe(b)) { b.re = true; b.pos = { c: 0, i: 0, pct: 0 }; b.reStart = today(); b.reMin0 = b.minutes || 0; Store.saveBook(b); }
      openReader(b.id);
    },
    'stand-list'() {
      const n = nightBooks();
      sheet(`<h2>На тумбочке</h2><div class="cls">${n.map((b) => `<button class="cl" data-act="read" data-id="${esc(b.id)}"><span class="sp" style="background:${esc(b.color)}"></span><span><b>${esc(b.title)}</b><small>${esc(b.author)}${b.author ? ' · ' : ''}${pctOf(b)}%</small></span><em>Читать</em></button>`).join('')}</div>
        <div class="sub">Чтобы убрать книгу, открой её карточку через ✎ на обороте.</div><div class="cls">${n.map((b) => `<button class="cl" data-act="open-book-s" data-id="${esc(b.id)}" style="min-height:44px"><span></span><span><small>Карточка: ${esc(b.title)}</small></span><em>›</em></button>`).join('')}</div>`, 'На тумбочке');
    },
    'open-book-s'(a) { closeSheet(); go('book', { id: a.dataset.id }); },
    'edit-book'(a) { editSheet(a.dataset.id); },
    'eb-rate'(a) { EB.rating = +a.dataset.k; $$('[data-act="eb-rate"] i').forEach((x, k) => x.classList.toggle('on', k < EB.rating)); },
    'eb-color'(a) { EB.color = a.dataset.k; const ab = $('.artbtn'); if (ab) ab.style.background = EB.color; $$('.mkb').forEach((x) => { x.style.background = EB.color; }); $$('[data-act="eb-color"]').forEach((x) => x.setAttribute('aria-pressed', x.dataset.k === EB.color)); },
    'eb-art'(a) { EB.art = (artOf({ id: EB.id, art: EB.art }) + ARTS + (a.dataset.k === '-1' ? -1 : 1)) % ARTS; const sv = $('.artbtn svg'); if (sv) sv.outerHTML = artSVG({ id: EB.id, art: EB.art }); const n = $('#eb-artn'); if (n) n.textContent = ARTN[EB.art]; },
    'eb-mark'(a) { EB.mark = a.dataset.k; $$('[data-act="eb-mark"]').forEach((x) => x.setAttribute('aria-pressed', x.dataset.k === EB.mark)); },
    'eb-save'() {
      const b = Store.book(EB.id); if (!b) return;
      b.title = ($('#eb-t').value.trim() || b.title).slice(0, 160); b.author = $('#eb-a').value.trim().slice(0, 120);
      b.color = EB.color; b.mark = EB.mark; if (EB.art != null) b.art = EB.art;
      if ($('#eb-r')) { b.rating = EB.rating; b.review = $('#eb-r').value.trim(); }
      closeSheet(); Store.saveBook(b); toast('Сохранено');
    },
    'eb-unshelf'() { const b = Store.book(EB.id); if (!b) return; Object.assign(b, { status: 'night', reads: 0, re: false, finished: null, last: null, year: null }); closeSheet(); Store.saveBook(b); go('shelf'); toast('Книга снова на тумбочке'); },
    'eb-finish'() { const id = EB.id; closeSheet(); go('finished', { fin: { id, placed: false } }); },
    'eb-del'(a) {
      if (!EB.armed) { EB.armed = true; a.textContent = 'Удалить вместе с цитатами? Нажми ещё раз'; return; }
      const id = EB.id; closeSheet(); Store.deleteBook(id); go('shelf'); toast('Книга удалена');
    },
    async place() {
      const b = Store.book(V.fin.id); if (!b) return;
      const again = isShelf(b);
      if (again) {
        // перечитали: прежние даты, оценка и отзыв остаются в истории, место на полке — прежнее
        b.hist = (b.hist || []).concat([{ d: b.last || b.finished, r: b.rating || 0, t: b.review || '' }]).slice(-20);
        b.last = today(); if (!b.finished) b.finished = today(); if (!b.year) b.year = new Date().getFullYear();
      } else { b.finished = today(); b.year = new Date().getFullYear(); }
      b.status = 'shelf'; b.re = false; b.reads = (b.reads || 0) + 1;
      b.pos = { c: 0, i: 0, pct: 1 };
      V.fin.again = again;
      Store.saveBook(b, { quiet: true }); ui.sel = b.id;
      if (b.classic) {
        const list = await loadClassics(), c = list.find((x) => x.id === b.classic);
        if (c) {
          const k = c.col || 'ru', st = colStat(k);
          V.fin.col = { k, done: st.done, all: st.all };
          if (st.all && st.done === st.all && !(P().badges || {})[k]) { Store.saveProfile({ badges: { ...(P().badges || {}), [k]: today() } }, { quiet: true }); V.fin.badge = k; }
        }
      }
      V.fin.placed = true; render();
    },
    rate(a) { const b = Store.book(V.fin.id); if (!b) return; b.rating = +a.dataset.k; Store.saveBook(b, { soft: true, quiet: true }); $$('[data-act="rate"] i').forEach((x, k) => x.classList.toggle('on', k < b.rating)); },
    'fin-done'() { const b = Store.book(V.fin.id); if (b) { b.review = ($('#fin-rev') || {}).value?.trim() || b.review || ''; Store.saveBook(b); } ui.sel = V.fin.id; go('shelf'); },
    qf(a) { ui.qf = a.dataset.k; render(); },
    quote(a) {
      const m = Store.S.marks.get(a.dataset.id), b = m && Store.book(m.book); if (!m || !b) return;
      sheet(`${m.kind === 'n' ? `<div style="font:500 24px/28px var(--hand)">${esc(m.note)}</div>` : ''}<p style="font:500 18px/26px var(--bk)">«${esc(m.text)}»</p><p class="sub">${esc(b.title)}${b.author ? ' · ' + esc(b.author) : ''}</p>
        <div class="col"><button class="btn p sm" data-act="mk-card" data-id="${esc(m.id)}">Карточка для сторис</button><div class="btns"><button class="btn s sm" data-act="mk-copy" data-id="${esc(m.id)}">Скопировать</button><button class="btn s sm" data-act="mk-open" data-id="${esc(m.id)}">Открыть в книге</button></div>
        <button class="btn s sm danger" data-act="mk-del" data-id="${esc(m.id)}">Удалить</button></div>`, 'Цитата');
    },
    'mk-card'(a) { const m = Store.S.marks.get(a.dataset.id), b = m && Store.book(m.book); if (!b) return; cardSheet({ text: m.text, title: b.title, author: b.author, color: b.color }); },
    'mk-copy'(a) { const m = Store.S.marks.get(a.dataset.id), b = m && Store.book(m.book); if (!b) return; copy(quoteText({ text: m.text, title: b.title, author: b.author })); hidePops(); },
    async 'mk-open'(a) {
      const m = Store.S.marks.get(a.dataset.id); if (!m) return;
      const b = Store.book(m.book); if (!b) return;
      b.pos = { ...(b.pos || {}), c: m.c, i: m.i };
      Store.saveBook(b, { quiet: true });
      openReader(b.id);
    },
    'mk-del'(a) {
      const m = Store.S.marks.get(a.dataset.id); if (!m) return;
      if (a.dataset.armed !== '1' && !readerOpen) { a.dataset.armed = '1'; a.textContent = 'Нажми ещё раз, чтобы удалить'; return; }
      Store.deleteMark(m.id); hidePops(); closeSheet();
      if (readerOpen) rerenderSame();
      toast(m.kind === 'n' ? 'Заметка стёрта' : 'Цитата удалена');
    },
    'mk-edit'(a) { const m = Store.S.marks.get(a.dataset.id); if (m) noteSheet(null, m); },
    'card-tpl'(a) { CARD.tpl = a.dataset.k; ls.set('tpl', CARD.tpl); cardSheet(CARD.o); },
    'card-fmt'(a) { CARD.fmt = a.dataset.k; ls.set('fmt', CARD.fmt); $$('[data-act="card-fmt"]').forEach((x) => x.setAttribute('aria-pressed', x.dataset.k === CARD.fmt)); drawCard(); },
    async 'card-save'() {
      if (!CARD.blob) await drawCard();
      const ok = await saveFile('Цитата — ' + CARD.o.title.replace(/[\\/:*?"<>|]/g, '') + '.png', CARD.blob);
      if (!ok) toast('Зажми картинку, чтобы сохранить её');
    },
    'card-copy'() { copy(quoteText(CARD.o)); },
    sym(a) { Store.saveProfile({ sym: a.dataset.k }); },
    ink(a) { Store.saveProfile({ ink: a.dataset.k }); },
    aa() { aaSheet(); },
    th(a) { Store.saveProfile({ theme: a.dataset.k }, { soft: true, quiet: true }); $$('[data-act="th"]').forEach((x) => x.setAttribute('aria-pressed', x.dataset.k === a.dataset.k)); applyTheme(); if (!readerOpen) pendingRender = true; },
    fs(a) { const v = Math.max(14, Math.min(26, P().size + +a.dataset.k)); Store.saveProfile({ size: v }, { soft: true, quiet: true }); $('#fsv').textContent = v; relayoutKeep(); if (!readerOpen) pendingRender = true; },
    font(a) { Store.saveProfile({ font: a.dataset.k }, { soft: true, quiet: true }); $$('[data-act="font"]').forEach((x) => x.setAttribute('aria-pressed', x.dataset.k === a.dataset.k)); relayoutKeep(); },
    export() { exportMd(); },
    async migrate() { const n = await Store.migrateLocal(); toast(n ? `Перенесено: ${n} ${pl(n, 'книга', 'книги', 'книг')}` : 'Нечего переносить'); render(); },
    'sheet-close'() { closeSheet(); },
    // чтение
    'rd-close'() { closeReader(true); },
    'rd-next'() { if (R.data) next(); },
    'rd-prev'() { if (R.data) prev(); },
    'rd-toc'() { tocSheet(); },
    'rd-sound'() { soundSheet(); },
    'rd-finish'() { closeSheet(); finishBook(); },
    toc(a) { closeSheet(); renderChapter(+a.dataset.k, { page: 0 }); },
    async snd(a) { const k = a.dataset.k; const ok = await Ambience.play(k); Store.saveProfile({ sound: k }, { soft: true, quiet: true }); $$('[data-act="snd"]').forEach((x) => x.setAttribute('aria-pressed', x.dataset.k === k)); if (!ok) toast('Звук недоступен в этом окне'); },
    'sel-save'() {
      const s = R.sel; if (!s) return;
      if (s.text.length > 2000) { toast('Слишком длинный отрывок для цитаты'); return; }
      const first = quotesOf(R.b.id).length === 0;
      Store.saveMark({ id: newId('m'), kind: 'q', book: R.b.id, c: s.c, i: s.i, off: s.off, i2: s.i2, off2: s.off2, text: s.text, note: '', at: Date.now() });
      clearSel(); hidePops(); rerenderSame();
      toast(first ? 'Цитата сохранена. На корешке появилась ленточка' : 'Цитата сохранена', true);
    },
    'sel-share'() { const s = R.sel; if (!s) return; hidePops(); cardSheet({ text: s.text, title: R.b.title, author: R.b.author, color: R.b.color }); },
    'sel-note'() { const s = R.sel; if (!s) return; hidePops(); noteSheet(s, null); },
    'sel-copy'() { const s = R.sel; if (!s) return; copy(s.text); clearSel(); },
    'rd-ch'(a) { const d = +a.dataset.k; if (R.data) renderChapter(R.c + d, d > 0 ? { page: 0 } : { last: true }); },
    flowm(a) { const k = a.dataset.k === 'scroll' ? 'scroll' : 'page'; Store.saveProfile({ flowMode: k }, { soft: true, quiet: true }); $$('[data-act="flowm"]').forEach((x) => x.setAttribute('aria-pressed', x.dataset.k === k)); if (readerOpen) setMode(k); else pendingRender = true; },
    'note-save'() {
      const t = ($('#nt').value || '').trim(), f = R.noteFor; if (!f) return;
      if (!t) { closeSheet(); return; }
      if (f.mark) { Store.saveMark({ ...f.mark, note: t }); }
      else { const s = f.sel; Store.saveMark({ id: newId('m'), kind: 'n', book: R.b.id, c: s.c, i: s.i, off: s.off, i2: s.i2, off2: s.off2, text: s.text, note: t, at: Date.now() }); }
      clearSel();
      closeSheet(); rerenderSame(); toast('Заметка на полях готова');
    }
  };
  app.addEventListener('click', (e) => {
    const a = e.target.closest('[data-act]');
    if (!a || !app.contains(a) || a.disabled) return;
    const f = ACT[a.dataset.act]; if (!f) return;
    e.preventDefault();
    try { const r = f(a, e); if (r && r.catch) r.catch((err) => { console.error(err); toast('Что-то пошло не так'); }); } catch (err) { console.error(err); toast('Что-то пошло не так'); }
  });
  app.addEventListener('pointerdown', (e) => { if (e.target.closest('#selbar')) e.preventDefault(); });
  app.addEventListener('input', (e) => {
    const t = e.target;
    if (t.id === 'p-ini' || t.id === 'p-sign') {
      Store.saveProfile(t.id === 'p-ini' ? { initials: t.value.toUpperCase().slice(0, 4) } : { sign: t.value.slice(0, 40) }, { soft: true, quiet: true });
      const st = $('#stamp'); if (st) st.innerHTML = stampHTML(112);
    } else if ((t.id === 'imp-t' || t.id === 'imp-a') && V.imp && V.imp.id) {
      const b = Store.book(V.imp.id); if (!b) return;
      if (t.id === 'imp-t') { b.title = t.value.slice(0, 160) || 'Без названия'; const bt = $('#bc-t'); bt.textContent = b.title; fitTitles(bt.parentNode.parentNode); } else { b.author = t.value.slice(0, 120); $('#bc-a').textContent = b.author; }
      Store.saveBook(b, { soft: true, quiet: true });
    }
  });
  app.addEventListener('focusout', () => setTimeout(() => { if (pendingRender && !(document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName)) && !$('.ov')) render(); }, 50));
  fileIn.addEventListener('change', () => { if (fileIn.files && fileIn.files[0]) importFile(fileIn.files[0]); });
  app.addEventListener('dragover', (e) => { const d = e.target.closest('.drop'); if (d) { e.preventDefault(); d.classList.add('over'); } });
  app.addEventListener('dragleave', (e) => { const d = e.target.closest('.drop'); if (d) d.classList.remove('over'); });
  app.addEventListener('drop', (e) => { const d = e.target.closest('.drop'); if (!d) return; e.preventDefault(); d.classList.remove('over'); const f = e.dataTransfer && e.dataTransfer.files[0]; if (f) importFile(f); });
  const onHash = () => {
    const h = location.hash.slice(1);
    if (readerOpen && h !== 'reading') { closeReader(false); }
    if (h === 'reading') { if (!readerOpen) { const n = nightBooks(); if (n.length) openReader(n[0].id); } return; }
    if (h === 'quotes' || h === 'profile') { if (V.name !== h) go(h); }
    else if (!readerOpen && (V.name === 'quotes' || V.name === 'profile')) go('shelf');
    else render();
  };
  window.addEventListener('hashchange', onHash);
  window.addEventListener('popstate', onHash);
  let rmT = 0;
  Store.on((what) => {
    if (what === 'caps') return;
    if (readerOpen) {
      if (what === 'marks') { clearTimeout(rmT); rmT = setTimeout(rerenderSame, 300); }
      return;
    }
    const ae = document.activeElement;
    if ((ae && app.contains(ae) && /INPUT|TEXTAREA/.test(ae.tagName)) || $('.ov') || (V.name === 'import' && V.imp && V.imp.stage !== 'pick')) { pendingRender = true; return; }
    render();
  });
  // старт
  const h0 = location.hash.slice(1);
  if (h0 === 'quotes' || h0 === 'profile') V.name = h0;
  let rsT = 0, lastW = app.clientWidth;
  window.addEventListener('resize', () => {
    clearTimeout(rsT);
    rsT = setTimeout(() => {
      if (app.clientWidth === lastW) return; lastW = app.clientWidth;
      if (readerOpen || $('.ov') || /INPUT|TEXTAREA/.test((document.activeElement || {}).tagName || '')) return;
      render();
    }, 200);
  });
  if (document.fonts) { document.fonts.ready.then(() => fitTitles()); document.fonts.addEventListener && document.fonts.addEventListener("loadingdone", () => fitTitles()); }
  Store.init().then(() => {
    if (h0 === 'reading') { const n = nightBooks(); if (n.length) openReader(n[0].id); }
  });
  render();
}
