// Runs inside an empty page: how loud and how full is a finished picture (a flyer, a card, a post), whoever or whatever made it?
// The picture is made 390 wide first, as people see it on a phone. Then two things are counted:
// calm: the share of small squares in which nothing happens (the eye can rest there); hues: the strong colours that cover at least one part in a hundred.
// And two to lay an old and a new version side by side: detail, how much there is to see (the size of a JPEG for each pixel); paint, how much of the picture has which colour.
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
  const blob = await new Promise((done) => ctx.canvas.toBlob(done, 'image/jpeg', 0.75));
  // The colours on a picture of 96 x 96: lightness in 7 steps, red-green and blue-yellow in 12, each shared with its neighbours so that a small change of tone is no change.
  const small = Object.assign(document.createElement('canvas'), { width: 96, height: 96 }).getContext('2d', { willReadFrequently: true });
  small.imageSmoothingQuality = 'high';
  small.drawImage(ctx.canvas, 0, 0, 96, 96);
  const dots = small.getImageData(0, 0, 96, 96).data;
  const line = (v) => (v > 10.31 ? ((v / 255 + 0.055) / 1.055) ** 2.4 : v / 255 / 12.92);
  const root = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const step = (v, last) => Math.min(last, Math.max(0, Math.floor(v)));
  const SIZE = [7, 12, 12];
  let paint = new Array(7 * 12 * 12).fill(0);
  for (let i = 0; i < dots.length; i += 4) {
    const [r, g, b] = [line(dots[i]), line(dots[i + 1]), line(dots[i + 2])];
    const [x, y, z] = [root((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.9505), root(0.2126 * r + 0.7152 * g + 0.0722 * b), root((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.089)];
    paint[(step((116 * y - 16) / 20, 6) * 12 + step((500 * (x - y) + 110) / 22, 11)) * 12 + step((200 * (y - z) + 110) / 22, 11)] += 1 / (96 * 96);
  }
  for (const [axis, jump] of [[0, 144], [1, 12], [2, 1]])
    paint = paint.map((v, i) => {
      const at = Math.floor(i / jump) % SIZE[axis];
      return (2 * v + paint[at ? i - jump : i] + paint[at < SIZE[axis] - 1 ? i + jump : i]) / 4;
    });
  return { detail: blob.size / (W * H), paint, phone, width: image.width, height: image.height, calm: calm / squares, hues };
}
