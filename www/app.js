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
  // название на корешке помещается целиком: сначала меньше шрифт, если и так не входит — две строки
  function fitSpines(root) {
    const els = $$('.st[data-fs],.lb span[data-fs],.nb span[data-fs]', root || document);
    if (!els.length) return;
    els.forEach((el) => { el.classList.remove('two'); el.parentElement && el.parentElement.classList.remove('full'); el.style.fontSize = el.dataset.fs + 'px'; });
    const m = els.map((el) => {
      const v = el.classList.contains('st'), box = el.parentElement;
      return { el, v, box, a: v ? el.clientHeight : el.clientWidth, n: v ? el.scrollHeight : el.scrollWidth, room: box ? (v ? box.clientWidth : box.clientHeight) : 0, len: box ? box.clientWidth : 0 };
    });
    for (const o of m) {
      if (!o.a || o.n <= o.a) continue;
      const base = +o.el.dataset.fs, min = o.v ? 6 : 5;
      let k = o.a / o.n, fs = Math.floor(base * k * 0.95 * 2) / 2;
      // лежащая книжка: если не входит, знак уступает место названию
      if (!o.v && fs < min && o.len) { o.box.classList.add('full'); k = (o.len - 6) / o.n; fs = Math.floor(base * k * 0.95 * 2) / 2; }
      if (fs < min && o.room >= min * 2.1 + 3) { o.el.classList.add('two'); fs = Math.min(base, Math.floor(Math.min(base * k * 2 * 0.9, (o.room - 3) / 2.1) * 2) / 2); }
      o.el.style.fontSize = Math.max(o.v ? 5.5 : 4.5, fs) + 'px';
    }
  }
  function fitTitles(root) {
    fitSpines(root);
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
  const ARTS = 30;
  const ARTN = ['Солнце', 'Волны', 'Хребты', 'Орбиты', 'Арки', 'Точки', 'Луна', 'Звёзды', 'Ветка', 'Окна', 'Полосы', 'Горы', 'Розетка', 'Спираль', 'Зигзаг', 'Облака', 'Птицы', 'Созвездие', 'Ромбы', 'Соты', 'Чешуя', 'Ёлки', 'Дождь', 'Снежинки', 'Листопад', 'Паркет', 'Веер', 'Кольца', 'Клетка', 'Луг'];
  // у старых книг без выбранного узора он остаётся прежним (из первых семи)
  const artOf = (b) => b.art != null ? b.art % ARTS : hash(b.id + 'art') % 7;
  function artSVG(b, anim) {
    const il = illOf(b); if (il) return covSVG(il, coverP(b), anim);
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
    } else if (k === 19) { // соты
      const r = 8, w = r * Math.sqrt(3);
      for (let j = 0; j < 9; j++) for (let i = 0; i < 8; i++) {
        const cx = i * w + (j % 2 ? w / 2 : 0) - 4, cy = j * r * 1.5 - 2;
        const pts = Array.from({ length: 6 }, (_, t) => { const a = Math.PI / 6 + t * Math.PI / 3; return f1(cx + (r - 1.3) * Math.cos(a)) + ' ' + f1(cy + (r - 1.3) * Math.sin(a)); }).join('L');
        g += `<path d="M${pts}Z" fill="${(i * 7 + j * 3) % 5 === 0 ? L : 'none'}" stroke="${D}" stroke-width="1.1"/>`;
      }
    } else if (k === 20) { // чешуя
      for (let j = 0; j < 12; j++) for (let i = -1; i < 9; i++) { const x = i * 14 + (j % 2 ? 7 : 0), y = j * 8; g += `<path d="M${x - 7} ${y}a7 7 0 0 0 14 0" fill="${j % 4 === 1 ? L : 'none'}" stroke="${D}" stroke-width="1.2"/>`; }
    } else if (k === 21) { // ёлки
      g = [[18, 42, 1, D], [44, 30, 1.35, L], [72, 46, 1, D], [30, 74, 1.1, L], [60, 80, 1.45, D], [88, 72, 0.8, L], [6, 80, 0.8, D]].map(([x, y, s2, c]) => `<path transform="translate(${x} ${y}) scale(${s2})" d="M0 -15L7 -5H3.5L9 4H-9L-3.5 -5H-7ZM-1.4 4h2.8v4h-2.8z" fill="${c}"/>`).join('') + [[30, 14], [62, 12], [84, 26], [12, 22], [52, 56], [80, 60], [20, 58]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.3" fill="${L}"/>`).join('');
    } else if (k === 22) { // дождь
      g = `<path transform="translate(26 22) scale(1.9)" d="M0 0a6 6 0 0 1 5-9a8 8 0 0 1 15-1a6 6 0 0 1 4 10z" fill="${L}"/>`;
      for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const x = i * 13 + (j % 2 ? 6 : 0) + (i * 5 + j * 3) % 4, y = 28 + j * 10 + (i * 3 + j) % 5; g += `<path d="M${x} ${y}l-2.6 6.5" stroke="${(i + j) % 3 ? D : L}" stroke-width="1.5" stroke-linecap="round"/>`; }
    } else if (k === 23) { // снежинки
      const flake = (x, y, r, c) => Array.from({ length: 6 }, (_, t) => {
        const a = t * Math.PI / 3, ex = x + r * Math.cos(a), ey = y + r * Math.sin(a), bx = x + r * 0.58 * Math.cos(a), by = y + r * 0.58 * Math.sin(a);
        const b1 = a + 0.75, b2 = a - 0.75, bl = r * 0.32;
        return `<path d="M${x} ${y}L${f1(ex)} ${f1(ey)}M${f1(bx)} ${f1(by)}L${f1(bx + bl * Math.cos(b1))} ${f1(by + bl * Math.sin(b1))}M${f1(bx)} ${f1(by)}L${f1(bx + bl * Math.cos(b2))} ${f1(by + bl * Math.sin(b2))}" stroke="${c}" stroke-width="1.4" stroke-linecap="round" fill="none"/>`;
      }).join('');
      g = [[28, 26, 12, L], [72, 18, 7, D], [62, 56, 14, L], [20, 66, 7, D], [86, 82, 6, L], [42, 88, 5, D], [88, 44, 4, D]].map((f) => flake(...f)).join('');
    } else if (k === 24) { // листопад
      g = [[20, 18, 30, L, 1.2], [56, 14, -40, D, 1], [82, 30, 70, L, 0.9], [34, 44, -15, D, 1.3], [70, 58, 25, L, 1.4], [16, 70, 60, D, 1], [50, 80, -60, L, 0.9], [86, 84, 10, D, 0.8]].map(([x, y, a, c, s2]) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s2})"><path d="M0 -8C6 -3.5 6 3.5 0 8C-6 3.5 -6 -3.5 0 -8Z" fill="${c}"/><path d="M0 -6V11" stroke="${c === L ? D : L}" stroke-width=".9" stroke-linecap="round"/></g>`).join('');
    } else if (k === 25) { // паркет-ёлочка
      for (let p = 0; p < 7; p++) for (let j = -1; j < 11; j++) { const x = p * 16 - 4, y = j * 10; g += `<path d="M${x} ${y}L${x + 8} ${y + 8}L${x + 8} ${y + 14}L${x} ${y + 6}Z" fill="${D}"/><path d="M${x + 8} ${y + 8}L${x + 16} ${y}L${x + 16} ${y + 6}L${x + 8} ${y + 14}Z" fill="${L}"/>`; }
    } else if (k === 26) { // веер
      const cx = 50, cy = 78;
      for (let t = 0; t < 9; t++) { const a1 = Math.PI * (1 + t / 9), a2 = Math.PI * (1 + (t + 1) / 9); g += `<path d="M${cx} ${cy}L${f1(cx + 44 * Math.cos(a1))} ${f1(cy + 44 * Math.sin(a1))}A44 44 0 0 1 ${f1(cx + 44 * Math.cos(a2))} ${f1(cy + 44 * Math.sin(a2))}Z" fill="${t % 2 ? L : D}"/>`; }
      g += `<path d="M${cx - 22} ${cy}A22 22 0 0 1 ${cx + 22} ${cy}" fill="none" stroke="${L}" stroke-width="1.4"/><circle cx="${cx}" cy="${cy}" r="3.2" fill="${D}"/>`;
    } else if (k === 27) { // кольца
      for (let j = 0; j < 7; j++) for (let i = 0; i < 7; i++) g += `<circle cx="${i * 18 + (j % 2 ? 9 : 0) - 4}" cy="${j * 15 + 2}" r="10.5" fill="none" stroke="${(i + j) % 2 ? L : D}" stroke-width="1.3"/>`;
    } else if (k === 28) { // клетка
      for (const x of [12, 44, 76]) g += `<rect x="${x}" y="-5" width="11" height="110" fill="${D}"/><rect x="-5" y="${x}" width="110" height="11" fill="${D}"/>`;
      for (const x of [31, 63, 95]) g += `<path d="M${x} -5V105M-5 ${x}H105" stroke="${L}" stroke-width="1.6"/>`;
    } else if (k === 29) { // луг
      g = [[22, 24, 1, L], [62, 16, 0.7, D], [80, 46, 1.1, L], [38, 52, 0.8, D], [14, 78, 0.9, D], [54, 80, 1.25, L], [88, 86, 0.6, D]].map(([x, y, s2, c]) => `<g transform="translate(${x} ${y}) scale(${s2})">${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="0" cy="-5.5" rx="3.2" ry="5" transform="rotate(${a})" fill="${c}"/>`).join('')}<circle r="2.4" fill="${c === L ? D : L}"/></g>`).join('');
    } else { // ромбы
      for (let j = 0; j < 7; j++) for (let i = 0; i < 9; i++) { const x = i * 12.5 - 2, y = j * 18 - 4; if ((i + j) % 2) continue; g += `<path d="M${f1(x)} ${y - 9}L${f1(x + 6.25)} ${y}L${f1(x)} ${y + 9}L${f1(x - 6.25)} ${y}Z" fill="${(i + j) % 4 ? D : L}"/>`; }
      g += `<path d="M0 -5L60 105M25 -5L85 105M50 -5L110 105M100 -5L40 105M75 -5L15 105M50 -5L-10 105" stroke="${L}" stroke-width=".7" stroke-dasharray="2 2"/>`;
    }
    return `<svg class="art" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${g}</svg>`;
  }
  const coverDeco = (b, anim) => `${artSVG(b, anim)}<i class="frm" aria-hidden="true"></i>`;
  // общие мелочи для рисунков
  const cl = (x) => Math.max(0, Math.min(1, x));
  const ease = (x) => { x = cl(x); return x * x * (3 - 2 * x); };
  const rng = (s) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const f1 = (x) => (Math.round(x * 10) / 10).toString();
  // ---------- low-poly: плоские грани, со стороны света (сверху слева) светлее ----------
  const LPL = [-0.62, -0.78];
  function lpC(hex, k) {
    const n = parseInt(String(hex).slice(1, 7), 16); let r = n >> 16 & 255, g = n >> 8 & 255, b = n & 255;
    if (k >= 1) { const t = Math.min(1, k - 1); r += (255 - r) * t; g += (255 - g) * t; b += (255 - b) * t; } else { r *= k; g *= k; b *= k; }
    return '#' + [r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
  }
  const lpTri = (p, q, w, col, k) => { const c = lpC(col, k); return `<path d="M${f1(p[0])} ${f1(p[1])}L${f1(q[0])} ${f1(q[1])}L${f1(w[0])} ${f1(w[1])}Z" fill="${c}" stroke="${c}" stroke-width=".4" stroke-linejoin="round"/>`; };
  // многоугольник веером из точки, сдвинутой к свету; грань светлее, если смотрит на свет
  function lpPoly(pts, c0, col, r, amp = 0.17) {
    let cx = 0, cy = 0; pts.forEach((p) => { cx += p[0]; cy += p[1]; }); cx /= pts.length; cy /= pts.length;
    let s = '';
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[(i + 1) % pts.length], mx = (p[0] + q[0]) / 2 - cx, my = (p[1] + q[1]) / 2 - cy, L = Math.hypot(mx, my) || 1;
      s += lpTri(c0, p, q, col, 1 + (mx * LPL[0] + my * LPL[1]) / L * amp + (r() - 0.5) * 0.07);
    }
    return s;
  }
  function lpBlob(cx, cy, rx, ry, n, col, r, spike = 0, amp) {
    const pts = [], a0 = r() * 6.28;
    for (let i = 0; i < n; i++) { const an = a0 + i / n * Math.PI * 2 + (r() - 0.5) * 0.3, q = (spike && i % 2 ? 1 - spike : 1) * (0.86 + r() * 0.14); pts.push([cx + Math.cos(an) * rx * q, cy + Math.sin(an) * ry * q]); }
    return lpPoly(pts, [cx - rx * 0.18, cy - ry * 0.22], col, r, amp);
  }
  // ствол или ветка: четыре грани, левая светлее
  const lpTrunk = (x, yb, yt, wb, wt, col, lean = 0) => { const xt = x + lean; return lpTri([x - wb / 2, yb], [xt - wt / 2, yt], [xt, yt], col, 1.12) + lpTri([x - wb / 2, yb], [xt, yt], [x, yb], col, 1) + lpTri([x, yb], [xt, yt], [xt + wt / 2, yt], col, 0.84) + lpTri([x, yb], [xt + wt / 2, yt], [x + wb / 2, yb], col, 0.78); };
  // полоса земли или холм: верхний край ломаный, каждая клетка — два треугольника
  function lpBand(x0, x1, yt, yb, col, seed, step = 60, amp = 6) {
    const r = rng(seed), n = Math.max(2, Math.ceil((x1 - x0) / step)), top = [];
    for (let i = 0; i <= n; i++) top.push([x0 + (x1 - x0) * i / n, yt + (r() - 0.5) * 2 * amp]);
    let s = '';
    for (let i = 0; i < n; i++) {
      const p = top[i], q = top[i + 1], mb = [(p[0] + q[0]) / 2, yb], sl = (q[1] - p[1]) / (q[0] - p[0]);
      s += lpTri(p, q, mb, col, 1 - sl * 0.9 + (r() - 0.5) * 0.04) + lpTri(p, mb, [p[0], yb], col, 0.97 + (r() - 0.5) * 0.04) + lpTri(q, [q[0], yb], mb, col, 0.95 + (r() - 0.5) * 0.04);
    }
    return s;
  }
  // горы на горизонте: пики, у каждого светлый и тёмный склон
  function lpRidge(W, yb, hmin, hmax, col, seed, gap = 90) {
    const r = rng(seed); let s = '', x = -gap * r();
    while (x < W + gap) {
      const w = gap * (0.8 + r() * 0.9), h = hmin + (hmax - hmin) * r(), px = x + w * (0.35 + r() * 0.3);
      s += lpTri([x, yb], [px, yb - h], [px - w * 0.05, yb], col, 1.08) + lpTri([px - w * 0.05, yb], [px, yb - h], [x + w, yb], col, 0.86);
      if (h > hmax * 0.75) s += lpTri([px, yb - h], [px - w * 0.11, yb - h * 0.78], [px + w * 0.07, yb - h * 0.8], '#F3F1EA', 1);
      x += w * 0.62;
    }
    return s;
  }
  const lpQuad = (a, b, c, d, col, k) => lpTri(a, b, c, col, k) + lpTri(a, c, d, col, k * 0.97);
  // цилиндр спереди: вертикальные грани, свет слева
  function lpCyl(cx, yt, yb, rt, rb, col, n = 6) {
    let s = '';
    for (let i = 0; i < n; i++) {
      const a0 = -Math.PI / 2 + Math.PI * i / n, a1 = a0 + Math.PI / n, am = (a0 + a1) / 2;
      const k = 0.74 + 0.4 * Math.max(0, 0.83 * Math.cos(am) - 0.55 * Math.sin(am));
      s += lpQuad([cx + rt * Math.sin(a0), yt], [cx + rt * Math.sin(a1), yt], [cx + rb * Math.sin(a1), yb], [cx + rb * Math.sin(a0), yb], col, k);
    }
    return s;
  }
  const lpEll = (cx, cy, rx, ry, col, n = 8) => { const q = []; for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2; q.push([cx + Math.cos(t) * rx, cy + Math.sin(t) * ry]); } return lpPoly(q, [cx - rx * 0.2, cy - ry * 0.3], col, () => 0.5, 0.14); };
  // кольцо из граней: оправа очков, ручка кружки
  function lpRing(cx, cy, ro, ri, n, col, a0 = 0, a1 = Math.PI * 2, amp = 0.3) {
    let s = '';
    for (let i = 0; i < n; i++) {
      const u = a0 + (a1 - a0) * i / n, v = a0 + (a1 - a0) * (i + 1) / n, m = (u + v) / 2, k = 1 + (Math.cos(m) * LPL[0] + Math.sin(m) * LPL[1]) * amp;
      s += lpQuad([cx + Math.cos(u) * ro, cy + Math.sin(u) * ro], [cx + Math.cos(v) * ro, cy + Math.sin(v) * ro], [cx + Math.cos(v) * ri, cy + Math.sin(v) * ri], [cx + Math.cos(u) * ri, cy + Math.sin(u) * ri], col, k);
    }
    return s;
  }
  // лист или лепесток: две половины вдоль жилки, к свету светлее
  function lpLeaf(b, t, w, col, fine = 1) {
    const dx = t[0] - b[0], dy = t[1] - b[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L * w, ny = dx / L * w;
    const at = (f, o) => [b[0] + dx * f + nx * o, b[1] + dy * f + ny * o];
    const lit = nx * LPL[0] + ny * LPL[1] > 0, kA = lit ? 1.13 : 0.85, kB = lit ? 0.85 : 1.13;
    if (!fine) return lpTri(b, at(0.42, 1), t, col, kA) + lpTri(b, t, at(0.42, -1), col, kB);
    const a1 = at(0.33, 1), a2 = at(0.68, 0.66), c1 = at(0.33, -1), c2 = at(0.68, -0.66), m = at(0.5, 0);
    return lpTri(b, a1, m, col, kA) + lpTri(a1, a2, m, col, kA * 1.04) + lpTri(a2, t, m, col, kA * 0.97) + lpTri(b, m, c1, col, kB) + lpTri(c1, m, c2, col, kB * 1.05) + lpTri(c2, m, t, col, kB * 0.95);
  }
  const lpLine = (pts, col, w) => `<path d="M${pts.map((q) => f1(q[0]) + ' ' + f1(q[1])).join('L')}" stroke="${col}" stroke-width="${w}" fill="none" stroke-linejoin="bevel"/>`;
  const lpDia = (x, y, r, col) => lpTri([x, y - r], [x - r, y], [x, y + r], col, 1.16) + lpTri([x, y - r], [x, y + r], [x + r, y], col, 0.84);
  // ручка сумки: арка из граней и две ножки вниз
  function lpStrap(x0, W, y0, yb, ye, t, col, n = 7) {
    const cx = x0 + W / 2, rx = W / 2, ry = yb - y0, Q = (u, d) => [cx - Math.cos(u) * (rx - d), yb - Math.sin(u) * (ry - d * 0.9)];
    let s = '';
    for (let i = 0; i < n; i++) { const u = Math.PI * i / n, v = Math.PI * (i + 1) / n, m = (u + v) / 2; s += lpQuad(Q(u, 0), Q(v, 0), Q(v, t), Q(u, t), col, 1 + (-Math.cos(m) * LPL[0] - Math.sin(m) * LPL[1]) * 0.3); }
    s += lpQuad([x0, yb], [x0 + t, yb], [x0 + t, ye], [x0, ye], col, 1.1) + lpQuad([x0 + W - t, yb], [x0 + W, yb], [x0 + W, ye], [x0 + W - t, ye], col, 0.84);
    const mid = []; for (let i = 0; i <= n; i++) mid.push(Q(Math.PI * i / n, t / 2));
    return s + `<path d="M${f1(x0 + t / 2)} ${f1(ye)}L${mid.map((q) => f1(q[0]) + ' ' + f1(q[1])).join('L')}L${f1(x0 + W - t / 2)} ${f1(ye)}" fill="none" stroke="rgba(110,85,50,.38)" stroke-width="${f1(Math.max(0.5, t * 0.08))}" stroke-dasharray="${f1(t * 0.3)} ${f1(t * 0.22)}"/>`;
  }
  // сетка треугольников для мебели и ткани; края по x совпадают, тайл повторяется без шва
  function lpMesh(x0, y0, W, H, nx, ny, col, seed, o = {}) {
    const r = rng(seed), jx = W / nx * 0.32, jy = H / ny * 0.3, gy = o.gy == null ? 0.12 : o.gy, gx = o.gx || 0, va = o.va == null ? 0.07 : o.va, G = [], ey = [];
    for (let j = 0; j <= ny; j++) ey.push(j > 0 && j < ny ? (r() - 0.5) * 2 * jy : 0);
    for (let j = 0; j <= ny; j++) {
      const row = [];
      for (let i = 0; i <= nx; i++) { const ex = i === 0 || i === nx, eY = j === 0 || j === ny; row.push([x0 + W * i / nx + (ex ? 0 : (r() - 0.5) * 2 * jx), y0 + H * j / ny + (ex ? ey[j] : eY ? 0 : (r() - 0.5) * 2 * jy)]); }
      G.push(row);
    }
    let s = '';
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const A = G[j][i], B = G[j][i + 1], C = G[j + 1][i + 1], D = G[j + 1][i], fl = r() < 0.5;
      (fl ? [[A, B, C], [A, C, D]] : [[A, B, D], [B, C, D]]).forEach((t) => {
        const cx = (t[0][0] + t[1][0] + t[2][0]) / 3 - x0, cy = (t[0][1] + t[1][1] + t[2][1]) / 3 - y0;
        s += lpTri(t[0], t[1], t[2], col, 1 + (0.5 - cy / H) * gy * 2 + (0.5 - cx / W) * gx * 2 + (r() - 0.5) * va * 2);
      });
    }
    return s;
  }
  const lpURL = (W, H, body) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${body}</svg>`)}")`;
  // фактуры мебели: тумбочка, полки, подоконник, пол, ткань сумки
  (function lpSkin() {
    const st = document.documentElement.style, set = (k, W, H, body) => st.setProperty(k, lpURL(W, H, body));
    set('--lp-ntop', 124, 10, lpMesh(0, 0, 124, 4, 9, 1, '#C99466', 11, { gy: 0.04 }) + lpMesh(0, 4, 124, 6, 9, 1, '#93603A', 12, { gy: 0.05 }));
    set('--lp-nbody', 112, 56, lpMesh(0, 0, 112, 56, 6, 3, '#6A4128', 13, { gy: 0.1, gx: 0.06 }));
    set('--lp-drawer', 100, 36, lpMesh(0, 0, 100, 36, 5, 2, '#7E4F31', 14, { gy: 0.1, gx: 0.05 }));
    set('--lp-board', 140, 10, lpMesh(0, 0, 140, 3.4, 7, 1, '#4D567A', 15, { gy: 0.02 }) + lpMesh(0, 3.4, 140, 6.6, 7, 1, '#2E3449', 16, { gy: 0.06 }));
    set('--lp-sill', 120, 14, lpMesh(0, 0, 120, 4.5, 6, 1, '#F2EDE2', 17, { gy: 0.02, va: 0.03 }) + lpMesh(0, 4.5, 120, 9.5, 6, 1, '#CFC6B5', 18, { gy: 0.06, va: 0.04 }));
    set('--lp-floor', 128, 14, lpMesh(0, 0, 64, 14, 3, 2, '#4C3B34', 19, { gy: 0.1 }) + lpMesh(64, 0, 64, 14, 3, 2, '#473731', 20, { gy: 0.1 }) + '<path d="M0 0H128V1.2H0Z" fill="#6A5348"/><path d="M63.3 0H64.4V14H63.3ZM127 0H128V14H127Z" fill="#2B211D"/>');
    const gus = (c1, c2) => lpTri([0, 250], [0, 212], [30, 250], c1, 1) + lpTri([300, 250], [300, 212], [270, 250], c2, 1);
    set('--lp-tote', 300, 250, lpMesh(0, 0, 300, 250, 8, 7, '#ECE2CC', 21, { gy: 0.07, gx: 0.03, va: 0.035 }) + gus('#DCCFB2', '#D3C5A6'));
    set('--lp-toteb', 300, 250, lpMesh(0, 0, 300, 250, 8, 7, '#E1D5BA', 22, { gy: 0.07, gx: -0.03, va: 0.035 }) + gus('#D3C5A6', '#CBBC9C'));
  })();
  // сюжетные обложки (covers.js): у особой книги четыре кадра, они сменяются по ходу чтения
  const COV = window.COVERS || {};
  const covStage = (C, p) => { let n = 0; C.s.forEach((t, i) => { if (p + 1e-6 >= t) n = i; }); return n; };
  const covFrame = (k, p) => `<svg viewBox="0 0 100 100">${COV[k].f[covStage(COV[k], p)]}</svg>`;
  const CV_T = 0.9, CV_F = 0.8, CV_0 = 0.45;
  // el — сколько секунд назад начался показ: сборка проигрывается с первого кадра до текущего
  function covSVG(k, p, el) {
    const C = COV[k], n = covStage(C, p);
    if (typeof el !== 'number' || n === 0 || el > CV_0 + n * CV_T + CV_F || reduceMo()) return `<span class="art cov" aria-hidden="true"><svg viewBox="0 0 100 100">${C.f[n]}</svg></span>`;
    let h = '';
    for (let i = 0; i <= n; i++) {
      const an = [];
      if (i > 0) an.push(`cvIn ${CV_F}s ease-in-out ${(CV_0 + (i - 1) * CV_T - el).toFixed(2)}s both`);
      if (i < n) an.push(`cvOff .01s linear ${(CV_0 + i * CV_T + CV_F - el).toFixed(2)}s forwards`);
      h += `<svg viewBox="0 0 100 100"${an.length ? ` style="animation:${an.join(',')}"` : ''}>${C.f[i]}</svg>`;
    }
    return `<span class="art cov" aria-hidden="true">${h}</span>`;
  }
  // книга узнаёт свою обложку по названию и автору: оба должны почти совпасть
  const covNorm = (s) => normT(s).replace(/[\u0456\u0457]/g, 'и').replace(/\u0454/g, 'е').replace(/\u0491/g, 'г');
  const bigr = (s) => { const m = new Map(); for (let i = 0; i < s.length - 1; i++) { const g = s.slice(i, i + 2); m.set(g, (m.get(g) || 0) + 1); } return m; };
  const dice = (x, y) => { if (x === y) return 1; if (x.length < 2 || y.length < 2) return 0; const A = bigr(x), B = bigr(y); let n = 0; for (const [g, c] of A) n += Math.min(c, B.get(g) || 0); return 2 * n / (x.length + y.length - 2); };
  const CMC = new Map();
  function covMatch(title, author) {
    const t = covNorm(cvT(title)), au = covNorm(author);
    if (t.length < 3) return null;
    const key = t + '|' + au; if (CMC.has(key)) return CMC.get(key);
    const aw = au.split(' ').filter((w) => w.length > 3);
    let best = null, bs = 0;
    for (const k in COV) {
      const M = COV[k].m; if (!M) continue;
      const ts = Math.max(...M[0].map((x) => dice(t, covNorm(x))));
      if (ts < 0.86) continue;
      const ok = aw.length ? M[1].some((s) => covNorm(s).split(' ').some((x) => x.length > 3 && aw.some((w) => dice(w, x) >= 0.8))) : ts >= 0.97;
      if (ok && ts > bs) { bs = ts; best = k; }
    }
    CMC.set(key, best); return best;
  }
  // какая особая обложка подходит книге — без учёта выбора человека
  const covCand = (b) => { if (!b) return null; if (b.cov && COV[b.cov]) return b.cov; const w = workOf(b); if (w && COV[w]) return w; if (b.classic && COV[b.classic]) return b.classic; return b.title ? covMatch(b.title, b.author) : null; };
  // своя классика и книги из подборок получают обложку сразу, загруженный файл — после вопроса
  const covAuto = (b) => !!(b.classic || b.paper || b.ill === true);
  const illOf = (b) => { if (!b || b.ill === false) return null; const k = covCand(b); return k && (covAuto(b) || b.cov === k) ? k : null; };
  const covOffer = (b) => (b && b.ill == null && !b.cov && !covAuto(b) && covCand(b)) || null;
  // показ обложки на экране книги: отсчёт идёт с момента, как книгу открыли
  function covPlay(b) { const key = V.nav + ':' + b.id; if (ui.cvKey !== key) { ui.cvKey = key; ui.cvT0 = Date.now(); } return (Date.now() - ui.cvT0) / 1000; }
  const covAsk = (b) => { const k = covOffer(b); return k ? `<div class="covask"><span class="mc" aria-hidden="true" style="background:${esc(COV[k].c)}">${covSVG(k, 1)}</span><b>Есть сюжетная обложка</b><button class="btn s sm" data-act="cov-no" data-id="${esc(b.id)}">Нет</button><button class="btn p sm" data-act="cov-yes" data-id="${esc(b.id)}">Поставить</button></div>` : ''; };
  const coverP = (b) => (!b.status || b.reads > 0 || b.status === 'shelf') ? 1 : Math.min(1, Math.max(0, (b.pos && b.pos.pct) || 0));
  // на обложку идёт короткое название: без подзаголовка и не длиннее 44 знаков
  const COVER_MAX = 44;
  function cvT(t) {
    let s = String(t || '').replace(/\s+/g, ' ').trim();
    const m = s.match(/^(.{4,}?)(?:\.\s|:\s|\s\(|\s\[)(.*)$/);
    const VOL = /^(том|часть|книга|выпуск|vol\.?|part|book)(?=[\s\d]|$)/i;
    if (m && m[2].length >= 6 && !VOL.test(m[2]) && !VOL.test(m[1])) s = m[1].replace(/[.:]$/, '');
    if (s.length > COVER_MAX) { let c = s.slice(0, COVER_MAX - 1); const sp = c.lastIndexOf(' '); if (sp > 24) c = c.slice(0, sp); s = c.replace(/[\s,.;:—–-]+$/, '') + '…'; }
    return s;
  }
  const cvA = (a) => { const s = String(a || '').replace(/\s+/g, ' ').trim(); if (s.length <= 40) return s; let c = s.slice(0, 39); const sp = c.lastIndexOf(' '); if (sp > 20) c = c.slice(0, sp); return c.replace(/[\s,.;:—–-]+$/, '') + '…'; };

  const COLORS = ['#EBA48A', '#F4B6A6', '#F6C9A0', '#E8CBA6', '#F3D58C', '#CFDB8F', '#B9D7A0', '#A8DCC3', '#8ECFCB', '#A9CBEA', '#93B2E4', '#B7C4D6', '#C9B8F0', '#DDB7E6', '#F2B8D2', '#C9C2B4'];
  const NC = COLORS.length;
  // знаки на корешке и обложке
  const MARKS = ['dot', 'diamond', 'band', 'band2', 'star', 'moon', 'heart', 'ring', 'tri', 'cross', 'leaf', 'drop', 'sun', 'flower', 'wave'];
  const MARKN = { dot: 'Точка', diamond: 'Ромб', band: 'Полоса', band2: 'Две полосы', star: 'Звезда', moon: 'Луна', heart: 'Сердце', ring: 'Кольцо', tri: 'Треугольник', cross: 'Крест', leaf: 'Лист', drop: 'Капля', sun: 'Солнце', flower: 'Цветок', wave: 'Волна' };
  const isBand = (m) => m === 'band' || m === 'band2';
  // размер знака на маленьких обложках (карточка книги, тумбочка)
  const mkSt = (m, s) => isBand(m) ? (m === 'band' ? `height:${Math.round(s * 0.6)}px` : '') : m === 'diamond' ? `width:${s - 2}px;height:${s - 2}px;margin-left:-${(s - 2) / 2}px` : `width:${s}px;height:${s}px;margin-left:-${s / 2}px`;
  const gText = (g) => (g < 10 ? (Math.round(g * 10) / 10).toFixed(1).replace('.', ',').replace(',0', '') : num(g)) + ' г';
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
    note: svg('M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7zM7 3v18M4 7h3M4 12h3M4 17h3M11 8h5M11 12h5'),
    sort: svg('M7 4v16M4 17l3 3 3-3M17 20V4M14 7l3-3 3 3', 16, 2),
    quote: svg('M7 8h4v5c0 2.5-1.5 4-4 5M15 8h4v5c0 2.5-1.5 4-4 5'),
    user: '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>',
    pin: '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 2.5l4 6 4-6"/><circle cx="12" cy="15" r="6"/><path d="M12 12l.9 1.9 2 .3-1.5 1.4.4 2-1.8-1-1.8 1 .4-2-1.5-1.4 2-.3z" fill="currentColor" stroke-width="1"/></svg>'
  };
  // значки — эмалевые пины: только сам символ, золотой ободок, эмаль; неполученный — оттиск в бархате
  const GOLD = '#E9C96F', GOLD2 = '#B8893A';
  const petals = (n, cy, rx, ry) => Array.from({ length: n }, (_, i) => `<ellipse cx="50" cy="${cy}" rx="${rx}" ry="${ry}" transform="rotate(${i * 360 / n} 50 50)"/>`).join('');
  const laurel = (() => {
    let l = '';
    for (let i = 0; i < 6; i++) {
      for (const sd of [-1, 1]) {
        const deg = sd < 0 ? 238 - i * 26 : -58 + i * 26, a = deg * Math.PI / 180, x = 50 + 33 * Math.cos(a), y = 49 + 33 * Math.sin(a), rot = deg + (sd < 0 ? 28 : -28);
        l += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="5" ry="10" transform="rotate(${rot.toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`;
      }
    }
    return l;
  })();
  const PIN = {
    feather: { n: 'Перо', s: '<path d="M74 12C50 16 30 36 27 68L24 87L35 78C58 74 76 50 74 12Z"/>',
      d: () => `<path d="M26 85L64 27" stroke="${GOLD}" stroke-width="2.6" stroke-linecap="round" fill="none"/><path d="M41 62L52 60M47 53L60 49M53 44L66 40M58 36L70 30M38 66L31 60M44 57L35 51M50 48L41 42" stroke="rgba(255,255,255,.28)" stroke-width="1.5" stroke-linecap="round" fill="none"/>` },
    sunflower: { n: 'Подсолнух', s: petals(12, 21, 7.5, 13) + '<circle cx="50" cy="50" r="17"/>',
      f: () => `<g fill="#F2C443">${petals(12, 21, 7.5, 13)}</g><circle cx="50" cy="50" r="17" fill="#6B4A2B"/>`,
      d: () => `<g fill="${GOLD}">${[[50, 42], [43, 46], [57, 46], [43, 54], [57, 54], [50, 58], [50, 50]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.7"/>`).join('')}</g><circle cx="50" cy="50" r="17" fill="none" stroke="${GOLD}" stroke-width="2"/>` },
    mill: { n: 'Мельница', s: '<path d="M37 90L43 52H57L63 90Z"/><path d="M39 55L50 42L61 55Z"/>' + [20, 110, 200, 290].map((a) => `<path d="M48 47L47 13L57 15L53 47Z" transform="rotate(${a} 50 47)"/>`).join(''),
      f: (c) => `<path d="M37 90L43 52H57L63 90Z" fill="#F2EFE8"/><g fill="${c}">${[20, 110, 200, 290].map((a) => `<path d="M48 47L47 13L57 15L53 47Z" transform="rotate(${a} 50 47)"/>`).join('')}</g><path d="M39 55L50 42L61 55Z" fill="#8A3B2E"/>`,
      d: () => `<g stroke="rgba(255,255,255,.4)" stroke-width="1.2" fill="none">${[20, 110, 200, 290].map((a) => `<path d="M50 40L51 18M49.5 33H55M49.5 25H55.5" transform="rotate(${a} 50 47)"/>`).join('')}</g><path d="M46.5 90V81a3.5 3.5 0 0 1 7 0V90Z" fill="#6B4A2B"/><circle cx="50" cy="47" r="3.2" fill="${GOLD}"/>` },
    cup: { n: 'Чашка', s: '<path d="M21 38H70V56C70 71 60 80 45.5 80C31 80 21 71 21 56Z"/><path d="M68 43C85 41 87 67 68 67V59C77 59 77 51 68 51Z"/><ellipse cx="46" cy="84" rx="33" ry="6"/>',
      f: (c) => `<ellipse cx="46" cy="84" rx="33" ry="6" fill="#F2EFE8"/><path d="M68 43C85 41 87 67 68 67V59C77 59 77 51 68 51Z" fill="${c}"/><path d="M21 38H70V56C70 71 60 80 45.5 80C31 80 21 71 21 56Z" fill="${c}"/>`,
      d: () => `<path d="M21 46H70" stroke="${GOLD}" stroke-width="2.6"/><path d="M36 31C32 25 40 21 36 14M49 31C45 25 53 21 49 14" stroke="${GOLD}" stroke-width="2.8" stroke-linecap="round" fill="none"/><path d="M30 56C31 64 36 70 42 72" stroke="rgba(255,255,255,.3)" stroke-width="2" stroke-linecap="round" fill="none"/>` },
    tower: { n: 'Башня', s: '<path d="M50 8L53.5 26L57.5 48L64 70L77 90H60C58 82 54.5 77 50 77C45.5 77 42 82 40 90H23L36 70L42.5 48L46.5 26Z"/>',
      d: () => `<path d="M41 48H59M34 70H66M45.5 27H54.5" stroke="${GOLD}" stroke-width="2.6" stroke-linecap="round"/><path d="M46 31L54 44M54 31L46 44M44 53L56 66M56 53L44 66" stroke="rgba(255,255,255,.3)" stroke-width="1.3"/>` },
    cat: { n: 'Кот', s: '<path d="M30 88C26 72 28 58 38 50C31 45 30 36 33 30L35 13L44 23H56L65 13L67 30C70 36 69 45 62 50C72 58 74 72 70 88Z"/><path d="M68 87C85 87 91 72 85 60L80 63C84 72 80 81 68 81Z"/>',
      f: () => '<g fill="#2B2733"><path d="M30 88C26 72 28 58 38 50C31 45 30 36 33 30L35 13L44 23H56L65 13L67 30C70 36 69 45 62 50C72 58 74 72 70 88Z"/><path d="M68 87C85 87 91 72 85 60L80 63C84 72 80 81 68 81Z"/></g>',
      d: (c) => `<ellipse cx="43" cy="35" rx="3.3" ry="4" fill="#F3D58C"/><ellipse cx="57" cy="35" rx="3.3" ry="4" fill="#F3D58C"/><path d="M43 32V38M57 32V38" stroke="#2B2733" stroke-width="1.6" stroke-linecap="round"/><path d="M48 42H52L50 44.5Z" fill="#E59A9A"/><path d="M41 51L50 55L59 51V60L50 55L41 60Z" fill="${c}" stroke="${GOLD}" stroke-width="1.2" stroke-linejoin="round"/>` },
    ship: { n: 'Кораблик', s: '<path d="M15 66H85L74 81H27Z"/><path d="M48 20V62H23C30 49 40 33 48 20Z"/><path d="M53 27V62H75C71 49 62 37 53 27Z"/><path d="M48.3 11H52.7V66H48.3Z"/><path d="M52 10L66 14L52 18Z"/>',
      f: (c) => `<g fill="#F2EFE8"><path d="M48 20V62H23C30 49 40 33 48 20Z"/><path d="M53 27V62H75C71 49 62 37 53 27Z"/></g><path d="M15 66H85L74 81H27Z" fill="${c}"/><path d="M48.3 11H52.7V66H48.3Z" fill="${GOLD2}"/><path d="M52 10L66 14L52 18Z" fill="#A8473A"/>`,
      d: () => `<path d="M17 90q8-5 16 0t16 0t16 0t16 0" stroke="${GOLD}" stroke-width="2.6" fill="none" stroke-linecap="round"/><g fill="${GOLD}"><circle cx="38" cy="73" r="2"/><circle cx="50" cy="73" r="2"/><circle cx="62" cy="73" r="2"/></g>` },
    eye: { n: 'Глаз', s: '<path d="M7 50C24 23 76 23 93 50C76 77 24 77 7 50Z"/>',
      f: () => '<path d="M7 50C24 23 76 23 93 50C76 77 24 77 7 50Z" fill="#F2EFE8"/>',
      d: (c) => `<circle cx="50" cy="50" r="16" fill="${c}"/><circle cx="50" cy="50" r="16" fill="none" stroke="${GOLD}" stroke-width="2"/><circle cx="50" cy="50" r="7" fill="#1E2230"/><circle cx="45" cy="45" r="3" fill="#fff" opacity=".85"/>` },
    anchor: { n: 'Якорь', s: '<path fill-rule="evenodd" d="M50 7a10 10 0 1 1 0 20a10 10 0 1 1 0-20Zm0 5.5a4.5 4.5 0 1 0 0 9a4.5 4.5 0 1 0 0-9Z"/><path d="M45.5 25H54.5V83H45.5Z"/><path d="M29 32H71V40H29Z"/><path d="M13 57L25 53C27 70 37 79 50 80C63 79 73 70 75 53L87 57C83 78 68 89 50 90C32 89 17 78 13 57Z"/>',
      d: () => `<g fill="${GOLD}"><circle cx="34" cy="36" r="1.8"/><circle cx="66" cy="36" r="1.8"/></g><path d="M50 30V78" stroke="rgba(255,255,255,.28)" stroke-width="1.6"/>` },
    laurel: { n: 'Венок', s: laurel + '<path d="M41 80L50 87L59 80L62 92L50 87L38 92Z"/>',
      f: (c) => `<g fill="#3E7A5A">${laurel}</g><path d="M41 80L50 87L59 80L62 92L50 87L38 92Z" fill="${c}"/>`,
      d: (c) => `<circle cx="50" cy="48" r="13" fill="${GOLD}"/><circle cx="50" cy="48" r="9.5" fill="${c}"/><path d="M50 42l1.8 3.8 4.2.5-3.1 2.9.8 4.1-3.7-2-3.7 2 .8-4.1-3.1-2.9 4.2-.5z" fill="${GOLD}"/>` },
    crescent: { n: 'Месяц', s: '<path d="M58 11A39 39 0 1 0 89 67A31 31 0 1 1 58 11Z"/><path d="M75 17l3 7 7.5.6-5.7 4.9 1.8 7.3-6.6-4-6.6 4 1.8-7.3-5.7-4.9 7.5-.6z"/>',
      f: () => '<path d="M58 11A39 39 0 1 0 89 67A31 31 0 1 1 58 11Z" fill="#F3D58C"/><path d="M75 17l3 7 7.5.6-5.7 4.9 1.8 7.3-6.6-4-6.6 4 1.8-7.3-5.7-4.9 7.5-.6z" fill="#F2EFE8"/>',
      d: () => '<g fill="rgba(107,74,43,.18)"><circle cx="30" cy="56" r="4"/><circle cx="40" cy="74" r="2.6"/><circle cx="26" cy="40" r="2.2"/></g>' },
    lens: { n: 'Лупа', s: '<circle cx="42" cy="40" r="29"/><path d="M59 62L66 55L91 80A5 5 0 0 1 84 87Z"/>',
      f: (c) => `<path d="M59 62L66 55L91 80A5 5 0 0 1 84 87Z" fill="#6B4A2B"/><circle cx="42" cy="40" r="29" fill="${c}"/><circle cx="42" cy="40" r="21" fill="#CFE6F3"/>`,
      d: () => `<circle cx="42" cy="40" r="21" fill="none" stroke="${GOLD}" stroke-width="2"/><path d="M29 33a15 15 0 0 1 11-9" stroke="#fff" stroke-width="3.2" fill="none" stroke-linecap="round" opacity=".85"/><path d="M63 63l21 21" stroke="rgba(255,255,255,.25)" stroke-width="1.6"/>` },
    fan: { n: 'Веер', s: '<path d="M50 84L1.1 61.2A54 54 0 0 1 98.9 61.2Z"/><circle cx="50" cy="84" r="6"/>',
      f: (c) => `<path d="M50 84L1.1 61.2A54 54 0 0 1 98.9 61.2Z" fill="${c}"/><path d="M50 84L13.75 67.1A40 40 0 0 1 86.25 67.1Z" fill="#F2EFE8"/><circle cx="50" cy="58" r="7.5" fill="${c}"/>`,
      d: () => `<g stroke="rgba(30,34,48,.2)" stroke-width="1.2">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => { const a = (205 + k * 13) * Math.PI / 180; return `<path d="M50 84L${(50 + 53 * Math.cos(a)).toFixed(1)} ${(84 + 53 * Math.sin(a)).toFixed(1)}"/>`; }).join('')}</g><circle cx="50" cy="84" r="4" fill="${GOLD}"/>` },
    rocket: { n: 'Ракета', s: '<path d="M50 5C65 17 69 39 66 64H34C31 39 35 17 50 5Z"/><path d="M35 50L19 75L34 71Z"/><path d="M65 50L81 75L66 71Z"/><path d="M40 63H60L57 72H43Z"/><path d="M44 73H56C56 84 50 93 50 95C50 93 44 84 44 73Z"/>',
      f: (c) => `<path d="M44 73H56C56 84 50 93 50 95C50 93 44 84 44 73Z" fill="#F3B54A"/><path d="M40 63H60L57 72H43Z" fill="#3D4152"/><g fill="${c}"><path d="M35 50L19 75L34 71Z"/><path d="M65 50L81 75L66 71Z"/></g><path d="M50 5C65 17 69 39 66 64H34C31 39 35 17 50 5Z" fill="#F2EFE8"/><path d="M50 5C58 11 62 18 64 26H36C38 18 42 11 50 5Z" fill="${c}"/>`,
      d: () => `<circle cx="50" cy="41" r="8" fill="#A9CBEA"/><circle cx="50" cy="41" r="8" fill="none" stroke="${GOLD}" stroke-width="2.4"/><circle cx="47.5" cy="38.5" r="2.2" fill="#fff" opacity=".8"/><path d="M38 56H62" stroke="${GOLD}" stroke-width="2"/><path d="M47 75H53C53 81 50 86 50 87C50 86 47 81 47 75Z" fill="#FFF3C4"/>` },
    castle: { n: 'Замок', s: '<path d="M22 90V52H78V90Z"/><path d="M15 90V38H33V90Z"/><path d="M13 39L24 13L35 39Z"/><path d="M67 90V32H85V90Z"/><path d="M65 33L76 7L87 33Z"/><path d="M41 52V30H59V52Z"/><path d="M39 31L50 11L61 31Z"/>',
      f: (c) => `<g fill="#F2EFE8"><path d="M22 90V52H78V90Z"/><path d="M15 90V38H33V90Z"/><path d="M67 90V32H85V90Z"/><path d="M41 52V30H59V52Z"/></g><g fill="${c}"><path d="M13 39L24 13L35 39Z"/><path d="M65 33L76 7L87 33Z"/><path d="M39 31L50 11L61 31Z"/></g>`,
      d: () => `<path d="M43 90V77a7 7 0 0 1 14 0V90Z" fill="#6B4A2B"/><g fill="#3D4152"><rect x="21.5" y="46" width="5" height="8" rx="2.5"/><rect x="73.5" y="41" width="5" height="8" rx="2.5"/><rect x="47.5" y="37" width="5" height="8" rx="2.5"/><rect x="30" y="62" width="5" height="7" rx="2.5"/><rect x="65" y="62" width="5" height="7" rx="2.5"/></g><path d="M22 57H78" stroke="${GOLD}" stroke-width="2"/><g stroke="${GOLD}" stroke-width="1.6" fill="none" stroke-linecap="round"><path d="M24 13V5l6 2.5-6 2.5"/><path d="M76 7V1"/><path d="M50 11V4l6 2.5-6 2.5"/></g>` },
    // для своих подборок
    star: { n: 'Звезда', s: '<path d="M50 8l11.5 24.5 26.5 3-19.5 18.5 5 26.5-23.5-13-23.5 13 5-26.5-19.5-18.5 26.5-3z"/>',
      d: () => '<path d="M50 20l7 15" stroke="rgba(255,255,255,.35)" stroke-width="2" stroke-linecap="round"/>' },
    heart: { n: 'Сердце', s: '<path d="M50 88C18 64 8 48 8 32C8 18 19 9 31 9C40 9 46 14 50 21C54 14 60 9 69 9C81 9 92 18 92 32C92 48 82 64 50 88Z"/>',
      d: () => '<path d="M22 30C22 23 27 19 32 19" stroke="rgba(255,255,255,.4)" stroke-width="3" stroke-linecap="round" fill="none"/>' },
    key: { n: 'Ключ', s: '<path fill-rule="evenodd" d="M50 7a19 19 0 1 1 0 38a19 19 0 1 1 0-38Zm0 10a9 9 0 1 0 0 18a9 9 0 1 0 0-18Z"/><path d="M45 42H55V91H45Z"/><path d="M55 66H69V73H55Z"/><path d="M55 80H65V87H55Z"/>',
      d: () => `<path d="M50 48V86" stroke="rgba(255,255,255,.3)" stroke-width="1.6"/><circle cx="50" cy="26" r="13" fill="none" stroke="${GOLD}" stroke-width="1.6" stroke-dasharray="2 3"/>` },
    leaf: { n: 'Лист', s: '<path d="M16 86C14 45 40 15 87 13C87 58 60 86 16 86Z"/>',
      d: () => `<path d="M18 84C38 64 58 42 80 20" stroke="${GOLD}" stroke-width="2.4" stroke-linecap="round" fill="none"/><path d="M40 62L36 46M52 50L50 32M62 40L62 26M40 62L58 64M52 50L68 52" stroke="rgba(255,255,255,.3)" stroke-width="1.5" stroke-linecap="round" fill="none"/>` },
    flower: { n: 'Цветок', s: [0, 72, 144, 216, 288].map((a) => `<circle cx="50" cy="27" r="16" transform="rotate(${a} 50 50)"/>`).join('') + '<circle cx="50" cy="50" r="12"/>',
      d: () => `<circle cx="50" cy="50" r="12" fill="#F3D58C"/><circle cx="50" cy="50" r="12" fill="none" stroke="${GOLD}" stroke-width="2"/><g fill="${GOLD2}"><circle cx="46" cy="47" r="1.6"/><circle cx="54" cy="48" r="1.6"/><circle cx="50" cy="54" r="1.6"/></g>` },
    crown: { n: 'Корона', s: '<path d="M14 72L9 28L32 48L50 15L68 48L91 28L86 72Z"/><path d="M14 77H86V89H14Z"/>',
      d: () => `<g fill="${GOLD}"><circle cx="9" cy="28" r="4"/><circle cx="50" cy="15" r="4.5"/><circle cx="91" cy="28" r="4"/></g><g fill="#F2EFE8"><circle cx="32" cy="83" r="2.6"/><circle cx="50" cy="83" r="2.6"/><circle cx="68" cy="83" r="2.6"/></g><path d="M18 72H82" stroke="${GOLD}" stroke-width="2.4"/>` },
    bird: { n: 'Птица', s: '<path d="M8 52C20 44 32 44 42 50C46 34 58 22 80 18C71 28 66 39 64 50C74 52 83 58 92 70C78 67 64 67 54 70C44 79 28 82 12 78C23 73 31 67 35 61C26 60 16 58 8 52Z"/>',
      d: () => '<circle cx="28" cy="52" r="2.2" fill="#1E2230"/><path d="M8 52L2 50L8 55Z" fill="#F3D58C"/><path d="M46 52C52 40 62 32 74 26M50 62C58 60 70 62 80 66" stroke="rgba(255,255,255,.3)" stroke-width="1.6" fill="none" stroke-linecap="round"/>' },
    book: { n: 'Книга', s: '<path d="M7 26C23 20 37 22 50 31C63 22 77 20 93 26V80C77 74 63 76 50 85C37 76 23 74 7 80Z"/>',
      f: (c) => `<path d="M7 26C23 20 37 22 50 31C63 22 77 20 93 26V80C77 74 63 76 50 85C37 76 23 74 7 80Z" fill="${c}"/><path d="M14 31C26 27 37 29 47 36V76C37 70 26 69 14 72Z" fill="#F2EFE8"/><path d="M86 31C74 27 63 29 53 36V76C63 70 74 69 86 72Z" fill="#F2EFE8"/>`,
      d: () => `<path d="M50 33V83" stroke="${GOLD}" stroke-width="2.4"/><path d="M20 42C28 40 35 41 42 45M20 51C28 49 35 50 42 54M20 60C28 58 35 59 42 63M58 45C65 41 72 40 80 42M58 54C65 50 72 49 80 51M58 63C65 59 72 58 80 60" stroke="rgba(30,34,48,.25)" stroke-width="1.5" fill="none" stroke-linecap="round"/>` }
  };
  const OWN_E = ['star', 'heart', 'key', 'leaf', 'flower', 'crown', 'bird', 'book'];
  const OWN_C = ['#A8473A', '#C8783A', '#B08A1E', '#3E7A5A', '#1F6F78', '#2F5C8A', '#6B4FA0', '#A04F7A'];
  let pinN = 0;
  function pinSVG(e, c, on, size, cls = '') {
    const E = PIN[e] || PIN.star;
    if (!on) return `<svg class="pin off ${cls}" aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 100 100"><g fill="rgba(0,0,0,.34)" stroke="rgba(0,0,0,.3)" stroke-width="6" stroke-linejoin="round">${E.s}</g><g fill="none" stroke="rgba(255,255,255,.08)" stroke-width="1.4" stroke-linejoin="round" transform="translate(.9 1.4)">${E.s}</g></svg>`;
    const id = 'pc' + (++pinN);
    return `<svg class="pin ${cls}" aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 100 100"><defs><clipPath id="${id}">${E.s}</clipPath></defs>
      <g fill="${GOLD2}" stroke="${GOLD2}" stroke-width="10" stroke-linejoin="round" transform="translate(0 1.6)">${E.s}</g>
      <g fill="${GOLD}" stroke="${GOLD}" stroke-width="7.5" stroke-linejoin="round">${E.s}</g>
      <g fill="none" stroke="#FFF3C4" stroke-width="1.6" stroke-linejoin="round" opacity=".7" transform="translate(-.9 -1.1)">${E.s}</g>
      ${E.f ? E.f(c) : `<g fill="${c}">${E.s}</g>`}${E.d ? E.d(c) : ''}
      <g clip-path="url(#${id})"><ellipse cx="30" cy="22" rx="40" ry="20" fill="rgba(255,255,255,.16)" transform="rotate(-25 30 22)"/></g></svg>`;
  }
  // значок в 3D: эмаль спереди, металлический бортик, игла и застёжка-бабочка сзади
  function pin3dHTML(c, on) {
    const E = PIN[c.e] || PIN.star, S = 190, L = 10, dz = 1.15, zb = L * dz;
    const metal = on ? ['#C79A45', '#A57B32'] : ['#4A5066', '#3E4458'];
    const edge = (k) => `<div class="p3l" style="transform:translateZ(${(-k * dz).toFixed(2)}px)"><svg width="${S}" height="${S}" viewBox="0 0 100 100"><g fill="${metal[k % 2]}" stroke="${metal[k % 2]}" stroke-width="9.5" stroke-linejoin="round">${E.s}</g></svg></div>`;
    const front = on ? pinSVG(c.e, c.c, true, S, 'p3pin')
      : `<svg class="p3pin" width="${S}" height="${S}" viewBox="0 0 100 100"><g fill="#555B73" stroke="#61677F" stroke-width="9.5" stroke-linejoin="round">${E.s}</g><g fill="#474C62">${E.s}</g><g fill="none" stroke="rgba(242,239,232,.28)" stroke-width="1.2" stroke-dasharray="3 3" stroke-linejoin="round">${E.s}</g></svg>`;
    const gid = 'p3g' + (++pinN);
    const back = `<svg width="${S}" height="${S}" viewBox="0 0 100 100"><defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${on ? '#E9C96F' : '#6A7088'}"/><stop offset=".55" stop-color="${on ? '#B48A3C' : '#4E546A'}"/><stop offset="1" stop-color="${on ? '#8E6A2A' : '#3E4458'}"/></linearGradient></defs><g transform="translate(100 0) scale(-1 1)"><g fill="url(#${gid})" stroke="url(#${gid})" stroke-width="9.5" stroke-linejoin="round">${E.s}</g></g></svg>`;
    const mask = "url('data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><g stroke="#000" stroke-width="9" stroke-linejoin="round">${E.s}</g></svg>`) + "')";
    let layers = '';
    for (let k = 1; k < L; k++) layers += edge(k);
    return `<div class="p3st" id="p3st" role="img" aria-label="Значок «${esc(c.t)}» — поверни пальцем"><div class="p3sh" aria-hidden="true"></div><div class="p3" id="p3" style="width:${S}px;height:${S}px">
      ${layers}<div class="p3l p3back" style="transform:translateZ(${(-zb).toFixed(2)}px) rotateY(180deg)">${back}</div>
      <i class="p3post" style="transform:translateZ(${(-zb - 13).toFixed(1)}px) rotateX(90deg)"></i><i class="p3post" style="transform:translateZ(${(-zb - 13).toFixed(1)}px) rotateX(90deg) rotateY(90deg)"></i>
      <span class="p3clutch" style="transform:translateZ(${(-zb - 20).toFixed(1)}px)"><svg width="34" height="22" viewBox="0 0 34 22"><path d="M17 11C12 1 3 2 2.5 8C2 14 10 18 17 11ZM17 11C22 1 31 2 31.5 8C32 14 24 18 17 11Z" fill="${on ? '#C9A24E' : '#5A6078'}"/><circle cx="17" cy="11" r="3.6" fill="${on ? '#E9C96F' : '#6A7088'}"/></svg></span>
      <div class="p3l p3front" style="transform:translateZ(.6px)">${front}<i class="p3gloss" style="-webkit-mask-image:${mask};mask-image:${mask}"></i></div></div></div>`;
  }
  function pin3dStart() {
    const st = $('#p3st'), el = $('#p3'); if (!st || !el) return;
    const S = { rx: -10, ry: -30, vx: 0, vy: 0, drag: null, idle: 0 };
    const apply = () => { el.style.transform = `rotateX(${S.rx.toFixed(2)}deg) rotateY(${S.ry.toFixed(2)}deg)`; const g = ((S.ry % 360) + 360) % 360; el.style.setProperty('--gx', (g / 360 * 260 - 80).toFixed(1) + '%'); el.style.setProperty('--gy', (50 + S.rx).toFixed(1) + '%'); };
    st.addEventListener('pointerdown', (e) => { try { st.setPointerCapture(e.pointerId); } catch (er) {} S.drag = { x: e.clientX, y: e.clientY, t: performance.now() }; S.vx = S.vy = 0; st.classList.add('grab'); });
    st.addEventListener('pointermove', (e) => {
      if (!S.drag) return;
      const now = performance.now(), dt = Math.max(8, now - S.drag.t), dx = e.clientX - S.drag.x, dy = e.clientY - S.drag.y;
      S.ry += dx * 0.6; S.rx = Math.max(-70, Math.min(70, S.rx - dy * 0.45));
      S.vy = 0.6 * (dx * 0.6 / dt * 16) + 0.4 * S.vy; S.vx = 0.6 * (-dy * 0.45 / dt * 16) + 0.4 * S.vx;
      S.drag = { x: e.clientX, y: e.clientY, t: now }; apply();
    });
    const up = () => { if (!S.drag) return; S.drag = null; S.idle = performance.now(); st.classList.remove('grab'); };
    st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up);
    st.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
    const still = reduceMo();
    const loop = (now) => {
      if (!document.body.contains(el)) return;
      if (!S.drag) {
        if (Math.abs(S.vx) + Math.abs(S.vy) > 0.06) { S.ry += S.vy; S.rx = Math.max(-70, Math.min(70, S.rx + S.vx)); S.vx *= 0.94; S.vy *= 0.94; S.idle = now; }
        else if (!still && now - S.idle > 1500) {
          const base = Math.round(S.ry / 360) * 360, tY = base - 24 + Math.sin(now / 1500) * 18, tX = -10 + Math.sin(now / 2100) * 7;
          S.ry += (tY - S.ry) * 0.035; S.rx += (tX - S.rx) * 0.035;
        }
        apply();
      }
      requestAnimationFrame(loop);
    };
    apply(); requestAnimationFrame(loop);
  }
  // книга на экране книги: тянешь — крутится в обе стороны, отпустишь — докрутится по инерции
  // и встанет к ближайшей стороне; касание без движения переворачивает, как раньше
  let B3 = null;
  function book3dStart() {
    const btn = $('.flipbtn'), el = $('.flip'); B3 = null; if (!btn || !el) return;
    const FR = 26, BK = 154, clampX = (v) => Math.max(-60, Math.min(60, v));
    const S = { rx: 5, ry: V.flipped ? BK : FR, vx: 0, vy: 0, drag: null, idle: performance.now(), moved: 0, aim: null };
    const near = (t) => t + Math.round((S.ry - t) / 360) * 360;
    const apply = () => { el.style.transform = `rotateX(${S.rx.toFixed(2)}deg) rotateY(${S.ry.toFixed(2)}deg)`; };
    const side = (back) => { V.flipped = back; el.classList.toggle('on', back); btn.setAttribute('aria-label', back ? 'Показать обложку' : 'Перевернуть книгу'); };
    S.flipTo = () => { S.aim = V.flipped ? near(BK) : near(FR); S.vx = S.vy = 0; };
    B3 = S;
    el.style.transition = 'none';
    btn.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse' && e.button !== 0) return; S.drag = { x: e.clientX, y: e.clientY, t: performance.now() }; S.moved = 0; S.vx = S.vy = 0; S.aim = null; });
    btn.addEventListener('pointermove', (e) => {
      if (!S.drag) return;
      const now = performance.now(), dt = Math.max(8, now - S.drag.t), dx = e.clientX - S.drag.x, dy = e.clientY - S.drag.y;
      S.moved += Math.abs(dx) + Math.abs(dy); if (S.moved < 6) return;
      try { btn.setPointerCapture(e.pointerId); } catch (er) {}
      btn.classList.add('grab');
      S.ry += dx * 0.5; S.rx = clampX(S.rx - dy * 0.4);
      S.vy = 0.6 * (dx * 0.5 / dt * 16) + 0.4 * S.vy; S.vx = 0.6 * (-dy * 0.4 / dt * 16) + 0.4 * S.vx;
      S.drag = { x: e.clientX, y: e.clientY, t: now }; apply();
    });
    const up = () => { if (!S.drag) return; if (S.moved >= 6) DR.noClick = Date.now() + 400; S.drag = null; S.idle = performance.now(); btn.classList.remove('grab'); };
    btn.addEventListener('pointerup', up); btn.addEventListener('pointercancel', up);
    btn.addEventListener('touchmove', (e) => { if (S.drag && S.moved >= 6) e.preventDefault(); }, { passive: false });
    const still = reduceMo();
    const loop = (now) => {
      if (!document.body.contains(el)) { if (B3 === S) B3 = null; return; }
      if (!S.drag) {
        if (S.aim != null) { S.ry += (S.aim - S.ry) * (still ? 1 : 0.085); S.rx += (5 - S.rx) * 0.085; if (Math.abs(S.aim - S.ry) < 0.4) { S.aim = null; S.idle = now; } }
        else if (Math.abs(S.vx) + Math.abs(S.vy) > 0.05) { S.ry += S.vy; S.rx = clampX(S.rx + S.vx); S.vx *= 0.94; S.vy *= 0.94; S.idle = now; }
        else if (now - S.idle > 900) {
          const f = near(FR), bk = near(BK), back = Math.abs(S.ry - bk) < Math.abs(S.ry - f);
          if (back !== !!V.flipped) side(back);
          const tY = (back ? bk : f) + (still ? 0 : Math.sin(now / 1700) * 6), tX = 5 + (still ? 0 : Math.sin(now / 2300) * 3);
          S.ry += (tY - S.ry) * 0.04; S.rx += (tX - S.rx) * 0.04;
        }
        apply();
      }
      requestAnimationFrame(loop);
    };
    apply(); requestAnimationFrame(loop);
  }
  function pin3dSheet(k) {
    const c = colById(k); if (!c) return;
    const st = colStat(c, workMap()), on = badgeOn(c.k, st), bd = (P().badges || {})[c.k], left = Math.max(0, st.all - st.done);
    sheet(`${RETRO() ? '<div class="r3pin" id="r3pin"><canvas></canvas></div>' : pin3dHTML(c, on)}<div class="p3cap"><h2>${esc(c.t)}</h2><p class="sub">${on ? `Значок получен${bd ? ' ' + dayText(bd, true) : ''}` : left ? `Ещё ${left} ${pl(left, 'книга', 'книги', 'книг')} — и значок твой` : 'Почти готово'}</p></div>
      <div class="btns"><button class="btn s sm" data-act="col-open" data-k="${esc(c.k)}">Подборка</button>${on ? (pinsOf()[c.k] ? `<button class="btn s sm" data-act="bc-unpin" data-k="${esc(c.k)}">На картонку</button>` : `<button class="btn p sm" data-act="bc-pin" data-k="${esc(c.k)}">На сумку</button>`) : ''}</div>`, 'Значок');
    if (RETRO()) r3StartPin(c, on); else pin3dStart();
  }
  const PLANT = `<svg class="plant" aria-hidden="true" width="44" height="70" viewBox="0 0 44 70">${lpEll(22, 42, 13, 2.3, '#5A4034')}${lpLeaf([22, 44], [9, 29], 3.2, '#6AAE88')}${lpLeaf([22, 44], [36, 26], 3.2, '#7FBF9A')}${lpLeaf([22, 44], [4, 16], 4.6, '#7FBF9A')}${lpLeaf([22, 44], [40, 10], 4.6, '#94D1AE')}${lpLeaf([22, 44], [22, 5], 3.8, '#6AAE88')}${lpCyl(22, 47, 70, 11.6, 8.6, '#E59A7E', 7)}${lpCyl(22, 42, 48, 14, 14, '#F0B095', 7)}</svg>`;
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
  const SORTS = [['month', 'По месяцам'], ['year', 'По году'], ['size', 'По толщине'], ['color', 'По цвету'], ['cols', 'По подборкам']];
  const SORT_D = { month: 'по датам, между месяцами — сезонные предметы', year: 'по датам, без предметов', size: 'от толстых к тонким', color: 'радугой корешков', cols: 'каждая подборка — своя полка' };
  const ui = { sort: ls.get('sort2', 'month'), sel: null, qf: 'all', into: null, forWork: null, nb: ls.get('nb', 'q'), wl: 'all', wd: null };

  // ---------- словарь: слова и выражения из книг ----------
  const LANGN = { ru: 'Русский', uk: 'Українська', en: 'English', es: 'Español', fr: 'Français', de: 'Deutsch', it: 'Italiano', pt: 'Português', pl: 'Polski', la: 'Latina' };
  const STOP = {
    en: 'the and of to a in that is was he it with for as his on be at by i had not are but from',
    es: 'que de el la los las y en del por con una se no su al lo como más pero sus le ya',
    fr: 'le la les des est et une du pour dans qui que il pas sur au ne se ce elle avec',
    de: 'der die und das ist nicht ein ich zu mit sie den es von auf sich dem des er',
    it: 'che il di la non per una sono gli della le si un con mi ma ho era nel',
    pt: 'que não de o os uma com para do da em se um no mais ao as foi'
  };
  // язык книги — по буквам и самым частым словам
  function detectLang(data) {
    const chs = (data && data.chapters) || []; let s = '';
    for (let k = Math.floor(chs.length / 3); k < chs.length && s.length < 6000; k++) s += ' ' + chs[k].p.slice(0, 40).join(' ');
    if (s.length < 800) for (const c of chs) { s += ' ' + c.p.join(' '); if (s.length > 6000) break; }
    const cyr = (s.match(/[а-яёіїєґ]/gi) || []).length, lat = (s.match(/[a-zà-ÿ]/gi) || []).length;
    if (cyr >= lat) return (s.match(/[іїєґ]/gi) || []).length > cyr * 0.006 ? 'uk' : 'ru';
    const words = s.toLowerCase().match(/\p{L}+/gu) || [];
    let best = 'en', bs = -1;
    for (const [l, list] of Object.entries(STOP)) { const set = new Set(list.split(' ')); const n = words.reduce((a, w) => a + (set.has(w) ? 1 : 0), 0); if (n > bs) { bs = n; best = l; } }
    return best;
  }
  const wkey = (s) => String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/[^\p{L}\p{N}'’\- ]+/gu, ' ').replace(/\s+/g, ' ').trim();
  const cleanWord = (s) => String(s || '').replace(/\s+/g, ' ').replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
  const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const vocab = () => Store.marks().filter((m) => m.kind === 'w');
  const BOXD = [0, 1, 3, 7, 16, 35];
  const addDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return Store.today(d); };
  const isDue = (m) => !m.learned && (m.due || '') <= Store.today();
  const boxDots = (m) => `<span class="bd" role="img" aria-label="${m.learned ? 'выучено' : 'шаг ' + (m.box || 0) + ' из 5'}">${[1, 2, 3, 4, 5].map((k) => `<i class="${(m.box || 0) >= k || m.learned ? 'on' : ''}"></i>`).join('')}</span>`;
  // фраза из книги вокруг слова
  function sentenceAt(text, s, e) {
    const pre = text.slice(0, s), mm = pre.match(/^[\s\S]*[.!?…]["»”)]?\s+/);
    let a = mm ? mm[0].length : 0;
    const rest = text.slice(e), m2 = rest.match(/[.!?…]+["»”)]?/);
    let b = m2 ? e + m2.index + m2[0].length : text.length;
    let pa = '', pb = '';
    if (s - a > 110) { a = text.lastIndexOf(' ', s - 100) + 1 || s - 100; pa = '…'; }
    if (b - e > 130) { b = text.indexOf(' ', e + 120); if (b < 0) b = text.length; else pb = '…'; }
    return pa + text.slice(a, b).trim() + pb;
  }
  const markWord = (ctx, w) => {
    const h = esc(ctx), k = esc(w); if (!k) return h;
    const re = new RegExp(escRe(k).replace(/[её]/gi, '[её]'), 'i');
    return h.replace(re, (x) => `<mark>${x}</mark>`);
  };
  // подсветка сохранённых слов в тексте: одно выражение на язык
  let VRE = { key: null, re: null };
  function vocabRe(lang) {
    const keys = [...new Set(vocab().filter((m) => (m.lang || 'ru') === lang).map((m) => m.key).filter(Boolean))].sort((a, b) => b.length - a.length);
    const key = lang + '|' + keys.join('|');
    if (VRE.key === key) return VRE.re;
    let re = null;
    if (keys.length) try { re = new RegExp(`(^|[^\\p{L}\\p{N}])(${keys.map((k) => escRe(k).replace(/е/g, '[её]').replace(/ /g, '\\s+')).join('|')})(?![\\p{L}\\p{N}])`, 'giu'); } catch (e) { re = null; }
    VRE = { key, re };
    return re;
  }
  async function suggestTr(q, lang) {
    if (lang === 'ru') { const d = Dict.find(q)[0]; return d ? Dict.def(d.k) : ''; }
    const ctl = window.AbortController ? new AbortController() : null, tm = setTimeout(() => ctl && ctl.abort(), 7000);
    try {
      const r = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(q)}&langpair=${lang}|ru`, ctl ? { signal: ctl.signal } : {});
      const j = await r.json(), tr = j && j.responseData && j.responseData.translatedText;
      if (tr && !/MYMEMORY|INVALID|QUERY LENGTH/i.test(tr) && wkey(tr) !== wkey(q)) return String(tr).trim();
    } catch (e) {} finally { clearTimeout(tm); }
    return '';
  }
  function wordSheet(m) {
    ui.wd = m;
    const isNew = !Store.S.marks.has(m.id), lg = m.lang || 'ru';
    const gt = `https://translate.google.com/?sl=${lg}&tl=ru&text=${encodeURIComponent(m.text)}&op=translate`;
    const wk = `https://ru.wiktionary.org/wiki/${encodeURIComponent(m.text.toLowerCase())}`;
    sheet(`<div class="whead"><h2 class="wd">${esc(m.text)}</h2><span class="wlang">${esc(LANGN[lg] || lg)}</span></div>
      ${m.ctx ? `<blockquote class="wctx">${markWord(m.ctx, m.text)}<small>${esc(m.title || '')}</small></blockquote>` : ''}
      <label class="fld wf"><span>Перевод</span><input id="w-tr" value="${esc(m.tr || '')}" placeholder="${lg === 'ru' ? 'значение своими словами' : 'как это по-русски'}" autocomplete="off" autocapitalize="off"></label>
      <div class="wtools"><button class="wsug" data-act="w-sug">${I.spark || '✦'}<span>Подсказать перевод</span></button><a href="${gt}" target="_blank" rel="noopener">Переводчик ↗</a><a href="${wk}" target="_blank" rel="noopener">Викисловарь ↗</a></div>
      <label class="fld wf"><span>Заметка</span><input id="w-note" value="${esc(m.note || '')}" placeholder="род, форма, своя ассоциация" autocomplete="off"></label>
      ${isNew ? '' : `<div class="wprog">${boxDots(m)}<span>${m.learned ? 'выучено' : isDue(m) ? 'пора повторить' : 'повторение ' + dayText(m.due)}</span></div>`}
      <div class="col"><button class="btn p" data-act="w-save">${isNew ? 'В словарь' : 'Сохранить'}</button>${isNew ? '' : `<div class="btns">${Store.book(m.src) && !Store.book(m.src).paper ? '<button class="btn s sm" data-act="w-goto">Открыть в книге</button>' : ''}<button class="btn s sm danger" data-act="w-del">Удалить</button></div>`}</div>`, 'Слово в словарь');
  }
  // повторение карточками: коробки Лейтнера
  let RV = null;
  function rvShow() {
    const id = RV.q[RV.k], m = id && Store.S.marks.get(id);
    let html;
    if (!m) html = `<div class="rvdone"><div class="rvstar">${I.spark || '✦'}</div><h2>Готово!</h2><p class="sub">Вспомнил${RV.ok ? ': ' + RV.ok : ''}${RV.bad ? ' · ещё раз: ' + RV.bad : ''}</p></div><button class="btn p" data-act="sheet-close">Закрыть</button>`;
    else html = `<div class="rvtop"><span>${RV.k + 1} из ${RV.q.length}</span><i class="rvbar"><b style="width:${(RV.k / RV.q.length * 100).toFixed(1)}%"></b></i></div>
      <button class="fcard" data-act="rv-flip" aria-label="Перевернуть карточку"><div class="fc fr"><span class="wlang">${esc(LANGN[m.lang || 'ru'] || '')}</span><b>${esc(m.text)}</b>${m.ctx ? `<p>${markWord(m.ctx, m.text)}</p>` : ''}<small>нажми, чтобы проверить себя</small></div>
        <div class="fc bk"><b>${m.tr ? esc(m.tr) : '<span style="opacity:.6">перевод не записан</span>'}</b>${m.note ? `<p>${esc(m.note)}</p>` : ''}<small>${esc(m.text)}</small></div></button>
      <div class="btns rvbtns" id="rvb" aria-hidden="true"><button class="btn s" data-act="rv-a" data-k="0">Не помню</button><button class="btn p" data-act="rv-a" data-k="1">Помню</button></div>`;
    const sh = $('.ov:not(.closing) .sheet');
    if (sh && RV.open) { sh.innerHTML = '<i class="grip" aria-hidden="true"></i>' + html; sh.classList.remove('rvin'); void sh.offsetWidth; sh.classList.add('rvin'); }
    else { sheet(html, 'Повторение слов'); RV.open = true; }
  }

  if (!SORTS.some((x) => x[0] === ui.sort)) ui.sort = 'month';
  let readerOpen = false, classics = null, bootAt = Date.now();

  const P = () => Store.S.profile;
  // книга на полке, если дочитана хотя бы раз; при перечитывании она остаётся на полке и заодно лежит на тумбочке
  const isShelf = (b) => b.status === 'shelf' || (b.reads || 0) > 0;
  const isRe = (b) => isShelf(b) && (b.re || b.status !== 'shelf');
  const shelfBooks = () => Store.books().filter(isShelf);
  const nightBooks = () => Store.books().filter((b) => b.status !== 'sill' && !b.paper && (!isShelf(b) || isRe(b))).sort((a, b) => (b.opened || 0) - (a.opened || 0));
  // подоконник: хочу прочитать, но ещё не начал
  const sillBooks = () => Store.books().filter((b) => b.status === 'sill' && !isShelf(b)).sort((a, b) => (a.addedAt || 0) - (b.addedAt || 0));
  const quotesOf = (id) => Store.marksOf(id).filter((m) => m.kind === 'q');
  const spSc = () => ((app.clientWidth || 390) >= 700 ? 1.4 : 1);
  const spW = (p) => Math.round((8 + 9 * Math.min(cmOf(p), 8)) * spSc());
  const spH = (b) => Math.round((112 + (hash(b.id) % 5) * 6) * spSc());
  const wide = () => (app.clientWidth || 390) >= 700;
  const contentW = () => { const w = app.clientWidth || 390; return w >= 700 ? Math.min(w - 2 * Math.max(40, (w - 1040) / 2), 1040) : Math.min(w, 560) - 48; };
  const shelfW = () => contentW() - 24;
  const pctOf = (b) => Math.round(Math.min(1, Math.max(0, (b.pos && b.pos.pct) || 0)) * 100);
  const today = () => Store.today();
  // минуты чтения за всё время
  const totalMin = () => Math.max(P().totalMin || 0, Object.values(P().days || {}).reduce((s, x) => s + x, 0), Store.books().reduce((s, b) => s + (b.minutes || 0), 0));
  const readMin = (b) => Math.max(0, (b.minutes || 0) - (isRe(b) ? b.reMin0 || 0 : 0));
  // ---------- подборки: произведения, связь с книгами ----------
  const CAT = window.CATALOG || { works: {}, cols: [] };
  // старые бесплатные тексты на языке оригинала — тоже засчитываются своим произведениям
  const CL_ALIAS = { 'ua-konotop': 'konotop', 'ua-rada': 'rada', 'ua-instytutka': 'instytutka', 'ua-voly': 'voly', 'ua-berkut': 'berkut', 'ua-zemlia': 'zemlia', 'ua-tini': 'tini', 'es-lazarillo': 'lazarillo', 'es-quijote': 'quijote', 'es-sombrero': 'sombrero', 'es-marianela': 'marianela', 'es-regenta': 'regenta', 'es-niebla': 'niebla' };
  const CL_WORK = {}; for (const w of Object.values(CAT.works)) if (w.cl) CL_WORK[w.cl] = w.id;
  const workById = (id) => (id && (CAT.works[id] || (P().works || {})[id])) || null;
  const ownCols = () => (P().cols || []).map((c) => ({ ...c, own: true }));
  const allCols = () => CAT.cols.concat(ownCols());
  const colById = (k) => allCols().find((c) => c.k === k) || null;
  const workOf = (b) => b.work === '-' ? null : (b.work && workById(b.work) ? b.work : null) || (b.classic && (CL_WORK[b.classic] || CL_ALIAS[b.classic])) || null;
  const colsOfWork = (id) => id ? allCols().filter((c) => c.w.includes(id)) : [];
  const normT = (s) => String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  // ищем произведение по названию и автору — чтобы загруженная книга сама встала в подборки
  function matchWork(title, author) {
    const t = normT(title), a = normT(author);
    if (t.length < 2) return null;
    for (const w of Object.values(CAT.works).concat(Object.values(P().works || {}))) {
      const wt = normT(w.t);
      const tOk = t === wt || (wt.length > 6 && (t.startsWith(wt + ' ') || wt.startsWith(t + ' ')));
      if (!tOk) continue;
      if (!a) { if (t === wt) return w.id; continue; }
      if (normT(w.a).split(' ').some((x) => x.length > 3 && a.includes(x))) return w.id;
    }
    return null;
  }
  // лучшая книга для каждого произведения: дочитанная > читается > на подоконнике
  function workMap() {
    const m = new Map();
    for (const b of Store.books()) {
      const id = workOf(b); if (!id) continue;
      const sc = (x) => isShelf(x) ? 3 : x.status === 'sill' ? 1 : 2, cur = m.get(id);
      if (!cur || sc(b) > sc(cur)) m.set(id, b);
    }
    return m;
  }
  function colStat(k, m) {
    const c = typeof k === 'string' ? colById(k) : k; m = m || workMap();
    const list = c ? c.w.filter((id) => workById(id)) : [];
    const done = list.filter((id) => { const b = m.get(id); return b && isShelf(b); }).length;
    return { c, list, done, all: list.length, m };
  }
  const minAll = (c) => c && c.own ? 3 : 1;
  const badgeOn = (k, st) => !!(P().badges || {})[k] || ((st = st || colStat(k)), st.all >= minAll(st.c) && st.done === st.all);
  // выдаёт значки за только что закрытые подборки
  function checkBadges() {
    pinsOf();
    const m = workMap(), bd = { ...(P().badges || {}) }, won = [];
    for (const c of allCols()) { if (bd[c.k]) continue; const st = colStat(c, m); if (st.all >= minAll(c) && st.done === st.all) { bd[c.k] = today(); won.push(c.k); } }
    if (won.length) Store.saveProfile({ badges: bd }, { quiet: true });
    return won;
  }
  // книга без текста: отмечена прочитанной или лежит на подоконнике
  function paperBook(w, extra) {
    const h = hash(w.t + '|' + w.a), pages = Math.max(1, Math.round(w.p || 200));
    return { id: newId('b'), title: w.t, author: w.a || '', chars: pages * 1800, pages, color: COLORS[h % NC], mark: MARKS[(h >>> 4) % MARKS.length], art: (h >>> 9) % ARTS, status: 'sill', added: today(), addedAt: Date.now(), started: null, finished: null, year: null, reads: 0, rating: 0, review: '', pos: { c: 0, i: 0, pct: 0 }, minutes: 0, lastDay: '', dayMin: 0, asset: null, fmt: 'paper', paper: true, classic: null, work: w.id, opened: 0, ...(COV[w.id] ? { color: COV[w.id].c } : {}), ...extra };
  }
  // связать книгу с произведением; отметка «прочитана» с бумажной книги переходит на настоящую
  function linkBook(b, wid) {
    b.work = wid;
    const old = Store.books().find((x) => x.id !== b.id && x.paper && workOf(x) === wid);
    if (old) {
      if (isShelf(old) && !isShelf(b)) Object.assign(b, { status: 'shelf', reads: old.reads || 1, finished: old.finished, year: old.year, last: old.last || null, rating: b.rating || old.rating || 0, review: b.review || old.review || '', re: false, pos: { c: 0, i: 0, pct: 1 } });
      Store.deleteBook(old.id);
    }
    Store.saveBook(b);
  }
  const yearOf = (d) => pday(d).getFullYear();
  // ---------- оболочка ----------
  function render() {
    if (readerOpen) return;
    let scr = $('#screen');
    if (!scr) { scr = document.createElement('div'); scr.id = 'screen'; scr.style.cssText = 'flex:1 1 auto;display:flex;flex-direction:column;min-height:0'; app.prepend(scr); bindDrag(scr); bindPinDrag(scr); const bt = $('#boot'); if (bt) bt.remove(); }
    const old = $('.scr', scr); const keep = old && scr.dataset.v === V.name + (V.id || '') ? old.scrollTop : 0;
    const f = { shelf: rShelf, book: rBook, quotes: rQuotes, profile: rProfile, import: rImport, finished: rFinished, cols: rCols, col: rCol, forest: rForest }[V.name] || rShelf;
    const fresh = scr.dataset.v !== V.name + (V.id || ''), TABN = ['shelf', 'cols', 'quotes', 'profile'];
    const from = TABN.indexOf(scr.dataset.n || ''), to = TABN.indexOf(V.name);
    scr.innerHTML = f();
    fitTitles(scr); if (V.name === 'shelf') fitForest(scr); retroAfter(scr);
    if (V.name === 'book' && !RETRO()) book3dStart();
    if (V.name === 'forest') forestAfter(scr);
    if (fresh && scr.dataset.v && !reduceMo()) {
      const dir = from >= 0 && to >= 0 && from !== to ? (to > from ? 1 : -1) : 0;
      scr.style.setProperty('--sx', dir * 22 + 'px');
      $$('.scr,.bhead,nav.tabs', scr).forEach((x) => x.classList.add('enter'));
    }
    scr.dataset.v = V.name + (V.id || ''); scr.dataset.n = V.name;
    const nw = $('.scr', scr); if (nw && keep) nw.scrollTop = keep;
    pendingRender = false;
  }
  let pendingRender = false;
  function go(name, extra = {}) {
    Object.assign(V, { id: null, flipped: false, back: null }, extra, { name, nav: (V.nav || 0) + 1 });
    const h = name === 'quotes' || name === 'profile' || name === 'cols' ? name : '';
    if (location.hash.slice(1) !== h && !readerOpen) { try { history.replaceState(null, '', h ? '#' + h : location.pathname + location.search); } catch (e) {} }
    render();
    const s = $('.scr'); if (s && !extra.keepScroll) s.scrollTop = 0;
  }
  const tabs = (cur) => `<nav class="tabs" aria-label="Разделы">${[['shelf', 'Полка', I.shelf], ['cols', 'Подборки', I.pin], ['quotes', 'Тетрадь', I.note], ['profile', 'Профиль', I.user]].map(([k, l, ic]) => `<button data-act="tab" data-tab="${k}"${k === cur ? ' aria-current="page"' : ''}>${ic}${l}</button>`).join('')}</nav>`;
  function noteHTML() {
    const S = Store.S; let h = '';
    if (S.note) h += `<div class="note" role="status">${esc(S.note)}</div>`;
    if (S.mode === 'cloud' && S.leftovers > 0) h += `<div class="note"><span>На этом устройстве ${S.leftovers} ${pl(S.leftovers, 'книга сохранена', 'книги сохранены', 'книг сохранено')} без облака</span><button data-act="migrate">Перенести</button></div>`;
    return h;
  }

  // ---------- полка ----------
  function spineHTML(b, sel) {
    const w = spW(b.pages), h = spH(b), q = quotesOf(b.id).length;
    return `<button class="spine${sel ? ' sel' : ''}" data-act="pick" data-id="${esc(b.id)}" aria-label="${esc(b.title)}, ${num(b.pages)} стр." aria-pressed="${sel}" style="width:${w}px;height:${h}px;background:${esc(b.color)}"><i class="mk ${esc(b.mark)}"></i>${(b.reads || 0) > 1 ? '<i class="gold t"></i><i class="gold b"></i>' : ''}${q ? '<i class="rib"></i>' : ''}<span class="st" data-fs="${w >= 30 ? 10.5 : 9}" style="font-size:${w >= 30 ? 10.5 : 9}px;max-height:${h - 44}px">${esc(cvT(b.title))}</span></button>`;
  }
  const itemW = (x) => x.mo != null ? mobjW() + 3 : spW(x.pages) + 3;
  const itemHTML = (x) => x.mo != null ? mobjHTML(x.mo, x.y) : spineHTML(x, x.id === ui.sel);
  function pack(list, W) {
    const rows = []; let cur = [], used = 0;
    for (let i = 0; i < list.length; i++) {
      const x = list[i], w = itemW(x);
      // предмет месяца не остаётся в конце ряда один — переезжает вместе с первой книгой месяца
      const need = x.mo != null && list[i + 1] ? w + itemW(list[i + 1]) : w;
      if (cur.length && used + need > W) { rows.push({ books: cur, used }); cur = []; used = 0; }
      cur.push(x); used += w;
    }
    if (cur.length) rows.push({ books: cur, used });
    return rows;
  }
  const metaOf = (list) => list.length + ' ' + pl(list.length, 'книга', 'книги', 'книг') + ' · ' + num(list.reduce((s, b) => s + b.pages, 0)) + ' стр.';
  function shelvesHTML(sh) {
    const W = shelfW();
    const groups = [];
    const fin = (b) => b.finished || today();
    const byFin = (a, b) => String(fin(a)).localeCompare(String(fin(b))) || (a.addedAt || 0) - (b.addedAt || 0);
    if (ui.sort === 'year' || ui.sort === 'month') {
      const yOf = (b) => b.year || yearOf(fin(b));
      const years = [...new Set(sh.map(yOf))].sort((a, b) => b - a);
      for (const y of years) {
        const list = sh.filter((b) => yOf(b) === y).sort(byFin);
        let items = list;
        if (ui.sort === 'month') { items = []; let pm = -1; for (const b of list) { const m = pday(fin(b)).getMonth(); if (m !== pm) { items.push({ mo: m, y }); pm = m; } items.push(b); } }
        groups.push({ rows: pack(items, W), head: String(y), meta: metaOf(list) });
      }
    } else if (ui.sort === 'cols') {
      const m = workMap(), used = new Set();
      for (const c of allCols()) {
        const list = sh.filter((b) => { const w = workOf(b); return w && c.w.includes(w); }).sort(byFin);
        if (!list.length) continue;
        list.forEach((b) => used.add(b.id));
        const st = colStat(c, m);
        groups.push({ rows: pack(list, W), head: c.t, meta: `${st.done} из ${st.all}`, col: c, on: badgeOn(c.k, st) });
      }
      const rest = sh.filter((b) => !used.has(b.id)).sort(byFin);
      if (rest.length) groups.push({ rows: pack(rest, W), head: 'Вне подборок', meta: metaOf(rest) });
    } else {
      const sorted = [...sh].sort(ui.sort === 'size' ? (a, b) => b.pages - a.pages : (a, b) => (COLORS.indexOf(a.color) + 1 || 99) - (COLORS.indexOf(b.color) + 1 || 99) || b.pages - a.pages);
      const rows = pack(sorted, W);
      rows.forEach((r, k) => groups.push({ rows: [r], head: rows.length === 1 ? 'Полка' : k === 0 ? 'Верхняя полка' : k === rows.length - 1 ? 'Нижняя полка' : rows.length === 3 ? 'Средняя полка' : 'Полка ' + (k + 1), meta: metaOf(r.books) }));
    }
    let first = true;
    return groups.map((g, gi) => `<div class="shelf">${g.col ? `<button class="shead lnk" data-act="col-open" data-k="${esc(g.col.k)}"><b><span class="pmini">${pinSVG(g.col.e, g.col.c, g.on, 22)}</span>${esc(g.head)}</b><span>${esc(g.meta)} ›</span></button>` : `<div class="shead"><b>${esc(g.head)}</b><span>${esc(g.meta)}</span></div>`}${g.rows.map((r, ri) => {
      const plant = first && r.used + 48 <= W; first = false;
      const end = ri === g.rows.length - 1 && gi === groups.length - 1 && !plant && r.used + 17 <= W;
      return `<div><div class="row">${r.books.map(itemHTML).join('')}${plant ? PLANT : ''}${end ? '<div class="bookend"></div>' : ''}</div><div class="board"></div></div>`;
    }).join('<div style="height:12px"></div>')}</div>`).join('');
  }
  function selCardHTML(b) {
    if (!b) return '';
    const q = quotesOf(b.id).length;
    return `<button class="selcard" id="selcard" data-act="open-book" data-id="${esc(b.id)}"><div class="cv" style="background:${esc(b.color)}">${artSVG(b)}</div>
      <div style="flex:1 1 auto;display:flex;flex-direction:column;gap:3px"><div class="t">${esc(b.title)}</div><div class="i">${esc([b.author, num(b.pages) + ' стр.', b.finished ? 'дочитано ' + dayText(b.finished) : ''].filter(Boolean).join(' · '))}</div>
      <div class="chips">${(b.reads || 0) > 1 ? '<span class="chip g">Золотое издание</span>' : ''}<span class="chip">${q ? q + ' ' + pl(q, 'цитата', 'цитаты', 'цитат') : 'Без цитат'}</span></div></div>
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#5A5F70" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex:none"><path d="M9 6l6 6-6 6"/></svg></button>`;
  }
  // книга лежит плашмя: корешок с названием; толщина — от числа страниц
  const lyLen = (b) => Math.round(spH(b) * 0.38);
  function lyingHTML(b, cls) {
    const sc = spSc(), len = lyLen(b), th = Math.max(6, Math.round(spW(b.pages) * 0.42)), dx = ((hash(b.id) % 7) - 3) * sc;
    return `<button class="${cls}" data-act="open-book" data-id="${esc(b.id)}" aria-label="${esc(b.title)}" style="width:${len}px;height:${th}px;background:${esc(b.color)};--dx:${dx}px;--r:${((hash(b.id + 'r') % 5) - 2) * 0.6}deg"><i class="mk ${esc(b.mark)}"></i>${quotesOf(b.id).length ? '<i class="rib"></i>' : ''}${th >= 11 ? `<span data-fs="${th >= 18 ? 9.5 : 8}" style="font-size:${th >= 18 ? 9.5 : 8}px">${esc(cvT(b.title))}</span>` : ''}</button>`;
  }
  const GLASSES = (() => {
    const oct = (cx, cy, rr) => Array.from({ length: 8 }, (_, i) => { const t = (i + 0.5) / 8 * Math.PI * 2; return f1(cx + Math.cos(t) * rr) + ' ' + f1(cy + Math.sin(t) * rr); }).join('L');
    const lens = (cx) => `<path d="M${oct(cx, 10, 6.6)}Z" fill="rgba(200,225,245,.16)"/><path d="M${f1(cx - 5.2)} 7.8L${f1(cx - 1.6)} 4.4L${f1(cx + 1)} 5.8L${f1(cx - 3.6)} 10.6Z" fill="rgba(255,255,255,.3)"/>` + lpRing(cx, 10, 7.6, 6.1, 8, '#E9C96F', Math.PI / 8, Math.PI / 8 + Math.PI * 2, 0.32);
    return `<svg class="glasses" aria-hidden="true" width="50" height="18" viewBox="0 0 50 18">${lpLine([[5.4, 8.6], [2.6, 10.2], [1, 14]], '#C9A24E', 1.6)}${lpLine([[44.6, 8.6], [47.4, 10.2], [49, 14]], '#B48E40', 1.6)}${lens(13)}${lens(37)}${lpLine([[20.4, 8.4], [23, 6.4], [27, 6.4], [29.6, 8.4]], '#E2BE62', 1.7)}</svg>`;
  })();
  const MUG = '<svg class="mug" aria-hidden="true" width="24" height="30" viewBox="0 0 24 30"><path d="M8 9c-1.6-2 1.4-3 0-6M13 9c-1.6-2 1.4-3 0-6" stroke="rgba(242,239,232,.45)" stroke-width="1.3" fill="none" stroke-linecap="round" class="steam"/><path d="M2 12h15v11a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5z" fill="#A9CBEA"/><path d="M17 15h1.5a3.2 3.2 0 0 1 0 6.4H17v-2h1.5a1.2 1.2 0 0 0 0-2.4H17z" fill="#A9CBEA"/><path d="M2 16h15" stroke="#F2EFE8" stroke-width="1.6"/></svg>';
  // тумбочка: стопка книг, которые читаю, очки на верхней, свеча и чашка
  function standHTML(night) {
    const b = night[0];
    const stack = night.slice(0, 6).reverse().map((x) => lyingHTML(x, 'nb')).join('');
    return `<section class="nstand dz" data-zone="night" aria-label="Тумбочка"><div class="lab2">Тумбочка</div>
      <div class="nscene"><div class="stk nstk">${stack}${b ? `<span class="gl">${GLASSES}</span>` : ''}</div>${b ? '' : `<span class="gl lone">${GLASSES}</span>`}</div>
      <div class="ntop"></div><div class="nbody">${night.length > 1 ? `<button class="drawer" data-act="stand-list" aria-label="Все книги на тумбочке: ${night.length}"><i class="knob"></i><em>${night.length}</em></button>` : '<span class="drawer"><i class="knob"></i></span>'}</div><div class="legs"><i></i><i></i></div></section>`;
  }
  function nookCap(night, sill) {
    const b = night[0];
    const tip = '';
    if (!b) return `<div class="ncap empty"><span>${sill.length ? 'Тумбочка пуста' : 'Тумбочка пуста'}</span>${tip}</div>`;
    const p = pctOf(b), lit = b.lastDay === today() && (b.dayMin || 0) > 0;
    return `<div class="ncap"><div class="nci"><b>${esc(cvT(b.title))}</b><span><i class="pbar"><b style="width:${Math.max(2, p)}%"></b></i>${isRe(b) ? 'снова · ' : ''}${p}%${lit ? ' · сегодня ' + fmtMin(b.dayMin) : ''}</span></div><button class="btn p sm" data-act="read" data-id="${esc(b.id)}">${p ? 'Читать' : 'Начать'}</button>${tip}</div>`;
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
      <div class="empty"><b>Здесь будет твоя библиотека</b></div>
      <div class="col"><button class="btn p" data-act="import">Добавить первую книгу</button><button class="btn s" data-act="import" data-focus="classics">Взять классику бесплатно</button></div></div>`;
  }
  function rShelf() {
    const all = Store.books();
    if (!all.length) return rEmpty();
    const sh = shelfBooks(), night = nightBooks(), sill = sillBooks();
    if (!sh.find((b) => b.id === ui.sel)) ui.sel = sh.slice().sort((a, b) => String(b.finished).localeCompare(String(a.finished)))[0]?.id || null;
    const stack = sh.reduce((s, b) => s + cmOf(b.pages), 0);
    let h = `<div class="scr" id="scr"><div class="top"><div><h1 class="h1">Моя полка</h1><p class="sub">${sh.length ? `${sh.length} ${pl(sh.length, 'книга', 'книги', 'книг')} · стопка ${cmText(stack)} см` : 'Дочитанных книг пока нет'}</p></div><button class="round" data-act="import" aria-label="Добавить книгу">${I.plus}</button></div>${noteHTML()}`;
    h += `<div class="nook"><div class="room">${standHTML(night)}${sillHTML(sill)}<i class="floor"></i></div>${nookCap(night, sill)}</div>`;
    if (sh.length > 1) h += `<div class="shbar"><span class="lab2">Полка</span><button class="sortb" data-act="sort-menu" aria-label="Сортировка: ${SORTS.find((x) => x[0] === ui.sort)[1]}">${SORTS.find((x) => x[0] === ui.sort)[1]}${I.sort}</button></div>`;
    if (sh.length) h += shelvesHTML(sh) + selCardHTML(sh.find((b) => b.id === ui.sel));
    else h += `<div>${ghostRows(GHOSTS.slice(0, 1))}</div><div class="empty"><b>Полка ждёт первую книгу</b></div>`;
    return h + '</div>' + tabs('shelf');
  }

  // ---------- книга ----------
  function stampHTML(size) {
    const p = P(), ink = (INK[p.ink] || INK.clay)[0], sym = SYM[p.sym] || SYM.star;
    return `<div class="stamp" aria-hidden="true" style="width:${size}px;height:${size}px;color:${ink}"><div>${symSVG(sym, ink, Math.round(size * 0.16))}${p.initials ? `<b style="font-size:${Math.round(size * 0.19)}px">${esc(p.initials)}</b>` : ''}<small style="font-size:${Math.max(6.5, size * 0.085).toFixed(1)}px">EX LIBRIS</small></div></div>`;
  }
  // объёмная книга: тонкие — карманные в мягкой обложке, толстые — большие тома в твёрдом переплёте.
  // ~18 px на сантиметр; мягкая обложка тоньше твёрдой на ~5 мм
  const bookFmt = (b) => {
    const p = b.pages || 200, hard = p >= 240;
    const cm = (hard ? 0.6 : 0.12) + p * 0.0048;
    const [w, h] = p < 110 ? [196, 290] : p < 240 ? [214, 316] : p < 650 ? [230, 340] : [248, 364];
    return { w, h, hard, T: Math.round(Math.max(5, Math.min(104, cm * 18))) };
  };
  const bookT = (b) => bookFmt(b).T;
  function rBook() {
    const b = Store.book(V.id);
    if (!b) { V.name = 'shelf'; return rShelf(); }
    const q = quotesOf(b.id).length, shelf = isShelf(b), re = isRe(b), sill = !shelf && b.status === 'sill';
    const dots = [1, 2, 3, 4, 5].map((i) => `<i class="${i <= (b.rating || 0) ? 'on' : ''}"></i>`).join('');
    const sign = P().sign ? 'Из библиотеки<br>' + esc(P().sign) : 'Из моей<br>библиотеки';
    const F = bookFmt(b), T = F.T, gold = (b.reads || 0) > 1 ? '<i class="gold t"></i><i class="gold b"></i>' : '';
    const back = V.back ? `<button class="back" data-act="go-back">${I.back}${esc(V.back.label || 'Назад')}</button>` : `<button class="back" data-act="go-shelf">${I.back}Полка</button>`;
    let foot;
    if (b.paper) foot = shelf ? `<button class="btn s" data-act="go-shelf">На полку</button><button class="btn p" data-act="up-text" data-id="${esc(b.id)}">Загрузить текст</button>`
      : `<button class="btn s" data-act="w-done" data-id="${esc(b.id)}" data-k="${esc(workOf(b) || '')}">Уже прочитана</button><button class="btn p" data-act="up-text" data-id="${esc(b.id)}">Загрузить текст</button>`;
    else foot = shelf ? `<button class="btn s" data-act="reread" data-id="${esc(b.id)}">${re ? 'Продолжить' : 'Читать снова'}</button><button class="btn p" data-act="go-shelf">На полку</button>`
      : `<button class="btn s" data-act="mv" data-id="${esc(b.id)}" data-k="${sill ? 'night' : 'sill'}">${sill ? 'На тумбочку' : 'На подоконник'}</button><button class="btn p" data-act="read" data-id="${esc(b.id)}">${b.pos && b.pos.pct > 0.01 ? 'Продолжить' : 'Начать читать'}</button>`;
    const note = shelf ? 'Отзыва пока нет' : '';
    return `<div class="bhead">${back}<h1>${shelf ? esc(b.year || '') + ' · дочитано' : sill ? 'На подоконнике' : 'На тумбочке'}</h1><button class="ico" data-act="edit-book" data-id="${esc(b.id)}" aria-label="Изменить книгу">${I.edit}</button></div>
    <div class="bwrap"><div class="pull" style="--T:${T}px;--W:${F.w}px;--H:${F.h}px"><div class="breathe"><button class="flipbtn" data-act="flip" aria-label="${V.flipped ? 'Показать обложку' : 'Перевернуть книгу'}">${RETRO() ? '<div class="r3w" id="r3book"><canvas></canvas></div>' : `<div class="flip ${F.hard ? 'hard' : 'soft'}${V.flipped ? ' on' : ''}">
      <div class="face front" style="background-color:${esc(b.color)}">${coverDeco(b, covPlay(b))}<i class="hinge"></i>${gold}${q ? '<i class="rib"></i>' : ''}<div class="ft"><b ${fitT(cvT(b.title), 26)}>${esc(cvT(b.title))}</b><span>${esc(cvA(b.author))}</span></div></div>
      <div class="face backf" style="background:${esc(b.color)}"><i class="hinge"></i><div class="review"><div class="rt"><span class="k">Моя оценка</span><span class="dots" role="img" aria-label="${b.rating || 0} из 5">${dots}</span></div>
        <p class="${b.review ? '' : 'ph'}">${b.review ? esc(b.review) : note}</p>
        <div class="d">${b.finished ? (b.paper ? 'Прочитана ' : 'Дочитано ') + dayText(b.finished, true) + ((b.reads || 0) > 1 && b.last ? '<br>Перечитано ' + dayText(b.last, true) + ' · прочитана ' + b.reads + ' ' + pl(b.reads, 'раз', 'раза', 'раз') : '') + (re ? '<br>Сейчас перечитываю · ' + pctOf(b) + '%' : '') : sill ? 'На подоконнике с ' + dayText(b.added, true) : 'Начато ' + dayText(b.started || b.added, true)}${(b.minutes || 0) > 0 ? '<br>' + fmtMin(b.minutes) + ' за чтением' : ''}</div></div>
        <div class="lib">${stampHTML(74)}<span>${sign}</span></div></div>
      <div class="face spn" aria-hidden="true" style="background:${esc(b.color)}"><i class="mk ${esc(b.mark)}"></i>${gold}<span class="st" data-fs="${Math.min(13, Math.max(7, Math.round(T * 0.5)))}" style="font-size:${Math.min(13, Math.max(7, Math.round(T * 0.5)))}px">${esc(cvT(b.title))}</span></div>
      <div class="face edg r" aria-hidden="true"></div><div class="face edg t" aria-hidden="true"></div><div class="face edg b" aria-hidden="true"></div>`}
    </div></button></div><div class="shade" aria-hidden="true"></div></div>
    <div class="bmeta"><small>${num(b.pages)} стр. · ${b.paper ? 'без текста' : q + ' ' + pl(q, 'цитата', 'цитаты', 'цитат')} · ${shelf ? '+' : ''}${cmText(cmOf(b.pages))} см${shelf ? ' к стопке' : ' толщина'}</small></div></div>
    ${covAsk(b)}<div class="bfoot btns">${foot}</div>`;
  }

  // ---------- цитаты ----------
  const nbSeg = (k) => `<div class="seg nbseg" role="group" aria-label="Раздел тетради"><button data-act="nbseg" data-k="q" aria-pressed="${k === 'q'}">Цитаты</button><button data-act="nbseg" data-k="w" aria-pressed="${k === 'w'}">Словарь</button></div>`;
  function rWords() {
    const all = vocab(), langs = [...new Set(all.map((m) => m.lang || 'ru'))];
    if (ui.wl !== 'all' && !langs.includes(ui.wl)) ui.wl = 'all';
    const list = (ui.wl === 'all' ? all : all.filter((m) => (m.lang || 'ru') === ui.wl)).sort((a, b) => b.at - a.at);
    const due = list.filter(isDue).length, learned = all.filter((m) => m.learned).length;
    const nextDue = list.filter((m) => !m.learned).map((m) => m.due).sort()[0];
    let h = `<div class="scr"><div class="top"><div><h1 class="h1">Тетрадь</h1><p class="sub">${all.length ? `${all.length} ${pl(all.length, 'слово', 'слова', 'слов')} в словаре${learned ? ' · выучено ' + learned : ''}` : 'Слова и выражения из книг'}</p></div></div>${nbSeg('w')}`;
    if (!all.length) return h + `<div class="empty wempty"><div class="wcards" aria-hidden="true"><i>hola</i><i>pastel</i><i>сударь</i></div><b>Здесь соберётся твой словарь</b><span>Зажми слово в книге → «В словарь»</span></div>
      <button class="btn s" data-act="import" data-focus="originals">Книги в оригинале</button></div>${tabs('quotes')}`;
    h += `<button class="rvcard" data-act="w-review"${due ? '' : ' disabled'}><span class="rvstk" aria-hidden="true"><i></i><i></i><i></i></span><span class="rvt"><b>${due ? `Повторить ${due} ${pl(due, 'слово', 'слова', 'слов')}` : 'На сегодня всё повторено'}</b><small>${due ? 'карточки' : nextDue ? 'следующие слова — ' + dayText(nextDue) : 'все слова выучены'}</small></span>${due ? I.fwd : ''}</button>`;
    if (langs.length > 1) h += `<div class="chipsrow" role="group" aria-label="Язык">${[['all', 'Все']].concat(langs.map((l) => [l, LANGN[l] || l])).map(([k, l]) => `<button class="fchip" data-act="wl" data-k="${esc(k)}" aria-pressed="${ui.wl === k}">${esc(l)}</button>`).join('')}</div>`;
    h += `<div class="wlist">${list.map((m, n) => `<button class="wrow" data-act="w-edit" data-id="${esc(m.id)}" style="--n:${Math.min(n, 12)}"><span class="ww"><b>${esc(m.text)}</b><small>${esc(m.tr || 'без перевода')}</small></span>${boxDots(m)}</button>`).join('')}</div>`;
    return h + `</div>${tabs('quotes')}`;
  }
  function rQuotes() {
    if (ui.nb === 'w') return rWords();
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
    return `<div class="scr"><div class="top"><div><h1 class="h1">Тетрадь</h1><p class="sub">${qs.length ? `${qs.length} ${pl(qs.length, 'цитата', 'цитаты', 'цитат')} из ${nb} ${pl(nb, 'книги', 'книг', 'книг')}` : 'Пока ни одной цитаты'}${ns.length ? ` · ${ns.length} ${pl(ns.length, 'заметка', 'заметки', 'заметок')}` : ''}</p></div></div>${nbSeg('q')}
      ${marks.length ? `<div class="chipsrow" role="group" aria-label="Фильтр">${chips.map(([k, l]) => `<button class="fchip" data-act="qf" data-k="${esc(k)}" aria-pressed="${ui.qf === k}">${esc(l)}</button>`).join('')}</div>
      <div class="wall" style="grid-template-columns:repeat(${nc},minmax(0,1fr))">${cols.map((c) => `<div>${c.map(card).join('')}</div>`).join('')}</div>` : `<div class="empty" style="margin-top:40px"><b>Здесь соберутся цитаты</b><span>Выдели фразу в книге → «Сохранить»</span></div>`}
    </div>${tabs('quotes')}`;
  }

  // ---------- профиль ----------
  function daysHTML() {
    const days = P().days || {}; const now = new Date();
    const list = []; for (let i = 13; i >= 0; i--) { const d = new Date(now); d.setDate(now.getDate() - i); list.push(days[Store.today(d)] || 0); }
    const week = list.slice(7).reduce((s, x) => s + x, 0), t = list[13];
    return `<div class="candles"><div class="shead"><b style="font-family:var(--tx);font-weight:800;font-size:14px">Две недели</b><span>сегодня ${fmtMin(t)} · неделя ${fmtMin(week)}</span></div>
      <div class="bars" role="img" aria-label="Минуты чтения по дням за 14 дней">${list.map((m) => `<div>${m ? `<i style="height:${Math.min(56, 6 + m * 1.1)}px"></i>` : '<i class="off"></i>'}</div>`).join('')}</div></div>`;
  }
  function rProfile() {
    const p = P(), sh = shelfBooks(), qn = Store.marks().filter((m) => m.kind === 'q').length;
    const stack = sh.reduce((s, b) => s + cmOf(b.pages), 0);
    const ink = (INK[p.ink] || INK.clay)[0];
    const S = Store.S;
    const sync = S.mode === 'cloud' ? (S.note ? 'Нет связи' : 'В облаке Claude') : S.mode === 'wait' ? 'Подключаю…' : 'Только это устройство';
    return `<div class="scr"><div class="top"><div><h1 class="h1">Профиль</h1></div><claude-share></claude-share></div>${noteHTML()}
      <div class="tiles"><div class="tile"><b>${sh.length}</b><span>${pl(sh.length, 'книга на полке', 'книги на полке', 'книг на полке')}</span></div><div class="tile"><b>${cmText(stack)} см</b><span>высота стопки</span></div><div class="tile"><b>${qn}</b><span>${pl(qn, 'цитата', 'цитаты', 'цитат')}</span></div></div>
      <div class="pgrid"><div class="exl"><div class="hd"><div id="stamp">${stampHTML(112)}</div><div><h2>Мой экслибрис</h2></div></div>
        <label class="fld">Инициалы<input id="p-ini" value="${esc(p.initials)}" maxlength="4" placeholder="А.Б." autocomplete="off" style="font-family:var(--hd);font-size:16px"></label>
        <label class="fld">Подпись<input id="p-sign" value="${esc(p.sign)}" maxlength="40" placeholder="Марии К." autocomplete="off"></label>
        <div class="opt"><span>Знак</span><div role="group" aria-label="Знак">${Object.entries(SYM).map(([k, s]) => `<button class="sym" data-act="sym" data-k="${k}" aria-label="${s.label}" aria-pressed="${p.sym === k}">${symSVG(s, p.sym === k ? '#F2EFE8' : '#3D4152', 20)}</button>`).join('')}</div></div>
        <div class="opt"><span>Чернила</span><div role="group" aria-label="Чернила">${Object.entries(INK).map(([k, v]) => `<button class="ink" data-act="ink" data-k="${k}" aria-label="${v[1]}" aria-pressed="${p.ink === k}"><i style="background:${v[0]};${p.ink === k ? `box-shadow:0 0 0 3px #F2EFE8,0 0 0 5px ${v[0]}` : ''}"></i></button>`).join('')}</div></div>
      </div>
      ${daysHTML()}</div>
      ${(() => { const mm = workMap(), cs = allCols(), won = cs.filter((c) => badgeOn(c.k, colStat(c, mm))); return `<button class="colink" data-act="tab" data-tab="cols"><span class="pmini pstack">${(won.length ? won.slice(-3) : cs.slice(0, 1)).map((c) => pinSVG(c.e, c.c, !!won.length, 30)).join('')}</span><span><b>Значки на шоппере</b><small>${won.length} из ${cs.length}</small></span>${I.fwd}</button>`; })()}
      <div class="list"><button data-act="retro" role="switch" aria-checked="${!!p.retro}">Ретро-3D<span class="swt${p.retro ? ' on' : ''}" aria-hidden="true"><i></i></span></button><button data-act="aa">Тема чтения<span>${(TH[p.theme] || TH.night).label} · ${p.size} пт · ${p.flowMode === 'scroll' ? 'прокрутка' : 'листание'} ›</span></button><button data-act="export">Экспорт цитат<span>${qn ? 'Markdown ›' : 'пока пусто'}</span></button><div>Синхронизация<span>${sync}</span></div></div>
    </div>${tabs('profile')}`;
  }

  // ---------- подборки: экраны ----------
  // холщовый шоппер: значки приколоты как попало, их можно перетащить пальцем.
  // у сумки две стороны; значки, которые пока не приколоты, лежат стопкой картонок рядом
  const tcap = () => (spSc() > 1 ? 16 : 12);
  function pinsOf() {
    let pins = P().pins;
    if (!pins || typeof pins !== 'object') {
      // до этой версии все полученные значки уже висели на сумке
      pins = {}; const m = workMap();
      for (const c of allCols()) if (badgeOn(c.k, colStat(c, m))) pins[c.k] = autoPos(c.k, pins, 0);
      Store.saveProfile({ pins }, { quiet: true, soft: true });
    }
    return pins;
  }
  function autoPos(k, pins, t = Date.now()) {
    const all = Object.values(pins), n0 = all.filter((p) => !p.s).length, n1 = all.length - n0;
    const s = n0 < tcap() || n1 >= n0 ? 0 : 1, here = all.filter((p) => (p.s || 0) === s), r = rng(hash(k + 'pos'));
    let best = null, bd = -1;
    for (let i = 0; i < 60; i++) {
      const x = 0.13 + 0.74 * r(), y = 0.15 + 0.7 * r();
      const d = here.length ? Math.min(...here.map((p) => Math.hypot((x - p.x) * 1.3, y - p.y))) : 1;
      if (d > bd) { bd = d; best = { x, y }; }
    }
    return { x: Math.round(best.x * 1000) / 1000, y: Math.round(best.y * 1000) / 1000, r: Math.round((r() - 0.5) * 40), s, t };
  }
  const tagline = (c) => { const s = String(c.s || '').split(/[.!?]/)[0].trim(); return s ? s[0].toLowerCase() + s.slice(1) : ''; };
  // картонка, на которой значок приходит
  function kcardHTML(c, big = true) {
    const st = colStat(c, workMap()), bd = (P().badges || {})[c.k], won = Object.entries(P().badges || {}).sort((a, b) => String(a[1]).localeCompare(String(b[1])) || a[0].localeCompare(b[0]));
    const no = Math.max(1, won.findIndex(([k]) => k === c.k) + 1 || won.length + 1);
    const fs = st.list.map((id) => st.m.get(id)).filter((b) => b && isShelf(b)).map((b) => b.finished).filter(Boolean).sort();
    const a = fs[0], z = bd || fs[fs.length - 1];
    const when = a && z && a !== z ? `с ${dayText(a)} по ${dayText(z)}` : z ? dayText(z) : '';
    const tl = tagline(c);
    return `<div class="kcard${big ? '' : ' sm'}" style="--r:${(hash(c.k) % 7) - 3}deg"><i class="khole" aria-hidden="true"></i><span class="kh">${big ? 'Моя полка · находка ' : ''}№${no}</span><span class="kpin">${pinSVG(c.e, c.c, true, big ? 112 : 46, big ? 'big' : '')}</span>
      <b>${esc(c.t)}</b>${big ? `<small>${st.all} ${pl(st.all, 'книга', 'книги', 'книг')}${when ? ' · ' + when : ''}</small>${tl ? `<em>${esc(tl)}</em>` : ''}` : ''}</div>`;
  }
  const BQ = [];
  function badgeCard(k) {
    const c = colById(k); if (!c) return;
    const pinned = !!pinsOf()[k];
    sheet(`<h2 class="kt">Подборка дочитана</h2><div class="kwrap">${kcardHTML(c)}</div>
      <div class="kbtns">${pinned ? `<button class="btn s" data-act="bc-unpin" data-k="${esc(k)}">Снять с сумки</button>` : `<button class="btn p" data-act="bc-pin" data-k="${esc(k)}">Приколоть на сумку</button><button class="btn s" data-act="bc-keep" data-k="${esc(k)}">Оставить на картонке</button>`}</div>`, 'Новый значок');
  }
  function pinSheet(keys) {
    BQ.length = 0; BQ.push(...keys.filter(colById));
    if (BQ.length) badgeCard(BQ.shift());
  }
  function nextBadge() { if (BQ.length) setTimeout(() => badgeCard(BQ.shift()), 380); }
  function pinTo(k) {
    const pins = { ...pinsOf() }; pins[k] = autoPos(k, pins);
    ui.tside = pins[k].s; Store.saveProfile({ pins }, { quiet: true });
  }
  function cardsSheet() {
    const m = workMap(), pins = pinsOf(), list = allCols().filter((c) => !pins[c.k] && badgeOn(c.k, colStat(c, m)));
    if (!list.length) return closeSheet();
    sheet(`<h2>На картонках</h2><div class="kgrid">${list.map((c) => `<button class="kbtn" data-act="badge-card" data-k="${esc(c.k)}" aria-label="${esc(c.t)}">${kcardHTML(c, false)}</button>`).join('')}</div>`, 'На картонках');
  }
  function toteHTML() {
    const m = workMap(), cols = allCols(), pins = pinsOf();
    const on = cols.filter((c) => badgeOn(c.k, colStat(c, m))), bag = on.filter((c) => pins[c.k]), cards = on.filter((c) => !pins[c.k]);
    const hidden = cols.length - on.length, side = ui.tside ? 1 : 0, base = spSc() > 1 ? 76 : 54, now = Date.now();
    const face = (s) => {
      const list = bag.filter((c) => (pins[c.k].s || 0) === s).sort((a, b) => (pins[a.k].t || 0) - (pins[b.k].t || 0));
      const sz = Math.round(base * Math.min(1, Math.sqrt(tcap() / Math.max(1, list.length))));
      return `<div class="tface${s ? ' bk' : ''}">${list.map((c, i) => {
        const p = pins[c.k], fr = p.t && now - p.t < 12 * 3600e3;
        return `<button class="tpin${fr ? ' fresh' : ''}" data-act="pin3d" data-k="${esc(c.k)}" style="left:${(p.x * 100).toFixed(1)}%;top:${(p.y * 100).toFixed(1)}%;--r:${p.r || 0}deg;--n:${i};z-index:${i + 1}" aria-label="${esc(c.t)}">${pinSVG(c.e, c.c, true, sz)}${fr ? '<i class="tnew">новый</i>' : ''}</button>`;
      }).join('')}</div>`;
    };
    const sw = spSc() > 1 ? 132 : 92, st = spSc() > 1 ? 13 : 10, tab = (x) => lpQuad([x - 1, 45], [x + st + 1, 45], [x + st + 1, 60], [x - 1, 60], '#E2D6BB', 1) + `<path d="M${f1(x + 0.6)} 46.6H${f1(x + st - 0.6)}V58.4H${f1(x + 0.6)}ZL${f1(x + st - 0.6)} 58.4M${f1(x + st - 0.6)} 46.6L${f1(x + 0.6)} 58.4" fill="none" stroke="rgba(110,85,50,.45)" stroke-width=".8" stroke-dasharray="1.6 1.1"/>`;
    const strap = `<svg viewBox="0 0 ${sw} 64" preserveAspectRatio="none">${lpStrap(1, sw - 2, 2, 40, 62, st, '#D9CCB0')}${tab(1)}${tab(sw - 1 - st)}</svg>`;
    return `<div class="tote" id="tote"><div class="strap l" aria-hidden="true">${strap}</div><div class="strap r" aria-hidden="true">${strap}</div>${hidden ? `<span class="ttag2" aria-label="Ещё ${hidden} значков спрятано">ещё ${hidden}<br>спрятано</span>` : ''}
      <div class="tbag${side ? ' flip' : ''}" id="tbag">${face(0)}${face(1)}</div>
      <div class="tbar">${on.length ? `<button class="round sm tsd" data-act="tote-flip" aria-label="Перевернуть сумку"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12a8 8 0 0 1 14-5.3L20 9M20 4v5h-5M20 12a8 8 0 0 1-14 5.3L4 15M4 20v-5h5"/></svg></button><span class="tsn">${side ? 'изнанка' : 'лицо'}</span>` : ''}
        ${cards.length ? `<button class="kstack" data-act="cards-list" aria-label="Значки на картонках: ${cards.length}"><i></i><i></i><i></i><b>${cards.length}</b></button>` : ''}</div></div>`;
  }
  // перетаскивание значков по сумке: долгое нажатие пальцем или просто потянуть мышью
  const PD = { s: null, on: false, t: 0 };
  function pinDragBegin() {
    const s = PD.s; if (!s) return;
    PD.on = true; s.el.classList.add('drag'); s.el.style.zIndex = 99;
    const f = s.el.parentElement.getBoundingClientRect(), r = s.el.getBoundingClientRect();
    Object.assign(s, { f, ox: s.x - (r.left + r.width / 2), oy: s.y - (r.top + r.height / 2) });
    if (navigator.vibrate) try { navigator.vibrate(8); } catch (e) {}
  }
  function pinDragTo(x, y) {
    const s = PD.s; if (!PD.on || !s) return;
    const px = Math.max(0.06, Math.min(0.94, (x - s.ox - s.f.left) / s.f.width)), py = Math.max(0.07, Math.min(0.93, (y - s.oy - s.f.top) / s.f.height));
    s.el.style.left = (px * 100).toFixed(1) + '%'; s.el.style.top = (py * 100).toFixed(1) + '%'; s.px = px; s.py = py;
  }
  function pinDragDone() {
    const s = PD.s; PD.s = null; clearTimeout(PD.t); if (!PD.on || !s) return;
    PD.on = false; s.el.classList.remove('drag'); DR.noClick = Date.now() + 450;
    if (s.px == null) return;
    const pins = { ...pinsOf() }, k = s.el.dataset.k, p = pins[k]; if (!p) return;
    pins[k] = { ...p, x: Math.round(s.px * 1000) / 1000, y: Math.round(s.py * 1000) / 1000, r: Math.round((Math.random() - 0.5) * 36), t: Date.now() - 13 * 3600e3 };
    s.el.style.setProperty('--r', pins[k].r + 'deg');
    Store.saveProfile({ pins }, { quiet: true });
  }
  function bindPinDrag(root) {
    root.addEventListener('touchstart', (e) => {
      const el = e.target.closest('.tpin'); if (!el || e.touches.length > 1) return;
      const t0 = e.touches[0]; PD.s = { el, x: t0.clientX, y: t0.clientY };
      clearTimeout(PD.t); PD.t = setTimeout(pinDragBegin, 220);
    }, { passive: true });
    root.addEventListener('touchmove', (e) => {
      if (!PD.s) return; const t0 = e.touches[0];
      if (PD.on) { e.preventDefault(); pinDragTo(t0.clientX, t0.clientY); return; }
      if (Math.hypot(t0.clientX - PD.s.x, t0.clientY - PD.s.y) > 8) { clearTimeout(PD.t); PD.s = null; }
    }, { passive: false });
    const end = (e) => { if (PD.on) e.preventDefault(); pinDragDone(); };
    root.addEventListener('touchend', end); root.addEventListener('touchcancel', end);
    root.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse' || e.button !== 0) return; const el = e.target.closest('.tpin'); if (el) PD.s = { el, x: e.clientX, y: e.clientY, m: 1 }; });
    window.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || !PD.s || !PD.s.m) return;
      if (!PD.on && (e.buttons & 1) && Math.hypot(e.clientX - PD.s.x, e.clientY - PD.s.y) > 5) pinDragBegin();
      if (PD.on) pinDragTo(e.clientX, e.clientY);
    });
    window.addEventListener('pointerup', (e) => { if (e.pointerType === 'mouse' && PD.s) pinDragDone(); });
  }
  // мини-полка подборки: прочитанные — корешками, остальные — пунктиром
  function colPeek(st) {
    const items = st.list.slice(0, 16).map((id) => { const b = st.m.get(id), w = workById(id), h = 34 + (hash(id) % 4) * 3, wd = Math.round(5 + Math.min(cmOf(b ? b.pages : w.p || 200), 6) * 1.6); return b && isShelf(b) ? `<i style="width:${wd}px;height:${h}px;background:${esc(b.color)}"></i>` : `<i class="g" style="width:${wd}px;height:${h}px"></i>`; }).join('');
    return `<div class="peek" aria-hidden="true">${items}</div>`;
  }
  function rCols() {
    const m = workMap();
    let n = 0;
    const card = (c) => {
      const st = colStat(c, m), on = badgeOn(c.k, st);
      return `<button class="colcard" data-act="col-open" data-k="${esc(c.k)}" style="--n:${Math.min(n++, 14)}"><span class="ccpin">${pinSVG(c.e, c.c, on, 40)}</span><div class="cc1"><b>${esc(c.t)}</b><small>${esc(c.s ? String(c.s).split(/[.!?]/)[0] : (c.own ? 'моя подборка' : ''))}</small><div class="cc2"><div class="colbar"><i style="width:${st.all ? Math.round(st.done / st.all * 100) : 0}%;background:${esc(c.c)}"></i></div><span>${on ? '✓' : `${st.done}/${st.all}`}</span></div></div></button>`;
    };
    const own = ownCols();
    return `<div class="scr"><div class="top"><div><h1 class="h1">Подборки</h1><p class="sub">Дочитал подборку — значок на сумку</p></div><button class="round" data-act="col-new" aria-label="Новая подборка">${I.plus}</button></div>
      ${toteHTML()}
      <div class="lab">Подборки</div><div class="colgrid">${CAT.cols.map(card).join('')}</div>
      <div class="lab">Мои подборки</div>${own.length ? `<div class="colgrid">${own.map(card).join('')}</div>` : ''}
      <button class="btn s" data-act="col-new">${own.length ? 'Ещё одна подборка' : 'Создать свою подборку'}</button>
    </div>${tabs('cols')}`;
  }
  function colShelfHTML(books, empty) {
    const W = shelfW();
    if (!books.length) return `<div class="shelf"><div><div class="row" style="height:${Math.round(120 * spSc())}px;gap:4px">${[[22, 92], [30, 104], [18, 86], [26, 98]].map(([w, h]) => `<div class="ghost" aria-hidden="true" style="width:${w}px;height:${h}px"></div>`).join('')}<span class="sub" style="align-self:center;margin-left:12px">${esc(empty)}</span></div><div class="board"></div></div></div>`;
    const rows = pack(books, W);
    return `<div class="shelf">${rows.map((r, ri) => `<div><div class="row">${r.books.map((b) => spineHTML(b, b.id === ui.sel)).join('')}${ri === rows.length - 1 && r.used + 17 <= W ? '<div class="bookend"></div>' : ''}</div><div class="board"></div></div>`).join('<div style="height:12px"></div>')}</div>`;
  }
  function rCol() {
    const c = colById(V.id);
    if (!c) { V.name = 'cols'; return rCols(); }
    const st = colStat(c), on = badgeOn(c.k, st), bd = (P().badges || {})[c.k];
    const read = st.list.map((id) => st.m.get(id)).filter((b) => b && isShelf(b)).sort((a, b) => String(a.finished).localeCompare(String(b.finished)));
    const rows = st.list.map((id) => {
      const w = workById(id), b = st.m.get(id), done = b && isShelf(b);
      const em = !b ? (w.cl ? 'Текст есть' : '') : done ? '✓ Прочитана' : b.status === 'sill' ? 'На подоконнике' : b.paper ? 'Без текста' : (pctOf(b) ? 'На тумбочке · ' + pctOf(b) + '%' : 'На тумбочке');
      const pv = b || { id, title: w.t, author: w.a, work: id, paper: true, color: COV[id] ? COV[id].c : COLORS[hash(w.t + w.a) % NC], art: hash(id) % ARTS };
      return `<button class="cl${done ? ' done' : ''}${b ? '' : ' nob'}" data-act="work" data-k="${esc(id)}" data-c="${esc(c.k)}"><span class="mc" aria-hidden="true" style="background:${esc(pv.color)}">${artSVG(pv)}</span><span><b>${esc(w.t)}</b><small>${esc([w.a, w.y, w.p ? '~' + num(w.p) + ' стр.' : ''].filter(Boolean).join(' · '))}</small></span><em>${em}</em></button>`;
    }).join('');
    return `<div class="bhead"><button class="back" data-act="tab" data-tab="cols">${I.back}Подборки</button><h1>${c.own ? 'Моя подборка' : 'Подборка'}</h1>${c.own ? `<button class="ico" data-act="col-edit" data-k="${esc(c.k)}" aria-label="Изменить подборку">${I.edit}</button>` : '<span style="width:44px"></span>'}</div>
      <div class="scr" style="padding-top:12px"><div class="colhero"><button class="pw" data-act="pin3d" data-k="${esc(c.k)}" aria-label="Значок в 3D">${pinSVG(c.e, c.c, on, 92, on ? 'big' : '')}</button><div><h2>${esc(c.t)}</h2><p class="sub">${esc(c.s || '')}</p><p class="cst">${on ? `Значок получен${bd ? ' ' + dayText(bd, true) : ''}` : st.all ? `Прочитано ${st.done} из ${st.all}` : 'Пока пусто'}</p></div></div>
      <div class="colbar" aria-hidden="true"><i style="width:${st.all ? Math.round(st.done / st.all * 100) : 0}%;background:${esc(c.c)}"></i></div>
      <div class="shead"><b>Полка подборки</b><span>${read.length ? metaOf(read) : ''}</span></div>${colShelfHTML(read, 'Прочитанные книги встанут сюда')}
      <div class="shead"><b>Книги</b><span>${st.all} ${pl(st.all, 'книга', 'книги', 'книг')}</span></div>
      <div class="cls">${rows || '<div class="sub">Добавь первые книги — свои или из каталога</div>'}</div>
      ${c.own ? `<button class="btn s" data-act="col-add" data-k="${esc(c.k)}">Добавить книги</button>` : ''}
    </div>${tabs('cols')}`;
  }
  // лист произведения: отметить прочитанной, на подоконник, связать с файлом
  function workSheet(id, k) {
    const w = workById(id); if (!w) return;
    const b = workMap().get(id), cols = colsOfWork(id), c = colById(k);
    const state = !b ? '' : isShelf(b) ? `Прочитана${b.finished ? ' ' + dayText(b.finished, true) : ''}${b.paper ? ' · без текста' : ''}` : b.status === 'sill' ? 'Лежит на подоконнике' : b.paper ? 'Без текста' : `На тумбочке · ${pctOf(b)}%`;
    let btn = '';
    if (b) {
      btn += `<button class="btn p sm" data-act="open-book-s" data-id="${esc(b.id)}">Открыть книгу</button>`;
      if (!isShelf(b)) btn += `<button class="btn s sm" data-act="w-done" data-k="${esc(id)}">Уже прочитана — на полку</button>`;
      if (!isShelf(b) && b.status !== 'sill' && !(b.pos && b.pos.pct > 0.01)) btn += `<button class="btn s sm" data-act="w-sill" data-k="${esc(id)}">Отложить на подоконник</button>`;
      if (b.paper) btn += `<button class="btn s sm" data-act="up-text" data-id="${esc(b.id)}">Загрузить текст книги</button><button class="btn s sm" data-act="w-link" data-k="${esc(id)}">Связать с моей книгой</button>`;
    } else {
      if (w.cl) btn += `<button class="btn p sm" data-act="classic" data-k="${esc(w.cl)}">Взять текст бесплатно</button>`;
      btn += `<button class="btn ${w.cl ? 's' : 'p'} sm" data-act="w-done" data-k="${esc(id)}">Уже прочитана — на полку</button><button class="btn s sm" data-act="w-sill" data-k="${esc(id)}">Хочу прочитать — на подоконник</button><button class="btn s sm" data-act="w-link" data-k="${esc(id)}">Связать с моей книгой</button>`;
    }
    if (c && c.own) btn += `<button class="btn s sm danger" data-act="w-rm" data-k="${esc(id)}" data-c="${esc(c.k)}">Убрать из подборки</button>`;
    sheet(`<h2>${esc(w.t)}</h2><p class="sub">${esc([w.a, w.y, w.p ? '~' + num(w.p) + ' стр.' : ''].filter(Boolean).join(' · '))}</p>
      ${state ? `<div class="wstate">${esc(state)}</div>` : ''}
      ${cols.length ? `<div class="wcols">${cols.map((x) => `<span class="chip">${esc(x.t)}</span>`).join('')}</div>` : ''}
      <div class="col">${btn}</div>`, 'Книга из подборки');
  }
  function doneSheet(wid, bid) {
    const b = bid ? Store.book(bid) : workMap().get(wid), w = workById(wid) || (b && { t: b.title, p: b.pages });
    if (!w) return;
    sheet(`<h2>Уже прочитана</h2><p class="sub">${esc(w.t)}</p>
      <label class="fld">Когда дочитал<input id="wd-d" type="date" value="${today()}" max="${today()}"></label>
      <label class="fld">Страниц<input id="wd-p" type="number" inputmode="numeric" min="1" max="9999" value="${Math.round((b && b.pages) || w.p || 200)}"></label>
      <button class="btn p sm" data-act="wd-save" data-k="${esc(wid || '')}" data-id="${esc(b ? b.id : '')}">Поставить на полку</button>`, 'Уже прочитана');
  }
  // выбрать свою книгу для произведения
  function linkSheet(wid) {
    const w = workById(wid); if (!w) return;
    const list = Store.books().filter((b) => !b.paper && workOf(b) !== wid).sort((a, b) => (b.opened || b.addedAt || 0) - (a.opened || a.addedAt || 0));
    sheet(`<h2>Связать с моей книгой</h2><p class="sub">«${esc(w.t)}»</p>
      <div class="cls">${list.length ? list.map((b) => { const ow = workById(workOf(b)); return `<button class="cl" data-act="w-linkto" data-k="${esc(wid)}" data-id="${esc(b.id)}"><span class="sp" style="background:${esc(b.color)}"></span><span><b>${esc(b.title)}</b><small>${esc([b.author, ow && normT(ow.t) !== normT(b.title) ? 'сейчас: ' + ow.t : ''].filter(Boolean).join(' · '))}</small></span><em>Связать</em></button>`; }).join('') : '<div class="sub">Загруженных книг пока нет</div>'}</div>
      <button class="btn s sm" data-act="up-new" data-k="${esc(wid)}">Загрузить файл этой книги</button>`, 'Связать');
  }
  // выбрать произведение для своей книги (из правки книги)
  function workPickSheet(bid, q = '') {
    const b = Store.book(bid); if (!b) return;
    sheet(`<h2>Книга в подборках</h2>
      <input class="srch" id="wp-q" type="search" placeholder="Название или автор" value="${esc(q)}" autocomplete="off" data-id="${esc(bid)}">
      <div class="cls" id="wp-list">${workPickList(bid, q)}</div>
      ${workOf(b) ? `<button class="btn s sm" data-act="wp-none" data-id="${esc(bid)}">Ни с чем не связывать</button>` : ''}`, 'Найти в каталоге');
  }
  function workPickList(bid, q) {
    const nq = normT(q), b = Store.book(bid);
    const ws = Object.values(CAT.works).concat(Object.values(P().works || {}));
    const auto = b && matchWork(b.title, b.author);
    const list = (nq ? ws.filter((w) => normT(w.t + ' ' + w.a).includes(nq)) : ws.filter((w) => w.id === auto).concat(ws.filter((w) => w.id !== auto))).slice(0, 40);
    return list.map((w) => `<button class="cl" data-act="wp-pick" data-k="${esc(w.id)}" data-id="${esc(bid)}"><span class="sp g"></span><span><b>${esc(w.t)}</b><small>${esc([w.a, colsOfWork(w.id).map((c) => c.t).join(', ')].filter(Boolean).join(' · '))}</small></span><em>${workOf(b) === w.id ? '✓' : 'Это она'}</em></button>`).join('') || '<div class="sub">Ничего не нашлось</div>';
  }
  function colEditSheet(k) {
    const c = k ? (P().cols || []).find((x) => x.k === k) : null;
    EB.ce = { k: c ? c.k : null, e: c ? c.e : OWN_E[(P().cols || []).length % OWN_E.length], c: c ? c.c : OWN_C[(P().cols || []).length % OWN_C.length], armed: false };
    sheet(`<h2>${c ? 'Подборка' : 'Новая подборка'}</h2>
      <label class="fld">Название<input id="ce-t" value="${esc(c ? c.t : '')}" maxlength="40" placeholder="Например, «Книги про море»" autocomplete="off"></label>
      <label class="fld">Пара слов<input id="ce-s" value="${esc(c ? c.s || '' : '')}" maxlength="80" placeholder="Необязательно" autocomplete="off"></label>
      <div class="flab">Значок<div class="pinpick" role="group" aria-label="Значок">${OWN_E.map((e) => `<button data-act="ce-e" data-k="${e}" aria-label="${PIN[e].n}" aria-pressed="${e === EB.ce.e}">${pinSVG(e, EB.ce.c, true, 40)}</button>`).join('')}</div></div>
      <div class="opt"><span>Эмаль</span><div class="swatches" role="group" aria-label="Цвет эмали">${OWN_C.map((x) => `<button data-act="ce-c" data-k="${x}" aria-label="Цвет ${x}" aria-pressed="${x === EB.ce.c}" style="background:${x}"></button>`).join('')}</div></div>
      <button class="btn p sm" data-act="ce-save">${c ? 'Сохранить' : 'Создать'}</button>
      ${c ? '<button class="btn s sm danger" data-act="ce-del">Удалить подборку</button>' : ''}`, 'Подборка');
  }
  function colAddSheet(k, q = '') {
    const c = colById(k); if (!c) return;
    const mine = Store.books().filter((b) => !c.w.includes(workOf(b))).sort((a, b) => (b.opened || b.addedAt || 0) - (a.opened || a.addedAt || 0));
    sheet(`<h2>Добавить в «${esc(c.t)}»</h2>
      <div class="lab">Мои книги</div><div class="cls">${mine.length ? mine.map((b) => `<button class="cl" data-act="ca-book" data-k="${esc(k)}" data-id="${esc(b.id)}"><span class="sp" style="background:${esc(b.color)}"></span><span><b>${esc(b.title)}</b><small>${esc(b.author || '')}</small></span><em>Добавить</em></button>`).join('') : '<div class="sub">Все твои книги уже здесь</div>'}</div>
      <div class="lab">Из каталога</div><input class="srch" id="ca-q" type="search" placeholder="Название или автор" value="${esc(q)}" autocomplete="off" data-k="${esc(k)}"><div class="cls" id="ca-list">${colAddList(k, q)}</div>
      <div class="lab">Своя книга — просто название</div><div class="edit2"><input id="ca-t" placeholder="Название" maxlength="120" autocomplete="off"><input id="ca-a" placeholder="Автор" maxlength="80" autocomplete="off"></div>
      <button class="btn s sm" data-act="ca-free" data-k="${esc(k)}">Добавить по названию</button>`, 'Добавить книги');
  }
  function colAddList(k, q) {
    const c = colById(k), nq = normT(q); if (!c || !nq) return '';
    return Object.values(CAT.works).filter((w) => !c.w.includes(w.id) && normT(w.t + ' ' + w.a).includes(nq)).slice(0, 20).map((w) => `<button class="cl" data-act="ca-work" data-k="${esc(k)}" data-id="${esc(w.id)}"><span class="sp g"></span><span><b>${esc(w.t)}</b><small>${esc(w.a)}</small></span><em>Добавить</em></button>`).join('') || '<div class="sub">В каталоге такой нет — добавь по названию ниже</div>';
  }

  // ---------- лес за окном: каждая дочитанная книга сажает дерево ----------
  // порода — по книге (ель — русская литература, дуб — толстые, берёза — остальные),
  // высота — сколько минут читал, пышность кроны — темп (страниц в день), кольца на срезе — сессии
  const SEASON = () => { const m = new Date().getMonth(); return m === 11 || m <= 1 ? 'win' : m <= 4 ? 'spr' : m <= 7 ? 'sum' : 'aut'; };
  const FGR = { win: ['#DCE3EC', '#EEF1F5'], spr: ['#A3CF88', '#B5DB98'], sum: ['#8CC07A', '#9CCB86'], aut: ['#C4AE78', '#D3BE88'] };
  const FCR = { spr: ['#A6D67E', '#78B25A'], sum: ['#8CC46E', '#5E9A48'], aut: ['#E8C35A', '#D9873A'] };
  const dayN = (s) => Math.round(pday(s).getTime() / 864e5);
  function sesOf(b) {
    if (Array.isArray(b.ses) && b.ses.length) return b.ses.map((x) => ({ d: x[0], m: Math.max(1, x[1] || 1) }));
    // для книг, прочитанных до появления леса, кольца собираются из общего времени
    const r = rng(hash(b.id + 'rings')), tot = b.minutes || Math.round((b.pages || 100) * 1.4);
    const n = Math.max(1, Math.min(36, Math.round(tot / 28))), ws = Array.from({ length: n }, () => 0.45 + r());
    const sw = ws.reduce((s, x) => s + x, 0);
    return ws.map((w) => ({ d: null, m: Math.max(1, Math.round(tot * w / sw)) }));
  }
  // порода: сначала страна (подборка или язык текста), потом жанр, потом толщина
  const SPK = [['jp', 'sakura'], ['uk', 'kash'], ['es', 'oliva'], ['en', 'klen'], ['de', 'lipa'], ['fr', 'kip'], ['xx', 'sosna'], ['ru', 'el'], ['adv', 'palma'], ['eve', 'yab']];
  const SPL = { uk: 'kash', es: 'oliva', en: 'klen', de: 'lipa', fr: 'kip', ja: 'sakura' };
  function spOf(b, cols) {
    for (const [k, sp] of SPK) if (cols.includes(k)) return sp;
    const lang = b.lang || (b.classic ? (/^ua-/.test(b.classic) ? 'uk' : /^es-/.test(b.classic) ? 'es' : 'ru') : '');
    if (SPL[lang]) return SPL[lang];
    if (b.classic) return 'el';
    return (b.pages || 0) >= 400 ? 'dub' : 'ber';
  }
  function treeOf(b) {
    const w = workOf(b), cols = colsOfWork(w).map((c) => c.k), ses = sesOf(b);
    const sp = spOf(b, cols);
    const min = b.minutes || 0, est = min || Math.round((b.pages || 100) * 1.4);
    const days = new Set(ses.map((s) => s.d).filter(Boolean)).size || (b.started && b.finished ? Math.max(1, dayN(b.finished) - dayN(b.started) + 1) : 0);
    const ppd = days ? (b.pages || 0) / days : 25;
    return { b, sp, min, ses, days, ppd, hf: Math.max(0.15, Math.min(1, Math.sqrt(est / 900))), wf: 0.8 + 0.5 * cl(Math.log(Math.max(1, ppd) / 8) / Math.log(10)) };
  }
  const forestTrees = () => shelfBooks().slice().sort((a, b) => String(a.finished || '').localeCompare(String(b.finished || '')) || (a.addedAt || 0) - (b.addedAt || 0)).map(treeOf);
  // цвет кроны по сезону
  const CROWN = {
    ber: { spr: '#B5DB8C', sum: '#9CCB72', aut: '#E8C35A' }, dub: { spr: '#8CC46E', sum: '#5E9A48', aut: '#D9873A' },
    kash: { spr: '#7FBF63', sum: '#5B9A4A', aut: '#C98A3E' }, sakura: { spr: '#F4B6CC', sum: '#7DB86A', aut: '#E07A4F' },
    klen: { spr: '#A6D67E', sum: '#6FAE5A', aut: '#D9542F' }, lipa: { spr: '#9BCF7A', sum: '#72AE5C', aut: '#E2B64A' },
    yab: { spr: '#F1DCE3', sum: '#7DB86A', aut: '#B9B356' }
  };
  const BARK = { ber: '#EDE9E0', dub: '#5A3A22', kash: '#6B4A30', sakura: '#5B3B33', klen: '#6A4630', lipa: '#5E4330', yab: '#6A4630', el: '#5A3E2A', sosna: '#A0582F', kip: '#5A3E2A', palma: '#9A7448', oliva: '#7A6A55' };
  function treeSVG(t, x, y, h, se, lit) {
    const sp = t.sp, wf = t.wf || 1, key = (t.b ? t.b.id : 'lg') + sp, r = rng(hash(key + 'lp')), bark = BARK[sp] || '#5A3A22';
    if (sp === 'el') {
      const c = se === 'win' ? '#3E6A5A' : '#3E7A5A';
      let s = lpTrunk(x, y, y - h * 0.16, h * 0.08, h * 0.05, bark);
      [[0, 0.42, 0.15], [0.2, 0.44, 0.21], [0.4, 0.46, 0.27]].forEach(([k0, th, k], i) => {
        const tt = y - h + k0 * h, bb = tt + th * h, w = k * h * wf, nb = bb - th * h * 0.1;
        s += lpTri([x, tt], [x - w, bb], [x - w * 0.3, nb], c, 1.14) + lpTri([x, tt], [x - w * 0.3, nb], [x + w * 0.12, bb], c, 0.98) + lpTri([x, tt], [x + w * 0.12, bb], [x + w, bb], c, 0.8);
        if (se === 'win') s += lpTri([x, tt], [x - w * 0.46, tt + th * h * 0.42], [x + w * 0.2, tt + th * h * 0.3], '#F4F1E8', 1) + lpTri([x, tt], [x + w * 0.2, tt + th * h * 0.3], [x + w * 0.4, tt + th * h * 0.38], '#F4F1E8', 0.9);
        if (lit && i) [[-0.55, -0.12], [0.1, -0.35], [0.5, -0.1]].forEach(([dx, dy], j) => { s += `<circle class="lt" cx="${f1(x + w * dx)}" cy="${f1(bb + th * h * dy)}" r="${f1(Math.max(0.9, h * 0.022))}" fill="${['#F0C75E', '#E46A5A', '#9FD0F0'][(i + j) % 3]}" style="--d:${(i * 3 + j) * 0.37}s"/>`; });
      });
      return s;
    }
    if (sp === 'sosna') {
      const c = '#4F7A4A';
      let s = lpTrunk(x, y, y - h * 0.8, h * 0.075, h * 0.045, bark, h * 0.02) + lpTrunk(x + h * 0.01, y - h * 0.58, y - h * 0.7, h * 0.03, h * 0.015, bark, -h * 0.1);
      s += lpBlob(x - h * 0.1 * wf, y - h * 0.72, h * 0.15 * wf, h * 0.07, 7, c, r) + lpBlob(x + h * 0.08 * wf, y - h * 0.84, h * 0.2 * wf, h * 0.085, 8, c, r) + lpBlob(x - h * 0.02, y - h * 0.94, h * 0.13 * wf, h * 0.06, 7, c, r);
      if (se === 'win') s += lpTri([x - h * 0.06, y - h * 0.99], [x + h * 0.1, y - h * 0.97], [x + h * 0.02, y - h * 0.93], '#F4F1E8', 1) + lpTri([x + h * 0.0, y - h * 0.9], [x + h * 0.24, y - h * 0.88], [x + h * 0.12, y - h * 0.84], '#F4F1E8', 0.95);
      return s;
    }
    if (sp === 'kip') {
      const c = '#3F6B4A', w = h * 0.11 * wf, pts = [[x, y - h], [x + w * 0.7, y - h * 0.74], [x + w, y - h * 0.46], [x + w * 0.82, y - h * 0.2], [x + w * 0.3, y - h * 0.07], [x - w * 0.3, y - h * 0.07], [x - w * 0.82, y - h * 0.2], [x - w, y - h * 0.46], [x - w * 0.7, y - h * 0.74]];
      let s = lpTrunk(x, y, y - h * 0.1, h * 0.05, h * 0.04, bark) + lpPoly(pts, [x - w * 0.25, y - h * 0.55], c, r, 0.22);
      if (se === 'win') s += lpTri([x, y - h], [x - w * 0.55, y - h * 0.8], [x + w * 0.3, y - h * 0.82], '#F4F1E8', 1);
      return s;
    }
    if (sp === 'palma') {
      const L = h * 0.18 * (0.5 + 0.5 * r()); let s = '', px = x, py = y;
      for (let i = 0; i < 6; i++) { const nx = x + L * Math.pow((i + 1) / 6, 2), ny = y - h * 0.74 * (i + 1) / 6; s += lpTrunk(px, py, ny, h * (0.07 - i * 0.005), h * (0.065 - i * 0.005), bark, nx - px); px = nx; py = ny; }
      const c = '#4E9A50';
      [-168, -140, -112, -80, -52, -20, 12].forEach((d, i) => {
        const an = d * Math.PI / 180, fl = h * (0.3 + 0.06 * Math.sin(i * 2.1)), ex = px + Math.cos(an) * fl, ey = py + Math.sin(an) * fl * 0.55 + fl * 0.22 * (Math.abs(Math.cos(an))), nx = -Math.sin(an) * h * 0.035, ny = Math.cos(an) * h * 0.035;
        const mx = (px + ex) / 2, my = (py + ey) / 2 - h * 0.05;
        s += lpTri([px, py], [mx + nx, my + ny], [ex, ey], c, 0.84) + lpTri([px, py], [mx - nx, my - ny], [ex, ey], c, 1.12);
      });
      s += `<circle cx="${f1(px - h * 0.02)}" cy="${f1(py + h * 0.02)}" r="${f1(h * 0.025)}" fill="#7A5A34"/><circle cx="${f1(px + h * 0.025)}" cy="${f1(py + h * 0.025)}" r="${f1(h * 0.022)}" fill="#6A4A2A"/>`;
      return s;
    }
    if (sp === 'oliva') {
      const c = '#93A982';
      let s = lpTrunk(x, y, y - h * 0.42, h * 0.1, h * 0.05, bark, -h * 0.08) + lpTrunk(x + h * 0.01, y - h * 0.2, y - h * 0.5, h * 0.05, h * 0.035, bark, h * 0.12);
      s += lpBlob(x - h * 0.16 * wf, y - h * 0.56, h * 0.22 * wf, h * 0.13, 8, c, r) + lpBlob(x + h * 0.16 * wf, y - h * 0.6, h * 0.22 * wf, h * 0.14, 8, c, r) + lpBlob(x, y - h * 0.72, h * 0.22 * wf, h * 0.13, 8, c, r);
      for (let i = 0; i < 5; i++) s += `<circle cx="${f1(x + (r() - 0.5) * h * 0.5 * wf)}" cy="${f1(y - h * (0.52 + r() * 0.24))}" r="${f1(Math.max(0.8, h * 0.014))}" fill="#4A4F3A"/>`;
      if (se === 'win') s += lpTri([x - h * 0.2, y - h * 0.8], [x + h * 0.14, y - h * 0.82], [x, y - h * 0.76], '#F4F1E8', 1);
      return s;
    }
    // зимой лиственные в инее и со снегом на макушке — породу всё равно видно
    const win = se === 'win', c = win ? lpC((CROWN[sp] || CROWN.ber).sum, 1.3) : (CROWN[sp] || CROWN.ber)[se] || '#7DB86A';
    const cap = (ty, w) => win ? lpTri([x - w * 0.95, ty + w * 0.5], [x - w * 0.1, ty], [x + w * 0.55, ty + w * 0.34], '#F4F1E8', 1) + lpTri([x - w * 0.1, ty], [x + w * 0.9, ty + w * 0.46], [x + w * 0.55, ty + w * 0.34], '#F4F1E8', 0.9) : '';
    if (sp === 'ber') {
      let s = lpTrunk(x, y, y - h * 0.92, h * 0.07, h * 0.035, bark);
      [0.22, 0.36, 0.5].forEach((k, i) => { s += `<rect x="${f1(x - h * 0.03 + (i % 2) * h * 0.02)}" y="${f1(y - h * k)}" width="${f1(h * 0.035)}" height="${f1(Math.max(0.8, h * 0.02))}" fill="#3D3A36"/>`; });
      return s + lpBlob(x, y - h * 0.68, h * 0.2 * wf, h * 0.3, 9, c, r) + cap(y - h * 0.95, h * 0.15 * wf);
    }
    if (sp === 'dub') return lpTrunk(x, y, y - h * 0.55, h * 0.13, h * 0.08, bark) + lpBlob(x - h * 0.16 * wf, y - h * 0.66, h * 0.25 * wf, h * 0.19, 8, c, r) + lpBlob(x + h * 0.16 * wf, y - h * 0.7, h * 0.24 * wf, h * 0.19, 8, c, r) + lpBlob(x, y - h * 0.84, h * 0.22 * wf, h * 0.16, 8, c, r) + cap(y - h * 0.98, h * 0.17 * wf);
    if (sp === 'kash') {
      let s = lpTrunk(x, y, y - h * 0.42, h * 0.11, h * 0.08, bark) + lpBlob(x, y - h * 0.64, h * 0.34 * wf, h * 0.27, 10, c, r) + lpBlob(x - h * 0.06, y - h * 0.84, h * 0.2 * wf, h * 0.14, 8, c, r);
      s += cap(y - h * 0.96, h * 0.16 * wf);
      if (se === 'spr' || se === 'sum') for (let i = 0; i < 7; i++) { const cx = x + (r() - 0.5) * h * 0.52 * wf, cy = y - h * (0.5 + r() * 0.38), k = h * 0.03; s += lpTri([cx, cy - k * 2.4], [cx - k * 0.8, cy + k * 0.6], [cx + k * 0.8, cy + k * 0.6], '#F7F2E6', 1); }
      return s;
    }
    if (sp === 'sakura') {
      let s = lpTrunk(x, y, y - h * 0.5, h * 0.09, h * 0.05, bark, h * 0.05) + lpTrunk(x + h * 0.04, y - h * 0.42, y - h * 0.62, h * 0.035, h * 0.02, bark, -h * 0.18);
      s += lpBlob(x - h * 0.18 * wf, y - h * 0.64, h * 0.2 * wf, h * 0.14, 8, c, r) + lpBlob(x + h * 0.14 * wf, y - h * 0.7, h * 0.24 * wf, h * 0.16, 8, c, r) + lpBlob(x - h * 0.02, y - h * 0.84, h * 0.2 * wf, h * 0.13, 8, c, r);
      s += cap(y - h * 0.95, h * 0.16 * wf);
      if (se === 'spr') for (let i = 0; i < 4; i++) { const px = x + (r() - 0.5) * h * 0.7, py = y - h * 0.02 * r(); s += lpTri([px, py], [px + h * 0.025, py - h * 0.012], [px + h * 0.012, py + h * 0.012], '#F4B6CC', 1); }
      return s;
    }
    if (sp === 'klen') return lpTrunk(x, y, y - h * 0.45, h * 0.09, h * 0.06, bark) + lpBlob(x, y - h * 0.68, h * 0.3 * wf, h * 0.28, 14, c, r, 0.2) + cap(y - h * 0.93, h * 0.2 * wf);
    if (sp === 'lipa') return lpTrunk(x, y, y - h * 0.4, h * 0.09, h * 0.06, bark) + lpBlob(x, y - h * 0.6, h * 0.27 * wf, h * 0.32, 10, c, r) + lpBlob(x, y - h * 0.86, h * 0.16 * wf, h * 0.13, 7, c, r) + cap(y - h * 0.97, h * 0.12 * wf);
    // яблоня: невысокая, круглая крона, яблоки летом и осенью, цвет весной
    let s = lpTrunk(x, y, y - h * 0.36, h * 0.08, h * 0.06, bark) + lpBlob(x, y - h * 0.62, h * 0.3 * wf, h * 0.26, 9, c, r);
    s += cap(y - h * 0.86, h * 0.2 * wf);
    if (!win) for (let i = 0; i < 6; i++) { const ax = x + (r() - 0.5) * h * 0.44 * wf, ay = y - h * (0.5 + r() * 0.26); s += `<circle cx="${f1(ax)}" cy="${f1(ay)}" r="${f1(Math.max(1, h * 0.028))}" fill="${se === 'spr' ? '#FFFFFF' : '#D9534F'}"/>`; }
    return s;
  }
  // big — лес в листе: все деревья, каждое нажимается
  function forestSVG(trees, big, fresh = new Set(), W0) {
    const se = SEASON(), W = Math.round(Math.max(240, Math.min(1100, W0 || (big ? 320 : 288)))), H = 200, gr = FGR[se], lit = se === 'win' && new Date().getMonth() === 11;
    const list = trees.slice(big ? -64 : -Math.max(8, Math.round(W / 18))), n = list.length, cap = big ? Math.round(W / 36) : Math.max(5, Math.round(W / 40));
    const rows = Math.max(1, Math.min(big ? 4 : 2, Math.ceil(n / cap)));
    let s = `<svg class="forest${big ? ' big' : ''}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${lpRidge(W, H - 56, 14, 34, se === 'win' ? '#B9C6D6' : '#9DB3C6', 5, 80)}${lpBand(0, W, H - 60, H, gr[0], 11, 56, 6)}`;
    const per = Math.ceil(n / rows);
    for (let r = 0; r < rows; r++) {
      // задний ряд — старые деревья, передний — новые
      const part = list.slice(r * per, (r + 1) * per), m = part.length, depth = rows === 1 ? 1 : 0.6 + 0.4 * r / (rows - 1);
      const by = rows === 1 ? H - 16 : H - 50 + (34 * r) / (rows - 1) + (r === rows - 1 ? 0 : -2);
      if (r === rows - 1) s += lpBand(0, W, H - 32, H, gr[1], 13, 48, 5);
      part.forEach((t, k) => {
        const rr = rng(hash(t.b.id + 'xy')), slot = W / Math.max(m, big ? 1 : 3);
        let x = m === 1 && !big ? W * 0.3 : (k + 0.5 + (rows - 1 - r) * 0.5 / rows) * (W / m) + (rr() - 0.5) * slot * 0.3;
        if (x > W - 8) x -= W / m / 2;
        if (!big && Math.abs(x - W / 2) < 8) x += 12;
        const y = by + (rr() - 0.5) * 4, h = (big ? 30 + 58 * t.hf : 32 + 50 * t.hf) * depth;
        const nw = fresh.has(t.b.id);
        s += `<g class="tr${nw ? ' grow' : ''}"${nw ? ` style="--d:${(0.4 + 0.18 * k).toFixed(2)}s"` : ''}${big ? ` data-act="tree" data-id="${esc(t.b.id)}"` : ''}>${big ? `<rect x="${f1(x - h * 0.3)}" y="${f1(y - h)}" width="${f1(h * 0.6)}" height="${f1(h)}" fill="transparent"/>` : ''}${treeSVG(t, x, y, h, se, lit && h > 44)}</g>`;
      });
    }
    if (se === 'win') { const r = rng(7); for (let i = 0; i < 26; i++) s += `<circle cx="${f1(r() * W)}" cy="${f1(r() * H * 0.9)}" r="${f1(0.6 + r() * 0.9)}" fill="#fff" opacity=".85"/>`; }
    return s + '</svg>';
  }
  // срез дерева: кольцо — сессия, толщина — минуты, трещина — перерыв больше недели
  function ringsSVG(t, size = 92) {
    let ss = t.ses.slice();
    while (ss.length > 60) { const nx = []; for (let i = 0; i < ss.length; i += 2) nx.push(ss[i + 1] ? { d: ss[i + 1].d, n: ss[i + 1].n, m: ss[i].m + ss[i + 1].m } : ss[i]); ss = nx; }
    const r = rng(hash(t.b.id + 'cut')), a1 = r() * 6.3, a2 = r() * 6.3, a3 = r() * 6.3, R = 44, P = 3;
    const sq = ss.map((x) => Math.sqrt(x.m)), tot = sq.reduce((s, x) => s + x, 0) || 1;
    const rad = []; let acc = P; sq.forEach((x) => { acc += Math.max(0.5, (R - P) * x / tot); rad.push(acc); });
    const k = (R - P) / (acc - P); for (let i = 0; i < rad.length; i++) rad[i] = P + (rad[i] - P) * k;
    const shape = (rr) => { let d = ''; for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2, q = rr * (1 + 0.06 * Math.sin(2 * a + a1) + 0.035 * Math.sin(3 * a + a2) + 0.02 * Math.sin(5 * a + a3)); d += (i ? 'L' : 'M') + f1(50 + q * Math.cos(a)) + ' ' + f1(50 + q * Math.sin(a)); } return d + 'Z'; };
    let s = `<svg class="rings" width="${size}" height="${size}" viewBox="0 0 100 100" aria-hidden="true"><path d="${shape(R + 4)}" fill="#8A5A33"/>`;
    for (let i = rad.length - 1; i >= 0; i--) s += `<path d="${shape(rad[i])}" fill="${i % 2 ? '#D9A468' : '#CC9358'}" stroke="#A9733F" stroke-width=".55"/>`;
    s += `<path d="${shape(P)}" fill="#A9733F"/>`;
    const gaps = [];
    for (let i = 1; i < ss.length; i++) if (ss[i].d && ss[i - 1].d) { const g = dayN(ss[i].d) - dayN(ss[i - 1].d); if (g > 7) gaps.push([g, i]); }
    for (const [, i] of gaps.sort((x, y) => y[0] - x[0]).slice(0, 3)) {
      { const a = r() * 6.3, r0 = rad[i - 1], c = Math.cos(a), si = Math.sin(a), mid = (r0 + R) / 2, ca = Math.cos(a + 0.12), sa = Math.sin(a + 0.12); s += `<path d="M${f1(50 + r0 * c)} ${f1(50 + r0 * si)}L${f1(50 + mid * ca)} ${f1(50 + mid * sa)}L${f1(50 + (R + 3) * c)} ${f1(50 + (R + 3) * si)}" stroke="#5E3720" stroke-width="1.1" fill="none" stroke-linecap="round"/>`; }
    }
    return s + '</svg>';
  }
  const SPN = { el: 'Ель', sosna: 'Сосна', kip: 'Кипарис', palma: 'Пальма', oliva: 'Олива', ber: 'Берёза', dub: 'Дуб', kash: 'Каштан', sakura: 'Сакура', klen: 'Клён', lipa: 'Липа', yab: 'Яблоня' };
  const SPW = { el: 'русская классика', sosna: 'русский XX век', kash: 'украинская', oliva: 'испанская', sakura: 'японская', klen: 'английская', lipa: 'немецкая', kip: 'французская', palma: 'приключения', yab: 'на один вечер', dub: 'от 400 стр.', ber: 'остальные' };
  function treeCard(t) {
    const real = Array.isArray(t.b.ses) && t.b.ses.length, n = t.ses.length;
    const bits = [t.b.finished ? 'Посажена ' + dayText(t.b.finished) : '', t.min ? fmtMin(t.min) : '', real ? n + ' ' + pl(n, 'сессия', 'сессии', 'сессий') : ''].filter(Boolean).join(' · ');
    return `${ringsSVG(t)}<div><span class="k">${SPN[t.sp] || ''}</span><b>«${esc(cvT(t.b.title))}»</b><small>${esc(bits)}</small>${t.days ? `<small>≈ ${num(Math.max(1, t.ppd))} стр. в день</small>` : ''}</div>`;
  }
  const FS = { id: null, xs: {} };
  // лес на отдельном экране: панорама листается вбок, деревья в три ряда по глубине, слева старые, справа новые
  function forestLand(trees) {
    const se = SEASON(), n = trees.length, vw = Math.max(320, app.clientWidth || 390), lit = se === 'win' && new Date().getMonth() === 11;
    const H = Math.round(Math.max(250, Math.min(460, (window.innerHeight || 800) * 0.44)));
    const rows = n > 14 ? 3 : n > 5 ? 2 : 1, dx = n <= 5 ? Math.min(120, (vw - 140) / Math.max(1, n - 1)) : rows === 2 ? 56 : 44, pad = 60;
    const W = Math.round(Math.max(vw, pad * 2 + Math.max(0, n - 1) * dx));
    const x0 = n <= 5 ? (W - Math.max(0, n - 1) * dx) / 2 : pad, gr = FGR[se];
    const by = (rr) => rows === 1 ? H * 0.86 : H * (0.66 + 0.24 * rr / (rows - 1));
    let s = `<svg class="forest land" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`;
    for (let rr = 0; rr < rows; rr++) s += lpBand(0, W, by(rr) - 12, H, lpC(rr === rows - 1 ? gr[1] : gr[0], 1.06 - 0.08 * rr / Math.max(1, rows - 1)), 41 + rr, 70, 7);
    const items = trees.map((t, k) => {
      const rr = rows - 1 - (k % rows), rnd = rng(hash(t.b.id + 'xy')), depth = rows === 1 ? 1 : 0.6 + 0.4 * rr / (rows - 1);
      return { t, k, rr, x: x0 + k * dx + (rnd() - 0.5) * dx * 0.3, y: by(rr) + (rnd() - 0.5) * 6, h: (H * 0.15 + H * 0.21 * t.hf) * depth };
    });
    FS.xs = {};
    // таблички с годом — у первого дерева каждого года
    let py = '';
    const signs = [];
    items.forEach((it) => { const y = String(it.t.b.finished || '').slice(0, 4); if (y && y !== py) { signs.push([it.x, y]); py = y; } });
    items.sort((p, q) => p.rr - q.rr || p.y - q.y).forEach((it) => {
      FS.xs[it.t.b.id] = it.x;
      s += `<g class="tr" data-act="tree" data-id="${esc(it.t.b.id)}"><ellipse cx="${f1(it.x)}" cy="${f1(it.y)}" rx="${f1(it.h * 0.26)}" ry="${f1(it.h * 0.05)}" fill="rgba(30,40,30,.16)"/><rect x="${f1(it.x - it.h * 0.2)}" y="${f1(it.y - it.h)}" width="${f1(it.h * 0.4)}" height="${f1(it.h)}" fill="transparent"/>${treeSVG(it.t, it.x, it.y, it.h, se, lit && it.h > 60)}</g>`;
    });
    if (signs.length > 1 || (signs.length && n > 5)) signs.forEach(([x, y]) => {
      const sx = Math.max(26, x - dx * 0.5), sy = H - 14;
      s += `<g class="ysign" aria-hidden="true">${lpTrunk(sx, sy, sy - 30, 4, 3.5, '#7A5634')}${lpTri([sx - 19, sy - 40], [sx + 19, sy - 40], [sx + 19, sy - 26], '#B07C4A', 1.08)}${lpTri([sx - 19, sy - 40], [sx + 19, sy - 26], [sx - 19, sy - 26], '#B07C4A', 0.92)}<text x="${f1(sx)}" y="${f1(sy - 29.5)}" text-anchor="middle">${y}</text></g>`;
    });
    if (se === 'win') { const r = rng(9); for (let i = 0; i < Math.round(W / 14); i++) s += `<circle cx="${f1(r() * W)}" cy="${f1(r() * H * 0.62)}" r="${f1(0.7 + r() * 1)}" fill="#fff" opacity=".85"/>`; }
    return { svg: s + '</svg>', W, H };
  }
  function rForest() {
    const trees = forestTrees(), n = trees.length, hr = new Date().getHours(), sky = hr >= 21 || hr < 6 ? 'night' : hr >= 18 ? 'eve' : 'day', se = SEASON();
    if (!FS.id || !trees.some((t) => t.b.id === FS.id)) FS.id = n ? trees[n - 1].b.id : null;
    const L = forestLand(trees), vw = Math.max(320, app.clientWidth || 390), SW = Math.round(vw + (L.W - vw) * 0.3 + 60);
    const far = sky === 'night' ? ['#2E3A5E', '#26314F'] : sky === 'eve' ? ['#8A7FA6', '#6F6E92'] : se === 'win' ? ['#B9C6D6', '#9FB0C4'] : ['#9DB7CF', '#86A6BC'];
    const mount = `<svg width="${SW}" height="${L.H}" viewBox="0 0 ${SW} ${L.H}" aria-hidden="true">${lpRidge(SW, L.H * 0.66, L.H * 0.12, L.H * 0.3, far[0], 21, 150)}${lpRidge(SW, L.H * 0.68, L.H * 0.06, L.H * 0.16, far[1], 23, 110)}</svg>`;
    const cur = trees.find((t) => t.b.id === FS.id);
    const have = new Set(trees.map((t) => t.sp)), lse = se === 'win' ? 'sum' : se;
    return `<div class="bhead"><button class="back" data-act="go-shelf">${I.back}Полка</button><h1>Лес${n ? ' · ' + n : ''}</h1><span class="bh-sp" aria-hidden="true"></span></div>
    <div class="scr fscr">
      <div class="fpan ${sky}" style="height:${L.H}px"><div class="fsky"><i class="sun"></i><i class="cl1"></i><i class="cl2"></i>${mount}</div><div class="fscroll" id="fscroll">${L.svg}</div></div>
      ${cur ? `<div class="tcard"><button class="round sm" data-act="tree-step" data-k="-1" aria-label="Предыдущее дерево">${I.prev}</button><div class="tci" id="tcard">${treeCard(cur)}</div><button class="round sm" data-act="tree-step" data-k="1" aria-label="Следующее дерево">${I.fwd}</button></div>` : '<p class="fempty">Дочитай книгу — вырастет дерево</p>'}
      <div class="flegend">${Object.keys(SPN).map((k) => `<span class="${have.has(k) ? 'on' : ''}"><svg viewBox="0 0 30 36" width="22" height="26" aria-hidden="true">${treeSVG({ sp: k, wf: 1 }, 15, 35, 33, lse, false)}</svg><b>${SPN[k]}</b><small>${SPW[k]}</small></span>`).join('')}</div>
    </div>`;
  }
  function forestAfter(scr) {
    const sc = $('#fscroll', scr), sky = $('.fsky svg', scr); if (!sc) return;
    const x = FS.xs[FS.id]; if (x != null) sc.scrollLeft = Math.max(0, x - sc.clientWidth / 2);
    const par = () => { if (sky) sky.style.transform = `translateX(${(-sc.scrollLeft * 0.3).toFixed(1)}px)`; };
    sc.addEventListener('scroll', par, { passive: true }); par();
    sc.addEventListener('wheel', (e) => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { sc.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
    markTree();
  }
  function markTree() { $$('.fland .tr, .land .tr').forEach((g) => g.classList.toggle('on', g.dataset.id === FS.id)); }
  function showTree(id) {
    const t = forestTrees().find((x) => x.b.id === id); if (!t) return;
    FS.id = id; const c = $('#tcard'); if (c) c.innerHTML = treeCard(t); markTree();
    const sc = $('#fscroll'), x = FS.xs[id];
    if (sc && x != null && (x < sc.scrollLeft + 40 || x > sc.scrollLeft + sc.clientWidth - 40)) sc.scrollTo({ left: Math.max(0, x - sc.clientWidth / 2), behavior: reduceMo() ? 'auto' : 'smooth' });
  }
  // деревья, которых ещё не видели, вырастают на глазах
  function forestFresh(trees) {
    const seen = ls.get('forest');
    if (!Array.isArray(seen)) return new Set(trees.map((t) => t.b.id));
    const s = new Set(seen); return new Set(trees.filter((t) => !s.has(t.b.id)).map((t) => t.b.id));
  }
  const FW = { asp: 0 };
  function winForest() {
    const trees = forestTrees(), fresh = forestFresh(trees);
    if (fresh.size) setTimeout(() => { if (V.name === 'shelf' && !readerOpen) ls.set('forest', trees.map((t) => t.b.id).slice(-400)); }, 2600);
    FW.fresh = fresh;
    return forestSVG(trees, false, fresh, FW.asp ? FW.asp * 200 : 0);
  }
  // окно на iPad широкое: перерисовать лес под его настоящую форму
  function fitForest(root) {
    const w = $('.win', root), s = w && $('.forest', w); if (!s || !w.clientHeight) return;
    const asp = w.clientWidth / w.clientHeight; if (Math.abs(asp * 200 - (FW.asp || 1.44) * 200) < 24 && FW.asp) return;
    FW.asp = asp; s.outerHTML = forestSVG(forestTrees(), false, FW.fresh || new Set(), asp * 200);
  }

  // ---------- ретро-3D: книги, полка и значки как модельки из игр конца 90-х ----------
  // картинка считается в низком разрешении и растягивается крупным пикселем; текстуры «плавают» (аффинные),
  // вершины дрожат по сетке экрана, цвет — 15 бит с растром. Интерфейс (подписи, меню, кнопки) остаётся чётким
  const R3 = (() => {
    let gl = null, cv = null, pg = null, vb = null, tried = false, white = null, A = {}, U = {};
    const VS = 'attribute vec3 p;attribute vec2 t;attribute vec3 n;attribute vec3 c;uniform mat4 VP;uniform vec2 S;uniform vec3 L;varying vec3 vt;varying vec3 vc;' +
      'void main(){vec4 q=VP*vec4(p,1.);q.xy=floor(q.xy/q.w*S+.5)/S*q.w;gl_Position=q;vt=vec3(t*q.w,q.w);float d=max(dot(normalize(n),L),0.);vc=c*(.46+.6*d);}';
    const FS = 'precision mediump float;uniform sampler2D T;varying vec3 vt;varying vec3 vc;' +
      'float b2(vec2 a){a=floor(a);return fract(a.x/2.+a.y*a.y*.75);}' +
      'void main(){vec4 x=texture2D(T,vt.xy/vt.z);if(x.a<.5)discard;vec3 k=x.rgb*vc;float d=b2(gl_FragCoord.xy*.5)*.25+b2(gl_FragCoord.xy)-.47;gl_FragColor=vec4(floor(k*31.+.5+d)/31.,1.);}';
    const cnv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; if (f) f(x, w, h); return c; };
    function upload(c, t, rep) {
      t = t || gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      const w = rep ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w);
      return t;
    }
    function init() {
      if (tried) return !!gl; tried = true;
      try {
        cv = document.createElement('canvas');
        gl = cv.getContext('webgl', { antialias: false, preserveDrawingBuffer: true, premultipliedAlpha: false, alpha: true });
        if (!gl) return false;
        const sh = (ty, src) => { const s = gl.createShader(ty); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
        pg = gl.createProgram(); gl.attachShader(pg, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pg, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pg);
        if (!gl.getProgramParameter(pg, gl.LINK_STATUS)) throw new Error('link');
        gl.useProgram(pg); vb = gl.createBuffer();
        for (const k of ['p', 't', 'n', 'c']) A[k] = gl.getAttribLocation(pg, k);
        for (const k of ['VP', 'S', 'L', 'T']) U[k] = gl.getUniformLocation(pg, k);
        white = upload(cnv(1, 1, (x) => { x.fillStyle = '#fff'; x.fillRect(0, 0, 1, 1); }));
      } catch (e) { console.warn('retro3d', e); gl = null; }
      return !!gl;
    }
    // текстуры: рисуются на маленьком canvas; картинки (svg) догружаются и перерисовывают текстуру
    const TX = new Map(), IM = new Map(), subs = new Set(); let curKey = null;
    function paint(key, e) { const x = e.c.getContext('2d'); x.clearRect(0, 0, e.c.width, e.c.height); curKey = key; try { e.draw(x, e.c.width, e.c.height); } catch (er) { console.warn(er); } curKey = null; e.t = upload(e.c, e.t, e.rep); }
    function tex(key, w, h, draw, rep) {
      if (!init()) return null;
      let e = TX.get(key);
      if (!e) {
        if (TX.size > 500) { const [k0, e0] = TX.entries().next().value; if (e0.t) gl.deleteTexture(e0.t); TX.delete(k0); }
        e = { c: cnv(Math.max(1, Math.round(w)), Math.max(1, Math.round(h))), draw, t: null, rep }; TX.set(key, e); paint(key, e);
      }
      return e.t;
    }
    function pic(svg, w, h) {
      const s = String(svg).trim().replace(/^<svg\b([^>]*)>/, (m0, at) => `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(w)}" height="${Math.round(h)}"${at.replace(/\s(width|height|xmlns)="[^"]*"/g, '')}>`);
      const src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
      let e = IM.get(src);
      if (!e) {
        if (IM.size > 400) IM.delete(IM.keys().next().value);
        e = { img: new Image(), ok: false, waits: new Set() }; IM.set(src, e);
        e.img.onload = () => { e.ok = true; for (const k of e.waits) { const t = TX.get(k); if (t) paint(k, t); } e.waits.clear(); subs.forEach((f) => f()); };
        e.img.src = src;
      }
      if (!e.ok && curKey) e.waits.add(curKey);
      return e.ok ? e.img : null;
    }
    const onTex = (f) => { subs.add(f); return () => subs.delete(f); };
    // матрицы 4×4 по столбцам, как ждёт WebGL
    const M = {
      id: () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
      mul(a, b) { const o = new Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s; } return o; },
      T: (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1],
      S: (x, y, z) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1],
      RX: (a) => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; },
      RY: (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; },
      RZ: (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; },
      P: (fov, asp, n, f) => { const t = 1 / Math.tan(fov / 2); return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]; },
      look(e, a, up = [0, 1, 0]) {
        const sub = (p, q) => [p[0] - q[0], p[1] - q[1], p[2] - q[2]], nr = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
        const cr = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], dt = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
        const f = nr(sub(a, e)), s = nr(cr(f, up)), u = cr(s, f);
        return [s[0], u[0], -f[0], 0, s[1], u[1], -f[1], 0, s[2], u[2], -f[2], 0, -dt(s, e), -dt(u, e), dt(f, e), 1];
      },
      ap: (m, v) => [m[0] * v[0] + m[4] * v[1] + m[8] * v[2] + m[12], m[1] * v[0] + m[5] * v[1] + m[9] * v[2] + m[13], m[2] * v[0] + m[6] * v[1] + m[10] * v[2] + m[14]],
      an: (m, v) => [m[0] * v[0] + m[4] * v[1] + m[8] * v[2], m[1] * v[0] + m[5] * v[1] + m[9] * v[2], m[2] * v[0] + m[6] * v[1] + m[10] * v[2]]
    };
    const rgb = (h) => { const s = String(h || '#888').replace('#', ''), n = parseInt(s.length === 3 ? s.replace(/./g, '$&$&') : s.slice(0, 6), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
    // квад: 4 точки (низ-лево, низ-право, верх-право, верх-лево), нормаль, текстура и цвет
    const quad = (out, m, pts, n, f) => { if (!f) return; const F = typeof f === 'string' ? { c: f } : f; out.push({ p: pts.map((q) => M.ap(m, q)), n: M.an(m, n), t: F.t || null, uv: F.uv || [0, 0, 1, 1], c: Array.isArray(F.c) ? F.c : rgb(F.c || '#ffffff') }); };
    function box(out, m, x0, y0, z0, x1, y1, z1, F) {
      quad(out, m, [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], F.f);
      quad(out, m, [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], [0, 0, -1], F.b);
      quad(out, m, [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], F.l);
      quad(out, m, [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [1, 0, 0], F.r);
      quad(out, m, [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [0, 1, 0], F.t);
      quad(out, m, [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], F.d);
    }
    function draw(target, w, h, quads, VP, light = [-0.35, 0.55, 0.76]) {
      if (!init()) return false;
      w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h));
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
      gl.uniformMatrix4fv(U.VP, false, new Float32Array(VP)); gl.uniform2f(U.S, w / 2, h / 2);
      const l = Math.hypot(...light); gl.uniform3f(U.L, light[0] / l, light[1] / l, light[2] / l); gl.uniform1i(U.T, 0);
      const groups = new Map();
      for (const q of quads) { const t = q.t || white; let g = groups.get(t); if (!g) groups.set(t, (g = [])); g.push(q); }
      gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.activeTexture(gl.TEXTURE0);
      const ST = 11 * 4, IX = [0, 1, 2, 0, 2, 3];
      for (const [t, qs] of groups) {
        const a = new Float32Array(qs.length * 66); let k = 0;
        for (const q of qs) {
          const [u0, v0, u1, v1] = q.uv, UV = [[u0, v1], [u1, v1], [u1, v0], [u0, v0]];
          for (const i of IX) { const P = q.p[i]; a[k++] = P[0]; a[k++] = P[1]; a[k++] = P[2]; a[k++] = UV[i][0]; a[k++] = UV[i][1]; a[k++] = q.n[0]; a[k++] = q.n[1]; a[k++] = q.n[2]; a[k++] = q.c[0]; a[k++] = q.c[1]; a[k++] = q.c[2]; }
        }
        gl.bufferData(gl.ARRAY_BUFFER, a, gl.STREAM_DRAW);
        [['p', 3, 0], ['t', 2, 12], ['n', 3, 20], ['c', 3, 32]].forEach(([n, s, o]) => { if (A[n] < 0) return; gl.enableVertexAttribArray(A[n]); gl.vertexAttribPointer(A[n], s, gl.FLOAT, false, ST, o); });
        gl.bindTexture(gl.TEXTURE_2D, t); gl.drawArrays(gl.TRIANGLES, 0, qs.length * 6);
      }
      if (target.width !== w || target.height !== h) { target.width = w; target.height = h; }
      const x = target.getContext('2d'); x.clearRect(0, 0, w, h); x.drawImage(cv, 0, 0);
      return true;
    }
    return { ok: init, tex, pic, onTex, M, rgb, box, quad, draw, cnv };
  })();
  const RETRO = () => !!P().retro && R3.ok();
  const shadeC = (c, k) => { const [r, g, b] = R3.rgb(c); return [r * k, g * k, b * k]; };
  // перенос строк для маленьких текстур
  function wrapTxt(x, s, maxW, maxL) {
    const out = []; let cur = '';
    for (const w of String(s || '').split(/\s+/).filter(Boolean)) { const t = cur ? cur + ' ' + w : w; if (x.measureText(t).width <= maxW || !cur) cur = t; else { out.push(cur); cur = w; } }
    if (cur) out.push(cur);
    if (out.length > maxL) { out.length = maxL; out[maxL - 1] = out[maxL - 1].replace(/\s*\S*$/, '') + '…'; }
    return out;
  }
  // пиксельный шрифт 5×7 для ретро: символ и семь строк, в каждой строке 5 бит (старший — левый столбец)
  const PFONT = 'AehhvhhhBuhhuhhuCehgggheDsihhhisEvgguggvFvggugggGehgnhhfHhhhvhhhIe44444eJ72222icKhikokihLggggggvMhrllhhhNhhpljhhOehhhhhePuhhugggQehhhlidRuhhukihSfgge11uTv444444UhhhhhheVhhhhha4WhhhlllaXhha4ahhYhhha444Zv1248gv0ehjlphe14c4444e2eh1248v3v2421he426aiv225vgu11he668guhhe7v1248888ehhehhe9ehhf12cАehhvhhhВuhhuhhuЕvgguggvКhikokihМhrllhhhНhhhvhhhОehhhhheРuhhugggСehgggheТv444444Хhha4ahhІe44444eБvgguhhuГvggggggДeaaaavhЖlle4ellЗeh161heИhhjlphhЙahjlphhЛ799999hПvhhhhhhУhhhf1heФ4ellle4Цiiiiiv1Чhhhf111ШllllllvЩlllllv1Ъo88e99eЫhhhpllpЬggguhhuЭeh171heЮilltlliЯfhhf59hЁavguggvЄehgugheЇa0e444eҐ1vggggg.0000044,0000448:0440440;0440448!4444404?eh12404-000e000—000v000«05aka50»0ka5ak0"aa00000\'4400000(2488842)8422248/01248g0&cik8lid*04lel40+044v440№iqmi0e0';
  const PF = (() => {
    const m = new Map();
    for (let i = 0; i + 7 < PFONT.length; i += 8) {
      const rows = []; let or = 0;
      for (let j = 1; j <= 7; j++) { const v = parseInt(PFONT[i + j], 32); rows.push(v); or |= v; }
      let l = 0, r = 4; while (l < 5 && !(or & (16 >> l))) l++; while (r >= 0 && !(or & (16 >> r))) r--;
      m.set(PFONT[i], { rows, l: l > r ? 0 : l, w: l > r ? 3 : r - l + 1 });
    }
    return m;
  })();
  const PF_ALT = { 'ʼ': "'", '’': "'", '‘': "'", '`': "'", '“': '"', '”': '"', '„': '"', '–': '-', '‑': '-', '−': '-', 'Ў': 'У', '×': 'X', '[': '(', ']': ')' };
  const pfG = (c) => {
    const u = c.toUpperCase(); if (PF.has(u)) return PF.get(u);
    if (PF_ALT[c] || PF_ALT[u]) return PF.get(PF_ALT[c] || PF_ALT[u]);
    const d = u.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return PF.get(d) || PF.get(d[0]) || PF.get('?');
  };
  const pfPrep = (s) => String(s || '').replace(/…/g, '...').replace(/\s+/g, ' ').trim();
  const pfW = (s) => { let w = 0; for (const c of pfPrep(s)) w += c === ' ' ? 3 : pfG(c).w + 1; return Math.max(0, w - 1); };
  function pfDraw(x, s, X, Y) {
    X = Math.round(X); Y = Math.round(Y);
    for (const c of pfPrep(s)) {
      if (c === ' ') { X += 3; continue; }
      const g = pfG(c);
      for (let r = 0; r < 7; r++) { const v = g.rows[r]; if (v) for (let k = 0; k < g.w; k++) if (v & (16 >> (g.l + k))) x.fillRect(X + k, Y + r, 1, 1); }
      X += g.w + 1;
    }
  }
  // перенос по словам; слово длиннее строки режется с дефисом; лишние строки — многоточие
  function pfWrap(s, maxW, maxL) {
    const out = []; let cur = '';
    const push = (w) => {
      while (pfW(w) > maxW && w.length > 2) { let n = w.length - 1; while (n > 1 && pfW(w.slice(0, n) + '-') > maxW) n--; out.push(w.slice(0, n) + '-'); w = w.slice(n); }
      return w;
    };
    for (const w of pfPrep(s).split(' ').filter(Boolean)) {
      const t = cur ? cur + ' ' + w : w;
      if (pfW(t) <= maxW) { cur = t; continue; }
      if (cur) out.push(cur);
      cur = push(w);
    }
    if (cur) out.push(cur);
    if (out.length > maxL) {
      out.length = maxL; let l = out[maxL - 1].replace(/-$/, '');
      while (l.length > 1 && pfW(l + '...') > maxW) l = l.slice(0, -1);
      out[maxL - 1] = l.replace(/[\s,.;:—-]+$/, '') + '...';
    }
    return out;
  }
  // автор для маленькой обложки: «Н. ГОГОЛЬ»; не влезает — фамилия, длинная фамилия — в две строки
  function pfAuthor(a, maxW) {
    const s = pfPrep(String(a || '').split(/[,;&]| и | i /)[0]); if (!s) return [];
    const t = s.split(' '), last = t[t.length - 1];
    const r = t.length > 1 ? t.slice(0, -1).map((n) => n[0] + '.').join(' ') + ' ' + last : s;
    if (pfW(r) <= maxW) return [r];
    if (pfW(last) <= maxW) return [last];
    return pfWrap(last, maxW, 2);
  }
  // текстуры книги: ширину обложки задаёт экран (каждый тексель не меньше пикселя ретро-картинки), корешок, обрез и задняя сторонка
  let TXW = 96;
  function texFront(b, F) {
    const il = illOf(b), cp = coverP(b), st = il ? covStage(COV[il], cp) : cp;
    const k = TXW / F.w, H = Math.round(F.h * k), key = ['f', b.id, b.color, b.title, b.author, b.art, b.ill, il, st, TXW, F.w, F.h].join('|');
    let art = null;
    return R3.tex(key, TXW, H, (x, w, h) => {
      x.fillStyle = b.color; x.fillRect(0, 0, w, h);
      let medB = 0;
      if (il) {
        const side = Math.round(h * 0.52), y0 = Math.round(h * 0.065), im = R3.pic(art || (art = covFrame(il, cp)), side, side);
        if (im) x.drawImage(im, Math.round((w - side) / 2), y0, side, side);
        medB = y0 + side;
      } else {
        const im = R3.pic(art || (art = artSVG(b)), w, h * 0.62); if (im) x.drawImage(im, 0, -21 * k, w, h * 0.62);
      }
      x.strokeStyle = 'rgba(30,34,48,.22)'; x.lineWidth = 1; x.strokeRect(Math.round(22 * k) + 0.5, Math.round(12 * k) + 0.5, w - Math.round(34 * k) - 1, h - Math.round(24 * k) - 1);
      x.fillStyle = 'rgba(30,34,48,.18)'; x.fillRect(0, 0, Math.max(1, Math.round(6 * k)), h);
      const lx = Math.round(27 * k), mw = w - lx - Math.round(16 * k), ab = h - Math.round(40 * k);
      x.fillStyle = '#1E2230';
      const au = pfAuthor(b.author, mw), at = ab - 7 - (au.length - 1) * 9;
      x.globalAlpha = 0.75; au.forEach((l, i) => pfDraw(x, l, lx, at + i * 9));
      x.globalAlpha = 0.45; x.fillRect(lx, at - 4, Math.max(6, Math.round(26 * k)), 1); x.globalAlpha = 1;
      const tb = at - 8, room = il ? Math.floor((tb - medB + 3) / 9) : 5;
      const lines = pfWrap(cvT(b.title), mw, Math.max(il ? 2 : 3, Math.min(5, room)));
      lines.forEach((l, i) => pfDraw(x, l, lx, tb - (lines.length - i) * 9 + 2));
    });
  }
  function texBack(b, F) {
    const k = TXW / F.w, H = Math.round(F.h * k), p = P(), ink = (INK[p.ink] || INK.clay)[0], sym = SYM[p.sym] || SYM.star;
    const key = ['b', b.id, b.color, b.rating, b.review, p.ink, p.sym, p.initials, TXW, F.w, F.h].join('|');
    return R3.tex(key, TXW, H, (x, w, h) => {
      x.fillStyle = b.color; x.fillRect(0, 0, w, h);
      const px0 = Math.round(10 * k), py0 = Math.round(14 * k), pw = w - Math.round(26 * k), ph = Math.round(h * 0.5);
      x.fillStyle = 'rgba(242,239,232,.55)'; x.fillRect(px0, py0, pw, ph);
      const lx = px0 + 4, mw = pw - 8;
      x.fillStyle = '#1E2230'; x.globalAlpha = 0.5; pfDraw(x, 'МОЯ ОЦЕНКА', lx, py0 + 4); x.globalAlpha = 1;
      for (let i = 0; i < 5; i++) { x.fillStyle = i < (b.rating || 0) ? '#1E2230' : 'rgba(30,34,48,.2)'; x.fillRect(lx + i * 6, py0 + 14, 4, 4); }
      x.fillStyle = '#1E2230';
      pfWrap(b.review || '', mw, Math.max(1, Math.floor((ph - 26) / 9))).forEach((l, i) => pfDraw(x, l, lx, py0 + 24 + i * 9));
      const cx = Math.round(16 * k) + 14, cy = h - Math.round(22 * k) - 14;
      x.strokeStyle = ink; x.lineWidth = 1; x.beginPath(); x.arc(cx, cy, 12, 0, Math.PI * 2); x.stroke();
      try { x.save(); x.translate(cx - 6, cy - 9); x.scale(0.5, 0.5); const pa = new Path2D(sym.d); if (sym.solid) { x.fillStyle = ink; x.fill(pa); } else { x.strokeStyle = ink; x.lineWidth = 2; x.stroke(pa); } x.restore(); } catch (e) {}
      if (p.initials) { x.fillStyle = ink; pfDraw(x, p.initials, cx - pfW(p.initials) / 2, cy + 15); }
    });
  }
  // корешок: w×h в пикселях модели, текст снизу вверх; на узком корешке — обычный шрифт
  function texSpine(b, w, h, sc = 0.5) {
    const W = Math.max(6, Math.round(w * sc)), Hh = Math.max(16, Math.round(h * sc)), key = ['s', b.id, b.color, b.title, b.mark, b.reads > 1, W, Hh].join('|');
    return R3.tex(key, W, Hh, (x, cw, ch) => {
      x.fillStyle = b.color; x.fillRect(0, 0, cw, ch);
      x.fillStyle = 'rgba(255,255,255,.22)'; x.fillRect(0, 0, 1, ch); x.fillStyle = 'rgba(30,34,48,.14)'; x.fillRect(cw - 1, 0, 1, ch);
      if (b.reads > 1) { x.fillStyle = '#E8C66A'; x.fillRect(0, Math.round(ch * 0.07), cw, 1); x.fillRect(0, Math.round(ch * 0.93), cw, 1); }
      x.fillStyle = 'rgba(30,34,48,.28)'; const r = Math.max(1, Math.round(cw * 0.18)); x.fillRect(Math.round(cw / 2 - r), Math.round(ch * 0.1), r * 2, r * 2);
      const mw = Math.round(ch * 0.74), full = pfPrep(cvT(b.title));
      x.save(); x.fillStyle = '#1E2230';
      if (cw >= 9 && pfW(full) <= mw) {
        x.translate(Math.round((cw - 7) / 2), ch - Math.round(ch * 0.06)); x.rotate(-Math.PI / 2); pfDraw(x, full, 0, 0);
      } else {
        x.translate(cw / 2, ch - Math.round(ch * 0.06)); x.rotate(-Math.PI / 2);
        let fs = Math.max(5, Math.min(Math.round(cw * 0.55), 8)); const fnt = () => { x.font = `700 ${fs}px Manrope, system-ui, sans-serif`; };
        fnt(); x.textBaseline = 'middle';
        const tw = x.measureText(full).width; if (tw > mw) { fs = Math.max(4, Math.floor(fs * mw / tw * 2) / 2); fnt(); }
        let t = full; while (t.length > 2 && x.measureText(t).width > mw) t = t.slice(0, -2).replace(/[\s.,;:…-]+$/, '') + '…';
        x.fillText(t, 0, 0.5);
      }
      x.restore();
    });
  }
  const texPages = () => R3.tex('pages', 8, 32, (x, w, h) => { x.fillStyle = '#F4EEDD'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(120,100,70,.16)'; for (let i = 1; i < h; i += 2) x.fillRect(0, i, w, 1); });
  const texWood = () => R3.tex('wood', 64, 16, (x, w, h) => {
    x.fillStyle = '#8C5A34'; x.fillRect(0, 0, w, h); const r = rng(11);
    for (let y = 0; y < h; y += 3) { x.fillStyle = 'rgba(60,30,12,.22)'; x.fillRect(0, y, w, 1); }
    for (let i = 0; i < 40; i++) { x.fillStyle = r() > 0.5 ? 'rgba(50,25,10,.3)' : 'rgba(200,140,80,.25)'; x.fillRect(Math.floor(r() * w), Math.floor(r() * h), 4 + Math.floor(r() * 14), 1); }
  }, true);
  const texWeave = (dark) => R3.tex('weave' + (dark ? 1 : 0), 32, 32, (x, w, h) => {
    x.fillStyle = dark ? '#DCCFB2' : '#EAE0CA'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < w; i += 2) { x.fillStyle = 'rgba(120,96,60,.10)'; x.fillRect(i, 0, 1, h); x.fillRect(0, i, w, 1); }
    const r = rng(dark ? 5 : 3); for (let i = 0; i < 30; i++) { x.fillStyle = 'rgba(120,96,60,.12)'; x.fillRect(Math.floor(r() * w), Math.floor(r() * h), 1, 1); }
  }, true);
  // книга целиком: обложка, корешок и блок страниц — три коробки
  function r3BookQuads(b, m) {
    const F = bookFmt(b), w = F.w, h = F.h, T = F.T, c = F.hard ? Math.max(2.5, T * 0.09) : 1.4, ov = F.hard ? 4 : 0.6;
    const col = b.color, edge = shadeC(col, 0.82), out = [], pg = texPages();
    const x0 = -w / 2, x1 = w / 2, y0 = -h / 2, y1 = h / 2, z0 = -T / 2, z1 = T / 2;
    R3.box(out, m, x0, y0, z1 - c, x1, y1, z1, { f: { t: texFront(b, F) }, r: { c: edge }, t: { c: edge }, d: { c: edge } });
    R3.box(out, m, x0, y0, z0, x1, y1, z0 + c, { b: { t: texBack(b, F) }, r: { c: edge }, t: { c: edge }, d: { c: edge } });
    R3.box(out, m, x0, y0, z0, x0 + c, y1, z1, { l: { t: texSpine(b, T, h, TXW / w * 2) }, t: { c: edge }, d: { c: edge } });
    R3.box(out, m, x0 + c, y0 + ov, z0 + c, x1 - ov, y1 - ov, z1 - c, { r: { t: pg }, t: { t: pg, c: [0.96, 0.96, 0.96] }, d: { t: pg, c: [0.8, 0.8, 0.8] } });
    return out;
  }
  // вертушка: поворот пальцем с инерцией, в покое модель слегка покачивается
  function r3Turn(wrap, build, o = {}) {
    const cvs = $('canvas', wrap); if (!cvs) return null;
    const S = { ry: o.ry0 != null ? o.ry0 : -0.45, rx: -0.12, vy: 0, vx: 0, drag: null, idle: 0, moved: 0, off: () => 0 };
    Object.assign(S, o);
    const px = o.px || 3;
    const frame = () => {
      const W = wrap.clientWidth, H = wrap.clientHeight; if (!W || !H) return;
      const w = Math.round(W / px), h = Math.round(H / px), sc = build(S, w, h);
      if (sc) R3.draw(cvs, w, h, sc.quads, sc.VP, sc.light);
    };
    wrap.addEventListener('pointerdown', (e) => { S.drag = { x: e.clientX, y: e.clientY, t: performance.now() }; S.moved = 0; S.vx = S.vy = 0; });
    wrap.addEventListener('pointermove', (e) => {
      if (!S.drag) return;
      const now = performance.now(), dt = Math.max(8, now - S.drag.t), dx = e.clientX - S.drag.x, dy = e.clientY - S.drag.y;
      S.moved += Math.abs(dx) + Math.abs(dy); if (S.moved < 6) return;
      try { wrap.setPointerCapture(e.pointerId); } catch (er) {}
      S.ry += dx * 0.011; S.rx = Math.max(-1, Math.min(1, S.rx + dy * 0.008));
      S.vy = 0.6 * (dx * 0.011 / dt * 16) + 0.4 * S.vy; S.vx = 0.6 * (dy * 0.008 / dt * 16) + 0.4 * S.vx;
      S.drag = { x: e.clientX, y: e.clientY, t: now };
    });
    const up = () => { if (!S.drag) return; if (S.moved >= 6) DR.noClick = Date.now() + 400; S.drag = null; S.idle = performance.now(); };
    wrap.addEventListener('pointerup', up); wrap.addEventListener('pointercancel', up);
    wrap.addEventListener('touchmove', (e) => { if (S.drag && S.moved >= 6) e.preventDefault(); }, { passive: false });
    const still = reduceMo(); let last = 0;
    const loop = (now) => {
      if (!document.body.contains(wrap)) return;
      if (!S.drag) {
        if (Math.abs(S.vx) + Math.abs(S.vy) > 0.002) { S.ry += S.vy; S.rx = Math.max(-1, Math.min(1, S.rx + S.vx)); S.vx *= 0.93; S.vy *= 0.93; S.idle = now; }
        else if (now - S.idle > 1200) {
          const off = S.off(), base = Math.round((S.ry - off) / (Math.PI * 2)) * Math.PI * 2 + off;
          const tY = base - 0.42 + (still ? 0 : Math.sin(now / 1700) * 0.2), tX = -0.12 + (still ? 0 : Math.sin(now / 2300) * 0.06);
          S.ry += (tY - S.ry) * 0.05; S.rx += (tX - S.rx) * 0.05;
        }
      }
      if (now - last > 30) { last = now; frame(); }
      requestAnimationFrame(loop);
    };
    frame(); requestAnimationFrame(loop);
    R3.onTex(() => { if (document.body.contains(wrap)) frame(); });
    return S;
  }
  const r3cam = (w, h, dist, fov = 0.5) => R3.M.mul(R3.M.P(fov, w / h, dist * 0.3, dist * 3), R3.M.look([0, 0, dist], [0, 0, 0]));
  function r3StartBook(b) {
    const wrap = $('#r3book'); if (!wrap || !b) return;
    const F = bookFmt(b), px = 2;
    r3Turn(wrap, (S, w, h) => {
      const m = R3.M.mul(R3.M.RX(S.rx), R3.M.RY(S.ry)), dist = Math.max(F.h, F.w) * 2.35;
      TXW = Math.max(84, Math.min(160, Math.round(h * F.w / (2 * Math.tan(0.25) * dist) * 0.85 / 4) * 4));
      return { quads: r3BookQuads(b, m), VP: r3cam(w, h, dist) };
    }, { off: () => (V.flipped ? Math.PI : 0), ry0: V.flipped ? Math.PI - 0.45 : -0.45, px });
  }
  // значок: эмаль спереди, металл слоями — получается толщина
  // svg значка строится один раз: в нём уникальный id клипа, и новая строка грузилась бы заново
  const texPin = (c, on) => { let svg = null; return R3.tex(['p', c.e, c.c, on].join('|'), 64, 64, (x, w, h) => { const im = R3.pic(svg || (svg = pinSVG(c.e, c.c, on, 64)), w, h); if (im) x.drawImage(im, 0, 0, w, h); }); };
  const texPinM = (e) => R3.tex('pm|' + e, 64, 64, (x, w, h) => { const im = R3.pic(`<svg viewBox="0 0 100 100"><g fill="#fff" stroke="#fff" stroke-width="9.5" stroke-linejoin="round">${(PIN[e] || PIN.star).s}</g></svg>`, w, h); if (im) x.drawImage(im, 0, 0, w, h); });
  function r3PinQuads(out, c, on, m, sz, layers, back) {
    const s = sz / 2, metal = on ? R3.rgb('#B48A3C') : R3.rgb('#4A5066'), d = sz * (back ? 0.0065 : 0.012);
    const face = (z, f, rev) => R3.quad(out, m, rev ? [[s, -s, z], [-s, -s, z], [-s, s, z], [s, s, z]] : [[-s, -s, z], [s, -s, z], [s, s, z], [-s, s, z]], [0, 0, rev ? -1 : 1], f);
    for (let k = layers; k >= 1; k--) face(-k * d, { t: texPinM(c.e), c: metal.map((v) => v * (0.75 + 0.25 * (k % 2))) });
    face(0.01, { t: texPin(c, on) });
    if (back) { face(-(layers + 1) * d, { t: texPinM(c.e), c: metal.map((v) => v * 1.15) }, true); R3.box(out, m, -sz * 0.03, -sz * 0.03, -(layers + 1) * d - sz * 0.14, sz * 0.03, sz * 0.03, -(layers + 1) * d, { f: '#C9A24E', b: '#C9A24E', l: '#A88238', r: '#A88238', t: '#D9B860', d: '#8E6A2A' }); R3.box(out, m, -sz * 0.09, -sz * 0.05, -(layers + 1) * d - sz * 0.16, sz * 0.09, sz * 0.05, -(layers + 1) * d - sz * 0.12, { f: '#C9A24E', b: '#C9A24E', l: '#A88238', r: '#A88238', t: '#D9B860', d: '#8E6A2A' }); }
  }
  function r3StartPin(c, on) {
    const wrap = $('#r3pin'); if (!wrap) return;
    r3Turn(wrap, (S, w, h) => {
      const out = [], m = R3.M.mul(R3.M.RX(S.rx), R3.M.RY(S.ry));
      r3PinQuads(out, c, on, m, 150, 9, true);
      return { quads: out, VP: r3cam(w, h, 420) };
    }, { ry0: -0.5, px: 3 });
  }
  // полка: корешки из приложения, доска из дерева, одна книга чуть накренилась, подставка в конце
  function r3Shelf(root) {
    $$('.shelf .row', root).forEach((row) => { try { r3Row(row); } catch (e) { console.warn('retro row', e); const bx = row.parentElement; if (bx) { bx.classList.remove('r3box'); $$('.r3c', bx).forEach((x) => x.remove()); } } });
  }
  function r3Row(row) {
    {
      const boxEl = row.parentElement, board = row.nextElementSibling; if (!boxEl || !board || !board.classList.contains('board')) return;
      boxEl.classList.add('r3box');
      const W = boxEl.clientWidth, RH = row.offsetHeight, BH = board.offsetHeight || 10, top = 18, bot = 14;
      const cvs = document.createElement('canvas'); cvs.className = 'r3c'; cvs.style.cssText = `top:${-top}px;height:${RH + BH + top + bot}px`; boxEl.appendChild(cvs);
      const items = [...row.children].map((el) => ({ el, x: el.offsetLeft, w: el.offsetWidth, h: el.offsetHeight, y: RH - el.offsetTop - el.offsetHeight }));
      const draw = () => {
        if (!document.body.contains(cvs)) return false;
        const out = [], I0 = R3.M.id(), CH = RH + BH + top + bot, pxs = 2, w = Math.round(W / pxs), h = Math.round(CH / pxs);
        let dmax = 30;
        items.forEach((it, i) => {
          const el = it.el;
          if (el.classList.contains('spine')) {
            const id = el.dataset.id, b = Store.book(id); if (!b) return;
            const D = Math.max(34, Math.min(90, it.h * 0.46)); dmax = Math.max(dmax, D);
            const lift = el.classList.contains('sel') ? 12 : 0, side = shadeC(b.color, 0.78), topc = R3.rgb('#EFE7D4');
            let m = I0;
            const nx = items[i + 1], lean = nx && nx.el.classList.contains('bookend') && nx.x - (it.x + it.w) < 8 && W - (it.x + it.w) > 60;
            if (lean) { const a = -0.15; m = R3.M.mul(R3.M.T(it.x + it.w, 0, 0), R3.M.mul(R3.M.RZ(a), R3.M.T(-(it.x + it.w), 0, 0))); it.leanX = it.x + it.w + 52 * Math.tan(0.15) + 1; }
            R3.box(out, m, it.x, lift, -D, it.x + it.w, it.h + lift, 0, { f: { t: texSpine(b, it.w, it.h) }, l: { c: side }, r: { c: side }, t: { c: topc }, d: { c: side } });
          } else if (el.classList.contains('bookend')) {
            const x = items[i - 1] && items[i - 1].leanX ? items[i - 1].leanX : it.x;
            R3.box(out, I0, x, 0, -46, x + it.w, it.h, -4, { f: '#C9B8F0', l: '#A898D0', r: '#B4A4DC', t: '#D8CCF6' });
          } else {
            const sv = $('svg', el); if (!sv) return;
            const k = 'sv|' + hash(sv.outerHTML) + '|' + it.w + 'x' + it.h;
            const t = R3.tex(k, it.w, it.h, (x, cw, ch) => { const im = R3.pic(sv.outerHTML, cw, ch); if (im) x.drawImage(im, 0, 0, cw, ch); });
            R3.quad(out, I0, [[it.x, it.y, -18], [it.x + it.w, it.y, -18], [it.x + it.w, it.y + it.h, -18], [it.x, it.y + it.h, -18]], [0, 0.3, 1], { t });
          }
        });
        const wt = texWood();
        R3.box(out, I0, -4, -BH, -dmax - 10, W + 4, 0, 10, { f: { t: wt, uv: [0, 0, (W + 8) / 64, 1] }, t: { t: wt, uv: [0, 0, (W + 8) / 64, 2.5], c: [1.12, 1.12, 1.12] }, l: { t: wt, c: [0.7, 0.7, 0.7] }, r: { t: wt, c: [0.7, 0.7, 0.7] } });
        const fov = Math.min(0.22, 0.22 * 380 / W), dist = (CH / 2) / Math.tan(fov / 2), cy = (RH - BH - bot + top) / 2;
        const eye = [W / 2 + dist * 0.05, cy + dist * 0.07, dist], at = [W / 2, cy - 2, -dmax * 0.2];
        const VP = R3.M.mul(R3.M.P(fov, W / CH, dist * 0.4, dist * 2.5), R3.M.look(eye, at));
        R3.draw(cvs, w, h, out, VP);
        return true;
      };
      draw();
      const un = R3.onTex(() => { if (!draw()) un(); });
    }
  }
  // шоппер: доска со значками становится 3D, наклоняется пальцем; подписи и кнопки — обычные
  function r3Tote(root) {
    const tote = $('.tote', root), bag = tote && $('#tbag', tote); if (!tote || !bag) return;
    tote.classList.add('r3');
    const cvs = document.createElement('canvas'); cvs.className = 'r3t'; tote.appendChild(cvs);
    const m0 = workMap(), pins = pinsOf(), list = allCols().filter((c) => pins[c.k] && badgeOn(c.k, colStat(c, m0)));
    const S = { ry: (ui.tside ? Math.PI : 0), rx: 0, tilt: 0, tiltX: 0, drag: null };
    const draw = () => {
      if (!document.body.contains(cvs)) return false;
      const W = bag.clientWidth, H = bag.clientHeight, top = bag.offsetTop, CW = tote.clientWidth, CH = top + H + 30, px = 2.5;
      cvs.style.height = CH + 'px';
      const out = [], cx = W / 2, cyy = H / 2;
      const m = R3.M.mul(R3.M.T(0, 0, 0), R3.M.mul(R3.M.RX(S.rx + S.tiltX), R3.M.RY(S.ry + S.tilt)));
      const tb = (x0, y0, z0, x1, y1, z1, F) => R3.box(out, m, x0 - cx, y0 - cyy, z0, x1 - cx, y1 - cyy, z1, F);
      tb(0, 0, -8, W, H, 0, { f: { t: texWeave(0), uv: [0, 0, W / 64, H / 64] }, b: { t: texWeave(1), uv: [0, 0, W / 64, H / 64] }, l: '#CFC1A2', r: '#CFC1A2', t: '#E4D8BE', d: '#BFB090' });
      // ручки: дуги из коротких брусков
      [[W * 0.16, W * 0.42], [W * 0.58, W * 0.84]].forEach(([a, z]) => {
        const r = (z - a) / 2, mx = a + r, n = 9;
        for (let i = 0; i < n; i++) {
          const t0 = Math.PI * i / n, t1 = Math.PI * (i + 1) / n, xa = mx - r * Math.cos(t0), xb = mx - r * Math.cos(t1), ya = H + r * Math.sin(t0) * 0.8, yb = H + r * Math.sin(t1) * 0.8;
          tb(Math.min(xa, xb) - 4, Math.min(ya, yb) - 4, -6, Math.max(xa, xb) + 4, Math.max(ya, yb) + 4, -2, { f: '#D9CCB0', b: '#C9BB9C', t: '#E6DAC0', l: '#CDBF9F', r: '#CDBF9F', d: '#BFB090' });
        }
      });
      list.forEach((c) => {
        const p = pins[c.k], el = $(`.tpin[data-k="${CSS.escape(c.k)}"]`, bag), sz = el ? el.offsetWidth : 54, back = (p.s || 0) === 1;
        const x = back ? W - p.x * W : p.x * W, y = H - p.y * H;
        const pm = R3.M.mul(m, R3.M.mul(R3.M.T(x - cx, y - cyy, back ? -8 - 4 : 4), R3.M.mul(back ? R3.M.RY(Math.PI) : R3.M.id(), R3.M.RZ(-(p.r || 0) * Math.PI / 180))));
        r3PinQuads(out, c, true, pm, sz, 3, false);
      });
      const fov = 0.42, dist = (CH / 2) / Math.tan(fov / 2), cY = top + H / 2 - CH / 2, VP = R3.M.mul(R3.M.P(fov, CW / CH, dist * 0.4, dist * 2.5), R3.M.look([0, cY + dist * 0.05, dist], [0, cY, 0]));
      R3.draw(cvs, Math.round(CW / px), Math.round(CH / px), out, VP);
      return true;
    };
    // наклон пальцем: горизонтальное движение поворачивает доску, вертикальное — листает страницу
    tote.addEventListener('pointerdown', (e) => { if (e.target.closest('button:not(.tpin)')) return; S.drag = { x: e.clientX, y: e.clientY }; });
    tote.addEventListener('pointermove', (e) => { if (!S.drag || PD.on) return; S.tilt = Math.max(-0.6, Math.min(0.6, (e.clientX - S.drag.x) * 0.006)); S.tiltX = Math.max(-0.3, Math.min(0.3, (e.clientY - S.drag.y) * 0.003)); if (Math.abs(e.clientX - S.drag.x) > 6) DR.noClick = Date.now() + 300; });
    const up = () => { S.drag = null; };
    tote.addEventListener('pointerup', up); tote.addEventListener('pointercancel', up);
    const still = reduceMo();
    const loop = (now) => {
      if (!draw()) return;
      const tgt = ui.tside ? Math.PI : 0; S.ry += (tgt - S.ry) * 0.12;
      if (!S.drag) { S.tilt *= 0.9; S.tiltX *= 0.9; if (!still) { S.rx = Math.sin(now / 2600) * 0.05; S.tilt += Math.sin(now / 1900) * 0.002; } }
      setTimeout(() => requestAnimationFrame(loop), 30);
    };
    requestAnimationFrame(loop);
  }
  // тумбочка: деревянная текстура крупным пикселем
  let woodURL = null;
  function retroBody() {
    const on = RETRO(); document.documentElement.classList.toggle('retro', on);
    if (on && !woodURL) {
      const c = R3.cnv(32, 16, (x, w, h) => { x.fillStyle = '#7A4A2A'; x.fillRect(0, 0, w, h); const r = rng(4); for (let i = 0; i < 34; i++) { x.fillStyle = r() > 0.5 ? 'rgba(40,20,8,.3)' : 'rgba(180,120,70,.25)'; x.fillRect(Math.floor(r() * w), Math.floor(r() * h), 2 + Math.floor(r() * 8), 1); } });
      woodURL = c.toDataURL(); document.documentElement.style.setProperty('--r3wood', `url(${woodURL})`);
    }
  }
  function retroAfter(scr) {
    retroBody(); if (!RETRO()) return;
    try {
      if (V.name === 'book') r3StartBook(Store.book(V.id));
      if (V.name === 'shelf' || V.name === 'col') r3Shelf(scr);
      if (V.name === 'cols') r3Tote(scr);
    } catch (e) { console.warn('retro', e); }
  }

  // ---------- подоконник ----------
  const CACTUS = (() => {
    const C1 = '#7FBF9A', C2 = '#94D1AE', dome = (cx, y, rr, col) => lpPoly([[cx - rr, y], [cx - rr * 0.72, y - rr * 0.78], [cx, y - rr * 1.08], [cx + rr * 0.72, y - rr * 0.78], [cx + rr, y]], [cx - rr * 0.28, y - rr * 0.45], col, () => 0.5, 0.3);
    const star = Array.from({ length: 10 }, (_, i) => { const t = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? 1.1 : 2.6; return [18.5 + Math.cos(t) * rr, 5.6 + Math.sin(t) * rr]; });
    return `<svg class="cactus" aria-hidden="true" width="26" height="36" viewBox="0 0 34 46">${lpQuad([10.5, 19], [15.5, 19], [15.5, 22.6], [10.5, 22.6], C2, 0.92)}${lpCyl(10.5, 14, 22.6, 2.5, 2.5, C2, 4)}${dome(10.5, 14, 2.5, C2)}${lpQuad([21.5, 18], [27.5, 18], [27.5, 21.4], [21.5, 21.4], C2, 0.84)}${lpCyl(27.5, 13, 21.4, 2.5, 2.5, C2, 4)}${dome(27.5, 13, 2.5, C2)}${lpCyl(18.5, 9, 31, 3.6, 3.6, C1, 5)}${dome(18.5, 9, 3.6, C1)}<path d="M16.4 14l-1-.6M20.6 18l1-.6M16.4 24l-1-.6M20.6 27l1-.6M9 17l-.9-.5M28.9 16l.9-.5" stroke="#E6F4EA" stroke-width=".7"/>${lpPoly(star, [18.2, 5.2], '#F2B8D2', () => 0.5, 0.3)}${lpCyl(18.5, 32, 46, 10.5, 8.4, '#E59A7E', 6)}${lpCyl(18.5, 28.5, 33, 12, 12, '#F0B095', 6)}</svg>`;
  })();
  function sillHTML(list) {
    const hr = new Date().getHours(), sky = hr >= 21 || hr < 6 ? 'night' : hr >= 18 ? 'eve' : 'day';
    const sc = spSc(), room = Math.min(app.clientWidth || 390, 1100) - 48 - 28 - 14 - (sc > 1 ? 210 : 124);
    let free = room - 24 - 30, i = 0; const stacks = [];
    while (i < list.length) {
      const s = list.slice(i, i + 6), w = Math.max(...s.map(lyLen)) + 12;
      if (w > free && stacks.length) break;
      stacks.push(s); free -= w; i += s.length;
    }
    const rest = list.length - i;
    return `<section class="sill dz" data-zone="sill" aria-label="Подоконник"><div class="lab2">Подоконник</div>
      <div class="win ${sky}" data-act="forest" role="button" aria-label="Лес за окном"><i class="sun"></i><i class="cl1"></i><i class="cl2"></i>${winForest()}<i class="pane"></i></div>
      <div class="ledge"><div class="stacks">${stacks.map((s) => `<div class="stk">${s.map((b) => lyingHTML(b, 'lb')).join('')}</div>`).join('')}${rest ? `<button class="more2" data-act="sill-list">+${rest}</button>` : ''}${CACTUS}</div><div class="sb"></div></div>
      <div class="radi" aria-hidden="true"></div>${miniToteHTML()}</section>`;
  }
  // шоппер у батареи: на нём те же значки, по нажатию — приближаемся к большой сумке
  function miniToteHTML() {
    const m = workMap(), pins = pinsOf(), on = allCols().filter((c) => pins[c.k] && !(pins[c.k].s || 0) && badgeOn(c.k, colStat(c, m))).slice(0, 9);
    const body = [[3.5, 19], [20, 19], [36.5, 19], [37.5, 33], [38.5, 47], [20, 47], [1.5, 47], [2.5, 33]];
    let s = lpStrap(9.5, 21, 3.5, 21, 24, 3.2, '#D9CCB0', 5) + lpPoly(body, [15, 27], '#ECE2CC', rng(7), 0.12) + lpQuad([3.5, 19], [36.5, 19], [36.7, 22], [3.3, 22], '#F3EBD9', 1) + lpTri([1.5, 47], [2.2, 40], [7, 47], '#D6C8AA', 1) + lpTri([38.5, 47], [37.8, 40], [33, 47], '#CFC1A2', 1) + lpQuad([9, 21], [12.6, 21], [12.6, 25], [9, 25], '#E2D6BB', 1) + lpQuad([27.4, 21], [31, 21], [31, 25], [27.4, 25], '#DCCFB2', 1);
    on.forEach((c, i) => { const q = pins[c.k], col = /^#[0-9a-f]{6}$/i.test(c.c || '') ? c.c : '#C9B8F0', x = 7 + q.x * 26, y = 26 + q.y * 17.5; s += lpBlob(x, y, 2.9, 2.9, 6, '#E8C66A', rng(i + 3), 0, 0.3) + lpBlob(x, y, 1.9, 1.9, 6, col, rng(i + 9), 0, 0.3); });
    return `<button class="mtote" data-act="tote-go" aria-label="Сумка со значками"><svg aria-hidden="true" viewBox="0 0 40 48">${s}</svg></button>`;
  }

  // ---------- переложить книгу: тумбочка ⇄ подоконник ----------
  function moveBook(id, to) {
    const b = Store.book(id); if (!b) return;
    if (to === 'sill') {
      if (isShelf(b)) { b.re = false; b.status = 'shelf'; Store.saveBook(b); toast('Перечитывание на паузе — книга на полке'); return; }
      if (b.status === 'sill') return;
      b.status = 'sill';
    } else {
      if (b.status !== 'sill') return;
      b.status = 'night'; b.opened = Date.now();
    }
    Store.saveBook(b); ls.set('dragged', 1);
    toast(to === 'sill' ? 'Книга легла на подоконник' : 'Книга на тумбочке');
    requestAnimationFrame(() => { const el = $(`[data-zone="${to}"] [data-id="${CSS.escape(id)}"]`); if (el) el.classList.add('landed'); });
  }
  // долгое нажатие на книгу — и её можно перенести пальцем
  const DR = { t: 0, s: null, on: false, noClick: 0 };
  const zoneAt = (x, y) => { const el = document.elementFromPoint(x, y); return el && el.closest('[data-zone]'); };
  function dragBegin(el, x, y) {
    const r = el.getBoundingClientRect(), g = el.cloneNode(true);
    g.className += ' dghost'; g.removeAttribute('data-act');
    g.style.left = r.left + 'px'; g.style.top = r.top + 'px'; g.style.width = r.width + 'px'; g.style.height = r.height + 'px'; g.style.transform = 'scale(1.06) rotate(-3deg)';
    document.body.appendChild(g);
    Object.assign(DR, { on: true, g, el, x0: x, y0: y, from: (el.closest('[data-zone]') || {}).dataset?.zone });
    el.classList.add('dsrc'); app.classList.add('dragging');
    $$('[data-zone]').forEach((z) => z.classList.toggle('dz-on', z.dataset.zone !== DR.from));
    if (navigator.vibrate) try { navigator.vibrate(10); } catch (e) {}
  }
  function dragTo(x, y) {
    if (!DR.on) return;
    DR.g.style.transform = `translate(${x - DR.x0}px,${y - DR.y0}px) scale(1.06) rotate(-3deg)`;
    const z = zoneAt(x, y);
    $$('[data-zone]').forEach((q) => q.classList.toggle('dz-hot', q === z && q.dataset.zone !== DR.from));
  }
  function dragDone(x, y) {
    if (!DR.on) return;
    DR.g.style.display = 'none';
    const z = zoneAt(x, y), id = DR.el.dataset.id, from = DR.from;
    DR.g.remove(); DR.el.classList.remove('dsrc'); app.classList.remove('dragging');
    $$('[data-zone]').forEach((q) => q.classList.remove('dz-on', 'dz-hot'));
    DR.on = false; DR.noClick = Date.now() + 450;
    if (z && z.dataset.zone !== from) moveBook(id, z.dataset.zone);
  }
  function bindDrag(root) {
    const DRAG = '.nb,.lb';
    root.addEventListener('touchstart', (e) => {
      const el = e.target.closest(DRAG); if (!el || e.touches.length > 1) return;
      const t0 = e.touches[0]; DR.s = { x: t0.clientX, y: t0.clientY, el };
      clearTimeout(DR.t); DR.t = setTimeout(() => { if (DR.s && DR.s.el === el) dragBegin(el, DR.s.x, DR.s.y); }, 320);
    }, { passive: true });
    root.addEventListener('touchmove', (e) => {
      const t0 = e.touches[0];
      if (DR.on) { e.preventDefault(); dragTo(t0.clientX, t0.clientY); return; }
      if (DR.s && Math.hypot(t0.clientX - DR.s.x, t0.clientY - DR.s.y) > 8) { clearTimeout(DR.t); DR.s = null; }
    }, { passive: false });
    const end = (e) => { clearTimeout(DR.t); DR.s = null; if (!DR.on) return; e.preventDefault(); const t0 = e.changedTouches && e.changedTouches[0]; dragDone(t0 && e.type !== 'touchcancel' ? t0.clientX : -1, t0 ? t0.clientY : -1); };
    root.addEventListener('touchend', end); root.addEventListener('touchcancel', end);
    // мышь: потянул — понёс
    root.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse' || e.button !== 0) return; const el = e.target.closest(DRAG); if (el) DR.m = { x: e.clientX, y: e.clientY, el }; });
    window.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      if (DR.on) { dragTo(e.clientX, e.clientY); return; }
      if (DR.m && (e.buttons & 1) && Math.hypot(e.clientX - DR.m.x, e.clientY - DR.m.y) > 6) { dragBegin(DR.m.el, DR.m.x, DR.m.y); DR.m = null; dragTo(e.clientX, e.clientY); }
    });
    window.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') return; DR.m = null; if (DR.on) dragDone(e.clientX, e.clientY); });
  }

  // ---------- предметы между месяцами ----------
  const MON1 = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
  // стекло: полосы разной прозрачности, по краю — блик
  const jar = () => '<path d="M8 44H22L21 58H9Z" fill="rgba(210,230,240,.2)"/><path d="M8 44H11.8L11.7 58H9Z" fill="rgba(255,255,255,.26)"/><path d="M18.8 44H22L21 58H19Z" fill="rgba(16,22,40,.16)"/><path d="M8.6 51H21.4L21.25 53H8.75Z" fill="rgba(170,205,230,.22)"/><path d="M7.4 43.1H22.6V44.7H7.4Z" fill="rgba(255,255,255,.42)"/>';
  const MOBJ = (() => {
    const G = '#6AAE88', G2 = '#7FBF9A', BR = '#8A6A4A', L = (pts, w = 1.2, c = G) => lpLine(pts, c, w);
    const dot = (x, y, r, c, sd, n = 5) => lpBlob(x, y, r, r, n, c, rng(sd), 0, 0.22);
    const tulip = (x, y, c) => { const B = [x, y + 4.5], A = [x - 4, y - 3], C = [x + 4, y - 3], LM = [x - 1.5, y - 0.6], RM = [x + 1.5, y - 0.6], M = [x, y - 4.2], LO = [x - 3.4, y + 1.6], RO = [x + 3.4, y + 1.6];
      return lpTri(A, LO, B, c, 1.1) + lpTri(A, B, LM, c, 1.18) + lpTri(LM, B, RM, c, 1) + lpTri(LM, RM, M, c, 1.08) + lpTri(RM, B, C, c, 0.84) + lpTri(C, B, RO, c, 0.76); };
    const daisy = (x, y, s) => { let o = ''; for (let i = 0; i < 8; i++) { const t = i / 8 * Math.PI * 2 + 0.2, c = Math.cos(t), n = Math.sin(t); o += lpLeaf([x + c * 1.2 * s, y + n * 1.2 * s], [x + c * 5.4 * s, y + n * 5.4 * s], 1.3 * s, '#F2EFE8', 0); } return o + dot(x, y, 1.9 * s, '#F3C640', x * 7 + y, 6); };
    const cornfl = (x, y) => { let o = ''; for (let i = 0; i < 7; i++) { const t = i / 7 * Math.PI * 2 - Math.PI / 2, c = Math.cos(t), n = Math.sin(t); o += lpTri([x + c * 0.8, y + n * 0.8], [x + c * 4.8 - n * 1.7, y + n * 4.8 + c * 1.7], [x + c * 4.8 + n * 1.7, y + n * 4.8 - c * 1.7], i % 2 ? '#6F8FD8' : '#7E9CE0', 1 + (c * LPL[0] + n * LPL[1]) * 0.22); } return o + dot(x, y, 1.4, '#3B5BA5', x + y * 3); };
    const lilac = (cx, ty, by, hw) => {
      const r = rng(5), rows = 6, C = ['#C9B8F0', '#B39DE6', '#D6C8F5', '#A88FDC'], Pt = [];
      for (let j = 0; j <= rows; j++) { const f = j / rows, w = hw * (f < 0.7 ? f / 0.7 : 1 - (f - 0.7) / 0.3 * 0.5), y = ty + (by - ty) * f, row = []; for (let i = 0; i <= j; i++) { const x = j ? cx - w + 2 * w * i / j : cx, inn = j && j < rows && i && i < j; row.push([x + (inn ? (r() - 0.5) * 1.1 : 0), y + (inn ? (r() - 0.5) * 0.9 : 0) + (j === rows ? (1 - ((x - cx) / (w || 1)) ** 2) * 1.6 : 0)]); } Pt.push(row); }
      let o = ''; const tk = (q) => 1 + (cx - (q[0][0] + q[1][0] + q[2][0]) / 3) / hw * 0.13 + (r() - 0.5) * 0.1;
      for (let j = 0; j < rows; j++) { for (let i = 0; i <= j; i++) { const q = [Pt[j][i], Pt[j + 1][i], Pt[j + 1][i + 1]]; o += lpTri(q[0], q[1], q[2], C[(i + j) % 4], tk(q)); } for (let i = 0; i < j; i++) { const q = [Pt[j][i], Pt[j + 1][i + 1], Pt[j][i + 1]]; o += lpTri(q[0], q[1], q[2], C[(i + j + 2) % 4], tk(q)); } }
      return o;
    };
    const fir = () => {
      let o = lpQuad([13.6, 45], [16.4, 45], [16.4, 50], [13.6, 50], BR, 0.9);
      [[26, 46, 11], [18, 35.5, 8.6], [10.5, 25.5, 6.2]].forEach(([ya, yb, hw]) => { o += lpTri([15, ya], [15 - hw, yb], [15 - hw * 0.3, yb + 0.7], G, 1.14) + lpTri([15, ya], [15 - hw * 0.3, yb + 0.7], [15 + hw * 0.35, yb + 0.7], G, 0.98) + lpTri([15, ya], [15 + hw * 0.35, yb + 0.7], [15 + hw, yb], G, 0.8); });
      const star = Array.from({ length: 10 }, (_, i) => { const t = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? 1.3 : 3; return [15 + Math.cos(t) * rr, 9.6 + Math.sin(t) * rr]; });
      return o + lpPoly(star, [14.6, 9.2], '#F3D58C', () => 0.5, 0.3) + lpDia(12, 30, 1.4, '#D9534F') + lpDia(18, 38.5, 1.4, '#F3D58C') + lpDia(11, 42, 1.4, '#A9CBEA') + lpDia(17.4, 21.5, 1.2, '#F2B8D2') + lpDia(19.6, 31, 1.2, '#A9CBEA') + lpCyl(15, 50, 58, 6, 5, '#D9534F', 6) + lpCyl(15, 49, 51.2, 6.6, 6.6, '#E8736C', 6);
    };
    return [
      // январь — снеговик
      L([[8.4, 34], [4, 30.5], [2.6, 27.6]], 1, BR) + L([[21.6, 34], [26, 31], [27.6, 28]], 1, BR) + lpBlob(15, 48.6, 9.2, 9.2, 9, '#F2EFE8', rng(1), 0, 0.26) + lpBlob(15, 35, 7, 6.8, 8, '#F2EFE8', rng(2), 0, 0.26) + lpBlob(15, 24, 5.2, 5, 7, '#F2EFE8', rng(3), 0, 0.26)
        + lpQuad([9.6, 28.4], [20.4, 28.4], [20.1, 31], [9.9, 31], '#D9534F', 1.02) + lpQuad([16.6, 30.4], [19.4, 30.4], [20.4, 36.4], [17.8, 36.4], '#D9534F', 0.84)
        + lpQuad([9.4, 18.6], [20.6, 18.6], [20.6, 20.2], [9.4, 20.2], '#3D4152', 1.12) + lpQuad([11.6, 11.6], [15, 11.6], [15, 18.6], [11.6, 18.6], '#3D4152', 1.2) + lpQuad([15, 11.6], [18.4, 11.6], [18.4, 18.6], [15, 18.6], '#3D4152', 0.86) + lpQuad([11.6, 16.2], [18.4, 16.2], [18.4, 17.6], [11.6, 17.6], '#D9534F', 1)
        + lpTri([15, 23], [20.6, 24.2], [15, 24.3], '#E59A7E', 1.08) + lpTri([15, 24.3], [20.6, 24.2], [15, 25.4], '#E59A7E', 0.8) + lpDia(13.1, 21.6, 0.8, '#1E2230') + lpDia(16.9, 21.6, 0.8, '#1E2230') + lpDia(15, 34, 0.9, '#1E2230') + lpDia(15, 38, 0.9, '#1E2230'),
      // февраль — кружка чая
      L([[11, 33.5], [10, 31], [11.6, 28.6], [10.6, 26]], 1.3, '#C9CDD8') + L([[17, 33.5], [16, 31], [17.6, 28.6], [16.6, 26]], 1.3, '#C9CDD8') + lpQuad([2, 57], [28, 57], [26.4, 59.4], [3.6, 59.4], '#C9C2B4', 1) + lpQuad([2, 56.2], [28, 56.2], [28, 57.2], [2, 57.2], '#E3DDD0', 1)
        + lpRing(22, 46.6, 4.4, 2.5, 4, '#A9CBEA', -Math.PI / 2, Math.PI / 2, 0.34) + lpCyl(14, 38, 56, 8, 7.2, '#A9CBEA', 6) + lpCyl(14, 42, 44.2, 8, 7.9, '#F2EFE8', 6) + lpEll(14, 38, 8, 1.9, '#C8E0F4') + lpEll(14, 38.2, 6.6, 1.3, '#B07A4A', 7),
      // март — мимоза в стакане
      L([[15, 45], [13, 32], [8, 22]]) + L([[15, 45], [17, 32], [23, 20]]) + L([[15, 45], [15, 18]]) + lpLeaf([14.6, 38], [7.4, 33.4], 1.4, G2) + lpLeaf([15.6, 36], [22.6, 31], 1.4, G2)
        + [[8, 21], [6, 25], [11, 24], [23, 19], [25, 23], [20, 22], [15, 17], [13, 14], [17, 13], [18, 26], [10, 28], [21, 30]].map(([x, y], i) => dot(x, y, 2.2, i % 3 ? '#F3D58C' : '#EBC45A', 20 + i)).join('') + jar(),
      // апрель — тюльпаны
      L([[11, 45], [10, 33], [9, 25]], 1.4) + L([[19, 45], [20, 33], [21, 22]], 1.4) + L([[15, 45], [15, 30]], 1.4) + lpLeaf([15, 41], [23, 33.6], 1.8, G2) + lpLeaf([12, 42], [5.6, 35], 1.6, G) + tulip(9, 22, '#F2B8D2') + tulip(21, 19, '#E59A7E') + tulip(15, 27, '#F4B6A6') + jar(),
      // май — сирень
      L([[15, 45], [15, 27]], 1.3) + L([[15, 40], [11, 34], [7.4, 31.6]], 1.1) + lpLeaf([15, 39], [23.4, 33.6], 2, G2) + lpLeaf([11.6, 35], [5.2, 30], 1.7, G) + lilac(15, 9.6, 27.6, 6.4) + jar(),
      // июнь — ромашки
      L([[10, 45], [9, 34], [7, 26]]) + L([[20, 45], [21, 34], [23, 25]]) + L([[15, 45], [15, 22]]) + lpLeaf([15, 37], [21, 33], 1.3, G2) + daisy(7, 25, 1) + daisy(23, 24, 0.9) + daisy(15, 20, 1.1) + jar(),
      // июль — васильки
      L([[10, 45], [9, 34], [7, 27]], 1.1) + L([[20, 45], [21, 35], [23, 27]], 1.1) + L([[15, 45], [15, 22]], 1.1) + lpLeaf([15, 38], [9.6, 33], 1, G2) + cornfl(7, 25) + cornfl(23, 25) + cornfl(15, 20) + jar(),
      // август — подсолнух в горшке
      L([[15, 47], [15.4, 36], [15, 24]], 1.8) + lpLeaf([15, 38], [5.6, 35.4], 2.5, G2) + lpLeaf([15.2, 33], [24.4, 30.2], 2.5, G2)
        + Array.from({ length: 12 }, (_, i) => { const t = i / 12 * Math.PI * 2, c = Math.cos(t), n = Math.sin(t); return lpLeaf([15 + c * 3.2, 19 + n * 3.2], [15 + c * 8.6, 19 + n * 8.6], 1.9, i % 2 ? '#F3C640' : '#E9B52E', 0); }).join('')
        + lpBlob(15, 19, 4, 4, 7, '#6B4A2B', rng(8), 0, 0.3) + lpCyl(15, 48, 58, 6.6, 5, '#E59A7E', 6) + lpCyl(15, 46, 48.6, 7.5, 7.5, '#F0B095', 6),
      // сентябрь — яблоко
      L([[15, 41.6], [16.2, 37.6], [17.4, 35.6]], 1.4, '#6B4A2B') + lpPoly([[15, 41.5], [18.5, 40], [22.5, 41], [25, 45], [24.8, 51], [22, 56.5], [18.5, 58], [15, 57.2], [11.5, 58], [8, 56.5], [5.2, 51], [5, 45], [7.5, 41], [11.5, 40]], [12, 45], '#E07A6A', rng(9), 0.3)
        + lpTri([7.6, 44], [10.6, 42], [8.4, 48.6], '#F4A898', 1) + lpLeaf([17, 37], [24.6, 35.2], 2.2, G2),
      // октябрь — тыква
      lpBlob(9.5, 50.4, 6, 7.8, 8, '#E8964E', rng(10), 0, 0.22) + lpBlob(20.5, 50.4, 6, 7.8, 8, '#E08A44', rng(11), 0, 0.22) + lpBlob(15, 50, 6, 8.6, 8, '#F0A85E', rng(12), 0, 0.22)
        + lpQuad([14, 42.6], [16, 42.6], [17.6, 37.2], [15.8, 36.6], '#6B7A4A', 1) + L([[17, 40.4], [19.6, 38.4], [21.8, 39.6], [22.6, 41.8]], 0.9, G2) + lpLeaf([17.6, 40], [23.6, 36.6], 1.8, G2),
      // ноябрь — рябина
      L([[15, 45], [15, 20]], 1.2, BR) + L([[15, 34], [11, 30], [7, 22]], 1.2, BR) + L([[15, 30], [19, 26], [24, 20]], 1.2, BR)
        + lpLeaf([11.6, 29], [6.6, 26.2], 1.3, '#E8964E') + lpLeaf([19, 25.4], [24.4, 23.6], 1.3, '#E8964E') + lpLeaf([15, 38], [20.6, 35.4], 1.3, G2) + lpLeaf([15, 36], [9.6, 33.6], 1.3, '#D98A3E')
        + [[6, 21], [8, 19], [5, 18], [9, 23], [23, 19], [25, 21], [22, 17], [24, 16], [15, 19], [13, 17], [17, 17], [15, 15]].map(([x, y], i) => dot(x, y, 1.8, i % 3 ? '#D9534F' : '#C2433F', 40 + i)).join('') + jar(),
      // декабрь — ёлочка
      fir(),
    ];
  })();
  const mobjW = () => Math.round(28 * spSc());
  const mobjHTML = (m, y) => `<button class="mobj" data-act="mobj" data-k="${m}" data-y="${y}" aria-label="${MON1[m]}" style="width:${mobjW()}px"><svg aria-hidden="true" width="${mobjW()}" height="${Math.round(56 * spSc())}" viewBox="0 2 30 56">${MOBJ[m]}</svg></button>`;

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
      const cover = `<div class="bigcover${s.stage === 'making' ? ' grow' : ''}" id="bigc" style="background-color:${esc(b.color)}">${coverDeco(b, s.stage === 'done' ? covPlay(b) : undefined)}<div class="ft"><b class="${s.stage === 'making' ? 't1' : ''}" id="bc-t" ${fitT(cvT(b.title), 22)}>${esc(cvT(b.title))}</b><span class="${s.stage === 'making' ? 't2' : ''}" id="bc-a">${esc(cvA(b.author))}</span></div></div>`;
      if (s.stage === 'making') return `<div class="scr" style="gap:20px">${head}<div class="making">${cover}<div class="sub" style="font-size:14px">Собираю обложку<span class="dotsa">…</span></div></div></div>`;
      return `<div class="scr" style="gap:18px">${head}<div class="pair">${cover}<div class="spv"><div class="s" id="bigs" style="background:${esc(b.color)}"><i class="mk ${esc(b.mark)}"></i></div><i></i><span>корешок<br>${num(b.pages)} стр.</span></div></div>
        <div class="col"><div class="btns"><button class="btn s sm" data-act="imp-color">Цвет</button><button class="btn s sm" data-act="imp-art">Узор</button><button class="btn s sm" data-act="imp-mark">Знак</button></div></div>
        <div class="edit2"><input id="imp-t" value="${esc(b.title)}" aria-label="Название" placeholder="Название"><input id="imp-a" value="${esc(b.author)}" aria-label="Автор" placeholder="Автор"></div>
        ${colsOfWork(workOf(b)).length ? `<div class="linked">${pinSVG(colsOfWork(workOf(b))[0].e, colsOfWork(workOf(b))[0].c, true, 26)}<span>${colsOfWork(workOf(b)).map((c) => esc(c.t)).join(', ')}</span></div>` : ''}
        ${covAsk(b)}<div class="col"><div class="btns"><button class="btn s sm" data-act="imp-sill" data-id="${esc(b.id)}">На подоконник</button><button class="btn s sm" data-act="imp-stand">На тумбочку</button></div><button class="btn p" data-act="read" data-id="${esc(b.id)}">Начать читать</button></div></div>`;
    }
    if (!classics) loadClassics().then(() => { if (V.name === 'import') render(); });
    let cl = '', ocl = '';
    if (classics) {
      const by = new Map(Store.books().filter((b) => b.classic).map((b) => [b.classic, b]));
      const ru = (CAT.cols[0] ? CAT.cols[0].w : []).map(workById).filter((w) => w && w.cl).map((w) => classics.find((c) => c.id === w.cl)).filter(Boolean);
      const row = (c) => {
        const b = by.get(c.id), pages = Math.max(1, Math.round(c.chars / 1800)), done = b && (b.reads || 0) > 0;
        const em = !b ? 'Добавить' : done ? 'Прочитана' : isShelf(b) ? 'На полке' : b.status === 'sill' ? 'На подоконнике' : pctOf(b) ? pctOf(b) + '%' : 'На тумбочке';
        const pv = b || { id: c.id, title: c.title, author: c.author, classic: c.id, color: covColor(c.id).color || COLORS[hash(c.title + c.author) % NC], art: hash(c.id) % ARTS };
        return `<button class="cl${done ? ' done' : ''}" ${b ? `data-act="open-book" data-id="${esc(b.id)}"` : `data-act="classic" data-k="${esc(c.id)}"`}><span class="mc" aria-hidden="true" style="background:${esc(pv.color)}">${artSVG(pv)}</span><span><b>${esc(c.title)}</b><small>${esc(c.author)}${c.year ? ' · ' + c.year : ''} · ${num(pages)} стр.</small></span><em>${done ? '✓ ' : ''}${em}</em></button>`;
      };
      cl = ru.map(row).join('');
      const orig = classics.filter((c) => c.lang && c.lang !== 'ru'), lgs = [...new Set(orig.map((c) => c.lang))];
      if (orig.length) ocl = lgs.map((l) => `<div class="olang">${esc(LANGN[l] || l)}</div>${orig.filter((c) => c.lang === l).map(row).join('')}`).join('');
    }
    const ncol = allCols().length;
    return `<div class="scr" style="gap:22px">${head}
      ${s.err ? `<div class="err" role="alert">${esc(s.err)}</div>` : ''}
      <button class="drop" data-act="pick-file">${I.upload}<b>Выбрать файл</b><span>EPUB · FB2 · TXT · PDF — или перетащи сюда</span></button>
      <button class="colink" data-act="tab" data-tab="cols"><span class="pmini">${pinSVG('feather', '#A8473A', true, 34)}</span><span><b>Подборки и значки</b><small>${ncol} ${pl(ncol, 'подборка', 'подборки', 'подборок')}</small></span>${I.fwd}</button>
      <div class="cls" id="classics"><div class="lab" style="margin-bottom:6px">Бесплатная классика</div>${classics ? cl : '<div class="sub">Загружаю список…</div>'}</div>
      ${ocl ? `<div class="cls" id="originals"><div class="lab">В оригинале — для изучения языка</div>${ocl}</div>` : ''}
      </div>`;
  }
  const covColor = (cid) => { const k = cid && (CL_WORK[cid] || CL_ALIAS[cid] || cid); return k && COV[k] ? { color: COV[k].c } : {}; };
  function newBook(meta) {
    const h = hash(meta.title + '|' + meta.author);
    return { id: newId('b'), title: meta.title, author: meta.author || '', chars: meta.chars, pages: Math.max(1, Math.round(meta.chars / 1800)), color: COLORS[h % NC], mark: MARKS[(h >>> 4) % MARKS.length], art: (h >>> 9) % ARTS, status: 'night', added: today(), addedAt: Date.now(), started: null, finished: null, year: null, reads: 0, rating: 0, review: '', pos: { c: 0, i: 0, pct: 0 }, minutes: 0, lastDay: '', dayMin: 0, asset: null, fmt: meta.fmt || 'txt', classic: meta.classic || null, work: meta.classic ? null : matchWork(meta.title, meta.author), opened: Date.now(), ...covColor(meta.classic) };
  }
  function makeCover(b) {
    V.imp = { stage: 'making', id: b.id }; V.name = 'import'; render();
    setTimeout(() => { if (V.name === 'import' && V.imp && V.imp.id === b.id) { V.imp.stage = 'done'; render(); } }, 2400);
  }
  async function importFile(file) {
    if (!file) return;
    const into = ui.into && Store.book(ui.into), forWork = ui.forWork; ui.into = null; ui.forWork = null;
    if (file.size > 60 * 1024 * 1024) { V.imp = { stage: 'pick', err: 'Файл больше 60 МБ — такой книге здесь тесно' }; V.name = 'import'; render(); return; }
    V.imp = { stage: 'parse', p: 0, name: file.name }; V.name = 'import'; render();
    try {
      const data = await Parse.file(file, (p) => { const el = $('#impp'); if (el) el.textContent = Math.round(p * 100) + '%'; });
      const fmt = (file.name.match(/\.(epub|fb2|txt|pdf)(\.zip)?$/i) || [, 'txt'])[1].toLowerCase();
      const content = { v: 1, title: data.title, author: data.author, chapters: data.chapters };
      if (data.notes) content.notes = data.notes;
      content.lang = data.lang || detectLang(data);
      // текст для книги, которая уже есть без текста: выбранной вручную или с тем же названием
      const wid = forWork || matchWork(data.title, data.author);
      const tgt = into || (wid && Store.books().find((x) => x.paper && workOf(x) === wid));
      if (tgt) {
        if (illOf(tgt)) tgt.cov = illOf(tgt);
        Object.assign(tgt, { paper: false, fmt, chars: data.chars, pages: Math.max(1, Math.round(data.chars / 1800)), asset: null });
        if (!tgt.work && wid) tgt.work = wid;
        await Store.putContent(tgt.id, content);
        Store.saveBook(tgt);
        Store.uploadContent(tgt.id, content);
        V.imp = null; go('book', { id: tgt.id });
        toast(`Текст прикреплён к «${trunc(tgt.title, 40)}»`);
        return;
      }
      const b = newBook({ title: data.title, author: data.author, chars: data.chars, fmt });
      if (forWork) b.work = forWork;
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
        <div class="bigcover sm" style="width:120px;height:176px;background-color:${esc(b.color)}">${coverDeco(b)}</div>
        <h1 style="margin-top:12px;font:700 30px/36px var(--hd)">Конец</h1>
        <div class="sub" style="font-size:14px;line-height:20px">${esc(b.title)} · ${num(b.pages)} стр.<br>прочитано за ${n} ${pl(n, 'день', 'дня', 'дней')}${readMin(b) ? ' · ' + fmtMin(readMin(b)) : ''}</div></div>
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
      ${(f.badges || []).map(colById).filter(Boolean).map((c) => `<button class="newbadge r2" data-act="badge-card" data-k="${esc(c.k)}"><span class="kmini" aria-hidden="true"><i class="khole"></i>${pinSVG(c.e, c.c, true, 46)}</span><div><b>Тебе пришёл значок</b><span>«${esc(c.t)}»</span></div>${I.fwd}</button>`).join('')}${f.col ? `<div class="sub r1" style="text-align:center;margin-top:-16px">${esc(f.col.t)}: ${f.col.done} из ${f.col.all} до значка</div>` : ''}
      <div class="card2 r2"><div class="opt" style="font-size:14px"><span>Оценка</span><div class="rate" role="group" aria-label="Оценка">${dots}</div></div>
        <label class="flab"><textarea id="fin-rev" class="txa" rows="2" maxlength="300" placeholder="Пара слов о книге">${esc(b.review || '')}</textarea></label></div>
      <button class="btn p r2" style="flex:none;margin-top:auto" data-act="fin-done">Готово</button></div>`;
  }

  // ---------- листы и уведомления ----------
  function sheet(html, label) {
    closeSheet(true);
    $$('#rpop,#selbar').forEach((x) => x.remove());
    const ov = document.createElement('div'); ov.className = 'ov';
    ov.innerHTML = `<div class="scrim" data-act="sheet-close"></div><div class="sheet" role="dialog" aria-label="${esc(label || '')}"><i class="grip" aria-hidden="true"></i>${html}</div>`;
    app.appendChild(ov);
    const f = ov.querySelector('.sheet button:not([disabled]), .sheet input, .sheet textarea');
    return ov.querySelector('.sheet');
  }
  function closeSheet(instant) {
    const had = $('.ov:not(.closing)');
    $$('.ov').forEach((x) => {
      if (instant || reduceMo() || x.classList.contains('closing')) { x.remove(); return; }
      x.classList.add('closing'); setTimeout(() => x.remove(), 280);
    }); if (had && readerOpen && SEL.a) clearSel(); if (CARD.url) { URL.revokeObjectURL(CARD.url); CARD.url = null; } if (pendingRender) render(); }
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

  // ---------- свои подборки ----------
  function ensureWork(b) {
    const cur = workOf(b); if (cur) return cur;
    const id = newId('w'), works = { ...(P().works || {}) };
    works[id] = { id, t: b.title, a: b.author || '', y: null, p: b.pages };
    Store.saveProfile({ works }, { quiet: true });
    b.work = id; Store.saveBook(b, { quiet: true });
    return id;
  }
  function addToCol(k, wid) {
    const cols = (P().cols || []).map((c) => c.k === k && !c.w.includes(wid) ? { ...c, w: c.w.concat(wid) } : c);
    Store.saveProfile({ cols });
  }
  function toColSheet(bid) {
    const b = Store.book(bid); if (!b) return;
    const own = P().cols || [], wid = workOf(b);
    sheet(`<h2>В мою подборку</h2><p class="sub">«${esc(b.title)}»</p><div class="cls">${own.map((c) => `<button class="cl" data-act="tc-pick" data-k="${esc(c.k)}" data-id="${esc(bid)}"><span class="pmini">${pinSVG(c.e, c.c, true, 30)}</span><span><b>${esc(c.t)}</b><small>${c.w.length} ${pl(c.w.length, 'книга', 'книги', 'книг')}</small></span><em>${wid && c.w.includes(wid) ? '✓ уже там' : 'Добавить'}</em></button>`).join('') || '<div class="sub">Своих подборок пока нет</div>'}</div>
      <button class="btn s sm" data-act="col-new" data-id="${esc(bid)}">Новая подборка с этой книгой</button>`, 'В подборку');
  }
  // после отметок и связей — проверяем значки
  function afterChange(msg) {
    const won = checkBadges();
    if (won.length) { pinSheet(won); pendingRender = true; } else if (msg) toast(msg);
  }

  // ---------- правка книги ----------
  const EB = {};
  function editSheet(id) {
    const b = Store.book(id); if (!b) return;
    Object.assign(EB, { id, color: b.color, mark: b.mark, art: b.art, rating: b.rating || 0, armed: false, work: workOf(b), ill: b.ill });
    const shelf = isShelf(b), wid = workOf(b), w = workById(wid), cs = colsOfWork(wid);
    sheet(`<h2>Книга</h2><div class="edit2"><input id="eb-t" value="${esc(b.title)}" aria-label="Название" placeholder="Название"><input id="eb-a" value="${esc(b.author)}" aria-label="Автор" placeholder="Автор"></div>
      ${shelf ? `<div class="opt"><span>Оценка</span><div class="rate" role="group" aria-label="Оценка">${[1, 2, 3, 4, 5].map((i) => `<button data-act="eb-rate" data-k="${i}" aria-label="${i} из 5"><i class="${i <= EB.rating ? 'on' : ''}"></i></button>`).join('')}</div></div>
      <label class="flab">Отзыв на обороте<textarea id="eb-r" class="txa" rows="2" maxlength="300">${esc(b.review || '')}</textarea></label>` : ''}
      <div class="flab">Цвет<div class="swatches" role="group" aria-label="Цвет">${COLORS.map((c) => `<button data-act="eb-color" data-k="${c}" aria-label="Цвет ${c}" aria-pressed="${c === EB.color}" style="background:${c}"></button>`).join('')}</div></div>
      <div class="flab">Знак на корешке<div class="mkgrid" role="group" aria-label="Знак">${MARKS.map((k) => `<button class="mkb" data-act="eb-mark" data-k="${k}" aria-label="${MARKN[k]}" aria-pressed="${k === EB.mark}" style="background:${esc(b.color)}"><i class="mk ${k}"></i></button>`).join('')}</div></div>
      <div class="opt"><span>Узор<small class="artn" id="eb-artn">${illOf(b) ? 'рисунок' : ARTN[artOf(b)]}</small></span><div style="display:flex;gap:6px;align-items:center"><button class="round sm" data-act="eb-art" data-k="-1" aria-label="Предыдущий узор">${I.prev}</button><button class="artbtn" data-act="eb-art" data-k="1" aria-label="Следующий узор" style="background:${esc(b.color)}">${artSVG(b)}</button><button class="round sm" data-act="eb-art" data-k="1" aria-label="Следующий узор">${I.fwd}</button></div></div>
      <div class="flab">Подборки<div class="wcols">${cs.length ? cs.map((c) => `<button class="chip" data-act="col-open" data-k="${esc(c.k)}">${esc(c.t)}</button>`).join('') : '<span class="sub">пока ни в одной</span>'}</div></div>
      <div class="btns"><button class="btn s sm" data-act="eb-work" data-id="${esc(id)}">${w ? 'Это другая книга' : 'Найти в каталоге'}</button><button class="btn s sm" data-act="eb-tocol" data-id="${esc(id)}">В мою подборку</button></div>
      <button class="btn p sm" data-act="eb-save">Сохранить</button>
      ${shelf ? `<button class="btn s sm" data-act="eb-unshelf">${b.paper ? 'Снять с полки на подоконник' : 'Снять с полки на тумбочку'}</button>` : b.paper ? `<button class="btn s sm" data-act="w-done" data-id="${esc(id)}" data-k="${esc(wid || '')}">Уже прочитана — на полку</button><button class="btn s sm" data-act="up-text" data-id="${esc(id)}">Загрузить текст</button>` : `<button class="btn s sm" data-act="eb-finish">Отметить дочитанной</button>${b.status === 'sill' ? '<button class="btn s sm" data-act="eb-night">Переложить на тумбочку</button>' : '<button class="btn s sm" data-act="eb-sill">Отложить на подоконник</button>'}`}
      <button class="btn s sm danger" data-act="eb-del">Удалить книгу</button>`, 'Правка книги');
  }

  function aaSheet() {
    const p = P();
    sheet(`<h2>Текст</h2><div class="grid3" role="group" aria-label="Тема">${Object.entries(TH).map(([k, t]) => `<button class="thm" data-act="th" data-k="${k}" aria-pressed="${p.theme === k}" style="background:${t.bg};color:${t.fg}"><b>Аа</b><span>${t.label}</span></button>`).join('')}</div>
      <div class="btns"><div class="pill"><button class="b" data-act="fs" data-k="-1" aria-label="Меньше">A−</button><span style="font-size:14px;font-weight:700" id="fsv">${p.size}</span><button class="b" data-act="fs" data-k="1" aria-label="Больше" style="font-size:17px">A+</button></div>
      <div class="pill" role="group" aria-label="Шрифт">${[['serif', 'var(--bk)'], ['sans', 'var(--tx)']].map(([k, f]) => `<button data-act="font" data-k="${k}" aria-pressed="${p.font === k}" style="flex:1 1 0;font-family:${f};font-size:15px;font-weight:500">Аа</button>`).join('')}</div></div>
      <div class="opt"><span>Чтение</span><div class="pill" style="flex:none" role="group" aria-label="Режим чтения">${[['page', 'Листать'], ['scroll', 'Прокрутка']].map(([k, l]) => `<button data-act="flowm" data-k="${k}" aria-pressed="${(p.flowMode === 'scroll' ? 'scroll' : 'page') === k}" style="padding:0 16px">${l}</button>`).join('')}</div></div>
      <div class="opt" id="chopt"${p.flowMode === 'scroll' ? '' : ' hidden'}><span>Главы</span><div class="pill" style="flex:none" role="group" aria-label="Переход между главами">${[[0, 'Подряд'], [1, 'По кнопке']].map(([k, l]) => `<button data-act="chm" data-k="${k}" aria-pressed="${!!p.chapBtn === !!k}" style="padding:0 14px">${l}</button>`).join('')}</div></div>
      ${readerOpen ? `<div class="opt"><span>Звук</span><div class="pill" style="flex:none" role="group" aria-label="Звук">${SOUNDS.map(([k, l, d]) => `<button data-act="snd" data-k="${k}" aria-label="${l}" aria-pressed="${(Ambience.kind || 'none') === k}" style="padding:0 11px">${svg(d, 18)}</button>`).join('')}</div></div>` : ''}`, 'Настройки текста');
  }

  // ======================= ЧТЕНИЕ =======================
  const R = { b: null, data: null, c: 0, page: 0, pages: 1, step: 1, gap: 0, colW: 300, lh: 27, pp: [], ppe: [], chStart: [], chLen: [], total: 1, sess: 0, acc: 0, lastAct: 0, timer: 0, sel: null, selRect: null, ro: null, noClick: 0, busy: false, mode: 'page', lang: 'ru', drag: null, waxN: 0, lastPtr: '' };
  const reduceMo = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const EASE = 'cubic-bezier(.2,.75,.25,1)';
  const isScroll = () => R.mode === 'scroll';
  // главы подряд: в режиме прокрутки соседние главы уже на месте, нажимать «Дальше» не нужно
  const contCh = () => isScroll() && !P().chapBtn;
  function rdShell(b) {
    return `<div class="reader${P().rdBare ? ' bare' : ''}" id="rd" role="region" aria-label="Чтение"><header class="rh"><button class="ico" data-act="rd-close" aria-label="На полку">${I.back}</button><button class="rt" data-act="rd-toc" aria-label="Оглавление">${esc(b.title)}</button>
      <button class="ico aa" data-act="aa" aria-label="Настройки текста">Аа</button></header>
      <div class="vp" id="vp"><div class="sell" id="sell" aria-hidden="true"></div><div class="flow fpv" id="flowp" aria-hidden="true"></div><div class="flow" id="flow" lang="ru"></div><div class="flow fpv" id="flown"></div><div class="selh" id="selh"></div><div class="rload" id="rload">Открываю книгу…</div></div>
      <footer class="rf"><div class="rseek" id="rseek" role="slider" tabindex="0" aria-label="Место в книге" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><div class="rtrack"><i id="rbar" style="width:0"></i></div><span class="rtip" id="rtip"></span></div><div class="rnav"><button data-act="rd-prev" aria-label="Назад">${I.prev}</button><span id="rlabel" aria-live="polite"></span><button data-act="rd-next" aria-label="Дальше">${I.fwd}</button></div></footer></div>`;
  }
  function applyTheme() {
    const t = TH[P().theme] || TH.night, el = $('#rd'); if (!el) return;
    el.style.cssText = `background:${t.bg};color:${t.fg};--rm:${t.m};--pencil:${t.pencil};--rtrack:${t.track};--hl:${t.hl};--sel:${t.sel};--selc:${t.selc};--chip:${t.chip}`;
  }
  async function openReader(id) {
    const b = Store.book(id); if (!b) return;
    closeSheet();
    if (b.paper) { if (readerOpen) closeReader(false); go('book', { id }); toast('Текста этой книги пока нет — загрузи файл'); return; }
    if (b.status === 'sill') b.status = 'night';
    if (P().sound && P().sound !== 'none') Ambience.play(P().sound);
    readerOpen = true; R.b = b; R.bare = !!P().rdBare; R.vsz = ''; R.touch = false; R.sess = 0; R.acc = 0; R.lastAct = Date.now(); R.data = null; R.busy = false; R.drag = null;
    R.mode = P().flowMode === 'scroll' ? 'scroll' : 'page';
    SEL.a = SEL.f = SEL.w = null; R.sel = null;
    b.opened = Date.now(); if (!b.started) b.started = today();
    Store.saveBook(b, { quiet: true });
    $$('#rd,#rd-out').forEach((x) => x.remove());
    app.insertAdjacentHTML('beforeend', rdShell(b));
    applyTheme();
    if (location.hash !== '#reading') { try { history.pushState(null, '', '#reading'); } catch (e) {} }
    bindReader();
    try { R.data = await Store.getContent(b); }
    catch (e) { const l = $('#rload'); if (l) l.innerHTML = `<div>${esc(e.message)}<div style="margin-top:16px"><button class="btn s sm" data-act="rd-close" style="display:inline-flex">На полку</button></div></div>`; return; }
    if (!readerOpen || R.b !== b) return;
    R.lang = R.data.lang || R.b.lang || detectLang(R.data);
    $$('#flow,#flowp,#flown').forEach((fl) => { fl.lang = R.lang; });
    let acc = 0; R.chStart = []; R.chLen = [];
    for (const ch of R.data.chapters) { const n = ch.p.reduce((s, x) => s + x.length, 0); R.chStart.push(acc); R.chLen.push(n); acc += n; }
    R.total = Math.max(1, acc);
    const pos = b.pos || {};
    R.c = Math.min(Math.max(0, pos.c || 0), R.data.chapters.length - 1);
    await fontsReady();
    setupFlow();
    await renderChapter(R.c, { para: pos.i || 0, off: pos.o || 0 });
    const l = $('#rload'); if (l) l.remove();
    clearInterval(R.timer);
    R.timer = setInterval(tick, 10000);
  }
  function tick() {
    if (!readerOpen || document.visibilityState !== 'visible' || Date.now() - R.lastAct > 180000) return;
    R.acc += 10; R.sess += 10;
    if (R.acc >= 60) {
      R.acc -= 60; Store.addMinutes(R.b.id, 1);
    }
  }
  function closeReader(toShelf = true) {
    if (!readerOpen) return;
    if (R.acc >= 30 && R.b) Store.addMinutes(R.b.id, 1);
    clearInterval(R.timer); Ambience.stop();
    if (R.ro) { R.ro.disconnect(); R.ro = null; }
    readerOpen = false; R.acc = 0; SEL.a = SEL.f = SEL.w = null; R.sel = null;
    $$('#rd').forEach((x) => {
      if (reduceMo()) { x.remove(); return; }
      x.id = 'rd-out'; x.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
      x.classList.add('rdout'); setTimeout(() => x.remove(), 300);
    });
    closeSheet(true);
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
    if (!contCh()) ensureTrio();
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
      R.fcls = 'flow nomo' + (p.font === 'sans' ? ' sans' : '');
      R.fcss = `width:${R.colW}px;font-size:${p.size}px;line-height:${lh}px`;
      vp.classList.toggle('cont', contCh());
      $$('#vp .flow').forEach((f) => { const fp = f.classList.contains('fpv'), cw = f.classList.contains('cw'); f.className = R.fcls + (cw ? ' cw' : '') + (fp ? ' fpv' : ''); f.style.cssText = R.fcss; });
      return;
    }
    vp.classList.remove('cont');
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
  // точное место: абзац и символ, с которого начинается страница (в прокрутке — верх экрана)
  function anchorNow() {
    const flow = $('#flow'); if (!flow || !R.data) return { i: 0, off: 0 };
    if (isScroll()) {
      const vp = $('#vp'), i = scrollPara(), el = paraOf(i); if (!el || !vp) return { i, off: 0 };
      const top = vp.scrollTop - flow.offsetTop, h = el.offsetHeight, d = top - el.offsetTop;
      if (d <= 2 || !h) return { i, off: 0 };
      return { i, off: Math.round(Math.min(1, d / h) * el.textContent.length) };
    }
    const i = topPara(R.page);
    if ((R.pp[i] || 0) >= R.page) return { i, off: 0 };
    const el = paraOf(i); if (!el) return { i, off: 0 };
    const len = el.textContent.length, fl = flow.getBoundingClientRect().left;
    const pg = (k) => { const b = charBox(el, k, len); return b ? Math.floor((b.left - fl + 2) / R.step) : R.page; };
    let lo = 0, hi = Math.max(0, len - 1);
    while (lo < hi) { const mid = (lo + hi) >> 1; if (pg(mid) >= R.page) hi = mid; else lo = mid + 1; }
    return { i, off: lo };
  }
  function pageOfAnchor(a) {
    const flow = $('#flow'), el = paraOf(a.i), ix = Math.min(a.i, R.pp.length - 1);
    if (!flow || !el || !a.off) return R.pp[ix] || 0;
    const len = el.textContent.length, b = charBox(el, Math.min(a.off, len - 1), len); if (!b) return R.pp[ix] || 0;
    return Math.max(0, Math.min(R.pages - 1, Math.floor((b.left - flow.getBoundingClientRect().left + 2) / R.step)));
  }
  function scrollToAnchor(a) {
    const vp = $('#vp'), flow = $('#flow'); if (!vp || !flow) return;
    const el = paraOf(a.i);
    if (!el || !a.off) { scrollToPara(a.i || 0); return; }
    const len = el.textContent.length || 1, fr = Math.max(0, Math.min(1, a.off / len));
    vp.scrollTop = flow.offsetTop + el.offsetTop + Math.floor(fr * el.offsetHeight / R.lh) * R.lh;
  }
  function scrollToPara(i) {
    const vp = $('#vp'), flow = $('#flow'); if (!vp || !flow) return;
    const el = flow.querySelector(`[data-i="${i}"]`);
    vp.scrollTop = el && i > 0 ? el.offsetTop + flow.offsetTop - 18 : flow.offsetTop;
  }
  function chapterHTML(c) {
    const ch = R.data.chapters[c];
    const marks = Store.marksOf(R.b.id).filter((m) => m.c === c);
    const used = new Set();
    R.vre = vocabRe(R.lang || 'ru');
    let h = ch.t ? `<div class="chl">${esc(ch.t)}</div>` : '';
    const fns = {}; for (const [i, off, k, l] of ch.fn || []) (fns[i] = fns[i] || []).push([off, k, l]);
    ch.p.forEach((raw, i) => {
      const code = raw.charCodeAt(0), kind = code >= 1 && code <= 3 ? code : 0;
      const text = kind ? raw.slice(1) : raw;
      const inner = paraInner(text, i, marks, used, fns[i]);
      h += kind === 1 ? `<h3 data-i="${i}">${inner}</h3>` : text === '* * *' ? `<p data-i="${i}" class="sep">${inner}</p>` : `<p data-i="${i}"${kind === 2 || text.includes('\n') ? ' class="v"' : kind === 3 ? ' class="e"' : ''}>${inner}</p>`;
    });
    return h;
  }
  // в режиме прокрутки внизу главы — переход дальше
  function chnavHTML(c) {
    const n = R.data.chapters.length, nx = R.data.chapters[c + 1];
    return `<div class="chnav">${c < n - 1 ? `<button class="btn p sm" data-act="rd-ch" data-k="1">Дальше${nx && nx.t ? ': ' + esc(trunc(nx.t, 34)) : ''}</button>` : '<button class="btn p sm" data-act="rd-finish">Книга дочитана</button>'}${c > 0 ? '<button class="btn s sm" data-act="rd-ch" data-k="-1">Предыдущая глава</button>' : ''}</div>`;
  }
  const fnHTML = (f) => `<sup class="fn" data-fn="${f[1]}" data-l="${esc(String(f[2]))}" role="button" aria-label="Сноска ${esc(String(f[2]))}"></sup>`;
  function paraInner(text, i, marks, used, fns) {
    const rs = [];
    for (const m of marks) {
      const i1 = m.i, i2 = m.i2 ?? m.i;
      if (i < i1 || i > i2) continue;
      const s = i === i1 ? m.off : 0, e = i === i2 ? (m.off2 ?? m.off + (m.len || 0)) : text.length;
      if (e > s) rs.push({ s: Math.max(0, s), e: Math.min(text.length, e), cls: m.kind === 'n' ? 'hn' : 'hq', id: m.id, end: m.kind === 'n' && i === i2 });
    }
    const vs = [];
    if (R.vre) {
      R.vre.lastIndex = 0; let mm;
      while ((mm = R.vre.exec(text))) {
        const s = mm.index + mm[1].length, e = s + mm[2].length;
        if (!rs.some((r) => s < r.e && e > r.s)) vs.push({ s, e, k: wkey(mm[2]) });
        if (!mm[0].length) R.vre.lastIndex++;
      }
    }
    const ds = [];
    if (R.lang === 'ru') for (const d of Dict.find(text)) { if (used.has(d.k) || rs.some((r) => d.s < r.e && d.e > r.s) || vs.some((v) => d.s < v.e && d.e > v.s)) continue; used.add(d.k); ds.push(d); }
    fns = fns || [];
    if (!rs.length && !ds.length && !fns.length && !vs.length) return esc(text);
    const pts = new Set([0, text.length]);
    for (const r of rs) { pts.add(r.s); pts.add(r.e); }
    for (const d of ds) { pts.add(d.s); pts.add(d.e); }
    for (const v of vs) { pts.add(v.s); pts.add(v.e); }
    for (const f of fns) pts.add(Math.max(0, Math.min(text.length, f[0])));
    const Pt = [...pts].sort((a, b) => a - b);
    let out = fns.filter((f) => f[0] <= 0).map(fnHTML).join('');
    for (let k = 0; k < Pt.length - 1; k++) {
      const a = Pt[k], b = Pt[k + 1];
      let seg = esc(text.slice(a, b));
      const d = ds.find((x) => x.s <= a && x.e >= b);
      if (d) seg = `<span class="ow" data-w="${d.k}">${seg}</span>`;
      const v = vs.find((x) => x.s <= a && x.e >= b);
      if (v) seg = `<span class="vw" data-v="${esc(v.k)}">${seg}</span>`;
      for (const r of rs) if (r.s <= a && r.e >= b) seg = `<span class="${r.cls}" data-m="${esc(r.id)}">${seg}</span>`;
      out += seg;
      for (const r of rs) if (r.end && r.e === b) out += `<i class="pn" data-m="${esc(r.id)}"></i>`;
      for (const f of fns) if (b > 0 && Math.min(text.length, f[0]) === b) out += fnHTML(f);
    }
    return out;
  }
  async function renderChapter(c, o = {}) {
    const vp = $('#vp'); if (!vp || !R.data) return;
    R.c = c; clearSel(); hidePops();
    fillFlow();
    measure();
    const flow = $('#flow'); if (!flow) return;
    if (isScroll()) {
      if (o.last) vp.scrollTop = flow.offsetTop + flow.offsetHeight - vp.clientHeight;
      else scrollToAnchor({ i: o.para || 0, off: o.off || 0 });
      progress();
    } else {
      let p = 0;
      if (o.last) p = R.pages - 1;
      else if (o.para != null) p = pageOfAnchor({ i: o.para, off: o.off || 0 });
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
  // в листании и при кнопке «Дальше» — одна глава в #flow
  function ensureTrio() {
    const vp = $('#vp'); if (!vp || $('#flowp')) return;
    $$('.flow', vp).forEach((f) => f.remove());
    $('#selh').insertAdjacentHTML('beforebegin', `<div class="flow fpv" id="flowp" aria-hidden="true"></div><div class="flow" id="flow" lang="${esc(R.lang || 'ru')}"></div><div class="flow fpv" id="flown"></div>`);
    if (isScroll() && R.fcls) $$('.flow', vp).forEach((f) => { f.className = R.fcls + (f.id === 'flow' ? '' : ' fpv'); f.style.cssText = R.fcss; });
  }
  // «подряд»: главы идут одна за другой в окне; текущая — под серединой экрана, у неё id="flow".
  // Снизу главы только добавляются, сверху — когда прокрутка остановилась: текст под пальцем не прыгает
  const cwHTML = (k, cur) => { const z = k === R.data.chapters.length - 1; return `<div class="${R.fcls || 'flow nomo'} cw${cur ? '' : ' fpv'}"${cur ? ' id="flow"' : ''} data-c="${k}"${z ? ' data-z="1"' : ''} lang="${esc(R.lang || 'ru')}" style="${R.fcss || ''}">${chapterHTML(k)}${z ? chnavHTML(k) : ''}</div>`; };
  function contBuild() {
    const vp = $('#vp'), n = R.data.chapters.length, c = R.c; if (!vp) return;
    $$('.flow', vp).forEach((f) => f.remove());
    let h = ''; for (let k = Math.max(0, c - 2); k <= Math.min(n - 1, c + 1); k++) h += cwHTML(k, k === c);
    $('#selh').insertAdjacentHTML('beforebegin', h);
  }
  function fillFlow() {
    const vp = $('#vp'); if (vp) vp.classList.toggle('cont', contCh());
    if (contCh()) { contBuild(); return; }
    ensureTrio();
    const flow = $('#flow'), fp = $('#flowp'), fn = $('#flown'), c = R.c;
    if (fp) fp.innerHTML = ''; if (fn) fn.innerHTML = '';
    flow.innerHTML = chapterHTML(c) + (isScroll() ? chnavHTML(c) : '');
  }
  function setCur(w) {
    const o = $('#flow'); if (o === w) return;
    if (o) { o.removeAttribute('id'); o.classList.add('fpv'); }
    w.id = 'flow'; w.classList.remove('fpv'); R.c = +w.dataset.c; hidePops();
  }
  // на каждом кадре прокрутки: какая глава под серединой и не пора ли дописать следующую
  function contScroll() {
    if (!contCh() || !R.data) return;
    const vp = $('#vp'), ws = $$('#vp .cw'); if (!vp || !ws.length) return;
    const st = vp.scrollTop, vh = vp.clientHeight, y = st + vh * 0.45;
    let cur = ws[0]; for (const w of ws) if (w.offsetTop <= y) cur = w;
    if (cur.id !== 'flow' && !SEL.a) setCur(cur);
    const last = ws[ws.length - 1], k = +last.dataset.c;
    if (k < R.data.chapters.length - 1 && last.offsetTop + last.offsetHeight - (st + vh) < vh * 1.6) last.insertAdjacentHTML('afterend', cwHTML(k + 1, false));
  }
  // прокрутка остановилась: сверху добавить главу или убрать далёкие, экран остаётся на месте
  function contIdle() {
    if (!contCh() || !R.data || R.touch || SEL.a || R.busy) return;
    const vp = $('#vp'), ref = $('#flow'), ws = $$('#vp .cw'); if (!vp || !ref || !ws.length) return;
    const y0 = ref.offsetTop - vp.scrollTop, lo = +ws[0].dataset.c;
    let ch = false;
    if (lo > 0 && vp.scrollTop < vp.clientHeight * 3) { ws[0].insertAdjacentHTML('beforebegin', cwHTML(lo - 1, false)); ch = true; }
    for (const w of $$('#vp .cw')) { const k = +w.dataset.c; if (k < R.c - 3 || k > R.c + 2) { w.remove(); ch = true; } }
    if (ch) vp.scrollTop = ref.offsetTop - y0;
  }
  function rerenderSame() {
    if (!readerOpen || !R.data) return;
    const flow = $('#flow'), vp = $('#vp'); if (!flow || !vp) return;
    clearSel();
    if (isScroll()) {
      const y0 = flow.offsetTop - vp.scrollTop;
      if (contCh() && $('#vp .cw')) $$('#vp .cw').forEach((w) => { const k = +w.dataset.c, z = k === R.data.chapters.length - 1; w.innerHTML = chapterHTML(k) + (z ? chnavHTML(k) : ''); });
      else fillFlow();
      const f1 = $('#flow'); if (f1) vp.scrollTop = f1.offsetTop - y0; return;
    }
    const p = R.page;
    flow.innerHTML = chapterHTML(R.c); measure(); goPage(Math.min(p, R.pages - 1), false);
  }
  // несколько перекладок подряд (поворот, шрифт догрузился) держатся за одно и то же место, пока читатель сам не листал
  const posKey = () => { const vp = $('#vp'); return R.mode + ':' + R.c + ':' + (isScroll() ? (vp ? Math.round(vp.scrollTop) : 0) : R.page); };
  function relayoutKeep() {
    if (!readerOpen || !R.data) return;
    const a = R.anc && R.anc.k === posKey() ? R.anc : anchorNow();
    clearSel();
    setupFlow(); measure();
    if (isScroll()) { scrollToAnchor(a); progress(); } else goPage(pageOfAnchor(a), false);
    R.anc = { i: a.i, off: a.off, k: posKey() };
  }
  function setMode(m) {
    if (!readerOpen || !R.data || R.mode === m) { R.mode = m; return; }
    const a = anchorNow();
    R.mode = m; setupFlow();
    renderChapter(R.c, { para: a.i, off: a.off });
  }
  let saveT = 0;
  function progress() {
    if (!R.data) return;
    const nch = R.data.chapters.length, vp = $('#vp');
    let frac, atEnd;
    if (isScroll()) {
      const flow = $('#flow'); if (!flow || !vp) return;
      const ft = flow.offsetTop, fh = flow.offsetHeight;
      atEnd = vp.scrollTop + vp.clientHeight >= ft + fh - 4;
      frac = fh <= vp.clientHeight ? 1 : Math.max(0, Math.min(1, (vp.scrollTop - ft + vp.clientHeight) / fh));
    } else { frac = (R.page + 1) / R.pages; atEnd = R.page === R.pages - 1; }
    const last = R.c === nch - 1 && atEnd;
    const pct = last ? 1 : (R.chStart[R.c] + R.chLen[R.c] * frac) / R.total;
    const N = R.b.pages;
    const left = atEnd ? (R.c === nch - 1 ? 'последняя страница' : 'конец главы')
      : (() => { const m = Math.round(R.chLen[R.c] * (1 - frac) / 1100); return 'до конца главы ' + (m < 1 ? 'меньше минуты' : m + ' мин'); })();
    const lab = $('#rlabel'); if (lab) lab.textContent = `стр. ${Math.max(1, Math.min(N, Math.round(pct * N)))} из ${num(N)} · ${left}`;
    const bar = $('#rbar'), sk = $('#rseek');
    if (bar && !(sk && sk.classList.contains('on'))) bar.style.width = (pct * 100).toFixed(1) + '%';
    if (sk) sk.setAttribute('aria-valuenow', Math.round(pct * 100));
    clearTimeout(saveT);
    saveT = setTimeout(() => {
      if (!readerOpen) return;
      const b = Store.book(R.b.id); if (!b) return;
      R.b = b;
      const an = anchorNow();
      b.pos = { c: R.c, i: an.i, o: an.off, pct: Math.round(pct * 10000) / 10000 };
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
  function popWord(el) {
    const k = el.dataset.v, all = vocab(), m = all.find((x) => x.key === k && (x.lang || 'ru') === R.lang) || all.find((x) => x.key === k); if (!m) return;
    popAt(el, `<b>${esc(m.text)}</b>${m.tr ? ' — ' + esc(m.tr) : ' <span style="opacity:.6">— без перевода</span>'}${m.note ? `<div style="opacity:.75;font-size:13px;margin-top:4px">${esc(m.note)}</div>` : ''}<div class="acts"><button data-act="w-edit" data-id="${esc(m.id)}">Изменить</button><span style="opacity:.55;font-size:12px;align-self:center">${m.learned ? 'выучено' : 'шаг ' + (m.box || 0) + ' из 5'}</span></div>`);
  }
  function popFn(el) {
    const tx = (R.data.notes || [])[+el.dataset.fn]; if (!tx) return;
    popAt(el, `<div class="fnk">Сноска ${esc(el.dataset.l || '')}</div><div class="fnt">${esc(tx).replace(/\n/g, '<br>')}</div>`);
  }
  function popDict(w) {
    const k = +w.dataset.w;
    popAt(w, `<b>${esc(Dict.word(k))}</b> — ${esc(Dict.def(k))}. <span style="opacity:.65">Словарь старых слов</span>`);
  }
  function popMark(id, target) {
    const m = Store.S.marks.get(id); if (!m) return;
    const d = new Date(m.at || Date.now()), date = d.getDate() + ' ' + MONS[d.getMonth()];
    if (m.kind === 'n') popAt(target, `<div class="hw" style="color:var(--pencil)">${esc(m.note)}</div><div style="font:italic 500 13px/18px var(--tx);opacity:.8;color:var(--pencil)">— моя заметка, ${date}</div><div class="acts"><button data-act="mk-edit" data-id="${esc(m.id)}">Изменить</button><button data-act="mk-del" data-id="${esc(m.id)}">Стереть</button></div>`);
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
    let flow = $('#flow'); const vp = $('#vp'); if (!flow || !vp) return null;
    let el = null;
    const hit = document.elementFromPoint(x, y);
    if (hit && hit.closest && hit.closest('.cw.fpv') && !SEL.a) { setCur(hit.closest('.cw')); flow = $('#flow'); progress(); }
    if (hit && hit.closest && hit.closest('.fpv')) return null;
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
    if (!readerOpen || $('.ov:not(.closing)')) return;
    $$('#selbar').forEach((x) => x.remove());
    const info = selModel(); drawSel();
    if (!info || !R.selRect) { clearSel(); return; }
    R.sel = info; R.lastAct = Date.now();
    $$('#rpop').forEach((x) => x.remove());
    const el = document.createElement('div'); el.id = 'selbar'; el.className = 'selbar'; el.setAttribute('role', 'toolbar'); el.setAttribute('aria-label', 'Действия с выделенным текстом');
    const short = info.i === info.i2 && info.text.trim().split(/\s+/).length <= 4 && info.text.trim().length <= 60;
    el.innerHTML = short ? '<button data-act="sel-word">В словарь</button><button class="d" data-act="sel-save">Цитата</button><button data-act="sel-note">Заметка</button><button data-act="sel-copy" aria-label="Скопировать">Копия</button>'
      : '<button data-act="sel-save">Сохранить</button><button class="d" data-act="sel-share">Поделиться</button><button data-act="sel-note">Заметка</button><button data-act="sel-copy" aria-label="Скопировать">Копия</button>';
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

  // касание середины страницы прячет и возвращает шапку и низ; раскладка не меняется — текст не сдвигается
  function toggleBare() {
    R.bare = !R.bare; const rd = $('#rd'); if (rd) rd.classList.toggle('bare', R.bare);
    hidePops(); Store.saveProfile({ rdBare: R.bare }, { soft: true, quiet: true });
  }
  // ползунок: доля книги → глава, абзац и символ
  function seekPos(f) {
    const g = Math.max(0, Math.min(R.total - 1, f * R.total));
    let c = 0; for (let k = 0; k < R.chStart.length; k++) if (R.chStart[k] <= g) c = k;
    const ps = R.data.chapters[c].p; let rem = g - R.chStart[c], i = 0;
    for (; i < ps.length - 1; i++) { if (rem < ps[i].length) break; rem -= ps[i].length; }
    const code = (ps[i] || '').charCodeAt(0), kind = code >= 1 && code <= 3 ? 1 : 0;
    return { c, i, off: Math.max(0, Math.round(rem) - kind) };
  }
  function bindSeek() {
    const sk = $('#rseek'); if (!sk) return;
    let sd = null;
    const fr = (x) => { const r = $('.rtrack', sk).getBoundingClientRect(); return Math.max(0, Math.min(1, (x - r.left) / Math.max(1, r.width))); };
    const show = (f) => {
      const bar = $('#rbar'), tip = $('#rtip'); if (!bar || !tip || !R.data) return;
      bar.style.width = (f * 100).toFixed(2) + '%';
      const t = seekPos(f), ch = R.data.chapters[t.c], N = R.b.pages || 1;
      tip.textContent = `стр. ${Math.max(1, Math.min(N, Math.round(f * N)))}` + (R.data.chapters.length > 1 ? ' · ' + trunc(ch.t || (t.c === 0 ? 'Начало' : 'Глава ' + (t.c + 1)), 26) : '');
      const tr = $('.rtrack', sk).getBoundingClientRect(), sr = sk.getBoundingClientRect(), tw = tip.offsetWidth;
      tip.style.left = Math.max(tw / 2 + 2, Math.min(sr.width - tw / 2 - 2, tr.left - sr.left + f * tr.width)) + 'px';
    };
    sk.addEventListener('pointerdown', (e) => {
      if (!R.data || (e.pointerType === 'mouse' && e.button !== 0)) return;
      e.preventDefault(); e.stopPropagation(); R.lastAct = Date.now();
      sd = { f: fr(e.clientX) }; try { sk.setPointerCapture(e.pointerId); } catch (er) {}
      sk.classList.add('on'); hidePops(); show(sd.f);
    });
    sk.addEventListener('pointermove', (e) => { if (!sd) return; sd.f = fr(e.clientX); show(sd.f); });
    sk.addEventListener('pointerup', () => {
      if (!sd) return; const f = sd.f; sd = null; sk.classList.remove('on');
      const t = seekPos(f); renderChapter(t.c, { para: t.i, off: t.off });
    });
    sk.addEventListener('pointercancel', () => { sd = null; sk.classList.remove('on'); progress(); });
    sk.addEventListener('keydown', (e) => {
      if (!R.data || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
      e.preventDefault(); e.stopPropagation();
      const cur = (+sk.getAttribute('aria-valuenow') || 0) / 100, f = Math.max(0, Math.min(1, cur + (e.key === 'ArrowRight' ? 0.01 : -0.01)));
      const t = seekPos(f); renderChapter(t.c, { para: t.i, off: t.off });
    });
  }
  function bindReader() {
    const vp = $('#vp');
    R.ro = new ResizeObserver((en) => {
      const r = en[0] && en[0].contentRect;
      if (r) { const k = Math.round(r.width) + 'x' + Math.round(r.height); if (k === R.vsz) return; const first = !R.vsz; R.vsz = k; if (first) return; }
      clearTimeout(R.rot); R.rot = setTimeout(relayoutKeep, 160);
    });
    if (document.fonts && document.fonts.addEventListener && !R.fontHook) { R.fontHook = true; document.fonts.addEventListener('loadingdone', () => { if (readerOpen && R.data) { clearTimeout(R.rot); R.rot = setTimeout(relayoutKeep, 120); } }); }
    bindSeek();
    vp.addEventListener('touchstart', () => { R.touch = true; }, { passive: true });
    const tUp = () => { R.touch = false; if (contCh()) { clearTimeout(R.ct); R.ct = setTimeout(contIdle, 300); } };
    vp.addEventListener('touchend', tUp, { passive: true }); vp.addEventListener('touchcancel', tUp, { passive: true });
    R.ro.observe(vp);
    vp.addEventListener('click', (e) => {
      if (Date.now() - R.noClick < 450 || !R.data) return;
      if (e.target.closest('[data-act],.shd')) return;
      if (SEL.a) { clearSel(); return; }
      const fnt = e.target.closest('.fn'); if (fnt) { popFn(fnt); return; }
      const vw = e.target.closest('.vw'); if (vw) { popWord(vw); return; }
      const w = e.target.closest('.ow'); if (w) { popDict(w); return; }
      const m = e.target.closest('[data-m]'); if (m) { popMark(m.dataset.m, m); return; }
      if ($('#rpop')) { hidePops(); return; }
      if (isScroll()) { toggleBare(); return; }
      const r = vp.getBoundingClientRect(), x = e.clientX - r.left;
      if (x < r.width * 0.3) prev(); else if (x > r.width * 0.7) next(); else toggleBare();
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
        if (contCh()) { contScroll(); clearTimeout(R.ct); R.ct = setTimeout(contIdle, 300); }
        progress();
        if (SEL.a) { drawSel(); const sb = $('#selbar'); if (sb) placeSelBar(sb); }
      });
    }, { passive: true });
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { if ($('.ov:not(.closing)')) { closeSheet(); return; } if (SEL.a) { clearSel(); return; } if ($('#rpop,#selbar')) { hidePops(); return; } }
    if (!readerOpen || $('.ov:not(.closing)') || /INPUT|TEXTAREA/.test((document.activeElement || {}).tagName || '') || !R.data) return;
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'c' && R.sel) { e.preventDefault(); copy(R.sel.text); return; }
    if (['ArrowRight', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); next(); }
    else if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); prev(); }
  });
  function tocSheet() {
    if (!R.data) return;
    const ch = R.data.chapters;
    sheet(`<h2>${esc(R.b.title)}</h2><p class="sub">${esc(R.b.author)}${R.b.author ? ' · ' : ''}${ch.length} ${pl(ch.length, 'глава', 'главы', 'глав')}</p>
      <div class="toc">${ch.map((c, i) => `<button data-act="toc" data-k="${i}" aria-current="${i === R.c}"><span>${esc(c.t || (i === 0 ? 'Начало' : 'Глава ' + (i + 1)))}</span><small>${Math.round(R.chStart[i] / R.total * 100)}%</small></button>`).join('')}</div>
      <button class="btn s sm" data-act="rd-finish">Книга дочитана — поставить на полку</button>`, 'Оглавление');
    const sh = $('.ov:not(.closing) .sheet'), cur = sh && $('.toc [aria-current=true]', sh);
    if (cur) sh.scrollTop = Math.max(0, cur.offsetTop - (sh.clientHeight - cur.offsetHeight) / 2);
  }
  function noteSheet(sel, mark) {
    R.noteFor = { sel, mark };
    sheet(`<h2>Заметка на полях</h2><p style="font:italic 500 15px/21px var(--tx);opacity:.8">«${esc(trunc((mark || sel).text, 220))}»</p>
      <textarea id="nt" class="txa" rows="3" maxlength="500" style="font:italic 500 17px/24px var(--tx)" placeholder="Пиши, как карандашом…">${esc(mark ? mark.note : '')}</textarea>
      <div class="btns"><button class="btn s sm" data-act="sheet-close">Отмена</button><button class="btn p sm" data-act="note-save">Сохранить</button></div>`, 'Заметка');
    setTimeout(() => { const t = $('#nt'); if (t) t.focus(); }, 50);
  }

  // ======================= ДЕЙСТВИЯ =======================
  const fileIn = $('#file');
  const ACT = {
    tab(a) {
      const t = a.dataset.tab;
      closeSheet();
      if (t === 'read') { const n = nightBooks(); if (n.length) openReader(n[0].id); else go('import', { imp: { stage: 'pick' } }); return; }
      go(t);
    },
    import(a) { const f = a.dataset.focus; go('import', { imp: { stage: 'pick' } }); if (f) { const go2 = (n) => { const c = $(f === 'originals' ? '#originals' : '#classics'); if (c) c.scrollIntoView({ behavior: 'smooth' }); else if (n) setTimeout(() => go2(n - 1), 300); }; setTimeout(() => go2(6), 300); } },
    'imp-close'() { go('shelf'); },
    'imp-stand'() { go('shelf'); },
    'pick-file'() { fileIn.value = ''; fileIn.click(); },
    async classic(a) {
      const list = await loadClassics(), c = list.find((x) => x.id === a.dataset.k); if (!c) return;
      closeSheet();
      const had = Store.books().find((b) => b.classic === c.id); if (had) { go('book', { id: had.id }); return; }
      // книга уже отмечена или лежит без текста — просто прикладываем к ней текст
      const wid = CL_WORK[c.id], pb = wid && Store.books().find((x) => x.paper && workOf(x) === wid);
      if (pb) { Object.assign(pb, { classic: c.id, paper: false, fmt: 'classic', chars: c.chars, pages: Math.max(1, Math.round(c.chars / 1800)) }); Store.saveBook(pb); go('book', { id: pb.id }); toast('Текст книги добавлен'); return; }
      const b = newBook({ title: c.title, author: c.author, chars: c.chars, fmt: 'classic', classic: c.id }); if (c.lang) b.lang = c.lang;
      Store.saveBook(b); makeCover(b);
    },
    'imp-sill'(a) { const b = Store.book(a.dataset.id); if (!b) return; b.status = 'sill'; Store.saveBook(b); go('shelf'); toast('Книга легла на подоконник'); },
    // подборки
    'col-open'(a) { closeSheet(); go('col', { id: a.dataset.k }); },
    pin3d(a) { pin3dSheet(a.dataset.k); },
    'col-new'(a) { colEditSheet(null); EB.ce.addBook = a.dataset.id || null; },
    'col-edit'(a) { colEditSheet(a.dataset.k); },
    'ce-e'(a) { EB.ce.e = a.dataset.k; $$('[data-act="ce-e"]').forEach((x) => x.setAttribute('aria-pressed', x.dataset.k === EB.ce.e)); },
    'ce-c'(a) { EB.ce.c = a.dataset.k; $$('[data-act="ce-c"]').forEach((x) => x.setAttribute('aria-pressed', x.dataset.k === EB.ce.c)); $$('[data-act="ce-e"]').forEach((x) => { x.innerHTML = pinSVG(x.dataset.k, EB.ce.c, true, 40); }); },
    'ce-save'() {
      const t = ($('#ce-t').value || '').trim().slice(0, 40), sub = ($('#ce-s').value || '').trim().slice(0, 80);
      if (!t) { toast('Назови подборку'); $('#ce-t').focus(); return; }
      let cols = [...(P().cols || [])], k = EB.ce.k;
      if (k) cols = cols.map((c) => c.k === k ? { ...c, t, s: sub, e: EB.ce.e, c: EB.ce.c } : c);
      else { k = newId('u'); cols.push({ k, t, s: sub, e: EB.ce.e, c: EB.ce.c, w: [] }); }
      Store.saveProfile({ cols }, { quiet: true });
      const ab = EB.ce.addBook && Store.book(EB.ce.addBook);
      if (ab) addToCol(k, ensureWork(ab));
      closeSheet(); go('col', { id: k });
    },
    'ce-del'(a) {
      if (!EB.ce.armed) { EB.ce.armed = true; a.textContent = 'Удалить подборку? Книги останутся. Нажми ещё раз'; return; }
      const k = EB.ce.k, bd = { ...(P().badges || {}) };
      bd[k] = undefined;
      Store.saveProfile({ cols: (P().cols || []).filter((c) => c.k !== k), badges: JSON.parse(JSON.stringify(bd)) }, { quiet: true });
      closeSheet(); go('cols'); toast('Подборка удалена');
    },
    'col-add'(a) { colAddSheet(a.dataset.k); },
    'ca-book'(a) { const b = Store.book(a.dataset.id); if (!b) return; addToCol(a.dataset.k, ensureWork(b)); pendingRender = true; colAddSheet(a.dataset.k); afterChange('Добавлено'); },
    'ca-work'(a) { addToCol(a.dataset.k, a.dataset.id); pendingRender = true; colAddSheet(a.dataset.k, ($('#ca-q') || {}).value || ''); afterChange('Добавлено'); },
    'ca-free'(a) {
      const t = ($('#ca-t').value || '').trim().slice(0, 120), au = ($('#ca-a').value || '').trim().slice(0, 80);
      if (!t) { toast('Напиши название'); $('#ca-t').focus(); return; }
      const wid = matchWork(t, au) || (() => { const id = newId('w'), works = { ...(P().works || {}) }; works[id] = { id, t, a: au, y: null, p: 250 }; Store.saveProfile({ works }, { quiet: true }); return id; })();
      addToCol(a.dataset.k, wid); pendingRender = true; colAddSheet(a.dataset.k); toast('Добавлено');
    },
    'tc-pick'(a) { const b = Store.book(a.dataset.id), c = colById(a.dataset.k); if (!b || !c) return; addToCol(c.k, ensureWork(b)); closeSheet(); afterChange(`Добавлено в «${c.t}»`); },
    work(a) { workSheet(a.dataset.k, a.dataset.c); },
    'w-done'(a) { doneSheet(a.dataset.k || null, a.dataset.id || null); },
    'wd-save'(a) {
      const d = $('#wd-d').value || today(), pages = Math.max(1, Math.min(9999, Math.round(+$('#wd-p').value || 0) || 200));
      if (d > today()) { toast('Эта дата ещё не наступила'); return; }
      const wid = a.dataset.k || null, w = workById(wid);
      let b = a.dataset.id ? Store.book(a.dataset.id) : wid ? workMap().get(wid) : null;
      if (!b) { if (!w) return; b = paperBook(w, { pages, chars: pages * 1800 }); }
      else if (b.paper) { b.pages = pages; b.chars = pages * 1800; }
      const was = isShelf(b);
      Object.assign(b, { status: 'shelf', reads: Math.max(1, b.reads || 0), finished: was && b.finished ? b.finished : d, year: was && b.year ? b.year : yearOf(d), re: false, pos: { ...(b.pos || {}), pct: 1 } });
      if (!b.started) b.started = d;
      Store.saveBook(b); ui.sel = b.id;
      closeSheet(); afterChange(`На полке · ${MON1[pday(d).getMonth()].toLowerCase()} ${yearOf(d)}`);
    },
    'w-sill'(a) {
      const wid = a.dataset.k, w = workById(wid); if (!w) return;
      const b = workMap().get(wid);
      if (b) { if (isShelf(b)) return; b.status = 'sill'; Store.saveBook(b); }
      else Store.saveBook(paperBook(w));
      closeSheet(); toast('Лежит на подоконнике');
    },
    'w-link'(a) { linkSheet(a.dataset.k); },
    'w-linkto'(a) { const b = Store.book(a.dataset.id); if (!b) return; linkBook(b, a.dataset.k); closeSheet(); afterChange('Книги связаны'); },
    'w-rm'(a) { const k = a.dataset.c, wid = a.dataset.k; Store.saveProfile({ cols: (P().cols || []).map((c) => c.k === k ? { ...c, w: c.w.filter((x) => x !== wid) } : c) }); closeSheet(); toast('Убрано из подборки'); },
    'up-text'(a) { ui.into = a.dataset.id; ui.forWork = null; closeSheet(); fileIn.value = ''; fileIn.click(); },
    'up-new'(a) { ui.forWork = a.dataset.k; ui.into = null; closeSheet(); fileIn.value = ''; fileIn.click(); },
    'eb-work'(a) { workPickSheet(a.dataset.id); },
    'wp-pick'(a) { const b = Store.book(a.dataset.id); if (!b) return; linkBook(b, a.dataset.k); closeSheet(); afterChange('Книга в подборках'); },
    'wp-none'(a) { const b = Store.book(a.dataset.id); if (!b) return; b.work = '-'; Store.saveBook(b); closeSheet(); toast('Связь убрана'); },
    'eb-tocol'(a) { toColSheet(a.dataset.id); },
    'eb-sill'() { const b = Store.book(EB.id); if (!b) return; b.status = 'sill'; closeSheet(); Store.saveBook(b); go('shelf'); toast('Книга на подоконнике'); },
    'eb-night'() { const b = Store.book(EB.id); if (!b) return; b.status = 'night'; b.opened = Date.now(); closeSheet(); Store.saveBook(b); go('shelf'); toast('Книга на тумбочке'); },
    mobj(a) { const m = +a.dataset.k, y = +a.dataset.y, n = shelfBooks().filter((b) => b.finished && pday(b.finished).getMonth() === m && (b.year || yearOf(b.finished)) === y).length; toast(`${MON1[m]} ${y}: ${n} ${pl(n, 'книга', 'книги', 'книг')}`); },
    'go-back'() { const bk = V.back; if (bk) go(bk.name, { id: bk.id }); else go('shelf'); },
    'imp-color'() { const b = Store.book(V.imp.id); if (!b) return; b.color = COLORS[(COLORS.indexOf(b.color) + 1) % NC]; Store.saveBook(b, { soft: true, quiet: true }); $('#bigc').style.backgroundColor = b.color; $('#bigs').style.background = b.color; },
    'cov-yes'(el) { const b = Store.book(el.dataset.id), k = b && covCand(b); if (!k) return; Object.assign(b, { cov: k, ill: true, color: COV[k].c }); ui.cvKey = null; Store.saveBook(b, { soft: true, quiet: true }); render(); },
    'cov-no'(el) { const b = Store.book(el.dataset.id); if (!b) return; b.ill = false; Store.saveBook(b, { soft: true, quiet: true }); render(); },
    'imp-art'() { const b = Store.book(V.imp.id); if (!b) return; b.art = (artOf(b) + 1) % ARTS; Store.saveBook(b, { soft: true, quiet: true }); const a = $('#bigc .art'); if (a) a.outerHTML = artSVG(b); },
    'imp-mark'() { const b = Store.book(V.imp.id); if (!b) return; b.mark = MARKS[(MARKS.indexOf(b.mark) + 1) % MARKS.length]; Store.saveBook(b, { soft: true, quiet: true }); $('#bigs .mk').className = 'mk ' + b.mark; },
    sort(a) { ui.sort = a.dataset.k; ls.set('sort2', ui.sort); closeSheet(); render(); },
    'sort-menu'() { sheet(`<h2>Как расставить книги</h2><div class="cls">${SORTS.map(([k, l]) => `<button class="cl opt1" data-act="sort" data-k="${k}" aria-pressed="${ui.sort === k}"><span><b>${l}</b><small>${SORT_D[k]}</small></span><em>${ui.sort === k ? '✓' : ''}</em></button>`).join('')}</div>`, 'Сортировка'); },
    mv(a) { moveBook(a.dataset.id, a.dataset.k); },
    pick(a) {
      const id = a.dataset.id;
      if (ui.sel === id) { go('book', { id }); return; }
      ui.sel = id;
      $$('.spine').forEach((s) => { const on = s.dataset.id === id; s.classList.toggle('sel', on); s.setAttribute('aria-pressed', on); });
      const card = $('#selcard'); if (card) card.outerHTML = selCardHTML(Store.book(id));
    },
    'open-book'(a) { go('book', { id: a.dataset.id }); },
    'go-shelf'() { go('shelf'); },
    flip() { V.flipped = !V.flipped; ls.set('flipped', 1); const f = $('.flip'); if (B3 && f) { B3.flipTo(); f.classList.toggle('on', V.flipped); $('.flipbtn').setAttribute('aria-label', V.flipped ? 'Показать обложку' : 'Перевернуть книгу'); return; } if (f) { f.classList.toggle('on', V.flipped); $('.flipbtn').setAttribute('aria-label', V.flipped ? 'Показать обложку' : 'Перевернуть книгу'); } },
    read(a) { openReader(a.dataset.id); },
    reread(a) {
      const b = Store.book(a.dataset.id); if (!b) return;
      if (!isRe(b)) { b.re = true; b.pos = { c: 0, i: 0, pct: 0 }; b.reStart = today(); b.reMin0 = b.minutes || 0; Store.saveBook(b); }
      openReader(b.id);
    },
    forest() { go('forest'); },
    tree(a) { showTree(a.dataset.id); },
    'tree-step'(a) { const ts = forestTrees(), i = ts.findIndex((t) => t.b.id === FS.id), j = (i + Number(a.dataset.k) + ts.length) % ts.length; if (ts[j]) showTree(ts[j].b.id); },
    'sill-list'() {
      const n = sillBooks();
      sheet(`<h2>На подоконнике</h2><div class="cls">${n.map((b) => `<button class="cl" data-act="open-book-s" data-id="${esc(b.id)}"><span class="mc" style="background:${esc(b.color)}">${artSVG(b)}</span><span><b>${esc(b.title)}</b><small>${esc(b.author || '')}</small></span><em>›</em></button>`).join('')}</div>`, 'На подоконнике');
    },
    'stand-list'() {
      const n = nightBooks();
      sheet(`<h2>В ящике тумбочки</h2><div class="cls">${n.map((b) => `<button class="cl" data-act="open-book-s" data-id="${esc(b.id)}"><span class="mc" style="background:${esc(b.color)}">${artSVG(b)}</span><span><b>${esc(b.title)}</b><small>${esc(b.author)}${b.author ? ' · ' : ''}${pctOf(b)}%</small></span><em>›</em></button>`).join('')}</div>`, 'На тумбочке');
    },
    'open-book-s'(a) { const from = V.name === 'col' ? { name: 'col', id: V.id, label: 'Подборка' } : null; closeSheet(); go('book', { id: a.dataset.id, back: from }); },
    'edit-book'(a) { editSheet(a.dataset.id); },
    'eb-rate'(a) { EB.rating = +a.dataset.k; $$('[data-act="eb-rate"] i').forEach((x, k) => x.classList.toggle('on', k < EB.rating)); },
    'eb-color'(a) { EB.color = a.dataset.k; const ab = $('.artbtn'); if (ab) ab.style.background = EB.color; $$('.mkb').forEach((x) => { x.style.background = EB.color; }); $$('[data-act="eb-color"]').forEach((x) => x.setAttribute('aria-pressed', x.dataset.k === EB.color)); },
    'eb-art'(a) {
      const d = a.dataset.k === '-1' ? -1 : 1, bk = Store.book(EB.id), hasIll = !!covCand(bk);
      // по кругу: рисунок (если есть) → узоры
      let p = hasIll && (EB.ill === true || (EB.ill !== false && illOf(bk))) ? -1 : artOf({ id: EB.id, art: EB.art });
      const lo = hasIll ? -1 : 0, n = ARTS - lo;
      p = ((p - lo + d) % n + n) % n + lo;
      if (p === -1) EB.ill = true; else { EB.ill = false; EB.art = p; }
      const pv = { ...bk, art: EB.art, ill: EB.ill };
      const sv = $('.artbtn .art'); if (sv) sv.outerHTML = artSVG(pv); const nn = $('#eb-artn'); if (nn) nn.textContent = p === -1 ? 'рисунок' : ARTN[EB.art];
    },
    'eb-mark'(a) { EB.mark = a.dataset.k; $$('[data-act="eb-mark"]').forEach((x) => x.setAttribute('aria-pressed', x.dataset.k === EB.mark)); },
    'eb-save'() {
      const b = Store.book(EB.id); if (!b) return;
      b.title = ($('#eb-t').value.trim() || b.title).slice(0, 160); b.author = $('#eb-a').value.trim().slice(0, 120);
      b.color = EB.color; b.mark = EB.mark; if (EB.art != null) b.art = EB.art;
      if (EB.ill === false) b.ill = false; else if (EB.ill === true) { b.ill = true; const ck = covCand(b); if (ck) b.cov = ck; }
      if ($('#eb-r')) { b.rating = EB.rating; b.review = $('#eb-r').value.trim(); }
      closeSheet(); Store.saveBook(b); toast('Сохранено');
    },
    'eb-unshelf'() { const b = Store.book(EB.id); if (!b) return; Object.assign(b, { status: b.paper ? 'sill' : 'night', reads: 0, re: false, finished: null, last: null, year: null }); closeSheet(); Store.saveBook(b); go('shelf'); toast('Книга снова на тумбочке'); },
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
      const wid = workOf(b);
      if (wid) {
        const won = checkBadges(), m = workMap();
        V.fin.badges = won;
        const open = colsOfWork(wid).map((c) => ({ c, st: colStat(c, m) })).filter((x) => x.st.all && x.st.done < x.st.all).sort((a, c) => c.st.done / c.st.all - a.st.done / a.st.all)[0];
        if (open) V.fin.col = { t: open.c.t, done: open.st.done, all: open.st.all };
      }
      V.fin.placed = true; render();
    },
    rate(a) { const b = Store.book(V.fin.id); if (!b) return; b.rating = +a.dataset.k; Store.saveBook(b, { soft: true, quiet: true }); $$('[data-act="rate"] i').forEach((x, k) => x.classList.toggle('on', k < b.rating)); },
    'fin-done'() {
      const b = Store.book(V.fin.id); if (b) { b.review = ($('#fin-rev') || {}).value?.trim() || b.review || ''; Store.saveBook(b); }
      const nb = (V.fin.badges || []).filter((k) => !pinsOf()[k] && !(V.fin.seenB || []).includes(k));
      ui.sel = V.fin.id; go('shelf'); if (nb.length) setTimeout(() => pinSheet(nb), 350);
    },
    'badge-card'(a) { if (V.name === 'finished' && V.fin) V.fin.seenB = (V.fin.seenB || []).concat(a.dataset.k); BQ.length = 0; badgeCard(a.dataset.k); },
    'bc-pin'(a) {
      const k = a.dataset.k; pinTo(k); closeSheet();
      if (BQ.length) return nextBadge();
      if (V.name === 'finished') { toast('Значок на сумке'); return; }
      if (V.name !== 'cols') go('cols'); else render();
      setTimeout(() => { const t = $('#tote'); if (t) t.scrollIntoView({ block: 'center', behavior: reduceMo() ? 'auto' : 'smooth' }); }, 60);
    },
    'bc-keep'() { closeSheet(); nextBadge(); if (V.name === 'cols') render(); },
    'bc-unpin'(a) { const pins = { ...pinsOf() }; delete pins[a.dataset.k]; Store.saveProfile({ pins }, { quiet: true }); closeSheet(); if (V.name === 'cols') render(); },
    'tote-go'(el) {
      const a = ($('svg', el) || el).getBoundingClientRect();
      go('cols');
      const t = $('#tote'), sc = $('.scr'); if (!t || reduceMo()) return;
      const b = t.getBoundingClientRect(); if (!b.width) return;
      if (sc) { sc.classList.remove('enter'); [...sc.children].forEach((x) => { if (x !== t) x.style.animation = 'fadein .4s ease .25s both'; }); }
      const k = a.width / b.width, dx = a.left + a.width / 2 - (b.left + b.width / 2), dy = a.bottom - k * b.height / 2 - (b.top + b.height / 2);
      t.style.cssText = `transition:none;transform:translate(${dx}px,${dy}px) scale(${k});z-index:5`;
      t.getBoundingClientRect();
      requestAnimationFrame(() => { t.style.transition = 'transform .72s cubic-bezier(.4,0,.2,1)'; t.style.transform = ''; setTimeout(() => { t.style.cssText = ''; }, 760); });
    },
    'tote-flip'() { ui.tside = ui.tside ? 0 : 1; const t = $('#tbag'); if (t) t.classList.toggle('flip', !!ui.tside); const n = $('.tsn'); if (n) n.textContent = ui.tside ? 'изнанка' : 'лицо'; },
    'cards-list'() { cardsSheet(); },
    retro() { const on = !P().retro; if (on && !R3.ok()) { toast('Это устройство не тянет 3D'); return; } Store.saveProfile({ retro: on }); },
    qf(a) { ui.qf = a.dataset.k; render(); },
    quote(a) {
      const m = Store.S.marks.get(a.dataset.id), b = m && Store.book(m.book); if (!m || !b) return;
      sheet(`${m.kind === 'n' ? `<div style="font:italic 600 18px/24px var(--tx)">${esc(m.note)}</div>` : ''}<p style="font:italic 500 17px/25px var(--tx)">«${esc(m.text)}»</p><p class="sub">${esc(b.title)}${b.author ? ' · ' + esc(b.author) : ''}</p>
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
    'sel-word'() {
      const s = R.sel; if (!s) return;
      const w = cleanWord(s.text); if (!w) { clearSel(); return; }
      const k = wkey(w), lang = R.lang || 'ru';
      const had = vocab().find((m) => m.key === k && (m.lang || 'ru') === lang);
      hidePops(); clearSel();
      if (had) { wordSheet(had); return; }
      const raw = R.data.chapters[s.c].p[s.i] || '', kind = /^[\u0001-\u0003]/.test(raw) ? 1 : 0, text = raw.slice(kind);
      const ctx = sentenceAt(text, s.off, s.off2 != null ? s.off2 : s.off + s.text.length);
      let tr = '';
      if (lang === 'ru') { const d = Dict.find(w)[0]; if (d) tr = Dict.def(d.k); }
      wordSheet({ id: newId('m'), kind: 'w', book: null, src: R.b.id, title: R.b.title, lang, text: w, key: k, ctx, c: s.c, i: s.i, off: s.off, tr, note: '', at: Date.now(), box: 0, due: Store.today() });
    },
    async 'w-sug'(a) {
      const m = ui.wd; if (!m || a.disabled) return;
      const lab = a.querySelector('span') || a;
      a.disabled = true; lab.textContent = 'Ищу перевод…';
      const tr = await suggestTr(m.text, m.lang || 'ru'), inp = $('#w-tr');
      if (tr && inp) { inp.value = inp.value.trim() ? inp.value.trim() + '; ' + tr : tr; inp.classList.add('flash'); lab.textContent = 'Готово — поправь, если нужно'; }
      else lab.textContent = m.lang === 'ru' ? 'В словаре старых слов нет — загляни в Викисловарь' : 'Нет связи — открой переводчик';
      setTimeout(() => { if (a.isConnected) { a.disabled = false; lab.textContent = 'Подсказать перевод'; } }, 3200);
    },
    'w-save'() {
      const m = ui.wd; if (!m) return;
      const tr = (($('#w-tr') || {}).value || '').trim(), note = (($('#w-note') || {}).value || '').trim(), isNew = !Store.S.marks.has(m.id);
      Store.saveMark({ ...m, tr, note });
      ui.wd = null; closeSheet();
      if (readerOpen) rerenderSame();
      toast(isNew ? 'Слово в словаре. В тексте оно теперь подчёркнуто' : 'Сохранено');
    },
    'w-edit'(a) { const m = Store.S.marks.get(a.dataset.id); if (!m) return; hidePops(); wordSheet(m); },
    'w-del'(a) {
      const m = ui.wd; if (!m) return;
      if (a.dataset.armed !== '1') { a.dataset.armed = '1'; a.textContent = 'Нажми ещё раз, чтобы удалить'; return; }
      Store.deleteMark(m.id); ui.wd = null; closeSheet();
      if (readerOpen) rerenderSame();
    },
    'w-goto'() {
      const m = ui.wd; if (!m) return; const b = Store.book(m.src); if (!b) return;
      closeSheet();
      if (readerOpen && R.b.id === b.id && R.data) { renderChapter(m.c, { para: m.i }); return; }
      b.pos = { ...(b.pos || {}), c: m.c, i: m.i }; Store.saveBook(b, { quiet: true });
      if (readerOpen) closeReader(false);
      openReader(b.id);
    },
    'w-review'() {
      const due = vocab().filter(isDue).filter((m) => ui.wl === 'all' || (m.lang || 'ru') === ui.wl).sort((a, b) => String(a.due || '').localeCompare(String(b.due || '')) || a.at - b.at).slice(0, 20);
      if (!due.length) return;
      RV = { q: due.map((m) => m.id), k: 0, ok: 0, bad: 0, again: new Set(), open: false };
      rvShow();
    },
    'rv-flip'(a) { a.classList.toggle('on'); const b = $('#rvb'); if (b) { b.classList.add('on'); b.removeAttribute('aria-hidden'); } },
    'rv-a'(a) {
      if (!RV) return;
      const id = RV.q[RV.k], m = Store.S.marks.get(id), ok = a.dataset.k === '1';
      if (m) {
        if (ok) { const box = Math.min(5, (m.box || 0) + 1); Store.saveMark({ ...m, box, due: addDays(BOXD[box]), learned: box >= 5, seen: Date.now() }); RV.ok++; }
        else { Store.saveMark({ ...m, box: 0, due: Store.today(), learned: false, seen: Date.now() }); RV.bad++; if (!RV.again.has(id)) { RV.again.add(id); RV.q.push(id); } }
      }
      RV.k++; pendingRender = true; rvShow();
    },
    nbseg(a) { if ((a.dataset.k === 'w' ? 'w' : 'q') === ui.nb) return; ui.nb = a.dataset.k === 'w' ? 'w' : 'q'; ls.set('nb', ui.nb); const sc = $('#screen'); if (sc) sc.dataset.v = 'nb'; render(); },
    wl(a) { ui.wl = a.dataset.k; render(); },
    'rd-ch'(a) { const d = +a.dataset.k; if (R.data) renderChapter(R.c + d, d > 0 ? { page: 0 } : { last: true }); },
    flowm(a) { const k = a.dataset.k === 'scroll' ? 'scroll' : 'page'; Store.saveProfile({ flowMode: k }, { soft: true, quiet: true }); $$('[data-act="flowm"]').forEach((x) => x.setAttribute('aria-pressed', x.dataset.k === k)); const co = $('#chopt'); if (co) co.hidden = k !== 'scroll'; if (readerOpen) setMode(k); else pendingRender = true; },
    chm(a) {
      const k = a.dataset.k === '1'; Store.saveProfile({ chapBtn: k }, { soft: true, quiet: true });
      $$('[data-act="chm"]').forEach((x) => x.setAttribute('aria-pressed', (x.dataset.k === '1') === k));
      if (readerOpen && isScroll() && R.data) { const an = anchorNow(); setupFlow(); fillFlow(); scrollToAnchor(an); progress(); }
    },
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
    if (Date.now() < DR.noClick) { e.preventDefault(); return; }
    const a = e.target.closest('[data-act]');
    if (!a || !app.contains(a) || a.disabled) return;
    const f = ACT[a.dataset.act]; if (!f) return;
    e.preventDefault();
    try { const r = f(a, e); if (r && r.catch) r.catch((err) => { console.error(err); toast('Что-то пошло не так'); }); } catch (err) { console.error(err); toast('Что-то пошло не так'); }
  });
  app.addEventListener('pointerdown', (e) => { if (e.target.closest('#selbar')) e.preventDefault(); });
  // системное выделение (с «лупой») — только в полях ввода; картинки не тащатся и не выделяются
  const editable = (n) => { const el = n && (n.nodeType === 1 ? n : n.parentElement); return !!(el && el.closest('input,textarea,[contenteditable="true"]')); };
  document.addEventListener('selectstart', (e) => { if (!editable(e.target)) e.preventDefault(); });
  document.addEventListener('dragstart', (e) => { if (!editable(e.target)) e.preventDefault(); });
  document.addEventListener('contextmenu', (e) => { if (!editable(e.target) && !e.target.closest('#cardimg')) e.preventDefault(); });
  const txi = (on) => { try { const h = window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.textInput; if (h) h.postMessage(on); } catch (e) { /* не iOS */ } };
  document.addEventListener('focusin', (e) => { if (editable(e.target)) txi(true); });
  document.addEventListener('focusout', () => setTimeout(() => { if (!editable(document.activeElement)) txi(false); }, 80));
  app.addEventListener('input', (e) => {
    const t = e.target;
    if (t.id === 'p-ini' || t.id === 'p-sign') {
      Store.saveProfile(t.id === 'p-ini' ? { initials: t.value.toUpperCase().slice(0, 4) } : { sign: t.value.slice(0, 40) }, { soft: true, quiet: true });
      const st = $('#stamp'); if (st) st.innerHTML = stampHTML(112);
    } else if (t.id === 'wp-q') { const l = $('#wp-list'); if (l) l.innerHTML = workPickList(t.dataset.id, t.value);
    } else if (t.id === 'ca-q') { const l = $('#ca-list'); if (l) l.innerHTML = colAddList(t.dataset.k, t.value);
    } else if ((t.id === 'imp-t' || t.id === 'imp-a') && V.imp && V.imp.id) {
      const b = Store.book(V.imp.id); if (!b) return;
      if (t.id === 'imp-t') { b.title = t.value.slice(0, 160) || 'Без названия'; const bt = $('#bc-t'); bt.textContent = cvT(b.title); fitTitles(bt.parentNode.parentNode); } else { b.author = t.value.slice(0, 120); $('#bc-a').textContent = cvA(b.author); }
      Store.saveBook(b, { soft: true, quiet: true });
    }
  });
  app.addEventListener('focusout', () => setTimeout(() => { if (pendingRender && !(document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName)) && !$('.ov:not(.closing)')) render(); }, 50));
  fileIn.addEventListener('change', () => { if (fileIn.files && fileIn.files[0]) importFile(fileIn.files[0]); });
  app.addEventListener('dragover', (e) => { const d = e.target.closest('.drop'); if (d) { e.preventDefault(); d.classList.add('over'); } });
  app.addEventListener('dragleave', (e) => { const d = e.target.closest('.drop'); if (d) d.classList.remove('over'); });
  app.addEventListener('drop', (e) => { const d = e.target.closest('.drop'); if (!d) return; e.preventDefault(); d.classList.remove('over'); const f = e.dataTransfer && e.dataTransfer.files[0]; if (f) importFile(f); });
  const onHash = () => {
    const h = location.hash.slice(1);
    if (readerOpen && h !== 'reading') { closeReader(false); }
    if (h === 'reading') { if (!readerOpen) { const n = nightBooks(); if (n.length) openReader(n[0].id); } return; }
    if (h === 'quotes' || h === 'profile' || h === 'cols') { if (V.name !== h) go(h); }
    else if (!readerOpen && (V.name === 'quotes' || V.name === 'profile' || V.name === 'cols')) go('shelf');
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
    if ((ae && app.contains(ae) && /INPUT|TEXTAREA/.test(ae.tagName)) || $('.ov:not(.closing)') || (V.name === 'import' && V.imp && V.imp.stage !== 'pick')) { pendingRender = true; return; }
    render();
  });
  // старт
  const h0 = location.hash.slice(1);
  if (h0 === 'quotes' || h0 === 'profile' || h0 === 'cols') V.name = h0;
  let rsT = 0, lastW = app.clientWidth;
  window.addEventListener('resize', () => {
    clearTimeout(rsT);
    rsT = setTimeout(() => {
      if (app.clientWidth === lastW) return; lastW = app.clientWidth;
      if (readerOpen || $('.ov:not(.closing)') || /INPUT|TEXTAREA/.test((document.activeElement || {}).tagName || '')) return;
      render();
    }, 200);
  });
  if (document.fonts) { document.fonts.ready.then(() => fitTitles()); document.fonts.addEventListener && document.fonts.addEventListener("loadingdone", () => fitTitles()); }
  Store.init().then(() => {
    if (h0 === 'reading') { const n = nightBooks(); if (n.length) openReader(n[0].id); }
  });
  render();
}
