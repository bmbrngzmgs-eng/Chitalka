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
  const ARTS = 7;
  function artSVG(b) {
    const k = b.art != null ? b.art % ARTS : hash(b.id + 'art') % ARTS;
    const D = 'rgba(30,34,48,.13)', L = 'rgba(255,255,255,.34)';
    let g = '';
    if (k === 0) { // солнце
      g = `<circle cx="50" cy="44" r="20" fill="${L}"/>` + Array.from({ length: 16 }, (_, i) => { const a = i * Math.PI / 8, c = Math.cos(a), s2 = Math.sin(a); return `<line x1="${(50 + c * 26).toFixed(1)}" y1="${(44 + s2 * 26).toFixed(1)}" x2="${(50 + c * 33).toFixed(1)}" y2="${(44 + s2 * 33).toFixed(1)}" stroke="${D}" stroke-width="1.6" stroke-linecap="round"/>`; }).join('');
    } else if (k === 1) { // волны
      g = [30, 40, 50, 60, 70].map((y, i) => `<path d="M-5 ${y} q 7.5 -6 15 0 t 15 0 t 15 0 t 15 0 t 15 0 t 15 0 t 15 0" fill="none" stroke="${i % 2 ? L : D}" stroke-width="2.2"/>`).join('');
    } else if (k === 2) { // холмы
      g = `<circle cx="70" cy="30" r="8" fill="${L}"/>` + [[62, D, 0], [72, L, 9], [82, D, 4]].map(([y, c, o]) => `<path d="M-5 ${y} L${12 + o} ${y - 16} L${28 + o} ${y - 4} L${48 + o} ${y - 24} L${70 + o} ${y - 2} L${86 + o} ${y - 14} L105 ${y - 4}" fill="none" stroke="${c}" stroke-width="2" stroke-linejoin="round"/>`).join('');
    } else if (k === 3) { // орбиты
      g = [9, 17, 25, 33, 41].map((r, i) => `<circle cx="50" cy="44" r="${r}" fill="none" stroke="${i % 2 ? L : D}" stroke-width="1.4"/>`).join('') + `<circle cx="75" cy="44" r="2.6" fill="${D}"/>`;
    } else if (k === 4) { // арки
      g = [34, 26, 18, 10].map((w, i) => `<path d="M${50 - w} 82 V${48 - w * 0.2} a${w} ${w} 0 0 1 ${w * 2} 0 V82" fill="${i % 2 ? L : D}"/>`).join('');
    } else if (k === 5) { // точки
      for (let y = 0; y < 7; y++) for (let x = 0; x < 7; x++) { const r = 0.8 + 2.4 * (1 - Math.hypot(x - 3, y - 3) / 4.3); if (r > 0.5) g += `<circle cx="${17 + x * 11}" cy="${11 + y * 11}" r="${r.toFixed(2)}" fill="${D}"/>`; }
    } else { // луна
      g = `<circle cx="50" cy="44" r="24" fill="${L}"/><circle cx="61" cy="38" r="21" fill="rgba(30,34,48,.09)"/>` + [[18, 20], [82, 26], [26, 70], [78, 66], [14, 48]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.4" fill="${L}"/>`).join('');
    }
    return `<svg class="art" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${g}</svg>`;
  }
  const coverDeco = (b) => `${artSVG(b)}<i class="frm" aria-hidden="true"></i>`;
  const COLORS = ['#F4B6A6', '#F2B8D2', '#F3D58C', '#B9D7A0', '#A8DCC3', '#A9CBEA', '#C9B8F0'];
  const MARKS = ['dot', 'diamond', 'band'];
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
  const candle = (lit, w = 26, h = 40) => `<svg aria-hidden="true" width="${w}" height="${h}" viewBox="0 0 26 40">${lit ? '<circle class="halo2" cx="13" cy="10" r="11" fill="#F3D58C"/><path class="flame" d="M13 2 C16.5 6.5 17.5 9.5 15.8 12.6 C15 14 11 14 10.2 12.6 C8.5 9.5 9.5 6.5 13 2 Z" fill="#F7C26B"/>' : ''}<path d="M13 13.5 V16" stroke="#3D3A36" stroke-width="1.4" stroke-linecap="round"/><rect x="8" y="16" width="10" height="22" rx="2.5" fill="${lit ? '#F2EFE8' : '#555B70'}"/><path d="M8 21 C10 22.5 11 20 13 21.5" stroke="${lit ? '#DCD6CA' : '#474C60'}" stroke-width="1.2" fill="none"/></svg>`;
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
    night: { bg: '#1B1E2B', fg: '#E8E4DA', m: '#8A8FA3', pencil: '#A9A49A', track: '#2C3144', chip: '#262B3E', hl: 'rgba(169,203,234,.28)', label: 'Ночь' },
    sepia: { bg: '#F3E8D6', fg: '#3B3128', m: '#6F604E', pencil: '#6E6355', track: '#E2D4BD', chip: '#E8DAC3', hl: 'rgba(214,160,90,.3)', label: 'Сепия' },
    paper: { bg: '#FAF8F3', fg: '#24262E', m: '#6B6E78', pencil: '#6E6E74', track: '#E7E4DC', chip: '#EFECE4', hl: 'rgba(169,203,234,.5)', label: 'Бумага' }
  };
  const SOUNDS = [
    ['none', 'Тишина', 'M11 5L6 9H3v6h3l5 4zM22 9l-6 6M16 9l6 6'],
    ['rain', 'Дождь', 'M7 15a4 4 0 1 1 1-7.9A5 5 0 0 1 18 9a3.5 3.5 0 0 1 0 7M9 18l-1 2M13 18l-1 2M17 18l-1 2'],
    ['fire', 'Камин', 'M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-3.5 2.5-5 .5 1.5 1.5 2 2.5 2-1-2.5-1-4.5 0-7zM5 21h14'],
    ['cafe', 'Кафе', 'M4 9h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 10h1.5a2.5 2.5 0 0 1 0 5H17M8 3v3M12 3v3']
  ];

  const app = $('#app');
  const V = { name: 'shelf', id: null, flipped: false, imp: null, fin: null };
  const ui = { sort: ls.get('sort', 'year'), sel: null, qf: 'all' };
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
    return `<button class="selcard" id="selcard" data-act="open-book" data-id="${esc(b.id)}"><div class="cv" style="background:${esc(b.color)}"><i class="mk ${esc(b.mark)}" style="top:14px;${b.mark === 'dot' ? 'width:12px;height:12px;margin-left:-6px' : b.mark === 'diamond' ? 'width:10px;height:10px;margin-left:-5px' : 'height:7px'}"></i></div>
      <div style="flex:1 1 auto;display:flex;flex-direction:column;gap:3px"><div class="t">${esc(b.title)}</div><div class="i">${esc([b.author, num(b.pages) + ' стр.', b.finished ? 'дочитано ' + dayText(b.finished) : ''].filter(Boolean).join(' · '))}</div>
      <div class="chips">${(b.reads || 0) > 1 ? '<span class="chip g">Золотое издание</span>' : ''}<span class="chip">${q ? q + ' ' + pl(q, 'цитата', 'цитаты', 'цитат') : 'Без цитат'}</span></div></div>
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#5A5F70" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex:none"><path d="M9 6l6 6-6 6"/></svg></button>`;
  }
  function standHTML(night) {
    const b = night[0], lit = b.lastDay === today() && (b.dayMin || 0) > 0;
    const pct = pctOf(b);
    return `<button class="stand" data-act="read" data-id="${esc(b.id)}"><div class="mini" style="background:${esc(b.color)}"><i class="mk ${esc(b.mark)}" style="top:12px;${b.mark === 'dot' ? 'width:10px;height:10px;margin-left:-5px' : ''}"></i></div>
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
        <div class="d">${b.finished ? 'Дочитано ' + dayText(b.finished, true) + ((b.reads || 0) > 1 && b.last ? '<br>Перечитано ' + dayText(b.last, true) + ' · прочитана ' + b.reads + ' ' + pl(b.reads, 'раз', 'раза', 'раз') : '') + (re ? '<br>Сейчас перечитываю · ' + pctOf(b) + '%' : '') : 'Начато ' + dayText(b.started || b.added, true)}</div></div>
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
      <div class="dl"><span>две недели назад</span><span>сегодня</span></div></div>`;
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
      <div class="list"><button data-act="aa">Тема чтения<span>${(TH[p.theme] || TH.night).label} · ${p.size} пт ›</span></button><button data-act="export">Экспорт цитат<span>${qn ? 'Markdown ›' : 'пока пусто'}</span></button><div>Синхронизация<span>${sync}</span></div></div>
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
    const have = new Set(Store.books().map((x) => x.classic).filter(Boolean));
    const cl = (classics || []).map((c) => { const added = have.has(c.id); const pages = Math.max(1, Math.round(c.chars / 1800)); return `<button class="cl" data-act="classic" data-k="${esc(c.id)}"${added ? ' disabled' : ''}><span class="sp" aria-hidden="true" style="background:${COLORS[hash(c.title + c.author) % 7]}"></span><span><b>${esc(c.title)}</b><small>${esc(c.author)} · ${num(pages)} стр.</small></span><em>${added ? 'Уже есть' : 'Добавить'}</em></button>`; }).join('');
    return `<div class="scr" style="gap:22px">${head}
      ${s.err ? `<div class="err" role="alert">${esc(s.err)}</div>` : ''}
      <button class="drop" data-act="pick-file">${I.upload}<b>Выбрать файл</b><span>EPUB · FB2 · TXT · PDF — или перетащи сюда</span></button>
      <div class="cls" id="classics"><div class="lab" style="margin-bottom:6px">Бесплатная классика</div>${classics ? cl : '<div class="sub">Загружаю список…</div>'}</div>
      <p class="sub">Файлы читаются прямо здесь. Текст книги хранится ${Store.S.mode === 'cloud' ? 'в облаке Claude, вместе с твоей полкой' : 'на этом устройстве'}.</p></div>`;
  }
  function newBook(meta) {
    const h = hash(meta.title + '|' + meta.author);
    return { id: newId('b'), title: meta.title, author: meta.author || '', chars: meta.chars, pages: Math.max(1, Math.round(meta.chars / 1800)), color: COLORS[h % 7], mark: MARKS[(h >>> 4) % 3], status: 'night', added: today(), addedAt: Date.now(), started: null, finished: null, year: null, reads: 0, rating: 0, review: '', pos: { c: 0, i: 0, pct: 0 }, minutes: 0, lastDay: '', dayMin: 0, asset: null, fmt: meta.fmt || 'txt', classic: meta.classic || null, opened: Date.now() };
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
        <div class="sub" style="font-size:14px;line-height:20px">${esc(b.title)} · ${num(b.pages)} стр.<br>прочитано за ${n} ${pl(n, 'день', 'дня', 'дней')}</div></div>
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
  function closeSheet() { $$('.ov').forEach((x) => x.remove()); if (CARD.url) { URL.revokeObjectURL(CARD.url); CARD.url = null; } if (pendingRender) render(); }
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
      <div class="opt"><span>Знак</span><div class="pill" style="flex:none" role="group" aria-label="Знак">${[['dot', 'Точка'], ['diamond', 'Ромб'], ['band', 'Полоса']].map(([k, l]) => `<button data-act="eb-mark" data-k="${k}" aria-pressed="${k === EB.mark}" style="padding:0 12px">${l}</button>`).join('')}</div></div>
      <div class="opt"><span>Узор</span><button class="artbtn" data-act="eb-art" aria-label="Другой узор" style="background:${esc(b.color)}">${artSVG(b)}</button></div>
      <button class="btn p sm" data-act="eb-save">Сохранить</button>
      ${shelf ? '<button class="btn s sm" data-act="eb-unshelf">Снять с полки на тумбочку</button>' : '<button class="btn s sm" data-act="eb-finish">Отметить дочитанной</button>'}
      <button class="btn s sm danger" data-act="eb-del">Удалить книгу</button>`, 'Правка книги');
  }

  function aaSheet() {
    const p = P();
    sheet(`<h2>Текст</h2><div class="grid3" role="group" aria-label="Тема">${Object.entries(TH).map(([k, t]) => `<button class="thm" data-act="th" data-k="${k}" aria-pressed="${p.theme === k}" style="background:${t.bg};color:${t.fg}"><b>Аа</b><span>${t.label}</span></button>`).join('')}</div>
      <div class="btns"><div class="pill"><button class="b" data-act="fs" data-k="-1" aria-label="Меньше">A−</button><span style="font-size:14px;font-weight:700" id="fsv">${p.size}</span><button class="b" data-act="fs" data-k="1" aria-label="Больше" style="font-size:17px">A+</button></div>
      <div class="pill" role="group" aria-label="Шрифт">${[['serif', 'var(--bk)'], ['sans', 'var(--tx)']].map(([k, f]) => `<button data-act="font" data-k="${k}" aria-pressed="${p.font === k}" style="flex:1 1 0;font-family:${f};font-size:15px;font-weight:500">Аа</button>`).join('')}</div></div>`, 'Настройки текста');
  }

  // ======================= ЧТЕНИЕ =======================
  const R = { b: null, data: null, c: 0, page: 0, pages: 1, step: 1, gap: 0, pp: [], ppe: [], chStart: [], chLen: [], total: 1, sess: 0, acc: 0, lastAct: 0, timer: 0, sel: null, ro: null, swipe: null, noClick: 0, busy: false };
  function rdShell(b) {
    return `<div class="reader" id="rd" role="region" aria-label="Чтение"><header class="rh"><button class="ico" data-act="rd-close" aria-label="На полку">${I.back}</button><button class="rt" data-act="rd-toc" aria-label="Оглавление">${esc(b.title)}</button>
      <button class="ico" data-act="rd-sound" aria-label="Свеча и атмосфера">${candle(true, 16, 26)}</button><button class="ico aa" data-act="aa" aria-label="Настройки текста">Аа</button></header>
      <div class="vp" id="vp"><div class="flow" id="flow" lang="ru"></div><div class="rload" id="rload">Открываю книгу…</div></div>
      <footer class="rf"><div class="rtrack"><i id="rbar" style="width:0"></i></div><div class="rnav"><button data-act="rd-prev" aria-label="Предыдущая страница">${I.prev}</button><span id="rlabel" aria-live="polite"></span><button data-act="rd-next" aria-label="Следующая страница">${I.fwd}</button></div></footer></div>`;
  }
  function applyTheme() {
    const t = TH[P().theme] || TH.night, el = $('#rd'); if (!el) return;
    el.style.cssText = `background:${t.bg};color:${t.fg};--rm:${t.m};--pencil:${t.pencil};--rtrack:${t.track};--hl:${t.hl};--chip:${t.chip}`;
  }
  async function openReader(id) {
    const b = Store.book(id); if (!b) return;
    closeSheet();
    if (P().sound && P().sound !== 'none') Ambience.play(P().sound);
    readerOpen = true; R.b = b; R.sess = 0; R.acc = 0; R.lastAct = Date.now(); R.data = null;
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
    if (R.acc >= 60) { R.acc -= 60; Store.addMinutes(R.b.id, 1); }
  }
  function closeReader(toShelf = true) {
    if (!readerOpen) return;
    if (R.acc >= 30 && R.b) Store.addMinutes(R.b.id, 1);
    clearInterval(R.timer); Ambience.stop();
    if (R.ro) { R.ro.disconnect(); R.ro = null; }
    readerOpen = false; R.acc = 0;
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
    R.spread = r.width >= 900 && r.width > r.height * 1.15;
    let colW;
    if (R.spread) { const g = Math.max(88, Math.round(r.width / 2 - 560)); colW = Math.floor(r.width / 2 - g); R.gap = r.width / 2 - colW; }
    else { colW = Math.floor(Math.min(r.width - pad * 2, 660)); R.gap = r.width - colW; }
    R.step = r.width;
    vp.classList.toggle('spread', R.spread);
    const lh = Math.round(p.size * 1.62);
    const H = Math.max(lh * 3, Math.floor(r.height - 30 - 14));
    flow.className = 'flow nomo' + (p.font === 'sans' ? ' sans' : '');
    flow.style.cssText = `left:${(R.gap / 2).toFixed(2)}px;width:${R.spread ? 2 * colW + R.gap : colW}px;height:${H}px;column-width:${colW}px;column-gap:${R.gap.toFixed(2)}px;column-count:auto;font-size:${p.size}px;line-height:${lh}px`;
  }
  function measure() {
    const flow = $('#flow'); if (!flow) return;
    const fl = flow.getBoundingClientRect().left;
    R.pages = Math.max(1, Math.ceil((flow.scrollWidth + R.gap) / R.step - 0.05));
    R.pp = []; R.ppe = [];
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
  function chapterHTML(c) {
    const ch = R.data.chapters[c];
    const marks = Store.marksOf(R.b.id).filter((m) => m.c === c);
    const used = new Set();
    let h = ch.t ? `<div class="chl">${esc(ch.t)}</div>` : '';
    ch.p.forEach((raw, i) => {
      const code = raw.charCodeAt(0), kind = code >= 1 && code <= 3 ? code : 0;
      const text = kind ? raw.slice(1) : raw;
      const inner = paraInner(text, i, marks, used);
      h += kind === 1 ? `<h3 data-i="${i}">${inner}</h3>` : `<p data-i="${i}"${kind === 2 ? ' class="v"' : kind === 3 ? ' class="e"' : ''}>${inner}</p>`;
    });
    return h;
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
    for (const d of Dict.find(text)) { if (used.has(d.k) || rs.some((r) => d.s < r.e && d.e > r.s)) continue; used.add(d.k); ds.push(d); }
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
    const flow = $('#flow'); if (!flow || !R.data) return;
    R.c = c;
    flow.innerHTML = chapterHTML(c);
    measure();
    let p = 0;
    if (o.last) p = R.pages - 1;
    else if (o.para != null) p = R.pp[Math.min(o.para, R.pp.length - 1)] || 0;
    else if (o.page != null) p = o.page;
    goPage(p, false);
    flow.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches && flow.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 280 });
  }
  function rerenderSame() {
    if (!readerOpen || !R.data) return;
    const flow = $('#flow'), p = R.page;
    flow.innerHTML = chapterHTML(R.c); measure(); goPage(Math.min(p, R.pages - 1), false);
  }
  function relayoutKeep() {
    if (!readerOpen || !R.data) return;
    const i = topPara(R.page);
    setupFlow(); measure();
    goPage(R.pp[i] || 0, false);
  }
  let saveT = 0;
  function goPage(p, anim = true) {
    const flow = $('#flow'); if (!flow) return;
    R.page = Math.max(0, Math.min(R.pages - 1, p));
    flow.classList.toggle('nomo', !anim || matchMedia('(prefers-reduced-motion: reduce)').matches);
    flow.style.transform = `translateX(${(-R.page * R.step).toFixed(2)}px)`;
    hidePops();
    // прогресс
    const last = R.c === R.data.chapters.length - 1 && R.page === R.pages - 1;
    const pct = last ? 1 : (R.chStart[R.c] + R.chLen[R.c] * ((R.page + 1) / R.pages)) / R.total;
    const N = R.b.pages;
    const left = R.page === R.pages - 1 ? (R.c === R.data.chapters.length - 1 ? 'последняя страница' : 'конец главы')
      : (() => { const m = Math.round(R.chLen[R.c] * (1 - (R.page + 1) / R.pages) / 1100); return 'до конца главы ' + (m < 1 ? 'меньше минуты' : m + ' мин'); })();
    const lab = $('#rlabel'); if (lab) lab.textContent = `стр. ${Math.max(1, Math.min(N, Math.round(pct * N)))} из ${num(N)} · ${left}`;
    const bar = $('#rbar'); if (bar) bar.style.width = (pct * 100).toFixed(1) + '%';
    clearTimeout(saveT);
    saveT = setTimeout(() => {
      if (!readerOpen) return;
      const b = Store.book(R.b.id); if (!b) return;
      R.b = b;
      b.pos = { c: R.c, i: topPara(R.page), pct: Math.round(pct * 10000) / 10000 };
      Store.saveBook(b, { soft: true, quiet: true });
    }, 600);
  }
  function next() {
    R.lastAct = Date.now();
    if (R.page < R.pages - 1) goPage(R.page + 1);
    else if (R.c < R.data.chapters.length - 1) renderChapter(R.c + 1, { page: 0 });
    else finishBook();
  }
  function prev() {
    R.lastAct = Date.now();
    if (R.page > 0) goPage(R.page - 1);
    else if (R.c > 0) renderChapter(R.c - 1, { last: true });
  }
  function finishBook() {
    const id = R.b.id, b = Store.book(id) || R.b;
    if (isShelf(b) && !isRe(b)) { closeReader(false); go('book', { id }); return; }
    b.pos = { c: R.c, i: topPara(R.page), pct: 1 };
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
  // выделение
  function selInfo() {
    const s = getSelection(), flow = $('#flow');
    if (!s || s.isCollapsed || !s.rangeCount || !flow) return null;
    const r = s.getRangeAt(0);
    if (!flow.contains(r.commonAncestorContainer)) return null;
    const elOf = (n) => n.nodeType === 1 ? n : n.parentElement;
    let pa = elOf(r.startContainer).closest('[data-i]'), pb = elOf(r.endContainer).closest('[data-i]');
    const offIn = (P0, node, off) => { const x = document.createRange(); x.setStart(P0, 0); x.setEnd(node, off); return x.toString().length; };
    let i, off, i2, off2;
    if (pa) { i = +pa.dataset.i; off = offIn(pa, r.startContainer, r.startOffset); } else { pa = flow.querySelector('[data-i]'); if (!pa) return null; i = +pa.dataset.i; off = 0; }
    if (pb) { i2 = +pb.dataset.i; off2 = offIn(pb, r.endContainer, r.endOffset); } else return null;
    const textOf = (k) => { const el = flow.querySelector(`[data-i="${k}"]`); return el ? el.textContent : ''; };
    while (off2 === 0 && i2 > i) { i2--; off2 = textOf(i2).length; }
    const tA = textOf(i), tB = textOf(i2);
    while (off < tA.length && /\s/.test(tA[off])) off++;
    while (off2 > 0 && /\s/.test(tB[off2 - 1])) off2--;
    if (i === i2 && off2 <= off) return null;
    const text = s.toString().replace(/\s+/g, ' ').trim();
    if (text.length < 2) return null;
    return { c: R.c, i, off, i2, off2, text, rect: r.getBoundingClientRect() };
  }
  function checkSel() {
    if (!readerOpen || $('.ov')) return;
    const info = selInfo();
    $$('#selbar').forEach((x) => x.remove());
    if (!info) { R.sel = null; return; }
    R.sel = info; R.lastAct = Date.now();
    $$('#rpop').forEach((x) => x.remove());
    const el = document.createElement('div'); el.id = 'selbar'; el.className = 'selbar'; el.setAttribute('role', 'toolbar'); el.setAttribute('aria-label', 'Действия с цитатой');
    el.innerHTML = '<button data-act="sel-save">Сохранить</button><button class="d" data-act="sel-share">Поделиться</button><button data-act="sel-note">Заметка</button>';
    const rd = $('#rd'); rd.appendChild(el);
    const rr = rd.getBoundingClientRect(), w = el.offsetWidth || 300;
    el.style.left = Math.max(12, Math.min(rr.width - w - 12, info.rect.left - rr.left)) + 'px';
    placeAt(el, info.rect, 46);
  }
  function bindReader() {
    const vp = $('#vp');
    R.ro = new ResizeObserver(() => { clearTimeout(R.rot); R.rot = setTimeout(relayoutKeep, 160); });
    R.ro.observe(vp);
    vp.addEventListener('click', (e) => {
      if (Date.now() - R.noClick < 450 || !R.data) return;
      const s = getSelection(); if (s && !s.isCollapsed) return;
      const w = e.target.closest('.ow'); if (w) { popDict(w); return; }
      const m = e.target.closest('[data-m]'); if (m) { popMark(m.dataset.m, m); return; }
      if ($('#rpop')) { hidePops(); return; }
      const r = vp.getBoundingClientRect(), x = e.clientX - r.left;
      if (x < r.width * 0.3) prev(); else if (x > r.width * 0.7) next();
    });
    vp.addEventListener('touchstart', (e) => { const t = e.touches[0]; R.swipe = { x: t.clientX, y: t.clientY, t: Date.now() }; }, { passive: true });
    vp.addEventListener('touchend', (e) => {
      const s0 = R.swipe; R.swipe = null; if (!s0 || !R.data) return;
      const t = e.changedTouches[0], dx = t.clientX - s0.x, dy = t.clientY - s0.y;
      const s = getSelection(); if (s && !s.isCollapsed) return;
      if (Math.abs(dx) > 50 && Math.abs(dy) < 60 && Date.now() - s0.t < 700) { R.noClick = Date.now(); dx < 0 ? next() : prev(); }
    }, { passive: true });
    let wl = 0;
    vp.addEventListener('wheel', (e) => {
      const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (Math.abs(d) < 25 || Date.now() - wl < 550 || !R.data) return;
      wl = Date.now(); d > 0 ? next() : prev();
    }, { passive: true });
  }
  document.addEventListener('selectionchange', () => { if (!readerOpen) return; clearTimeout(R.st); R.st = setTimeout(checkSel, 220); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { if ($('.ov')) { closeSheet(); return; } if ($('#rpop,#selbar')) { hidePops(); return; } }
    if (!readerOpen || $('.ov') || /INPUT|TEXTAREA/.test((document.activeElement || {}).tagName || '') || !R.data) return;
    if (['ArrowRight', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); next(); }
    else if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); prev(); }
  });
  function soundSheet() {
    const min = Math.floor(R.sess / 60), cur = Ambience.kind !== 'none' ? Ambience.kind : 'none';
    sheet(`<div style="display:flex;gap:16px;align-items:center">${candle(true, 34, 52)}<div style="display:flex;flex-direction:column;gap:3px"><h2>${min ? `Свеча горит ${min} ${pl(min, 'минуту', 'минуты', 'минут')}` : 'Свеча зажжена'}</h2><p class="sub">Погаснет, когда закроешь книгу</p></div></div>
      <div class="grid4" role="group" aria-label="Звук">${SOUNDS.map(([k, l, d]) => `<button class="tbtn" data-act="snd" data-k="${k}" aria-pressed="${cur === k}">${svg(d)}${l}</button>`).join('')}</div>`, 'Свеча и атмосфера');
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
    'imp-art'() { const b = Store.book(V.imp.id); if (!b) return; const cur = b.art != null ? b.art : hash(b.id + 'art') % ARTS; b.art = (cur + 1) % ARTS; Store.saveBook(b, { soft: true, quiet: true }); const a = $('#bigc .art'); if (a) a.outerHTML = artSVG(b); },
    'imp-mark'() { const b = Store.book(V.imp.id); if (!b) return; b.mark = MARKS[(MARKS.indexOf(b.mark) + 1) % 3]; Store.saveBook(b, { soft: true, quiet: true }); $('#bigc .cmk').className = 'cmk ' + b.mark; $('#bigs .mk').className = 'mk ' + b.mark; },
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
      if (!isRe(b)) { b.re = true; b.pos = { c: 0, i: 0, pct: 0 }; b.reStart = today(); Store.saveBook(b); }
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
    'eb-color'(a) { EB.color = a.dataset.k; const ab = $('.artbtn'); if (ab) ab.style.background = EB.color; $$('[data-act="eb-color"]').forEach((x) => x.setAttribute('aria-pressed', x.dataset.k === EB.color)); },
    'eb-art'() { EB.art = ((EB.art != null ? EB.art : hash(EB.id + 'art') % ARTS) + 1) % ARTS; const sv = $('[data-act="eb-art"] svg'); if (sv) sv.outerHTML = artSVG({ id: EB.id, art: EB.art }); },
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
    place() {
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
      getSelection().removeAllRanges(); hidePops(); rerenderSame();
      toast(first ? 'Цитата сохранена. На корешке появилась ленточка' : 'Цитата сохранена', true);
    },
    'sel-share'() { const s = R.sel; if (!s) return; hidePops(); cardSheet({ text: s.text, title: R.b.title, author: R.b.author, color: R.b.color }); },
    'sel-note'() { const s = R.sel; if (!s) return; hidePops(); noteSheet(s, null); },
    'note-save'() {
      const t = ($('#nt').value || '').trim(), f = R.noteFor; if (!f) return;
      if (!t) { closeSheet(); return; }
      if (f.mark) { Store.saveMark({ ...f.mark, note: t }); }
      else { const s = f.sel; Store.saveMark({ id: newId('m'), kind: 'n', book: R.b.id, c: s.c, i: s.i, off: s.off, i2: s.i2, off2: s.off2, text: s.text, note: t, at: Date.now() }); }
      try { getSelection().removeAllRanges(); } catch (e) {}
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
