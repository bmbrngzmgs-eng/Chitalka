// Хранилище «Читалки»: облако Claude (db + assets), а без него — IndexedDB этого устройства.
(() => {
  const pad = (n) => String(n).padStart(2, '0');
  const today = (d = new Date()) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());

  // ---------- IndexedDB ----------
  let idbP = null;
  const mem = { kv: new Map(), content: new Map() };
  function idb() {
    if (idbP) return idbP;
    idbP = new Promise((res) => {
      try {
        const r = indexedDB.open('chitalka', 1);
        r.onupgradeneeded = () => { r.result.createObjectStore('kv'); r.result.createObjectStore('content'); };
        r.onsuccess = () => res(r.result);
        r.onerror = () => res(null);
        r.onblocked = () => res(null);
        setTimeout(() => res(null), 4000);
      } catch (e) { res(null); }
    });
    return idbP;
  }
  async function get(store, key) {
    const d = await idb();
    if (!d) return mem[store].get(key);
    return new Promise((res) => {
      try {
        const q = d.transaction(store).objectStore(store).get(key);
        q.onsuccess = () => res(q.result);
        q.onerror = () => res(undefined);
      } catch (e) { res(mem[store].get(key)); }
    });
  }
  async function put(store, key, val) {
    const d = await idb();
    if (!d) { mem[store].set(key, val); return; }
    return new Promise((res) => {
      try {
        const t = d.transaction(store, 'readwrite');
        t.objectStore(store).put(val, key);
        t.oncomplete = () => res();
        t.onerror = () => res();
        t.onabort = () => res();
      } catch (e) { mem[store].set(key, val); res(); }
    });
  }
  async function del(store, key) {
    const d = await idb();
    if (!d) { mem[store].delete(key); return; }
    return new Promise((res) => {
      try {
        const t = d.transaction(store, 'readwrite');
        t.objectStore(store).delete(key);
        t.oncomplete = () => res();
        t.onerror = () => res();
      } catch (e) { res(); }
    });
  }

  // ---------- состояние ----------
  const PROFILE = { initials: '', sign: '', sym: 'star', ink: 'clay', theme: 'night', size: 17, font: 'serif', sound: 'none', days: {}, flowMode: 'page', badges: {}, cols: [], works: {} };
  const S = {
    mode: 'boot',          // boot | local | cloud
    books: new Map(),
    marks: new Map(),
    profile: { ...PROFILE },
    note: '',               // строка о состоянии облака
    leftovers: 0,           // книги, сохранённые на устройстве без облака
    assets: null,
    downloads: null,
    cloudReady: false
  };
  const subs = new Set();
  const emit = (what) => subs.forEach((f) => { try { f(what); } catch (e) { console.error(e); } });

  let ns = 'local';
  let saveT = 0;
  function persistLocal() {
    clearTimeout(saveT);
    saveT = setTimeout(() => {
      put('kv', ns + ':books', [...S.books.values()]);
      put('kv', ns + ':marks', [...S.marks.values()]);
      put('kv', ns + ':profile', S.profile);
    }, 300);
  }
  async function loadNs(name) {
    ns = name;
    const [b, m, p] = await Promise.all([get('kv', name + ':books'), get('kv', name + ':marks'), get('kv', name + ':profile')]);
    S.books = new Map((b || []).map((x) => [x.id, x]));
    S.marks = new Map((m || []).map((x) => [x.id, x]));
    S.profile = { ...PROFILE, ...(p || {}) };
  }

  // ---------- облако ----------
  let db = null, paths = null;
  const queue = new Map();      // path -> {next, busy}
  const soft = new Map();       // id -> timer (отложенные записи прогресса)
  const DEL = Symbol('del');

  const clean = (o) => JSON.parse(JSON.stringify(o));

  function pathOf(kind, id) {
    if (kind === 'profile') return paths.profile;
    return (kind === 'book' ? paths.books : paths.marks) + '/' + id;
  }
  const dirty = new Set();
  function write(kind, id, data) {
    if (S.mode !== 'cloud') { persistLocal(); if (S.mode === 'wait') dirty.add(kind + '\u0000' + id); return; }
    persistLocal();
    const path = pathOf(kind, id);
    const e = queue.get(path) || { busy: false };
    e.next = data === null ? DEL : clean(data);
    queue.set(path, e);
    if (!e.busy) pump(path, e);
  }
  async function pump(path, e) {
    e.busy = true;
    while (e.next !== undefined) {
      const d = e.next; e.next = undefined;
      try {
        if (d === DEL) await db.doc(path).delete();
        else await db.doc(path).set(d);
      } catch (err) {
        if (err && err.code === 'quota_exceeded') { S.note = 'Облако заполнено: удалите несколько книг или цитат'; emit('note'); }
        else if (err && err.code === 'unavailable') {
          await new Promise((r) => setTimeout(r, 800 + Math.random() * 1200));
          if (e.next === undefined) e.next = d;
        } else if (err && (err.code === 'revoked' || err.code === 'not_granted')) {
          S.note = 'Нет связи с облаком — изменения остаются на этом устройстве'; emit('note');
          break;
        } else console.warn('db', err);
      }
    }
    e.busy = false;
  }
  function softWrite(kind, id, obj, ms) {
    clearTimeout(soft.get(id));
    soft.set(id, setTimeout(() => {
      soft.delete(id);
      if (kind === 'book') { if (S.books.has(id)) write('book', id, S.books.get(id)); }
      else write('profile', 'p', S.profile);
    }, ms));
  }
  function flushSoft() {
    for (const [id, t] of soft) {
      clearTimeout(t); soft.delete(id);
      if (id === '__profile') write('profile', 'p', S.profile);
      else if (S.books.has(id)) write('book', id, S.books.get(id));
    }
  }

  function applyColl(map, snap) {
    const next = new Map();
    for (const d of snap.docs) next.set(d.id, { ...d.data(), id: d.id });
    for (const id of soft.keys()) if (map.has(id) && next.has(id)) next.set(id, map.get(id));
    return next;
  }

  async function connect() {
    const c = window.claude;
    if (!c || typeof c.use !== 'function') return null;
    try {
      const [d, user] = await Promise.all([c.use('db'), c.use('user')]);
      if (!d || !user) return null;
      const uid = await user.id();
      if (!uid) return null;
      return { d, uid };
    } catch (e) { return null; }
  }

  function startCloud(d, uid) {
    db = d; S.mode = 'cloud'; ns = 'cloud';
    put('kv', 'mode', 'cloud');
    const base = 'data/users/' + uid;
    paths = { profile: base + '/profile', books: base + '/profile/books', marks: base + '/profile/marks' };
    for (const k of dirty) {
      const [kind, id] = k.split('\u0000');
      const src = kind === 'book' ? S.books.get(id) : kind === 'mark' ? S.marks.get(id) : S.profile;
      write(kind, id, src || null);
    }
    dirty.clear();
    const got = { books: false, marks: false, profile: false };
    const t = setTimeout(() => {
      if (!got.books || !got.marks) { S.note = 'Облако пока не отвечает — показываю то, что сохранено на устройстве'; emit('note'); }
    }, 10000);
    const done = (k, snap) => {
      if (snap.metadata && snap.metadata.fromCache) return;
      if (got[k]) return;
      got[k] = true;
      if (got.books && got.marks && got.profile) {
        clearTimeout(t);
        if (S.note.startsWith('Облако пока')) { S.note = ''; emit('note'); }
        S.cloudReady = true;
        checkLeftovers();
        syncContent();
        emit('ready');
      }
    };
    const fail = (k) => (err) => {
      clearTimeout(t);
      S.note = 'Нет связи с облаком — показываю сохранённое на устройстве';
      got[k] = true; emit('note');
    };
    db.collection(paths.books).onSnapshot((snap) => {
      S.books = applyColl(S.books, snap); persistLocal(); emit('books'); done('books', snap);
    }, fail('books'));
    db.collection(paths.marks).onSnapshot((snap) => {
      S.marks = applyColl(S.marks, snap); persistLocal(); emit('marks'); done('marks', snap);
    }, fail('marks'));
    db.doc(paths.profile).onSnapshot((snap) => {
      if (!soft.has('__profile')) S.profile = { ...PROFILE, ...(snap.exists ? snap.data() : {}) };
      persistLocal(); emit('profile'); done('profile', snap);
    }, fail('profile'));
  }

  async function syncContent() {
    for (let i = 0; i < 40 && !S.assets; i++) await new Promise((r) => setTimeout(r, 500));
    if (!S.assets) return;
    for (const b of [...S.books.values()]) {
      if (b.classic || b.asset) continue;
      const data = await get('content', b.id);
      if (data) await uploadContent(b.id, data);
    }
  }

  async function checkLeftovers() {
    const lb = (await get('kv', 'local:books')) || [];
    const fresh = lb.filter((b) => !S.books.has(b.id));
    S.leftovers = fresh.length;
    if (fresh.length) emit('leftovers');
  }

  async function migrateLocal() {
    if (S.mode !== 'cloud') return 0;
    const [lb, lm, lp] = await Promise.all([get('kv', 'local:books'), get('kv', 'local:marks'), get('kv', 'local:profile')]);
    let n = 0;
    for (const b of lb || []) if (!S.books.has(b.id)) { S.books.set(b.id, b); write('book', b.id, b); n++; }
    for (const m of lm || []) if (!S.marks.has(m.id)) { S.marks.set(m.id, m); write('mark', m.id, m); }
    if (lp && !S.profile.initials && lp.initials) { S.profile = { ...S.profile, ...lp }; write('profile', 'p', S.profile); }
    await put('kv', 'local:books', []); await put('kv', 'local:marks', []);
    S.leftovers = 0;
    emit('books'); emit('marks');
    for (const b of lb || []) if (!b.classic && !b.asset) {
      const data = await get('content', b.id);
      if (data) uploadContent(b.id, data);
    }
    return n;
  }

  async function init() {
    const last = (await get('kv', 'mode')) || 'local';
    await loadNs(last);
    S.mode = 'wait';
    emit('all');
    const c = window.claude;
    if (c && typeof c.use === 'function') {
      c.use('assets').then((a) => { S.assets = a; emit('caps'); }).catch(() => {});
      c.use('downloads').then((x) => { S.downloads = x; emit('caps'); }).catch(() => {});
    }
    const conn = await connect();
    if (conn) startCloud(conn.d, conn.uid);
    else {
      if (last !== 'local') { await loadNs('local'); }
      S.mode = 'local'; ns = 'local';
      put('kv', 'mode', 'local');
      S.note = '';
      emit('all');
    }
  }

  // ---------- содержимое книг ----------
  const cache = new Map();
  async function putContent(id, data) { cache.set(id, data); await put('content', id, data); }
  async function getContent(b) {
    let d = cache.get(b.id) || await get('content', b.id);
    if (!d && b.classic) {
      const r = await fetch('classics/' + encodeURIComponent(b.classic) + '.json');
      if (!r.ok) throw new Error('Не удалось открыть книгу из библиотеки классики');
      d = await r.json();
      put('content', b.id, d);
    }
    if (!d && b.asset) {
      const r = await fetch('/_blob/' + encodeURIComponent(b.asset));
      if (r.ok) { d = await r.json(); put('content', b.id, d); }
    }
    if (!d || !Array.isArray(d.chapters) || !d.chapters.length) {
      throw new Error('Текст этой книги сохранён на другом устройстве. Откройте её там или добавьте файл ещё раз.');
    }
    cache.clear(); cache.set(b.id, d);
    return d;
  }
  async function uploadContent(id, data) {
    if (S.mode !== 'cloud' || !S.assets) return false;
    try {
      const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
      const res = await S.assets.upload(blob, { type: 'application/json' });
      const b = S.books.get(id);
      if (b) { b.asset = res.id; S.books.set(id, b); write('book', id, b); emit('books'); }
      return true;
    } catch (e) { console.warn('upload', e); return false; }
  }

  // ---------- публичный интерфейс ----------
  window.Store = {
    S, today,
    on(f) { subs.add(f); return () => subs.delete(f); },
    init,
    books: () => [...S.books.values()],
    book: (id) => S.books.get(id),
    marks: () => [...S.marks.values()],
    marksOf: (id) => [...S.marks.values()].filter((m) => m.book === id),
    saveBook(b, opt = {}) {
      S.books.set(b.id, b);
      if (opt.soft) { persistLocal(); if (S.mode === 'cloud') softWrite('book', b.id, b, 2500); }
      else { clearTimeout(soft.get(b.id)); soft.delete(b.id); write('book', b.id, b); }
      if (!opt.quiet) emit('books');
    },
    async deleteBook(id) {
      const b = S.books.get(id);
      S.books.delete(id); clearTimeout(soft.get(id)); soft.delete(id);
      write('book', id, null);
      for (const m of [...S.marks.values()]) if (m.book === id) { S.marks.delete(m.id); write('mark', m.id, null); }
      del('content', id); cache.delete(id);
      if (b && b.asset && S.assets) { try { await S.assets.delete(b.asset); } catch (e) {} }
      emit('books'); emit('marks');
    },
    saveMark(m) { S.marks.set(m.id, m); write('mark', m.id, m); emit('marks'); },
    deleteMark(id) { S.marks.delete(id); write('mark', id, null); emit('marks'); },
    saveProfile(patch, opt = {}) {
      S.profile = { ...S.profile, ...patch };
      if (opt.soft) { persistLocal(); if (S.mode === 'cloud') softWrite('profile', '__profile', null, 1500); }
      else { clearTimeout(soft.get('__profile')); soft.delete('__profile'); write('profile', 'p', S.profile); }
      if (!opt.quiet) emit('profile');
    },
    addMinutes(bookId, min) {
      const d = today();
      const days = { ...(S.profile.days || {}) };
      days[d] = (days[d] || 0) + min;
      const keys = Object.keys(days).sort();
      while (keys.length > 120) delete days[keys.shift()];
      // общий счётчик минут — для статистики воска (дни хранятся только за 120 дней)
      const base = S.profile.totalMin != null ? S.profile.totalMin : Object.values(S.profile.days || {}).reduce((s, x) => s + x, 0);
      this.saveProfile({ days, totalMin: base + min }, { soft: true, quiet: true });
      const b = S.books.get(bookId);
      if (b) {
        b.minutes = (b.minutes || 0) + min;
        b.dayMin = b.lastDay === d ? (b.dayMin || 0) + min : min;
        b.lastDay = d;
        // сессии чтения — для годичных колец в лесу: перерыв больше получаса начинает новую
        const t = Math.round(Date.now() / 60000), ses = Array.isArray(b.ses) ? b.ses : [], L = ses[ses.length - 1];
        if (L && t - (L[2] || 0) <= 30) { L[1] += min; L[2] = t; } else ses.push([d, min, t]);
        while (ses.length > 240) ses.splice(0, 2, [ses[0][0], ses[0][1] + ses[1][1], ses[1][2]]);
        b.ses = ses;
        this.saveBook(b, { soft: true, quiet: true });
      }
    },
    flush: () => { flushSoft(); persistLocal(); },
    getContent, putContent, uploadContent, migrateLocal
  };
  window.addEventListener('pagehide', () => window.Store.flush());
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') window.Store.flush(); });
})();
