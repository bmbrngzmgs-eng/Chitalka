'use strict';
/* Фотоплан: отбор фото на печать и в канал, подборки, случайный план публикаций. */

const DAY = 86400000;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

/* ---------- Нативная оболочка (Capacitor) или обычный браузер ---------- */
const Cap = window.capacitorExports;
const NATIVE = !!(Cap && Cap.Capacitor.isNativePlatform());
const Filesystem = NATIVE ? Cap.registerPlugin('Filesystem') : null;
const Share = NATIVE ? Cap.registerPlugin('Share') : null;
let docsBase = '';

/* ---------- IndexedDB ---------- */
let db;
function openDB() {
  return new Promise((ok, bad) => {
    const r = indexedDB.open('fotoplan', 1);
    r.onupgradeneeded = () => {
      const d = r.result;
      d.createObjectStore('photos', { keyPath: 'id' });
      d.createObjectStore('groups', { keyPath: 'id' });
      d.createObjectStore('blobs');
      d.createObjectStore('kv');
    };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => bad(r.error);
  });
}
function tx(stores, mode, fn) {
  return new Promise((ok, bad) => {
    const t = db.transaction(stores, mode);
    const res = fn(t);
    t.oncomplete = () => ok(res);
    t.onerror = t.onabort = () => bad(t.error);
  });
}
const getAll = store => new Promise((ok, bad) => {
  const r = db.transaction(store).objectStore(store).getAll();
  r.onsuccess = () => ok(r.result); r.onerror = () => bad(r.error);
});
const kvGet = key => new Promise(ok => {
  const r = db.transaction('kv').objectStore('kv').get(key);
  r.onsuccess = () => ok(r.result); r.onerror = () => ok(undefined);
});
const kvSet = (key, val) => tx('kv', 'readwrite', t => t.objectStore('kv').put(val, key));
const blobGet = key => new Promise(ok => {
  const r = db.transaction('blobs').objectStore('blobs').get(key);
  r.onsuccess = () => ok(r.result); r.onerror = () => ok(undefined);
});
function savePhotos(list) { return tx('photos', 'readwrite', t => list.forEach(p => t.objectStore('photos').put(p))); }
function saveGroups(list) { return tx('groups', 'readwrite', t => list.forEach(g => t.objectStore('groups').put(g))); }
function dropGroups(ids) { return tx('groups', 'readwrite', t => ids.forEach(id => t.objectStore('groups').delete(id))); }

/* ---------- Состояние ---------- */
const photos = new Map();   // id -> {id, name, size, type, date, shot, file, added, groupId, loose, print, copies, post, path}
const groups = new Map();   // id -> {id, name, auto, created}
let settings = { windowDays: 14, groupBy: 'shot' };
let plan = null;            // {params, entries:[{key, at, done}], made, warn}
const ui = { tab: 'lib', filter: 'all', sort: 'desc', sel: null, shuffleOrder: null, viewer: null };

const DEFAULT_PARAMS = () => {
  const t = new Date(); t.setDate(t.getDate() + 1);
  return { scope: 'post', start: isoDay(t), end: '2029-12-31', min: 2, max: 4, tFrom: '10:00', tTo: '21:00' };
};

/* ---------- Даты ---------- */
function isoDay(d) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
function parseDay(s) { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); }
const fmtDay = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short', year: 'numeric' });
const fmtDayNoY = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short' });
const fmtWhen = new Intl.DateTimeFormat('ru-RU', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' });
const fmtTime = new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit' });
const fmtMonth = new Intl.DateTimeFormat('ru-RU', { month: 'long', year: 'numeric' });
function range(a, b) {
  const da = new Date(a), dbb = new Date(b);
  if (isoDay(da) === isoDay(dbb)) return fmtDay.format(da);
  if (da.getFullYear() === dbb.getFullYear()) return `${fmtDayNoY.format(da)} – ${fmtDay.format(dbb)}`;
  return `${fmtDay.format(da)} – ${fmtDay.format(dbb)}`;
}
function plural(n, a, b, c) { const m10 = n % 10, m100 = n % 100; return m10 === 1 && m100 !== 11 ? a : m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20) ? b : c; }
const nPhotos = n => `${n} ${plural(n, 'фото', 'фото', 'фото')}`;
const MON_GEN = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
const MON_PREP = ['январе', 'феврале', 'марте', 'апреле', 'мае', 'июне', 'июле', 'августе', 'сентябре', 'октябре', 'ноябре', 'декабре'];
const nPosts = n => `${n} ${plural(n, 'публикация', 'публикации', 'публикаций')}`;

/* ---------- Дата съёмки из EXIF (JPEG и HEIC) ---------- */
const isTiffAt = (b, i) => (b[i] === 0x49 && b[i + 1] === 0x49 && b[i + 2] === 0x2A && b[i + 3] === 0) ||
  (b[i] === 0x4D && b[i + 1] === 0x4D && b[i + 2] === 0 && b[i + 3] === 0x2A);
/* Дата съёмки и поворот: ищем блок EXIF (JPEG, HEIC, AVIF…) или TIFF-заголовок (RAW). */
async function readMeta(file) {
  const out = { date: null, orient: 1 };
  try {
    const b = new Uint8Array(await file.slice(0, 2 * 1024 * 1024).arrayBuffer());
    const heads = [];
    if (isTiffAt(b, 0)) heads.push(0);
    for (let i = 0; i < b.length - 14 && heads.length < 6; i++) {
      if (b[i] === 0x45 && b[i + 1] === 0x78 && b[i + 2] === 0x69 && b[i + 3] === 0x66 && b[i + 4] === 0 && b[i + 5] === 0 && isTiffAt(b, i + 6)) heads.push(i + 6);
    }
    if (!heads.length) for (let i = 1; i < b.length - 8 && heads.length < 4; i++) if (isTiffAt(b, i)) heads.push(i);
    for (const t of heads) {
      if (out.orient === 1) out.orient = tiffOrientation(b, t) || 1;
      if (!out.date) out.date = readTiffDate(b, t);
      if (out.date && out.orient !== 1) break;
    }
  } catch (e) { /* без метаданных */ }
  return out;
}
function tiffOrientation(b, t) {
  const le = b[t] === 0x49;
  const u16 = o => le ? b[o] | b[o + 1] << 8 : b[o] << 8 | b[o + 1];
  const u32 = o => le ? (b[o] | b[o + 1] << 8 | b[o + 2] << 16 | b[o + 3] << 24) >>> 0 : (b[o] << 24 | b[o + 1] << 16 | b[o + 2] << 8 | b[o + 3]) >>> 0;
  const base = t + u32(t + 4);
  if (base + 2 > b.length) return 0;
  const n = u16(base);
  for (let k = 0; k < n && k < 400; k++) {
    const e = base + 2 + k * 12;
    if (e + 12 > b.length) break;
    if (u16(e) === 0x0112) { const v = u16(e + 8); return v >= 1 && v <= 8 ? v : 0; }
  }
  return 0;
}
function readTiffDate(b, t) {
  const le = b[t] === 0x49 && b[t + 1] === 0x49;
  if (!le && !(b[t] === 0x4D && b[t + 1] === 0x4D)) return null;
  const u16 = o => le ? b[o] | b[o + 1] << 8 : b[o] << 8 | b[o + 1];
  const u32 = o => le ? (b[o] | b[o + 1] << 8 | b[o + 2] << 16 | b[o + 3] << 24) >>> 0 : (b[o] << 24 | b[o + 1] << 16 | b[o + 2] << 8 | b[o + 3]) >>> 0;
  const ifd = (off, want) => {
    const out = {}, base = t + off;
    if (base + 2 > b.length) return out;
    const n = u16(base);
    for (let k = 0; k < n && k < 400; k++) {
      const e = base + 2 + k * 12;
      if (e + 12 > b.length) break;
      const tag = u16(e);
      if (want.includes(tag)) out[tag] = { type: u16(e + 2), count: u32(e + 4), val: u32(e + 8) };
    }
    return out;
  };
  const str = ent => {
    if (!ent || ent.type !== 2) return null;
    const o = t + ent.val; let s = '';
    for (let k = 0; k < 19 && o + k < b.length; k++) s += String.fromCharCode(b[o + k]);
    const m = s.match(/^(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d):(\d\d)/);
    if (!m || m[1] === '0000') return null;
    const d = new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]).getTime();
    return isNaN(d) ? null : d;
  };
  const i0 = ifd(u32(t + 4), [0x8769, 0x0132]);
  if (i0[0x8769]) {
    const ex = ifd(i0[0x8769].val, [0x9003, 0x9004]);
    const d = str(ex[0x9003]) || str(ex[0x9004]);
    if (d) return d;
  }
  return str(i0[0x0132]);
}

