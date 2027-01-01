// Runs inside an empty page: how loud and how full is a finished picture (a flyer, a card, a post), whoever or whatever made it?
// The picture is made 390 wide first, as people see it on a phone. Then two things are counted:
// calm: the share of small squares in which nothing happens (the eye can rest there); hues: the strong colours that cover at least one part in a hundred.
async (picture, type) => {
  const bytes = Uint8Array.from(atob(picture), (c) => c.charCodeAt(0));
  const image = await createImageBitmap(new Blob([bytes], { type }));
  const [W, H] = [390, Math.max(13, Math.round((390 * image.height) / image.width))];
  const ctx = Object.assign(document.createElement('canvas'), { width: W, height: H }).getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = '#fff'; // what is see-through is seen on white
  ctx.fillRect(0, 0, W, H);
  ctx.drawImage(image, 0, 0, W, H);
  const phone = ctx.canvas.toDataURL('image/png').split(',')[1];
  const { data } = ctx.getImageData(0, 0, W, H);
  const SIDE = 13;
  let [squares, calm] = [0, 0];
  for (let top = 0; top + SIDE <= H; top += SIDE)
    for (let left = 0; left + SIDE <= W; left += SIDE) {
      const [low, high] = [[255, 255, 255], [0, 0, 0]];
      for (let y = top; y < top + SIDE; y += 1)
        for (let x = left; x < left + SIDE; x += 1)
          for (let c = 0; c < 3; c += 1) {
            const v = data[(y * W + x) * 4 + c];
            if (v < low[c]) low[c] = v;
            if (v > high[c]) high[c] = v;
          }
      squares += 1;
      if (Math.max(...high.map((v, c) => v - low[c])) < 30) calm += 1;
    }
  const NAMES = ['red', 'orange', 'yellow', 'green', 'teal', 'blue', 'violet', 'pink'];
  const ENDS = [15, 42, 70, 160, 200, 255, 290, 345]; // where each colour ends on the circle; red goes round
  const seen = NAMES.map(() => 0);
  for (let i = 0; i < data.length; i += 4) {
    const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
    const [max, min] = [Math.max(r, g, b), Math.min(r, g, b)];
    if (max - min < 80) continue; // grey, cream and very dark tones are ground, not colour
    const h = (60 * (max === r ? (g - b) / (max - min) : max === g ? (b - r) / (max - min) + 2 : (r - g) / (max - min) + 4) + 360) % 360;
    seen[h >= 345 ? 0 : ENDS.findIndex((end) => h < end)] += 1;
  }
  const hues = NAMES.map((name, i) => ({ name, share: seen[i] / (W * H) })).filter((h) => h.share >= 0.01).sort((a, b) => b.share - a.share);
  return { phone, width: image.width, height: image.height, calm: calm / squares, hues };
}
