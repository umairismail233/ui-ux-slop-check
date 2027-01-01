// Runs inside the page after in-page.js: how readable is text that lies on a picture or a gradient?
// measure.mjs makes every letter invisible, photographs one screen at a time and hands the picture over here.
// window.__uiOver holds the texts still to do: { el, inks, alpha, need, name, moving }.
async (picture) => {
  const bytes = Uint8Array.from(atob(picture), (c) => c.charCodeAt(0));
  const image = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
  const ctx = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height }).getContext('2d', { willReadFrequently: true });
  ctx.drawImage(image, 0, 0);
  const { data } = ctx.getImageData(0, 0, image.width, image.height);
  const sharp = image.width / innerWidth;
  const light = (c) => {
    const [r, g, b] = c.map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const contrast = (a, b) => {
    const [x, y] = [light(a), light(b)].sort((m, n) => n - m);
    return (x + 0.05) / (y + 0.05);
  };
  /** Does something between the text and what lies under this point cut the text off there? */
  const cuts = (top, el, x) => {
    for (let e = el.parentElement; e && e !== top; e = e.parentElement) {
      const b = e.getBoundingClientRect();
      if (getComputedStyle(e).overflowX !== 'visible' && (x < b.left || x > b.right)) return true;
    }
    return false;
  };
  const done = [];
  window.__uiOver = window.__uiOver.filter((t) => {
    const range = document.createRange();
    const rects = [...t.el.childNodes].filter((n) => n.nodeType === 3 && n.data.trim()).flatMap((n) => (range.selectNodeContents(n), [...range.getClientRects()]));
    const here = rects.filter((r) => r.width > 2 && r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth);
    if (t.ground !== undefined && t.ground !== window.__uiGround(t.el)) { done.push({ weakest: 99, need: t.need, name: t.name, moving: true }); return false; }
    if (!here.length || here.length < rects.length / 2) return true;
    const values = [];
    const touchable = getComputedStyle(t.el).pointerEvents !== 'none';
    for (const r of here) {
      for (let i = 0.5; i < 24; i += 1) {
        // Under a sticky bar, or cut off by a frame, that part of the text cannot be seen now.
        const top = document.elementFromPoint(r.left + (r.width * i) / 24, (r.top + r.bottom) / 2);
        if (touchable && top && top !== t.el && !t.el.contains(top) && (!top.contains(t.el) || cuts(top, t.el, r.left + (r.width * i) / 24))) continue;
        for (let j = 0.5; j < 5; j += 1) {
          const [x, y] = [Math.floor((r.left + (r.width * i) / 24) * sharp), Math.floor((r.top + (r.height * j) / 5) * sharp)];
          const at = (y * image.width + x) * 4;
          const ground = [data[at], data[at + 1], data[at + 2]];
          values.push(Math.min(...t.inks.map((ink) => contrast(ground.map((g, k) => ink[k] * ink[3] * t.alpha + g * (1 - ink[3] * t.alpha)), ground))));
        }
      }
    }
    if (!values.length) return false;
    // The weakest tenth: one dark pixel is noise, a tenth of the words is a word nobody can read.
    values.sort((a, b) => a - b);
    done.push({ weakest: values[Math.floor(values.length / 10)], need: t.need, name: t.name, moving: t.moving });
    return false;
  });
  return done;
}
