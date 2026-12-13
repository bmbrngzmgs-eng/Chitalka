// Импорт книг: EPUB, FB2 (и .fb2.zip), TXT, PDF → { title, author, chapters: [{ t, p: [абзацы] }] }
// Особые абзацы: '\u0001' — подзаголовок, '\u0002' — стих, '\u0003' — эпиграф.
(() => {
  const loaded = {};
  function script(src) {
    if (loaded[src]) return loaded[src];
    loaded[src] = new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = src; s.onload = res; s.onerror = () => { delete loaded[src]; rej(new Error('Не удалось загрузить модуль импорта')); };
      document.head.appendChild(s);
    });
    return loaded[src];
  }
  const fail = (msg) => { throw new Error(msg); };
  const norm = (s) => String(s || '').replace(/[   ]/g, ' ').replace(/[­​﻿]/g, '').replace(/\s+/g, ' ').trim();
  const dashes = (s) => s.replace(/^--\s*/, '— ').replace(/\s--\s/g, ' — ').replace(/\s--$/, ' —').replace(/--/g, '—');

  function decode(buf) {
    const u8 = new Uint8Array(buf);
    if (u8[0] === 0xff && u8[1] === 0xfe) return new TextDecoder('utf-16le').decode(u8);
    if (u8[0] === 0xfe && u8[1] === 0xff) return new TextDecoder('utf-16be').decode(u8);
    try { return new TextDecoder('utf-8', { fatal: true }).decode(u8); } catch (e) {}
    return new TextDecoder('windows-1251').decode(u8);
  }
  function decodeXml(buf) {
    const head = new TextDecoder('windows-1252').decode(new Uint8Array(buf, 0, Math.min(400, buf.byteLength)));
    const m = head.match(/encoding\s*=\s*["']([\w.-]+)["']/i);
    if (m) { try { return new TextDecoder(m[1].toLowerCase()).decode(buf); } catch (e) {} }
    return decode(buf);
  }
  function fromName(name) {
    let base = name.replace(/\.(fb2\.zip|epub|fb2|txt|pdf|zip)$/i, '').replace(/[_]+/g, ' ').trim();
    const m = base.match(/^(.+?)\s+[—–-]\s+(.+)$/);
    if (m) return { author: m[1].trim(), title: m[2].trim() };
    return { author: '', title: base };
  }

  function finish(book) {
    let chapters = book.chapters
      .map((c) => ({ t: norm(c.t).slice(0, 140), p: c.p.map((x) => x.replace(/^([\u0001-\u0003]?)\s*/, '$1')).filter((x) => x.replace(/[\u0001-\u0003]/, '').trim()) }))
      .filter((c) => c.p.length);
    // слить совсем короткие главы (титульные страницы, эпиграфы) со следующими
    const merged = []; let carry = null;
    for (const c of chapters) {
      const n = c.p.reduce((s, x) => s + x.length, 0);
      if (n < 300 && chapters.length > 1) { carry = carry ? { t: carry.t || c.t, p: carry.p.concat(c.p) } : c; continue; }
      if (carry) { merged.push({ t: c.t || carry.t, p: carry.p.concat(c.p) }); carry = null; } else merged.push(c);
    }
    if (carry) { if (merged.length) merged[merged.length - 1].p.push(...carry.p); else merged.push(carry); }
    // разрезать гигантские главы
    const out = [];
    for (const c of merged) {
      const n = c.p.reduce((s, x) => s + x.length, 0);
      if (n <= 70000) { out.push(c); continue; }
      let buf = [], size = 0, k = 1;
      for (const p of c.p) {
        buf.push(p); size += p.length;
        if (size > 30000) { out.push({ t: (c.t ? c.t + ' · ' : '') + k, p: buf }); buf = []; size = 0; k++; }
      }
      if (buf.length) out.push({ t: (c.t ? c.t + ' · ' : '') + k, p: buf });
    }
    // сноски: в тексте стоят метки \uE000метка\uE001ключ\uE002 — убираем их, запоминаем место
    const notes = [], nIdx = {}, src = book.notes || {};
    const FN = /\uE000([^\uE001\uE002]*)\uE001([^\uE002]*)\uE002/g;
    for (const c of out) {
      const fn = [];
      c.p = c.p.map((raw, i) => {
        if (raw.indexOf('\uE000') < 0) return raw;
        const kind = /^[\u0001-\u0003]/.test(raw) ? 1 : 0;
        let clean = '', last = 0, m;
        FN.lastIndex = 0;
        while ((m = FN.exec(raw))) {
          clean += raw.slice(last, m.index); last = m.index + m[0].length;
          const txt = src[m[2]];
          if (!txt) continue;
          if (!(m[2] in nIdx)) { nIdx[m[2]] = notes.length; notes.push(txt.slice(0, 2000)); }
          fn.push([i, clean.length - kind, nIdx[m[2]], (m[1] || '*').slice(0, 6)]);
        }
        clean += raw.slice(last);
        return clean.replace(/[\uE000-\uE002]/g, '');
      });
      if (fn.length) c.fn = fn;
    }
    const chars = out.reduce((s, c) => s + c.p.reduce((a, x) => a + x.length, 0), 0);
    if (chars < 200) fail('В файле почти нет текста. Если это скан, в нём нет текстового слоя — такую книгу пока не прочитать.');
    const res = { v: 1, title: norm(book.title) || 'Без названия', author: norm(book.author), chapters: out, chars };
    if (notes.length) res.notes = notes;
    const lg = String(book.lang || '').trim().toLowerCase().slice(0, 2);
    if (/^[a-z]{2}$/.test(lg)) res.lang = lg === 'ua' ? 'uk' : lg;
    return res;
  }

  // ---------- TXT ----------
  const HEAD = /^(глава|часть|том|книга|chapter|part|book)(\s+[\wА-Яа-яЁё.\-]+){1,3}\.?$/i;
  const SOLO = /^(пролог|эпилог|предисловие|послесловие|prologue|epilogue)\.?$/i;
  const ROMAN = /^[IVXLCХІ]{1,7}\.?$/;
  const NUM = /^\d{1,3}\.?$/;
  function txt(text, name) {
    text = text.replace(/\r\n?/g, '\n');
    const lines = text.split('\n');
    const nb = lines.filter((l) => l.trim());
    const blank = lines.length - nb.length;
    const indented = nb.filter((l) => /^(\s{2,}|\t)\S/.test(l)).length;
    const avg = nb.reduce((s, l) => s + l.trim().length, 0) / Math.max(1, nb.length);
    let paras = [];
    if (avg < 90 && blank > nb.length * 0.15 && indented < nb.length * 0.3) {
      let buf = [];
      for (const l of lines) {
        if (!l.trim()) { if (buf.length) { paras.push(buf.join(' ')); buf = []; } }
        else buf.push(l.trim());
      }
      if (buf.length) paras.push(buf.join(' '));
    } else if (avg < 90 && indented > nb.length * 0.2) {
      let buf = '';
      for (const l of lines) {
        const s = l.trim();
        if (!s || /^(\s{2,}|\t)\S/.test(l)) { if (buf) paras.push(buf); buf = s; }
        else buf = buf ? (buf.endsWith('-') ? buf.slice(0, -1) + s : buf + ' ' + s) : s;
      }
      if (buf) paras.push(buf);
    } else paras = nb.map((l) => l.trim());
    paras = paras.map((p) => dashes(norm(p))).filter(Boolean);

    const meta = fromName(name);
    if (paras.length && norm(paras[0]).toLowerCase() === meta.title.toLowerCase()) paras.shift();
    const chapters = []; let cur = { t: '', p: [] }; let part = ''; let sub = false;
    const push = () => { if (cur.p.length) chapters.push(cur); };
    for (const s of paras) {
      const short = s.length < 60;
      if (short && /^(часть|том|книга|part|book)\s/i.test(s) && HEAD.test(s)) { push(); part = s.replace(/\.$/, ''); cur = { t: part, p: [] }; sub = true; continue; }
      if (short && (HEAD.test(s) || SOLO.test(s) || ROMAN.test(s) || NUM.test(s))) {
        push(); const lab = s.replace(/\.$/, '');
        cur = { t: [part, lab].filter(Boolean).join(' · '), p: [] }; sub = true; continue;
      }
      if (sub && short && !cur.p.length && s === s.toUpperCase() && /[А-ЯA-Z]/.test(s)) { cur.t += ' · ' + s[0] + s.slice(1).toLowerCase(); sub = false; continue; }
      sub = false;
      cur.p.push(s);
    }
    push();
    return finish({ title: meta.title, author: meta.author, chapters });
  }

  // ---------- XML helpers ----------
  const kids = (el) => [...el.children];
  const ln = (el) => (el.localName || el.nodeName || '').toLowerCase();
  const first = (el, name) => el && [...el.getElementsByTagName('*')].find((x) => ln(x) === name);
  const all = (el, name) => el ? [...el.getElementsByTagName('*')].filter((x) => ln(x) === name) : [];
  function xml(text, type) {
    const d = new DOMParser().parseFromString(text, type || 'application/xml');
    if (d.getElementsByTagName('parsererror').length) return null;
    return d;
  }

  // ---------- FB2 ----------
  function fb2(text, name) {
    const d = xml(text.replace(/^﻿/, '')) || xml(text, 'text/html');
    if (!d) fail('Не удалось разобрать FB2: файл повреждён');
    const ti = first(d, 'title-info');
    const meta = fromName(name);
    const title = norm(first(ti, 'book-title') && first(ti, 'book-title').textContent) || meta.title;
    const a = first(ti, 'author');
    const author = a ? norm([first(a, 'first-name'), first(a, 'last-name')].filter(Boolean).map((x) => x.textContent).join(' ')) || norm(first(a, 'nickname') && first(a, 'nickname').textContent) : meta.author;
    const bodies = all(d, 'body').filter((b) => !/notes|comments/i.test(b.getAttribute('name') || ''));
    if (!bodies.length) fail('В FB2 нет текста книги');
    // тела сносок: id секции → текст без заголовка-номера
    const notes = {};
    for (const nb of all(d, 'body').filter((b) => /notes|comments/i.test(b.getAttribute('name') || ''))) {
      for (const s of all(nb, 'section')) {
        const id = s.getAttribute('id'); if (!id) continue;
        const tx = kids(s).filter((x) => ln(x) !== 'title' && ln(x) !== 'section').map((x) => norm(x.textContent)).filter(Boolean).join('\n');
        if (tx) notes[id] = tx;
      }
    }
    const href = (a) => a.getAttribute('l:href') || a.getAttribute('xlink:href') || a.getAttributeNS && a.getAttributeNS('http://www.w3.org/1999/xlink', 'href') || a.getAttribute('href') || '';
    // текст абзаца со сносками-метками
    const ptext = (el) => {
      let s = '';
      const rec = (n) => {
        for (const c of n.childNodes) {
          if (c.nodeType === 3 || c.nodeType === 4) s += c.nodeValue;
          else if (c.nodeType === 1) {
            if (ln(c) === 'a') {
              const h = href(c).replace(/^#/, '');
              if (h && (c.getAttribute('type') === 'note' || notes[h])) { s += '\uE000' + norm(c.textContent).replace(/^[\[{(]|[\]})]$/g, '') + '\uE001' + h + '\uE002'; continue; }
            }
            rec(c);
          }
        }
      };
      rec(el);
      return norm(s);
    };
    const chapters = [];
    const titleOf = (sec) => { const t = kids(sec).find((x) => ln(x) === 'title'); return t ? norm(all(t, 'p').map((p) => p.textContent).join(' · ') || t.textContent) : ''; };
    const block = (el, out) => {
      const n = ln(el);
      if (n === 'p') out.push(ptext(el));
      else if (n === 'subtitle') out.push('\u0001' + norm(el.textContent));
      else if (n === 'poem') {
        for (const x of el.getElementsByTagName('*')) {
          if (ln(x) === 'v') out.push('\u0002' + ptext(x));
          else if (ln(x) === 'text-author') out.push('\u0003' + norm(x.textContent));
          else if (ln(x) === 'title') out.push('\u0001' + norm(x.textContent));
        }
      } else if (n === 'epigraph' || n === 'cite') {
        for (const x of kids(el)) {
          if (ln(x) === 'p' || ln(x) === 'text-author') out.push('\u0003' + norm(x.textContent));
          else if (ln(x) === 'poem') for (const v of all(x, 'v')) out.push('\u0003' + norm(v.textContent));
        }
      } else if (n === 'table') out.push(norm(el.textContent));
    };
    const walk = (sec, trail) => {
      const t = titleOf(sec);
      const tr = t ? trail.concat(t) : trail;
      const own = [];
      const subs = [];
      for (const x of kids(sec)) {
        if (ln(x) === 'section') subs.push(x);
        else if (ln(x) !== 'title') block(x, own);
      }
      if (own.length) chapters.push({ t: tr.slice(-2).join(' · '), p: own });
      for (const s of subs) walk(s, tr);
    };
    for (const b of bodies) {
      const secs = kids(b).filter((x) => ln(x) === 'section');
      const own = [];
      for (const x of kids(b)) if (ln(x) !== 'section' && ln(x) !== 'title') block(x, own);
      if (own.length) chapters.push({ t: '', p: own });
      for (const s of secs) walk(s, []);
    }
    const lang = first(ti, 'lang') ? first(ti, 'lang').textContent : '';
    return finish({ title, author, chapters, notes, lang });
  }

  // ---------- EPUB ----------
  const BLOCK = new Set(['p', 'div', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'li', 'blockquote', 'pre', 'dd', 'dt', 'tr', 'section', 'article', 'header', 'footer', 'aside', 'figure', 'figcaption', 'ul', 'ol', 'dl', 'table', 'tbody', 'thead', 'main', 'nav', 'hr', 'center', 'body']);
  const isRef = (c) => {
    const nm = ln(c);
    if (nm === 'a') {
      const h = c.getAttribute('href') || '';
      if (/noteref/.test(c.getAttribute('epub:type') || '')) return h;
      if (h.includes('#') && /^\W{0,2}(\d{1,4}|[*†‡]+|[ivx]{1,5})\W{0,2}$/i.test(norm(c.textContent)) && c.parentNode && /^(sup|span|small)$/.test(ln(c.parentNode))) return h;
      if (h.includes('#') && /footnote|note|fn/i.test((c.getAttribute('class') || '') + (c.getAttribute('id') || '')) && norm(c.textContent).length <= 5) return h;
    }
    if (nm === 'sup' && c.querySelector) { const a = c.querySelector('a[href*="#"]'); if (a && norm(c.textContent).length <= 6) return a.getAttribute('href'); }
    return '';
  };
  function htmlBlocks(body, base, refs) {
    const out = []; let heading = '';
    const hasBlock = (el) => kids(el).some((x) => BLOCK.has(ln(x)));
    const text = (el) => {
      const parts = []; let cur = '';
      const rec = (n) => {
        for (const c of n.childNodes) {
          if (c.nodeType === 3) cur += c.nodeValue;
          else if (c.nodeType === 1) {
            const nm = ln(c);
            if (nm === 'br') { parts.push(cur); cur = ''; }
            else if (nm === 'script' || nm === 'style') continue;
            else if (isRef(c)) {
              const hp = isRef(c), key = (hp.startsWith('#') ? base || '' : resolve(base || '', hp)) + '#' + (hp.split('#')[1] || '');
              if (refs) refs.add(key);
              cur += '\uE000' + norm(c.textContent).replace(/^[\[{(]|[\]})]$/g, '') + '\uE001' + key + '\uE002';
            }
            else rec(c);
          }
        }
      };
      rec(el); parts.push(cur);
      return parts.map(norm).filter(Boolean);
    };
    const walk = (el) => {
      for (const c of el.childNodes) {
        if (c.nodeType === 3) { const s = norm(c.nodeValue); if (s.length > 1) out.push(s); continue; }
        if (c.nodeType !== 1) continue;
        const n = ln(c);
        if (n === 'script' || n === 'style' || n === 'nav' || n === 'svg' || n === 'img') continue;
        if (n === 'aside' && /footnote|endnote|rearnote|note/.test(c.getAttribute('epub:type') || '')) continue;
        if (/^h[1-6]$/.test(n)) {
          const s = text(c).join(' ');
          if (!s) continue;
          if (!heading && !out.length && /^h[1-3]$/.test(n)) heading = s;
          else out.push('\u0001' + s);
          continue;
        }
        if (BLOCK.has(n) && hasBlock(c)) { walk(c); continue; }
        if (BLOCK.has(n) || n === 'span' || n === 'a' || n === 'em' || n === 'i' || n === 'b' || n === 'strong') {
          const lines = text(c);
          if (!lines.length) continue;
          const cls = (c.getAttribute('class') || '') + ' ' + (el.getAttribute && el.getAttribute('class') || '');
          const verse = lines.length > 1 || /poem|stanza|verse|stih/i.test(cls);
          const epi = /epigraph|cite|quote/i.test(cls) || n === 'blockquote' || ln(el) === 'blockquote';
          for (const s of lines) out.push((epi ? '\u0003' : verse ? '\u0002' : '') + s);
          continue;
        }
        walk(c);
      }
    };
    walk(body);
    return { heading, paras: out };
  }
  const dir = (p) => p.includes('/') ? p.slice(0, p.lastIndexOf('/') + 1) : '';
  const resolve = (base, href) => {
    const parts = (dir(base) + decodeURIComponent(href.split('#')[0])).split('/');
    const out = [];
    for (const x of parts) { if (x === '..') out.pop(); else if (x && x !== '.') out.push(x); }
    return out.join('/');
  };
  async function epub(buf, name, progress) {
    await script('lib/jszip.min.js');
    let zip;
    try { zip = await window.JSZip.loadAsync(buf); } catch (e) { fail('Не удалось открыть EPUB: архив повреждён'); }
    const file = (p) => zip.file(p) || zip.file(Object.keys(zip.files).find((k) => k.toLowerCase() === p.toLowerCase()) || '\u0000');
    const enc = file('META-INF/encryption.xml');
    if (enc) {
      const e = await enc.async('string');
      if (/<(\w+:)?CipherReference[^>]+URI="[^"]+\.x?html?"/i.test(e)) fail('Эта книга защищена DRM — её можно читать только в программе магазина');
    }
    const cont = file('META-INF/container.xml');
    if (!cont) fail('Это не похоже на EPUB: нет описания книги');
    const cd = xml(await cont.async('string'));
    const rf = cd && first(cd, 'rootfile');
    const opfPath = rf && rf.getAttribute('full-path');
    if (!opfPath || !file(opfPath)) fail('В EPUB не найдено описание книги');
    const opf = xml(await file(opfPath).async('string'));
    if (!opf) fail('Описание EPUB повреждено');
    const meta = fromName(name);
    const title = norm(first(opf, 'title') && first(opf, 'title').textContent) || meta.title;
    const author = norm(first(opf, 'creator') && first(opf, 'creator').textContent) || meta.author;
    const man = {};
    for (const it of all(opf, 'item')) man[it.getAttribute('id')] = { href: resolve(opfPath, it.getAttribute('href') || ''), type: it.getAttribute('media-type') || '', props: it.getAttribute('properties') || '' };
    const spine = all(opf, 'itemref').map((r) => man[r.getAttribute('idref')]).filter(Boolean);
    // оглавление: href → название
    const toc = {};
    try {
      const sp = first(opf, 'spine');
      const ncxId = sp && sp.getAttribute('toc');
      const ncx = ncxId && man[ncxId];
      if (ncx && file(ncx.href)) {
        const nd = xml(await file(ncx.href).async('string'));
        for (const np of all(nd, 'navpoint')) {
          const lab = first(np, 'text'); const c = first(np, 'content');
          if (lab && c) { const h = resolve(ncx.href, c.getAttribute('src') || ''); if (!toc[h]) toc[h] = norm(lab.textContent); }
        }
      }
      const nav = Object.values(man).find((m) => /\bnav\b/.test(m.props));
      if (nav && file(nav.href)) {
        const nd = xml(await file(nav.href).async('string'), 'application/xhtml+xml') || xml(await file(nav.href).async('string'), 'text/html');
        for (const a of all(nd, 'a')) { const h = resolve(nav.href, a.getAttribute('href') || ''); if (!toc[h]) toc[h] = norm(a.textContent); }
      }
    } catch (e) {}
    const chapters = [], refs = new Set(), docs = {};
    for (let i = 0; i < spine.length; i++) {
      const it = spine[i];
      if (!/html|xml/.test(it.type) && !/\.x?html?$/i.test(it.href)) continue;
      const f = file(it.href);
      if (!f) continue;
      const src = await f.async('string');
      const doc = xml(src, 'application/xhtml+xml') || new DOMParser().parseFromString(src, 'text/html');
      const body = first(doc, 'body') || doc.documentElement;
      if (!body) continue;
      docs[it.href] = doc;
      const { heading, paras } = htmlBlocks(body, it.href, refs);
      chapters.push({ t: toc[it.href] || heading || '', p: heading && toc[it.href] && toc[it.href] !== heading ? ['\u0001' + heading].concat(paras) : paras });
      if (progress) progress((i + 1) / spine.length);
    }
    // тексты сносок: ищем элемент по id в том же или другом файле книги
    const notes = {};
    for (const key of refs) {
      try {
        const [p, id] = [key.slice(0, key.lastIndexOf('#')), key.slice(key.lastIndexOf('#') + 1)];
        if (!id) continue;
        let doc = docs[p];
        if (!doc && file(p)) { const s = await file(p).async('string'); doc = docs[p] = xml(s, 'application/xhtml+xml') || new DOMParser().parseFromString(s, 'text/html'); }
        if (!doc) continue;
        let el = doc.getElementById ? doc.getElementById(id) : null;
        if (!el) el = all(doc, '*').find((x) => x.getAttribute && (x.getAttribute('id') === id || x.getAttribute('name') === id));
        if (!el) continue;
        // ссылка-якорь внутри абзаца → берём весь абзац или блок сноски
        let box = el;
        while (box && box.parentNode && norm(box.textContent).length < 4 && ln(box.parentNode) !== 'body') box = box.parentNode;
        let tx = norm(box.textContent).replace(/^\W{0,2}(\d{1,4}|[*†‡]+)\W{0,2}\s*/, '').replace(/\s*(↩|⮌|↑|\^)\s*$/, '');
        if (tx.length > 1) notes[key] = tx;
      } catch (e) {}
    }
    const lang = first(opf, 'language') ? first(opf, 'language').textContent : '';
    return finish({ title, author, chapters, notes, lang });
  }

  // ---------- PDF ----------
  async function pdf(buf, name, progress) {
    await script('lib/pdf.min.js');
    const lib = window.pdfjsLib;
    if (!lib) fail('Не удалось загрузить модуль PDF');
    lib.GlobalWorkerOptions.workerSrc = 'lib/pdf.worker.min.js';
    let doc;
    try { doc = await lib.getDocument({ data: new Uint8Array(buf), isEvalSupported: false }).promise; }
    catch (e) { fail(/password/i.test(e && e.name || '') ? 'PDF защищён паролем' : 'Не удалось открыть PDF'); }
    const meta = fromName(name);
    let title = meta.title, author = meta.author;
    try { const m = await doc.getMetadata(); if (m && m.info) { if (norm(m.info.Title).length > 2) title = norm(m.info.Title); if (norm(m.info.Author)) author = norm(m.info.Author); } } catch (e) {}
    const pages = [];
    for (let n = 1; n <= doc.numPages; n++) {
      const page = await doc.getPage(n);
      const tc = await page.getTextContent();
      const lines = []; let cur = null;
      for (const it of tc.items) {
        if (typeof it.str !== 'string') continue;
        const y = it.transform[5], x = it.transform[4], h = Math.abs(it.transform[3]) || it.height || 10;
        if (!cur || Math.abs(y - cur.y) > h * 0.5) { cur = { y, x, h, s: '' }; lines.push(cur); }
        cur.s += it.str;
        if (it.hasEOL) cur = null;
      }
      const ls = lines.map((l) => ({ ...l, s: norm(l.s) })).filter((l) => l.s);
      // убрать колонтитулы и номера страниц
      while (ls.length && /^\d{1,4}$/.test(ls[ls.length - 1].s)) ls.pop();
      while (ls.length && /^\d{1,4}$/.test(ls[0].s)) ls.shift();
      pages.push(ls);
      page.cleanup && page.cleanup();
      if (progress) progress(n / doc.numPages);
    }
    const paras = [];
    for (const ls of pages) {
      if (!ls.length) continue;
      const lens = ls.map((l) => l.s.length).sort((a, b) => a - b);
      const med = lens[Math.floor(lens.length / 2)] || 60;
      const gaps = []; for (let i = 1; i < ls.length; i++) gaps.push(Math.abs(ls[i - 1].y - ls[i].y));
      const g = gaps.slice().sort((a, b) => a - b)[Math.floor(gaps.length / 2)] || 14;
      const minX = Math.min(...ls.map((l) => l.x));
      let buf = '';
      ls.forEach((l, i) => {
        const prev = ls[i - 1];
        const brk = !prev || Math.abs(prev.y - l.y) > g * 1.45 || prev.s.length < med * 0.7 && /[.!?…:»"]$/.test(prev.s) || (l.x - minX > 8 && /^[—–\-«"A-ZА-ЯЁ]/.test(l.s) && /[.!?…:»"]$/.test(prev.s));
        if (brk && buf) { paras.push(buf); buf = ''; }
        buf = !buf ? l.s : /[a-zа-яё]-$/i.test(buf) && /^[a-zа-яё]/.test(l.s) ? buf.slice(0, -1) + l.s : buf + ' ' + l.s;
      });
      if (buf) {
        if (paras.length && !/[.!?…:»"]$/.test(paras[paras.length - 1]) && /^[a-zа-яё]/.test(buf)) paras[paras.length - 1] += ' ' + buf;
        else paras.push(buf);
      }
    }
    const res = txt(paras.join('\n\n'), name);
    res.title = title; res.author = author;
    if (res.chapters.length === 1 && doc.numPages > 12) {
      const all = res.chapters[0].p, per = Math.ceil(all.length / Math.ceil(doc.numPages / 10));
      res.chapters = [];
      for (let i = 0, k = 1; i < all.length; i += per, k++) res.chapters.push({ t: 'Часть ' + k, p: all.slice(i, i + per) });
    }
    return res;
  }

  async function parseFile(file, progress) {
    const name = file.name || 'книга';
    const buf = await file.arrayBuffer();
    const u8 = new Uint8Array(buf.slice(0, 64));
    const head = new TextDecoder('latin1').decode(u8);
    const lower = name.toLowerCase();
    if (head.startsWith('%PDF') || lower.endsWith('.pdf')) return pdf(buf, name, progress);
    if (u8[0] === 0x50 && u8[1] === 0x4b) {
      if (/mimetypeapplication\/epub\+zip/.test(head) || lower.endsWith('.epub')) return epub(buf, name, progress);
      await script('lib/jszip.min.js');
      const zip = await window.JSZip.loadAsync(buf).catch(() => fail('Не удалось распаковать архив'));
      if (zip.file('META-INF/container.xml')) return epub(buf, name, progress);
      const f = Object.values(zip.files).find((x) => /\.fb2$/i.test(x.name)) || Object.values(zip.files).find((x) => /\.txt$/i.test(x.name));
      if (!f) fail('В архиве нет книги в формате FB2, EPUB или TXT');
      const inner = await f.async('arraybuffer');
      return /\.fb2$/i.test(f.name) ? fb2(decodeXml(inner), f.name.split('/').pop()) : txt(decode(inner), f.name.split('/').pop());
    }
    if ((u8[0] === 0xff && u8[1] === 0xfe) || (u8[0] === 0xfe && u8[1] === 0xff)) {
      const t = decode(buf);
      return /<FictionBook/i.test(t.slice(0, 4000)) ? fb2(t.replace(/^\s*<\?xml[^>]*\?>/, ''), name) : txt(t, name);
    }
    if (lower.endsWith('.fb2') || /<\?xml|<FictionBook/i.test(head)) return fb2(decodeXml(buf), name);
    if (lower.endsWith('.txt') || !/[\u0000-\u0008]/.test(head)) return txt(decode(buf), name);
    fail('Этот формат пока не поддерживается. Подойдут EPUB, FB2, TXT и PDF');
  }

  window.Parse = { file: parseFile, txt, fb2 };
})();