/* ---------- Миниатюры и файлы ---------- */
const RAW_EXT = /^(dng|cr2|cr3|crw|nef|nrw|arw|srf|sr2|raf|orf|rw2|rwl|pef|ptx|srw|x3f|3fr|fff|iiq|erf|kdc|dcr|mrw|mos|mef|gpr|braw|cap)$/;
function loadImg(src, ms = 30000) {
  return new Promise((ok, bad) => {
    const im = new Image();
    const tm = setTimeout(() => { im.src = ''; bad(new Error('timeout')); }, ms);
    im.onload = () => { clearTimeout(tm); im.naturalWidth ? ok(im) : bad(new Error('empty')); };
    im.onerror = () => { clearTimeout(tm); bad(new Error('decode')); };
    im.src = src;
  });
}
/* Нарисовать с учётом EXIF-поворота (3 — 180°, 6 — 90° по часовой, 8 — 90° против). */
function drawScaled(im, maxSide, orient, byShort) {
  const W = im.naturalWidth, H = im.naturalHeight;
  const k = Math.min(1, maxSide / (byShort ? Math.min(W, H) : Math.max(W, H)));
  const w = Math.max(1, Math.round(W * k)), h = Math.max(1, Math.round(H * k));
  const rot = orient === 6 || orient === 8;
  const c = document.createElement('canvas'); c.width = rot ? h : w; c.height = rot ? w : h;
  const g = c.getContext('2d');
  if (orient === 3) { g.translate(w, h); g.rotate(Math.PI); }
  else if (orient === 6) { g.translate(h, 0); g.rotate(Math.PI / 2); }
  else if (orient === 8) { g.translate(0, w); g.rotate(-Math.PI / 2); }
  g.drawImage(im, 0, 0, w, h);
  return c;
}
const toJpeg = (c, q) => new Promise(r => c.toBlob(r, 'image/jpeg', q));

/* В RAW (и многих TIFF) лежит готовое JPEG-превью. Находим самое крупное
   обычное (baseline/progressive) JPEG внутри файла и вырезаем его целиком. */
async function embeddedJpeg(file) {
  const b = new Uint8Array(await file.arrayBuffer());
  let best = null;
  for (let i = 0; i < b.length - 4; i++) {
    if (b[i] !== 0xFF || b[i + 1] !== 0xD8 || b[i + 2] !== 0xFF) continue;
    let pos = i + 2, w = 0, h = 0, exifOrient = false, steps = 0;
    while (pos + 4 < b.length && steps++ < 300) {
      if (b[pos] !== 0xFF) break;
      const m = b[pos + 1];
      if (m === 0xFF) { pos++; continue; }
      if (m === 0xD8 || (m >= 0xD0 && m <= 0xD7) || m === 0x01) { pos += 2; continue; }
      const len = b[pos + 2] << 8 | b[pos + 3];
      if (m === 0xE1 && b[pos + 4] === 0x45 && b[pos + 5] === 0x78) exifOrient = true;
      if (m === 0xC0 || m === 0xC1 || m === 0xC2) { h = b[pos + 5] << 8 | b[pos + 6]; w = b[pos + 7] << 8 | b[pos + 8]; }
      else if (m >= 0xC3 && m <= 0xCF && m !== 0xC4 && m !== 0xC8 && m !== 0xCC) break; // lossless — сами RAW-данные
      if (m === 0xDA) {
        if (!w) break;
        let e = pos + 2 + len;
        while (e < b.length - 1 && !(b[e] === 0xFF && b[e + 1] === 0xD9)) e++;
        if (!best || w * h > best.w * best.h) best = { start: i, end: Math.min(b.length, e + 2), w, h, exifOrient };
        break;
      }
      pos += 2 + len;
    }
  }
  if (!best || best.w * best.h < 120 * 90) return null;
  return { blob: new Blob([b.subarray(best.start, best.end)], { type: 'image/jpeg' }), hasExif: best.exifOrient };
}
function placeholder(label) {
  const c = document.createElement('canvas'); c.width = c.height = 420;
  const g = c.getContext('2d');
  g.fillStyle = '#D9D2C4'; g.fillRect(0, 0, 420, 420);
  g.fillStyle = '#6E675C'; g.font = '600 64px -apple-system, system-ui, sans-serif'; g.textAlign = 'center';
  g.fillText(label, 210, 230);
  return c;
}
/* Возвращает миниатюру, а для форматов, которые браузер не показывает (RAW), — ещё и
   крупное превью для просмотра. Никогда не бросает: в худшем случае — заглушка. */
async function makeThumb(file, meta) {
  const ext = extOf(file);
  const tryDecode = async (blob, orient) => {
    const url = URL.createObjectURL(blob);
    try { const im = await loadImg(url); return { im, orient }; } finally { setTimeout(() => URL.revokeObjectURL(url), 0); }
  };
  let src = null, view = false;
  if (!RAW_EXT.test(ext)) { try { src = await tryDecode(file, 1); } catch (e) { /* попробуем превью */ } }
  if (!src) {
    try {
      const pv = await embeddedJpeg(file);
      if (pv) { src = await tryDecode(pv.blob, pv.hasExif ? 1 : meta.orient); view = true; }
    } catch (e) { /* нет превью */ }
  }
  if (!src && RAW_EXT.test(ext)) { try { src = await tryDecode(file, 1); } catch (e) { /* система тоже не умеет */ } }
  if (!src) return { blob: await toJpeg(placeholder(ext.toUpperCase()), 0.8), w: 0, h: 0, view: null, broken: true };
  const thumb = await toJpeg(drawScaled(src.im, 420, src.orient, true), 0.8);
  const big = view ? await toJpeg(drawScaled(src.im, 2560, src.orient, false), 0.88) : null;
  const rot = src.orient === 6 || src.orient === 8;
  return { blob: thumb, w: rot ? src.im.naturalHeight : src.im.naturalWidth, h: rot ? src.im.naturalWidth : src.im.naturalHeight, view: big };
}
function blobToB64(blob) {
  return new Promise((ok, bad) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result).split(',')[1]);
    r.onerror = () => bad(r.error);
    r.readAsDataURL(blob);
  });
}
function extOf(file) {
  const m = /\.([a-z0-9]{2,5})$/i.exec(file.name || '');
  if (m) return m[1].toLowerCase();
  if (/dng/.test(file.type)) return 'dng';
  return ({ 'image/jpeg': 'jpg', 'image/png': 'png', 'image/heic': 'heic', 'image/heif': 'heif', 'image/webp': 'webp', 'image/gif': 'gif' })[file.type] || 'jpg';
}
async function storeOriginal(p, file) {
  if (NATIVE) {
    p.path = `photos/${p.id}.${extOf(file)}`;
    const CH = 3 * 1024 * 1024;
    for (let off = 0; off < file.size || off === 0; off += CH) {
      const data = await blobToB64(file.slice(off, off + CH));
      if (off === 0) await Filesystem.writeFile({ path: p.path, data, directory: 'DOCUMENTS', recursive: true });
      else await Filesystem.appendFile({ path: p.path, data, directory: 'DOCUMENTS' });
      if (file.size === 0) break;
    }
  } else {
    await tx('blobs', 'readwrite', t => t.objectStore('blobs').put(file, 'o:' + p.id));
  }
}
async function removeOriginals(list) {
  for (const p of list) {
    if (NATIVE && p.path) { try { await Filesystem.deleteFile({ path: p.path, directory: 'DOCUMENTS' }); } catch (e) { /* уже нет */ } }
  }
  await tx(['blobs', 'photos'], 'readwrite', t => list.forEach(p => {
    t.objectStore('blobs').delete('o:' + p.id); t.objectStore('blobs').delete('t:' + p.id); t.objectStore('blobs').delete('v:' + p.id); t.objectStore('photos').delete(p.id);
  }));
}
const thumbUrls = new Map();
async function thumbUrl(id) {
  if (thumbUrls.has(id)) return thumbUrls.get(id);
  const b = await blobGet('t:' + id);
  const u = b ? URL.createObjectURL(b) : '';
  thumbUrls.set(id, u);
  return u;
}
async function originalUrl(p) {
  if (p.view) { const v = await blobGet('v:' + p.id); if (v) return URL.createObjectURL(v); }
  if (p.broken) return thumbUrl(p.id);
  if (NATIVE && p.path) return Cap.Capacitor.convertFileSrc(docsBase + p.path);
  const b = await blobGet('o:' + p.id);
  return b ? URL.createObjectURL(b) : await thumbUrl(p.id);
}

