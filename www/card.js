// Карточка цитаты для сторис: 1080×1920 (9:16) или 1080×1080 (1:1), три стиля.
(() => {
  const LOOKS = {
    cover: (c) => ({ bg: c, fg: '#1E2230', dot: 'rgba(30,34,48,.25)', title: '#1E2230' }),
    paper: (c) => ({ bg: '#F2EFE8', fg: '#1E2230', dot: c, strip: c, title: '#1E2230' }),
    night: (c) => ({ bg: '#171A26', fg: '#F2EFE8', dot: c, title: c, border: '#2C3248' })
  };
  async function fonts() {
    try {
      await Promise.race([
        Promise.all(['italic 600 60px Manrope', '700 40px Unbounded', '700 30px Manrope', '600 30px Manrope'].map((f) => document.fonts.load(f, 'Ая'))),
        new Promise((r) => setTimeout(r, 2500))
      ]);
    } catch (e) {}
  }
  function wrap(ctx, text, maxW) {
    const words = text.split(/\s+/); const lines = []; let line = '';
    for (const w of words) {
      const t = line ? line + ' ' + w : w;
      if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t;
    }
    if (line) lines.push(line);
    return lines;
  }
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  async function draw(canvas, o) {
    await fonts();
    const W = 1080, H = o.fmt === 'square' ? 1080 : 1920;
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d');
    const L = LOOKS[o.tpl || 'cover'](o.color || '#A9CBEA');
    ctx.fillStyle = L.bg; ctx.fillRect(0, 0, W, H);
    if (L.border) { ctx.strokeStyle = L.border; ctx.lineWidth = 6; ctx.strokeRect(3, 3, W - 6, H - 6); }
    const padX = o.tpl === 'paper' ? 150 : 110, padY = o.fmt === 'square' ? 100 : 150;
    if (L.strip) { ctx.fillStyle = L.strip; ctx.fillRect(0, 0, 44, H); }
    ctx.fillStyle = L.dot; ctx.beginPath(); ctx.arc(padX + 34, padY + 34, 34, 0, Math.PI * 2); ctx.fill();
    // подпись
    const footH = 230;
    ctx.fillStyle = L.title; ctx.font = '700 50px Unbounded, sans-serif'; ctx.textBaseline = 'alphabetic';
    const tl = wrap(ctx, o.title || '', W - padX * 2).slice(0, 2);
    let fy = H - padY - 150 - (tl.length - 1) * 62;
    tl.forEach((l, i) => ctx.fillText(l, padX, fy + i * 62));
    ctx.fillStyle = L.fg; ctx.globalAlpha = 0.72; ctx.font = '600 40px Manrope, sans-serif';
    ctx.fillText(o.author || '', padX, H - padY - 88);
    ctx.globalAlpha = 0.5; ctx.font = '700 32px Manrope, sans-serif';
    ctx.fillText('моя полка', padX, H - padY);
    ctx.globalAlpha = 1;
    // цитата — подбираем кегль
    const top = padY + 140, bottom = fy - 90 - (tl.length - 1) * 0;
    const maxW = W - padX * 2;
    let size = o.fmt === 'square' ? 78 : 92, lines, lh;
    const q = '«' + o.text.replace(/^[«"„]+|[»"“]+$/g, '') + '»';
    for (; size >= 30; size -= 3) {
      ctx.font = 'italic 600 ' + size + 'px Manrope, system-ui, sans-serif';
      lh = Math.round(size * 1.38);
      lines = wrap(ctx, q, maxW);
      if (lines.length * lh <= bottom - top) break;
    }
    const total = lines.length * lh;
    let y = top + Math.max(0, (bottom - top - total) / 2) + size;
    ctx.fillStyle = L.fg;
    for (const l of lines) { if (y > bottom + size) break; ctx.fillText(l, padX, y); y += lh; }
    return canvas;
  }
  const blob = (canvas) => new Promise((r) => canvas.toBlob(r, 'image/png'));
  window.Card = { draw, blob };
})();
