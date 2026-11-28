// Generates the extension icons (no dependencies). Run: node scripts/make-icons.mjs
// Design: a red rounded square with a white play triangle ("video") crossed by a slash
// ("filtered out"). The slash is separated from the triangle by a thin red gap so it
// stays readable down to 16 px.
import fs from 'node:fs';
import zlib from 'node:zlib';

const TOP = [0xff, 0x5a, 0x3c]; // gradient top
const BOTTOM = [0xc9, 0x1f, 0x2e]; // gradient bottom
const SS = 4; // supersampling for smooth edges

function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

function png(size) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  const radius = size * 0.22;
  const inRoundRect = (x, y) => {
    const cx = Math.min(Math.max(x, radius), size - radius);
    const cy = Math.min(Math.max(y, radius), size - radius);
    return (x - cx) ** 2 + (y - cy) ** 2 <= radius * radius;
  };
  // play triangle, optically centred
  const A = [size * 0.32, size * 0.2], B = [size * 0.32, size * 0.8], C = [size * 0.8, size * 0.5];
  const side = (p, q, x, y) => (x - q[0]) * (p[1] - q[1]) - (p[0] - q[0]) * (y - q[1]);
  const inTriangle = (x, y) => {
    const d1 = side(A, B, x, y), d2 = side(B, C, x, y), d3 = side(C, A, x, y);
    return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
  };
  // slash from top-left to bottom-right
  const S0 = [size * 0.2, size * 0.2], S1 = [size * 0.8, size * 0.8];
  const slashHalf = size * 0.032;
  const gapHalf = size * 0.062;

  for (let py = 0; py < size; py++) {
    raw[py * (size * 4 + 1)] = 0;
    for (let px = 0; px < size; px++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const x = px + (sx + 0.5) / SS, y = py + (sy + 0.5) / SS;
          if (!inRoundRect(x, y)) continue;
          const t = y / size;
          let cr = TOP[0] + (BOTTOM[0] - TOP[0]) * t;
          let cg = TOP[1] + (BOTTOM[1] - TOP[1]) * t;
          let cb = TOP[2] + (BOTTOM[2] - TOP[2]) * t;
          const d = distToSegment(x, y, S0[0], S0[1], S1[0], S1[1]);
          if (d <= slashHalf) {
            cr = cg = cb = 255; // the slash
          } else if (inTriangle(x, y) && d > gapHalf) {
            cr = cg = cb = 255; // the triangle, cut by the gap around the slash
          }
          a += 1; r += cr; g += cg; b += cb;
        }
      }
      const o = py * (size * 4 + 1) + 1 + px * 4;
      raw[o] = a ? Math.round(r / a) : 0;
      raw[o + 1] = a ? Math.round(g / a) : 0;
      raw[o + 2] = a ? Math.round(b / a) : 0;
      raw[o + 3] = Math.round((a / (SS * SS)) * 255);
    }
  }

  const chunk = (type, data) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(zlib.crc32(body));
    return Buffer.concat([len, body, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

fs.mkdirSync('assets/icons', { recursive: true });
for (const size of [16, 32, 48, 128, 512]) {
  fs.writeFileSync(`assets/icons/icon${size}.png`, png(size));
}
console.log('icons written: 16, 32, 48, 128, 512');