async function shareFiles(list, title) {
  if (!list.length) return toast('Нечего отправлять');
  try {
    if (NATIVE) {
      await Share.share({ title, files: list.map(p => docsBase + p.path) });
    } else {
      const files = [];
      for (const p of list) {
        const b = await blobGet('o:' + p.id);
        if (b) files.push(new File([b], p.name || p.id + '.jpg', { type: b.type || 'image/jpeg' }));
      }
      if (navigator.canShare && navigator.canShare({ files })) await navigator.share({ files, title });
      else files.forEach(f => download(f, f.name));
    }
  } catch (e) {
    if (!/cancel/i.test(String(e && (e.message || e)))) toast('Не получилось поделиться: ' + (e.message || e));
  }
}
function download(blob, name) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
async function shareText(text, fileName, mime) {
  if (NATIVE) {
    const r = await Filesystem.writeFile({ path: fileName, data: text, directory: 'CACHE', encoding: 'utf8' });
    try { await Share.share({ title: fileName, files: [r.uri] }); } catch (e) { /* отменено */ }
  } else download(new Blob([text], { type: mime }), fileName);
}

/* ---------- Подборки ---------- */
function groupPhotos(gid) { return [...photos.values()].filter(p => p.groupId === gid).sort((a, b) => a.date - b.date); }

/* Все «единицы публикации»: подборка или отдельное фото. */
function allUnits() {
  const byG = new Map(), out = [];
  for (const p of photos.values()) {
    if (p.groupId && groups.has(p.groupId)) {
      if (!byG.has(p.groupId)) byG.set(p.groupId, []);
      byG.get(p.groupId).push(p);
    } else out.push({ key: 'p:' + p.id, group: null, photos: [p], date: p.date });
  }
  for (const [gid, list] of byG) {
    list.sort((a, b) => a.date - b.date);
    out.push({ key: 'g:' + gid, group: groups.get(gid), photos: list, date: list[0].date });
  }
  return out;
}
function unitByKey(key) {
  if (key.startsWith('g:')) {
    const g = groups.get(key.slice(2)); if (!g) return null;
    const list = groupPhotos(g.id); if (!list.length) return null;
    return { key, group: g, photos: list, date: list[0].date };
  }
  const p = photos.get(key.slice(2));
  if (!p || (p.groupId && groups.has(p.groupId))) return null;
  return { key, group: null, photos: [p], date: p.date };
}
function unitTitle(u) {
  if (!u.group) return u.photos[0].title ? `«${u.photos[0].title}»` : 'Фото';
  return u.group.name ? `«${u.group.name}»` : 'Подборка';
}

/* Разложить новые фото по подборкам: в существующую авто-подборку,
   если разброс дат остаётся в пределах окна; иначе — новые подборки. */
function autoGroup(newOnes) {
  const W = settings.windowDays * DAY;
  const isNew = new Set(newOnes.map(p => p.id));
  const span = new Map();
  for (const p of photos.values()) {
    if (isNew.has(p.id) || !p.groupId) continue;
    const g = groups.get(p.groupId);
    if (!g || !g.auto) continue;
    const s = span.get(g.id) || { min: Infinity, max: -Infinity };
    s.min = Math.min(s.min, p.date); s.max = Math.max(s.max, p.date); span.set(g.id, s);
  }
  const rest = [];
  for (const p of [...newOnes].sort((a, b) => a.date - b.date)) {
    let best = null;
    for (const [gid, s] of span) {
      if (Math.max(s.max, p.date) - Math.min(s.min, p.date) <= W) { best = gid; break; }
    }
    if (best) {
      p.groupId = best; p.loose = false;
      const s = span.get(best); s.min = Math.min(s.min, p.date); s.max = Math.max(s.max, p.date);
    } else rest.push(p);
  }
  const clusters = [];
  let cur = null;
  for (const p of rest) {
    if (cur && p.date - cur.min <= W) { cur.items.push(p); cur.max = p.date; }
    else { cur = { min: p.date, max: p.date, items: [p] }; clusters.push(cur); }
  }
  const loose = [...photos.values()].filter(p => !isNew.has(p.id) && !p.groupId && p.loose).sort((a, b) => a.date - b.date);
  const taken = new Set();
  const newGroups = [], touched = [];
  for (const c of clusters) {
    for (const s of loose) {
      if (taken.has(s.id)) continue;
      if (Math.max(c.max, s.date) - Math.min(c.min, s.date) <= W) {
        c.items.push(s); taken.add(s.id); touched.push(s);
        c.min = Math.min(c.min, s.date); c.max = Math.max(c.max, s.date);
      }
    }
    if (c.items.length >= 2) {
      const g = { id: uid(), name: '', auto: true, created: Date.now() };
      groups.set(g.id, g); newGroups.push(g);
      c.items.forEach(p => { p.groupId = g.id; p.loose = false; });
    } else c.items.forEach(p => { p.groupId = null; p.loose = true; });
  }
  return { newGroups, touched };
}

/* Подборки, где осталось меньше двух фото, распускаются. */
async function cleanupGroups() {
  const cnt = new Map();
  for (const p of photos.values()) if (p.groupId) cnt.set(p.groupId, (cnt.get(p.groupId) || 0) + 1);
  const drop = [], fix = [];
  for (const g of groups.values()) {
    const n = cnt.get(g.id) || 0;
    if (n < 2) {
      drop.push(g.id);
      for (const p of photos.values()) if (p.groupId === g.id) { p.groupId = null; p.loose = false; if (g.name && !p.title) p.title = g.name; fix.push(p); }
    }
  }
  for (const p of photos.values()) if (p.groupId && !groups.has(p.groupId)) { p.groupId = null; fix.push(p); }
  drop.forEach(id => groups.delete(id));
  if (drop.length) await dropGroups(drop);
  if (fix.length) await savePhotos(fix);
}

