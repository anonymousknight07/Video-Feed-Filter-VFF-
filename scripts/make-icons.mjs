// Generates placeholder PNG icons (no dependencies). Run: node scripts/make-icons.mjs
import fs from 'node:fs';
import zlib from 'node:zlib';

function png(size) {
  const SS = 4; // supersampling for smooth edges
  const raw = Buffer.alloc((size * 4 + 1) * size);
  const r = size * 0.22; // corner radius
  const inRoundRect = (x, y) => {
    const cx = Math.min(Math.max(x, r), size - r);
    const cy = Math.min(Math.max(y, r), size - r);
    return (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
  };
  // play triangle
  const ax = size * 0.38, ay = size * 0.28, bx = size * 0.38, by = size * 0.72, cx2 = size * 0.74, cy2 = size * 0.5;
  const inTri = (x, y) => {
    const s = (px, py, qx, qy) => (x - qx) * (py - qy) - (px - qx) * (y - qy);
    const d1 = s(ax, ay, bx, by), d2 = s(bx, by, cx2, cy2), d3 = s(cx2, cy2, ax, ay);
    return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
  };
  // diagonal "blocked" slash
  const inSlash = (x, y) => Math.abs(x - y) < size * 0.05 && x > size * 0.16 && x < size * 0.84;

  for (let py = 0; py < size; py++) {
    raw[py * (size * 4 + 1)] = 0;
    for (let px = 0; px < size; px++) {
      let rr = 0, gg = 0, bb = 0, aa = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const x = px + (sx + 0.5) / SS, y = py + (sy + 0.5) / SS;
          if (!inRoundRect(x, y)) continue;
          aa += 1;
          const white = inSlash(x, y) || inTri(x, y);
          rr += white ? 255 : 0xe5; gg += white ? 255 : 0x48; bb += white ? 255 : 0x3b;
        }
      }
      const o = py * (size * 4 + 1) + 1 + px * 4;
      const n = SS * SS;
      raw[o] = aa ? Math.round(rr / aa) : 0;
      raw[o + 1] = aa ? Math.round(gg / aa) : 0;
      raw[o + 2] = aa ? Math.round(bb / aa) : 0;
      raw[o + 3] = Math.round((aa / n) * 255);
    }
  }
  const chunk = (type, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type), data]);
    const crc = Buffer.alloc(4); crc.writeUInt32BE(zlib.crc32(body));
    return Buffer.concat([len, body, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 6; // 8-bit RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

fs.mkdirSync('assets/icons', { recursive: true });
for (const size of [16, 48, 128]) fs.writeFileSync(`assets/icons/icon${size}.png`, png(size));
console.log('icons written');
