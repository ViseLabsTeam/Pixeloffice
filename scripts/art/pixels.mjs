// Integer grid shared by scenery and sprites. Colors are RRGGBB or RRGGBBAA.
import { deflateSync, crc32 } from 'node:zlib';

function chunk(name, data) {
  const block = Buffer.alloc(12 + data.length);
  block.writeUInt32BE(data.length);
  block.write(name, 4);
  data.copy(block, 8);
  block.writeUInt32BE(crc32(block.subarray(4, -4)), block.length - 4);
  return block;
}

const colors = new Map();
export function pixels(width, height) {
  const rgba = Buffer.alloc(width * height * 4);
  function box(x, y, w, h, color) {
    if (!colors.has(color)) {
      if (!/^[a-f0-9]{6}([a-f0-9]{2})?$/i.test(color)) throw Error('Unknown color ' + color);
      colors.set(color, Buffer.from(color.length === 6 ? color + 'ff' : color, 'hex'));
    }
    const c = colors.get(color);
    for (let j = Math.max(y, 0); j < Math.min(y + h, height); j++) {
      for (let i = Math.max(x, 0); i < Math.min(x + w, width); i++) {
        const k = (j * width + i) * 4;
        if (c[3] === 255 || !rgba[k + 3]) rgba.writeUInt32BE(c.readUInt32BE(), k);
        else {
          const a = c[3] / 255, b = (1 - a) * rgba[k + 3] / 255;
          for (let n = 0; n < 3; n++) rgba[k + n] = Math.round((a * c[n] + b * rgba[k + n]) / (a + b));
          rgba[k + 3] = Math.round((a + b) * 255);
        }
      }
    }
  }
  const dot = (x, y, c) => box(x, y, 1, 1, c);
  function cut(x, y, w, h, c, r = 1) {
    for (let i = 0; i < h; i++) {
      const d = Math.max(0, r - Math.min(i, h - i - 1));
      box(x + d, y + i, w - 2 * d, 1, c);
    }
  }
  function oval(x, y, w, h, c) {
    for (let i = 0; i < h; i++) {
      const d = Math.round(w / 2 * (1 - Math.sqrt(1 - ((2 * i + 1) / h - 1) ** 2)));
      box(x + d, y + i, w - d * 2, 1, c);
    }
  }
  function line(x, y, u, v, color) {
    const n = Math.max(Math.abs(x - u), Math.abs(y - v), 1);
    for (let i = 0; i <= n; i++) dot(x + Math.round((u - x) * i / n), y + Math.round((v - y) * i / n), color);
  }
  function stamp(x, y, rows, palette, flip = false) {
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        if (row[i] !== '.') dot(x + (flip ? row.length - 1 - i : i), y + j, palette[row[i]]);
      }
    });
  }
  function png() {
    const header = Buffer.alloc(13);
    header.writeUInt32BE(width);
    header.writeUInt32BE(height, 4);
    header[8] = 8; header[9] = 6;
    const rows = Buffer.alloc(height * (1 + width * 4));
    for (let j = 0; j < height; j++) rgba.copy(rows, j * (1 + width * 4) + 1, j * width * 4, (j + 1) * width * 4);
    return Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', header), chunk('IDAT', deflateSync(rows)), chunk('IEND', Buffer.alloc(0))]);
  }
  return { width, height, box, cut, dot, oval, line, stamp, png };
}