/* ---------- Импорт ---------- */
async function importFiles(files) {
  const skipped = [...files].filter(f => /^(video|audio)\//.test(f.type));
  files = [...files].filter(f => !/^(video|audio)\//.test(f.type));
  if (!files.length) return;
  const known = new Set([...photos.values()].map(p => `${p.size}|${p.shot || p.file}`));
  const added = [], failed = [], broken = []; let dup = 0, raws = 0;
  busy(true, 'Добавляю фото…', 0);
  for (let i = 0; i < files.length; i++) {
    const f = files[i];
    busy(true, `Добавляю фото ${i + 1} из ${files.length}`, i / files.length);
    try {
      const meta = await readMeta(f);
      const shot = meta.date;
      const file = f.lastModified || Date.now();
      if (known.has(`${f.size}|${shot || file}`)) { dup++; continue; }
      const th = await makeThumb(f, meta);
      const p = {
        id: uid(), name: f.name, size: f.size, type: f.type, shot, file, added: Date.now(),
        date: settings.groupBy === 'shot' && shot ? shot : file,
        w: th.w, h: th.h, raw: RAW_EXT.test(extOf(f)), view: !!th.view, broken: !!th.broken, title: '', groupId: null, loose: true, print: false, copies: 1, post: false, path: ''
      };
      await storeOriginal(p, f);
      await tx('blobs', 'readwrite', t => {
        t.objectStore('blobs').put(th.blob, 't:' + p.id);
        if (th.view) t.objectStore('blobs').put(th.view, 'v:' + p.id);
      });
      if (p.raw) raws++;
      if (p.broken) broken.push(f.name);
      photos.set(p.id, p); added.push(p);
      known.add(`${f.size}|${shot || file}`);
    } catch (e) { console.error(e); failed.push(`${f.name || 'без имени'} — ${e && e.message || e}`); }
  }
  busy(true, 'Собираю подборки…', 1);
  const { newGroups, touched } = autoGroup(added);
  await saveGroups(newGroups);
  await savePhotos([...added, ...touched]);
  busy(false);
  ui.shuffleOrder = null;
  render();
  const msg = [`Добавлено: ${added.length}`];
  if (newGroups.length) msg.push(`новых подборок: ${newGroups.length}`);
  if (dup) msg.push(`уже были: ${dup}`);
  if (raws) msg.push(`из них RAW: ${raws}`);
  toast(msg.join(' · '));
  const notes = [];
  if (failed.length) notes.push(`Не удалось добавить (${failed.length}):\n` + failed.slice(0, 20).join('\n'));
  if (broken.length) notes.push(`Добавлены без картинки — формат не показывается, но файл сохранён и уйдёт в «Поделиться» (${broken.length}):\n` + broken.slice(0, 20).join('\n'));
  if (skipped.length) notes.push(`Пропущены видео: ${skipped.length}`);
  if (notes.length) setTimeout(() => alert(notes.join('\n\n')), 300);
}

/* ---------- Отрисовка ---------- */
let io;
function observe(root) {
  if (!io) io = new IntersectionObserver(ents => {
    for (const e of ents) {
      if (!e.isIntersecting) continue;
      const img = e.target; io.unobserve(img);
      thumbUrl(img.dataset.id).then(u => { if (u) { img.onload = () => requestAnimationFrame(() => img.classList.add('ld')); img.src = u; } });
    }
  }, { rootMargin: '600px' });
  $$('img[data-id]:not([src])', root).forEach(i => io.observe(i));
}
function thumbHTML(p, opts = {}) {
  const sel = ui.sel && ui.sel.has(p.id) ? ' sel' : '';
  const u = thumbUrls.get(p.id);
  return `<div class="ph${sel}" data-pid="${p.id}">` + (u ? `<img data-id="${p.id}" src="${u}" class="ld" alt="">` : `<img data-id="${p.id}" alt="">`) +
    (p.raw ? '<span class="raw">RAW</span>' : '') +
    (opts.marks === false ? '' :
      `<button class="mk pr${p.print ? ' on' : ''}" data-mk="print" title="На печать">🖨</button>` +
      `<button class="mk po${p.post ? ' on' : ''}" data-mk="post" title="В канал">📣</button>`) +
    (opts.qty && p.copies > 1 ? `<span class="qty">×${p.copies}</span>` : '') +
    `<span class="chk"></span></div>`;
}
const passFilter = p => ui.filter === 'all' || (ui.filter === 'print' && p.print) || (ui.filter === 'post' && p.post) || (ui.filter === 'none' && !p.print && !p.post);

function shuffled(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = randInt(0, i); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
function randInt(lo, hi) {
  const r = new Uint32Array(1); crypto.getRandomValues(r);
  return lo + Math.floor(r[0] / 4294967296 * (hi - lo + 1));
}

function renderLib() {
  const list = $('#libList');
  $('#lib').classList.toggle('selmode', !!ui.sel);
  const all = allUnits();
  const np = photos.size, ng = all.filter(u => u.group).length;
  const pr = [...photos.values()].filter(p => p.print).length, po = [...photos.values()].filter(p => p.post).length;
  $('#stats').textContent = np ? `${nPhotos(np)} · подборок: ${all.length} (из одного фото: ${all.length - ng}) · 🖨 ${pr} · 📣 ${po}` : '';
  if (!np) {
    list.innerHTML = `<div class="empty"><b>Здесь будут ваши фото</b>Нажмите «+ Добавить фото» и выберите снимки из Фото.<br>
      Снятые в пределах ${settings.windowDays} дней сами соберутся в подборки.</div>`;
    return;
  }
  let units = all;
  if (ui.sort === 'shuffle') {
    if (!ui.shuffleOrder) ui.shuffleOrder = shuffled(all.map(u => u.key));
    const pos = new Map(ui.shuffleOrder.map((k, i) => [k, i]));
    units = [...all].sort((a, b) => (pos.get(a.key) ?? 1e9) - (pos.get(b.key) ?? 1e9));
  } else units = [...all].sort((a, b) => ui.sort === 'asc' ? a.date - b.date : b.date - a.date);

  let html = '', loose = [];
  const flush = () => {
    if (!loose.length) return;
    html += `<div class="singles">${loose.map(p => `<div class="unit one" data-sid="${p.id}">` +
      `<div class="uhead"><span class="name${p.title ? '' : ' dim'}" data-s="rename">${p.title ? esc(p.title) : 'Без названия ✎'}</span>` +
      `<span class="meta">${fmtDay.format(new Date(p.date))}</span></div>${thumbHTML(p)}</div>`).join('')}</div>`;
    loose = [];
  };
  for (const u of units) {
    const vis = u.photos.filter(passFilter);
    if (!vis.length) continue;
    if (!u.group) { loose.push(u.photos[0]); continue; }
    flush();
    const g = u.group, ps = u.photos;
    const allSel = ui.sel && ps.every(p => ui.sel.has(p.id));
    const npr = ps.filter(p => p.print).length, npo = ps.filter(p => p.post).length;
    html += `<div class="unit" data-gid="${g.id}"><div class="uhead">` +
      (ui.sel ? `<button class="gchk${allSel ? ' on' : ''}" data-g="selall"></button>` : '') +
      `<span class="name${g.name ? '' : ' dim'}" data-g="rename">${g.name ? esc(g.name) : 'Подборка без названия ✎'}</span>` +
      `<span class="meta">${range(ps[0].date, ps[ps.length - 1].date)} · ${nPhotos(ps.length)}</span>` +
      (npr ? `<span class="badge">🖨 ${npr}</span>` : '') + (npo ? `<span class="badge">📣 ${npo}</span>` : '') +
      `<span class="sp"></span>` +
      `<button class="gbtn" data-g="rename">Название</button>` +
      `<button class="gbtn" data-g="post">📣 все</button>` +
      `<button class="gbtn" data-g="print">🖨 все</button>` +
      `<button class="gbtn" data-g="ungroup">Разъединить</button>` +
      `</div><div class="grid">${vis.map(p => thumbHTML(p)).join('')}</div></div>`;
  }
  flush();
  list.innerHTML = html || `<div class="empty">Под этот фильтр ничего не подходит.</div>`;
  observe(list);
}

function renderPrint() {
  const ps = [...photos.values()].filter(p => p.print).sort((a, b) => a.date - b.date);
  const copies = ps.reduce((s, p) => s + (p.copies || 1), 0);
  $('#printStats').textContent = ps.length ? `На печать: ${nPhotos(ps.length)}, отпечатков: ${copies}` : '';
  $('#printShare').disabled = $('#printClear').disabled = !ps.length;
  $('#printGrid').innerHTML = ps.length ? ps.map(p => `<div class="pcard">${thumbHTML(p, { qty: true })}
      <span class="copies" data-pid="${p.id}"><button data-d="-1">−</button><b>${p.copies || 1}</b><button data-d="1">+</button> шт.</span></div>`).join('')
    : `<div class="empty" style="grid-column:1/-1"><b>Пока ничего не отмечено</b>Нажмите 🖨 на фото, чтобы отправить его на печать.</div>`;
  observe($('#printGrid'));
}

function renderCounts() {
  const pr = [...photos.values()].filter(p => p.print).length;
  const po = [...photos.values()].filter(p => p.post).length;
  $('#cPrint').textContent = pr || ''; $('#cPost').textContent = po || '';
}

function render() {
  renderCounts();
  if (ui.tab === 'lib') renderLib();
  if (ui.tab === 'print') renderPrint();
  if (ui.tab === 'plan') renderPlan();
  renderSelbar();
}

/* ---------- Отметки ---------- */
async function setMark(list, field, val) {
  list.forEach(p => { p[field] = val; });
  await savePhotos(list);
  render();
}

/* ---------- Выбор нескольких ---------- */
function renderSelbar() {
  const on = !!ui.sel && ui.tab === 'lib';
  $('#selbar').hidden = !on;
  $('#selBtn').textContent = ui.sel ? 'Отменить выбор' : 'Выбрать';
  if (on) $('#selCount').textContent = `Выбрано: ${ui.sel.size}`;
}
function selected() { return ui.sel ? [...ui.sel].map(id => photos.get(id)).filter(Boolean) : []; }

async function mergeSelected() {
  const ps = selected();
  if (ps.length < 2) return toast('Выберите хотя бы 2 фото');
  const tally = new Map();
  ps.forEach(p => { if (p.groupId && groups.has(p.groupId)) tally.set(p.groupId, (tally.get(p.groupId) || 0) + 1); });
  let target = null, best = 0;
  for (const [gid, n] of tally) if (n > best || (n === best && target && groups.get(gid).name && !groups.get(target).name)) { target = gid; best = n; }
  let g = target ? groups.get(target) : null;
  const name = prompt('Название подборки (можно оставить пустым):', g && g.name ? g.name : (ps.find(p => !p.groupId && p.title) || {}).title || '');
  if (name === null) return;
  if (!g) { g = { id: uid(), name: '', auto: false, created: Date.now() }; groups.set(g.id, g); }
  g.name = name.trim(); g.auto = false;
  const oldGroups = new Set(ps.map(p => p.groupId).filter(Boolean));
  oldGroups.forEach(id => { const og = groups.get(id); if (og) og.auto = false; });
  ps.forEach(p => { p.groupId = g.id; p.loose = false; });
  await saveGroups([...oldGroups].map(id => groups.get(id)).filter(Boolean).concat([g]));
  await savePhotos(ps);
  await cleanupGroups();
  ui.sel = null; render();
  toast(`Подборка${g.name ? ' «' + g.name + '»' : ''}: ${nPhotos(groupPhotos(g.id).length)}`);
}
async function splitSelected(ps = selected()) {
  if (!ps.length) return;
  const touchedG = new Set(ps.map(p => p.groupId).filter(Boolean));
  touchedG.forEach(id => { const g = groups.get(id); if (g) g.auto = false; });
  ps.forEach(p => { p.groupId = null; p.loose = false; });
  await saveGroups([...touchedG].map(id => groups.get(id)).filter(Boolean));
  await savePhotos(ps);
  await cleanupGroups();
  if (ui.sel) ui.sel = null;
  render();
}
async function deletePhotos(ps) {
  if (!ps.length || !confirm(`Удалить ${nPhotos(ps.length)} из Фотоплана? В приложении «Фото» они останутся.`)) return false;
  busy(true, 'Удаляю…', 0);
  ps.forEach(p => { photos.delete(p.id); const u = thumbUrls.get(p.id); if (u) URL.revokeObjectURL(u); thumbUrls.delete(p.id); });
  await removeOriginals(ps);
  await cleanupGroups();
  busy(false);
  ui.sel = null; render();
  return true;
}

/* ---------- Просмотр фото ---------- */
function viewerList() {
  if (ui.tab === 'print') return [...photos.values()].filter(p => p.print).sort((a, b) => a.date - b.date).map(p => p.id);
  if (ui.viewerList) return ui.viewerList;
  return $$('#libList .ph').map(e => e.dataset.pid);
}
async function openViewer(id, list) {
  ui.viewerList = list || null;
  ui.viewer = id;
  showEl($('#viewer'));
  await showViewer();
}
async function showViewer() {
  const p = photos.get(ui.viewer);
  if (!p) return closeViewer();
  const img = $('#vImg');
  if (img.dataset.pid !== p.id) {
    img.dataset.pid = p.id;
    img.classList.add('swap');
    const th = await thumbUrl(p.id);
    if (ui.viewer !== p.id) return;
    img.src = th;
    requestAnimationFrame(() => { img.style.transform = ''; img.classList.remove('swap'); });
    originalUrl(p).then(u => {
      if (ui.viewer !== p.id || !u) return;
      const pre = new Image(); pre.onload = () => { if (ui.viewer === p.id) img.src = u; }; pre.src = u;
    });
  }
  const g = p.groupId && groups.get(p.groupId);
  const list = viewerList(), i = list.indexOf(p.id);
  $('#vInfo').textContent = [fmtWhen.format(new Date(p.date)) + ', ' + fmtTime.format(new Date(p.date)),
    g ? (g.name ? `подборка «${g.name}»` : 'в подборке') : (p.title ? `«${p.title}», подборка из одного фото` : 'подборка из одного фото'),
    list.length > 1 ? `${i + 1} из ${list.length}` : ''].filter(Boolean).join(' · ');
  $('#vPrint').classList.toggle('on', p.print);
  $('#vPost').classList.toggle('on', p.post);
  $('#vCopies').style.visibility = p.print ? 'visible' : 'hidden';
  $('#vCopies b').textContent = p.copies || 1;
  $('#vSplit').hidden = !g;
  $('#vPrev').style.visibility = i > 0 ? 'visible' : 'hidden';
  $('#vNext').style.visibility = i >= 0 && i < list.length - 1 ? 'visible' : 'hidden';
}
function stepViewer(d) {
  const list = viewerList(), i = list.indexOf(ui.viewer);
  const j = i + d;
  if (i < 0 || j < 0 || j >= list.length) return;
  ui.viewer = list[j]; showViewer();
}
function closeViewer() { ui.viewer = null; ui.viewerList = null; hideEl($('#viewer'), () => { if (!ui.viewer) { $('#vImg').removeAttribute('src'); $('#vImg').dataset.pid = ''; } }); }

/* ---------- План публикаций ---------- */
function eligibleUnits(scope) {
  return allUnits().map(u => scope === 'all' ? u : { ...u, photos: u.photos.filter(p => p.post) }).filter(u => u.photos.length);
}
function readParams() {
  const f = $('#planForm');
  const v = n => f.elements[n].value;
  return { scope: v('scope'), start: v('start'), end: v('end'), min: Math.max(0, parseInt(v('min')) || 0),
    max: Math.max(1, parseInt(v('max')) || 1), tFrom: v('tFrom') || '10:00', tTo: v('tTo') || '21:00' };
}
function fillParams(p) {
  const f = $('#planForm');
  for (const k of Object.keys(p)) if (f.elements[k]) f.elements[k].value = p[k];
}
function monthsBetween(start, end) {
  const out = [];
  let y = start.getFullYear(), m = start.getMonth();
  while (y < end.getFullYear() || (y === end.getFullYear() && m <= end.getMonth())) {
    const dim = new Date(y, m + 1, 0).getDate();
    const first = (y === start.getFullYear() && m === start.getMonth()) ? start.getDate() : 1;
    const last = (y === end.getFullYear() && m === end.getMonth()) ? end.getDate() : dim;
    if (last >= first) out.push({ y, m, first, last });
    if (++m > 11) { m = 0; y++; }
    if (out.length > 600) break;
  }
  return out;
}
const monKey = (y, m) => y * 12 + m;

/* Случайный план: число публикаций в каждом месяце — случайное в [min, max],
   дни разнесены по месяцу, порядок подборок/фото — случайный. */
function makePlan(params, fixed) {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  let start = parseDay(params.start); if (start < today) start = today;
  const end = parseDay(params.end);
  const min = Math.min(params.min, params.max), max = Math.max(params.min, params.max);
  const fixedKeys = new Set(fixed.map(e => e.key));
  const units = shuffled(eligibleUnits(params.scope).filter(u => !fixedKeys.has(u.key)));
  const N = units.length;
  const pub = new Map();
  fixed.forEach(e => { const d = new Date(e.at); const k = monKey(d.getFullYear(), d.getMonth()); pub.set(k, (pub.get(k) || 0) + 1); });
  let months = end >= start ? monthsBetween(start, end) : [];
  const caps = mo => {
    const used = pub.get(monKey(mo.y, mo.m)) || 0, avail = mo.last - mo.first + 1;
    return { lo: Math.min(avail, Math.max(0, min - used)), hi: Math.min(avail, Math.max(0, max - used)) };
  };
  let warn = '';
  let sumHi = months.reduce((s, mo) => s + caps(mo).hi, 0);
  if (N > sumHi) {
    // Не успеваем к сроку — продлеваем план помесячно.
    if (months.length) {
      const lm = months[months.length - 1];
      sumHi -= caps(lm).hi; lm.last = new Date(lm.y, lm.m + 1, 0).getDate(); sumHi += caps(lm).hi;
    }
    let y = months.length ? months[months.length - 1].y : start.getFullYear();
    let m = months.length ? months[months.length - 1].m : start.getMonth() - 1;
    while (sumHi < N && months.length < 600) {
      if (++m > 11) { m = 0; y++; }
      const mo = { y, m, first: months.length ? 1 : start.getDate(), last: new Date(y, m + 1, 0).getDate() };
      months.push(mo); sumHi += caps(mo).hi;
      if (max === 0) break;
    }
    const lm = months[months.length - 1];
    warn = `К ${fmtDay.format(end).replace(/ г\.$/, '')} при ${max} в месяц не успеть: план закончится в ${MON_PREP[lm.m]} ${lm.y}. ` +
      `Чтобы уложиться, поднимите максимум или сдвиньте дату.`;
  }
  const C = months.map(mo => caps(mo));
  const counts = C.map(c => c.lo);
  let sumLo = counts.reduce((a, b) => a + b, 0);
  if (N <= sumLo) {
    let left = N;
    for (let i = 0; i < counts.length; i++) { counts[i] = Math.min(C[i].lo, left); left -= counts[i]; }
    const lastUsed = counts.reduce((li, c, i) => c ? i : li, -1);
    if (N < sumLo && lastUsed >= 0) {
      const lm = months[lastUsed];
      warn = `При ${min} в месяц фото хватит только до ${MON_GEN[lm.m]} ${lm.y}. ` +
        `Добавьте фото, отметьте больше 📣 или уменьшите минимум.`;
    }
  } else {
    let R = N - sumLo;
    while (R > 0) {
      const open = counts.map((c, i) => c < C[i].hi ? i : -1).filter(i => i >= 0);
      if (!open.length) break;
      counts[open[randInt(0, open.length - 1)]]++; R--;
    }
  }
  const [fh, fm] = params.tFrom.split(':').map(Number), [th, tm] = params.tTo.split(':').map(Number);
  let t0 = fh * 60 + fm, t1 = th * 60 + tm; if (t1 < t0) [t0, t1] = [t1, t0];
  const slots = [];
  months.forEach((mo, i) => {
    const c = counts[i]; if (!c) return;
    const L = (mo.last - mo.first + 1) / c;
    for (let k = 0; k < c; k++) {
      const lo = mo.first + Math.floor(k * L), hi = Math.max(lo, mo.first + Math.floor((k + 1) * L) - 1);
      const day = randInt(lo, Math.min(hi, mo.last));
      const mins = t0 + Math.round(randInt(0, t1 - t0) / 5) * 5;
      slots.push(new Date(mo.y, mo.m, day, Math.floor(Math.min(mins, 1439) / 60), Math.min(mins, 1439) % 60).getTime());
    }
  });
  slots.sort((a, b) => a - b);
  const entries = units.slice(0, slots.length).map((u, i) => ({ key: u.key, at: slots[i], done: false }));
  return { params, entries: [...fixed, ...entries].sort((a, b) => a.at - b.at), made: Date.now(), warn };
}

function planHint() {
  const p = readParams();
  const us = eligibleUnits(p.scope);
  const ng = us.filter(u => u.group).length;
  const el = $('#planHint');
  if (!us.length) {
    el.innerHTML = p.scope === 'post' ? '<span class="bad">Нет фото с отметкой 📣. Отметьте их на вкладке «Фото» или выберите «Все фото и подборки».</span>'
      : '<span class="bad">Сначала добавьте фото.</span>';
    return;
  }
  let start = parseDay(p.start || isoDay(new Date())); const today = new Date(); today.setHours(0, 0, 0, 0); if (start < today) start = today;
  const end = parseDay(p.end || '2029-12-31');
  const M = end >= start ? monthsBetween(start, end).length : 0;
  const lo = Math.min(p.min, p.max), hi = Math.max(p.min, p.max);
  const avg = M ? us.length / M : Infinity;
  let verdict;
  if (!M) verdict = '<span class="bad">Дата окончания раньше начала.</span>';
  else if (us.length > M * hi) verdict = `<span class="bad">к сроку не успеть: нужно в среднем ${avg.toFixed(1).replace('.', ',')} в месяц, а максимум ${hi}</span>`;
  else if (us.length < M * lo) verdict = `<span class="bad">фото кончатся раньше срока: хватит примерно на ${Math.ceil(us.length / Math.max(lo, 1))} мес.</span>`;
  else verdict = `<span class="good">успеваем: в среднем ${avg.toFixed(1).replace('.', ',')} в месяц ✓</span>`;
  el.innerHTML = `Публикаций: <b>${us.length}</b> (подборок ${ng}, отдельных фото ${us.length - ng}) · месяцев: <b>${M}</b> · ${verdict}`;
}

function renderPlan() {
  planHint();
  const warnEl = $('#planWarn'), list = $('#planList');
  $('#icsBtn').disabled = $('#copyBtn').disabled = $('#planClear').disabled = !plan;
  $('#rollBtn').textContent = plan ? '🎲 Перемешать заново' : '🎲 Случайный план';
  if (!plan) { warnEl.innerHTML = ''; list.innerHTML = `<div class="empty"><b>Плана пока нет</b>Задайте диапазон и нажмите «🎲 Случайный план» — каждой подборке и каждому отдельному фото выпадет своя дата.</div>`; return; }
  const scope = plan.params.scope;
  const inPlan = new Set(plan.entries.map(e => e.key));
  const missing = eligibleUnits(scope).filter(u => !inPlan.has(u.key)).length;
  const gone = plan.entries.filter(e => !e.done && !unitByKey(e.key)).length;
  let w = plan.warn ? `<div class="warn">⚠︎ ${esc(plan.warn)}</div>` : '';
  if (missing || gone) w += `<div class="warn">С момента составления плана фото изменились: ${missing ? `не в плане — ${missing}` : ''}${missing && gone ? ', ' : ''}${gone ? `исчезли или пересобраны — ${gone}` : ''}. Нажмите «🎲 Перемешать заново» — уже опубликованное останется на месте.</div>`;
  warnEl.innerHTML = w;
  const now = Date.now();
  const nextIdx = plan.entries.findIndex(e => !e.done && e.at >= now - DAY / 2);
  let html = '', curM = null;
  const perMonth = new Map();
  plan.entries.forEach(e => { const d = new Date(e.at); const k = monKey(d.getFullYear(), d.getMonth()); perMonth.set(k, (perMonth.get(k) || 0) + 1); });
  plan.entries.forEach((e, i) => {
    const d = new Date(e.at), mk = monKey(d.getFullYear(), d.getMonth());
    if (mk !== curM) { curM = mk; html += `<div class="month">${fmtMonth.format(d)}<span>${nPosts(perMonth.get(mk))}</span></div>`; }
    const u = unitByKey(e.key);
    const ps = u ? (scope === 'all' ? u.photos : u.photos.filter(p => p.post)) : [];
    const shown = ps.length ? ps : (u ? u.photos : []);
    html += `<div class="entry${e.done ? ' done' : ''}${i === nextIdx ? ' next' : ''}" data-i="${i}">
      <div class="num">${i + 1}</div>
      <div class="when"><b>${fmtWhen.format(d).replace(/ г\.$/, '')}</b><span>${fmtTime.format(d)}${i === nextIdx ? ' · ближайшая' : ''}</span></div>` +
      (u ? `<div class="strip" data-open="1">${shown.slice(0, 8).map(p => thumbHTML(p, { marks: false })).join('')}</div>
      <div class="ttl" data-open="1">${esc(unitTitle(u))}<span>${u.group ? nPhotos(shown.length) : range(u.date, u.date)}</span></div>
      <button class="btn" data-share="1">Поделиться</button>`
        : `<div class="gone">Эта подборка или фото изменились — перемешайте план заново</div>`) +
      `<button class="done-btn" data-done="1">${e.done ? '✓ Опубликовано' : 'Опубликовано?'}</button></div>`;
  });
  list.innerHTML = html;
  observe(list);
}

function planText() {
  return plan.entries.map((e, i) => {
    const u = unitByKey(e.key), d = new Date(e.at);
    return `${i + 1}. ${fmtWhen.format(d)} ${fmtTime.format(d)} — ${u ? unitTitle(u) + (u.group ? ', ' + nPhotos(u.photos.length) : '') : '(изменено)'}${e.done ? ' ✓' : ''}`;
  }).join('\n');
}
function planICS() {
  const pad = n => String(n).padStart(2, '0');
  const stamp = d => `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}00Z`;
  const icsEsc = s => String(s).replace(/[\\;,]/g, m => '\\' + m).replace(/\n/g, '\\n');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Fotoplan//RU', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Фотоплан — публикации'];
  plan.entries.forEach((e, i) => {
    if (e.done) return;
    const u = unitByKey(e.key); if (!u) return;
    const d = new Date(e.at), d2 = new Date(e.at + 15 * 60000);
    lines.push('BEGIN:VEVENT', `UID:fotoplan-${e.key}-${e.at}@fotoplan`, `DTSTAMP:${stamp(new Date())}`,
      `DTSTART:${stamp(d)}`, `DTEND:${stamp(d2)}`,
      `SUMMARY:${icsEsc('Пост в канал: ' + unitTitle(u) + (u.group ? ' (' + nPhotos(u.photos.length) + ')' : ''))}`,
      `DESCRIPTION:${icsEsc('Публикация №' + (i + 1) + ' из Фотоплана')}`,
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Пора публиковать', 'TRIGGER:-PT30M', 'END:VALARM', 'END:VEVENT');
  });
  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}
async function savePlan() { await kvSet('plan', plan); }

function openUnit(u, sharePhotos) {
  const sheet = $('#unitSheet');
  $('#uTitle').textContent = unitTitle(u);
  $('#uInfo').textContent = `${range(u.photos[0].date, u.photos[u.photos.length - 1].date)} · ${nPhotos(sharePhotos.length)} к публикации`;
  $('#uGrid').innerHTML = sharePhotos.map(p => thumbHTML(p, { marks: false })).join('');
  observe($('#uGrid'));
  showEl(sheet);
  sheet._photos = sharePhotos; sheet._title = unitTitle(u);
}

/* ---------- Мелочи интерфейса ---------- */
function showEl(el) { clearTimeout(el._hideT); el.classList.remove('closing'); el.hidden = false; }
function hideEl(el, then) {
  if (el.hidden) return;
  clearTimeout(el._hideT);
  el.classList.add('closing');
  el._hideT = setTimeout(() => { el.hidden = true; el.classList.remove('closing'); if (then) then(); }, 200);
}
let toastT;
function toast(msg) { const t = $('#toast'); t.textContent = msg; showEl(t); clearTimeout(toastT); toastT = setTimeout(() => hideEl(t), 3200); }
function busy(on, text, v) {
  $('#busy').hidden = !on;
  if (text) $('#busyText').textContent = text;
  if (v != null) $('#busyBar').value = v;
}
function setTab(t) {
  ui.tab = t;
  $$('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === t));
  $$('.view').forEach(v => v.classList.toggle('on', v.id === t));
  const v = $('#' + t); v.classList.remove('enter'); void v.offsetWidth; v.classList.add('enter');
  render();
}

/* ---------- События ---------- */
function bind() {
  $('#tabs').onclick = e => { const b = e.target.closest('button'); if (b) setTab(b.dataset.tab); };
  $('#fileIn').onchange = async e => { const f = [...e.target.files]; e.target.value = ''; await importFiles(f); };

  $('#filters').onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    ui.filter = b.dataset.f; $$('#filters button').forEach(x => x.classList.toggle('on', x === b)); renderLib();
  };
  $('#sorts').onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.s === 'shuffle') ui.shuffleOrder = null; // каждый раз новое перемешивание
    ui.sort = b.dataset.s; $$('#sorts button').forEach(x => x.classList.toggle('on', x === b)); renderLib();
  };
  $('#selBtn').onclick = () => { ui.sel = ui.sel ? null : new Set(); render(); };

  $('#libList').onclick = async e => {
    const sEl = e.target.closest('[data-s]');
    if (sEl) {
      const p = photos.get(sEl.closest('[data-sid]').dataset.sid);
      const n = prompt('Название подборки из одного фото:', p.title || '');
      if (n !== null) { p.title = n.trim(); await savePhotos([p]); render(); }
      return;
    }
    const gEl = e.target.closest('[data-g]');
    if (gEl) {
      const gid = gEl.closest('.unit').dataset.gid, g = groups.get(gid), ps = groupPhotos(gid);
      const act = gEl.dataset.g;
      if (act === 'selall' && ui.sel) {
        const all = ps.every(p => ui.sel.has(p.id));
        ps.forEach(p => all ? ui.sel.delete(p.id) : ui.sel.add(p.id)); render();
      } else if (act === 'rename') {
        const n = prompt('Название подборки:', g.name || '');
        if (n !== null) { g.name = n.trim(); await saveGroups([g]); render(); }
      } else if (act === 'ungroup') {
        if (confirm(`Разъединить подборку${g.name ? ' «' + g.name + '»' : ''}? Все ${nPhotos(ps.length)} станут отдельными.`)) await splitSelected(ps);
      } else if (act === 'post' || act === 'print') {
        const val = !ps.every(p => p[act]); await setMark(ps, act, val);
      }
      return;
    }
    const ph = e.target.closest('.ph'); if (!ph) return;
    const p = photos.get(ph.dataset.pid); if (!p) return;
    const mk = e.target.closest('[data-mk]');
    if (ui.sel) {
      ui.sel.has(p.id) ? ui.sel.delete(p.id) : ui.sel.add(p.id);
      ph.classList.toggle('sel', ui.sel.has(p.id));
      const unit = ph.closest('.unit[data-gid]');
      if (unit) $('.gchk', unit)?.classList.toggle('on', groupPhotos(unit.dataset.gid).every(x => ui.sel.has(x.id)));
      renderSelbar();
    } else if (mk) {
      p[mk.dataset.mk] = !p[mk.dataset.mk];
      mk.classList.toggle('on', p[mk.dataset.mk]);
      await savePhotos([p]); renderCounts();
    } else openViewer(p.id);
  };

  // долгое нажатие на фото — сразу режим выбора
  let lpT = null;
  $('#libList').addEventListener('touchstart', e => {
    const ph = e.target.closest('.ph'); if (!ph || ui.sel || e.target.closest('[data-mk]')) return;
    lpT = setTimeout(() => { lpT = null; ui.sel = new Set([ph.dataset.pid]); render(); suppressClick = true; }, 550);
  }, { passive: true });
  let suppressClick = false;
  const cancelLP = () => { clearTimeout(lpT); lpT = null; };
  $('#libList').addEventListener('touchend', cancelLP); $('#libList').addEventListener('touchmove', cancelLP, { passive: true });
  $('#libList').addEventListener('click', e => { if (suppressClick) { suppressClick = false; e.stopImmediatePropagation(); e.preventDefault(); } }, true);

  $('#selbar').onclick = async e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const ps = selected(), act = b.dataset.act;
    if (act === 'done') { ui.sel = null; render(); return; }
    if (!ps.length) return toast('Сначала выберите фото');
    if (act === 'merge') await mergeSelected();
    else if (act === 'split') await splitSelected();
    else if (act === 'del') await deletePhotos(ps);
    else if (act === 'print' || act === 'post') { const val = !ps.every(p => p[act]); await setMark(ps, act, val); toast(`${val ? 'Отмечено' : 'Снято'} ${act === 'print' ? '🖨' : '📣'}: ${nPhotos(ps.length)}`); }
  };

  // Печать
  $('#printGrid').onclick = async e => {
    const cp = e.target.closest('.copies [data-d]');
    if (cp) {
      const p = photos.get(cp.closest('.copies').dataset.pid);
      p.copies = Math.max(1, Math.min(99, (p.copies || 1) + +cp.dataset.d));
      await savePhotos([p]); renderPrint(); return;
    }
    const ph = e.target.closest('.ph'); if (!ph) return;
    const p = photos.get(ph.dataset.pid);
    const mk = e.target.closest('[data-mk]');
    if (mk) { p[mk.dataset.mk] = !p[mk.dataset.mk]; await savePhotos([p]); render(); }
    else openViewer(p.id);
  };
  $('#printShare').onclick = () => {
    const ps = [...photos.values()].filter(p => p.print).sort((a, b) => a.date - b.date);
    const list = []; ps.forEach(p => { for (let k = 0; k < (p.copies || 1); k++) list.push(p); });
    const uniq = ps.length !== list.length && confirm('Некоторые фото нужны в нескольких экземплярах. Отправить файл столько раз, сколько отпечатков?\n\nОК — повторять, Отмена — каждое фото один раз.') ? list : ps;
    shareFiles(uniq, 'Фото на печать');
  };
  $('#printClear').onclick = async () => {
    const ps = [...photos.values()].filter(p => p.print);
    if (confirm(`Снять отметку «на печать» с ${nPhotos(ps.length)}?`)) await setMark(ps, 'print', false);
  };

  // Просмотр
  $('#vClose').onclick = closeViewer;
  $('#vPrev').onclick = () => stepViewer(-1);
  $('#vNext').onclick = () => stepViewer(1);
  const vToggle = f => async () => { const p = photos.get(ui.viewer); p[f] = !p[f]; await savePhotos([p]); showViewer(); render(); };
  $('#vPrint').onclick = vToggle('print');
  $('#vPost').onclick = vToggle('post');
  $('#vCopies').onclick = async e => {
    const b = e.target.closest('[data-d]'); if (!b) return;
    const p = photos.get(ui.viewer); p.copies = Math.max(1, Math.min(99, (p.copies || 1) + +b.dataset.d));
    await savePhotos([p]); showViewer(); render();
  };
  $('#vSplit').onclick = async () => { const p = photos.get(ui.viewer); await splitSelected([p]); showViewer(); };
  $('#vShare').onclick = () => shareFiles([photos.get(ui.viewer)], 'Фото');
  $('#vDel').onclick = async () => {
    const list = viewerList(), i = list.indexOf(ui.viewer);
    if (await deletePhotos([photos.get(ui.viewer)])) {
      const next = list[i + 1] || list[i - 1];
      if (next && photos.has(next)) { ui.viewerList = list.filter(id => photos.has(id)); ui.viewer = next; showViewer(); } else closeViewer();
    }
  };
  let sx = null;
  const vImg = $('#vImg');
  vImg.addEventListener('touchstart', e => { sx = e.touches[0].clientX; vImg.classList.add('drag'); }, { passive: true });
  vImg.addEventListener('touchmove', e => { if (sx != null) vImg.style.transform = `translateX(${(e.touches[0].clientX - sx) * 0.9}px)`; }, { passive: true });
  vImg.addEventListener('touchend', e => {
    vImg.classList.remove('drag');
    if (sx == null) return; const dx = e.changedTouches[0].clientX - sx; sx = null;
    const list = viewerList(), i = list.indexOf(ui.viewer), j = i + (dx < 0 ? 1 : -1);
    if (Math.abs(dx) > 60 && j >= 0 && j < list.length) {
      vImg.style.transform = `translateX(${dx < 0 ? -40 : 40}px)`;
      stepViewer(dx < 0 ? 1 : -1);
    } else vImg.style.transform = '';
  });
  document.addEventListener('keydown', e => {
    if ($('#viewer').hidden) return;
    if (e.key === 'ArrowLeft') stepViewer(-1); else if (e.key === 'ArrowRight') stepViewer(1); else if (e.key === 'Escape') closeViewer();
  });

  // Настройки
  $('#setBtn').onclick = () => { $('#sWin').value = settings.windowDays; $('#sBy').value = settings.groupBy; showEl($('#settings')); };
  $('#sClose').onclick = async () => {
    const w = Math.max(1, Math.min(365, parseInt($('#sWin').value) || 14));
    const by = $('#sBy').value;
    const changed = w !== settings.windowDays || by !== settings.groupBy;
    settings = { windowDays: w, groupBy: by };
    await kvSet('settings', settings);
    if (by) { // пересчитать дату для группировки
      const fix = [];
      photos.forEach(p => { const d = by === 'shot' && p.shot ? p.shot : p.file; if (d !== p.date) { p.date = d; fix.push(p); } });
      if (fix.length) await savePhotos(fix);
    }
    hideEl($('#settings'));
    render();
    if (changed && photos.size) toast('Новые правила применятся к новым фото. Чтобы применить ко всем — «Пересобрать все подборки».');
  };
  $('#sRegroup').onclick = async () => {
    if (!confirm('Собрать все подборки заново по датам? Названия и ручные изменения подборок пропадут. Отметки 🖨 и 📣 останутся.')) return;
    settings.windowDays = Math.max(1, Math.min(365, parseInt($('#sWin').value) || 14));
    settings.groupBy = $('#sBy').value;
    await kvSet('settings', settings);
    await dropGroups([...groups.keys()]); groups.clear();
    const all = [...photos.values()];
    all.forEach(p => { p.groupId = null; p.loose = true; p.date = settings.groupBy === 'shot' && p.shot ? p.shot : p.file; });
    const { newGroups } = autoGroup(all);
    await saveGroups(newGroups); await savePhotos(all);
    hideEl($('#settings')); ui.shuffleOrder = null; render();
    toast(`Подборок: ${newGroups.length}`);
  };
  $('#sWipe').onclick = async () => {
    if (!confirm('Удалить из Фотоплана ВСЕ фото, подборки и план? В приложении «Фото» снимки останутся.')) return;
    busy(true, 'Удаляю…', 0);
    const all = [...photos.values()];
    await removeOriginals(all);
    photos.clear(); await dropGroups([...groups.keys()]); groups.clear();
    plan = null; await kvSet('plan', null);
    busy(false); hideEl($('#settings')); render();
  };

  // План
  $('#planForm').addEventListener('input', planHint);
  $('#rollBtn').onclick = async () => {
    const params = readParams();
    if (!params.start || !params.end) return toast('Укажите даты');
    const keep = plan ? plan.entries.filter(e => e.done && unitByKey(e.key)) : [];
    if (!eligibleUnits(params.scope).filter(u => !keep.some(e => e.key === u.key)).length) return toast(params.scope === 'post' ? 'Нет фото с отметкой 📣' : 'Нет фото');
    plan = makePlan(params, keep);
    await kvSet('planParams', params);
    await savePlan(); renderPlan();
    $('#plan').scrollTop = 0;
    const first = plan.entries.find(e => !e.done);
    if (first) toast(`Первая публикация: ${fmtWhen.format(new Date(first.at))}, ${fmtTime.format(new Date(first.at))}`);
  };
  $('#planClear').onclick = async () => { if (confirm('Удалить план публикаций?')) { plan = null; await savePlan(); renderPlan(); } };
  $('#copyBtn').onclick = async () => {
    const t = planText();
    try { await navigator.clipboard.writeText(t); toast('Список скопирован'); }
    catch (e) { shareText(t, 'Фотоплан.txt', 'text/plain'); }
  };
  $('#icsBtn').onclick = () => shareText(planICS(), 'Fotoplan.ics', 'text/calendar');
  $('#planList').onclick = async e => {
    const row = e.target.closest('.entry'); if (!row) return;
    const ent = plan.entries[+row.dataset.i];
    if (e.target.closest('[data-done]')) { ent.done = !ent.done; await savePlan(); renderPlan(); return; }
    const u = unitByKey(ent.key); if (!u) return;
    const ps = plan.params.scope === 'all' ? u.photos : u.photos.filter(p => p.post);
    const list = ps.length ? ps : u.photos;
    if (e.target.closest('[data-share]')) shareFiles(list, unitTitle(u));
    else if (e.target.closest('[data-open]')) openUnit(u, list);
  };
  $('#uClose').onclick = () => { hideEl($('#unitSheet')); };
  $('#uShare').onclick = () => shareFiles($('#unitSheet')._photos, $('#unitSheet')._title);
  $('#uGrid').onclick = e => {
    const ph = e.target.closest('.ph'); if (!ph) return;
    openViewer(ph.dataset.pid, $('#unitSheet')._photos.map(p => p.id));
  };
  $$('.sheet').forEach(s => s.addEventListener('click', e => { if (e.target === s && s.id !== 'settings') hideEl(s); }));
}

/* ---------- Старт ---------- */
async function start() {
  db = await openDB();
  if (NATIVE) {
    try {
      const r = await Filesystem.getUri({ path: '', directory: 'DOCUMENTS' });
      docsBase = r.uri.endsWith('/') ? r.uri : r.uri + '/';
    } catch (e) { console.error(e); }
  }
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { /* */ }
  (await getAll('photos')).forEach(p => photos.set(p.id, p));
  (await getAll('groups')).forEach(g => groups.set(g.id, g));
  settings = Object.assign(settings, (await kvGet('settings')) || {});
  plan = (await kvGet('plan')) || null;
  fillParams(Object.assign(DEFAULT_PARAMS(), (await kvGet('planParams')) || {}, plan ? plan.params : {}));
  await cleanupGroups();
  bind();
  render();
}
start().catch(e => { document.body.innerHTML = `<pre style="padding:30px">Ошибка запуска: ${esc(e && (e.stack || e))}</pre>`; });
