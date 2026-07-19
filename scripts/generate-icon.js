// 生成 256x256 应用图标 (icon.ico)
// 纯 Node.js 实现，无需额外依赖
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const SIZE = 256;

// 生成 RGBA 像素数据
function createRGBA() {
  const buf = Buffer.alloc(SIZE * SIZE * 4);
  const cx = SIZE / 2, cy = SIZE / 2;
  const outerR = SIZE / 2 - 8;
  const innerR = outerR - 12;

  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const i = (y * SIZE + x) * 4;
      const dx = x - cx, dy = y - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);

      // 圆角方形（近似用圆形 + 方形混合）
      const inSquare = Math.abs(dx) < outerR - 20 && Math.abs(dy) < outerR - 20;
      const inCorner = dist < outerR && (Math.abs(dx) > outerR - 20 || Math.abs(dy) > outerR - 20);

      if (inSquare || (inCorner && dist < outerR && dist > outerR - 10)) {
        // 主体蓝色渐变
        const t = Math.max(0, Math.min(1, (dist - (outerR - 10)) / 10));
        buf[i] = 74;     // R
        buf[i + 1] = 142 + Math.floor(16 * t); // G
        buf[i + 2] = 248; // B
        buf[i + 3] = 255; // A
      } else if (dist < outerR - 6) {
        // 内圈浅色
        buf[i] = 66;
        buf[i + 1] = 150;
        buf[i + 2] = 250;
        buf[i + 3] = 255;
      } else if (dist < outerR) {
        // 边缘（抗锯齿过渡）
        const alpha = Math.max(0, Math.min(255, Math.floor((outerR - dist) / 2 * 255)));
        buf[i] = 74;
        buf[i + 1] = 158;
        buf[i + 2] = 255;
        buf[i + 3] = alpha;
      } else {
        buf[i + 3] = 0; // 透明
      }
    }
  }

  // 在中心画白色 "C" 字母简化标记
  const charSize = 70;
  const charX = Math.floor(cx - charSize * 0.35);
  const charY = Math.floor(cy - charSize * 0.6);
  drawC(buf, charX, charY, charSize);

  return buf;
}

// 简单白色圆形 "C" 标记
function drawC(buf, ox, oy, size) {
  const cx = ox + size * 0.4;
  const cy = oy + size * 0.5;
  const outerR = size * 0.45;
  const innerR = size * 0.25;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size * 0.6; x++) {
      const px = ox + x, py = oy + y;
      if (px < 0 || px >= SIZE || py < 0 || py >= SIZE) continue;
      const dx = px - cx, dy = py - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist < outerR && dist > innerR && dx > -5) {
        const i = (py * SIZE + px) * 4;
        // 抗锯齿边缘
        const edge = Math.min(1, (outerR - dist) / 3, (dist - innerR) / 3);
        const alpha = Math.max(0, Math.min(255, Math.floor(edge * 255)));
        buf[i] = 255;
        buf[i + 1] = 255;
        buf[i + 2] = 255;
        buf[i + 3] = Math.min(buf[i + 3], alpha);
      }
    }
  }
}

// PNG 编码
function createPNG(rgba) {
  function crc32(buf) {
    const table = [];
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) {
        c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      }
      table[n] = c;
    }
    let crc = 0xFFFFFFFF;
    for (let i = 0; i < buf.length; i++) {
      crc = table[(crc ^ buf[i]) & 0xFF] ^ (crc >>> 8);
    }
    return (crc ^ 0xFFFFFFFF) >>> 0;
  }

  function chunk(type, data) {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const typeB = Buffer.from(type, 'ascii');
    const crcInput = Buffer.concat([typeB, data]);
    const crcVal = Buffer.alloc(4);
    crcVal.writeUInt32BE(crc32(crcInput));
    return Buffer.concat([len, typeB, data, crcVal]);
  }

  // 原始数据（每行前加 0 过滤字节）
  const rawData = Buffer.alloc(SIZE * (1 + SIZE * 4));
  for (let y = 0; y < SIZE; y++) {
    rawData[y * (1 + SIZE * 4)] = 0;
    for (let x = 0; x < SIZE; x++) {
      const src = (y * SIZE + x) * 4;
      const dst = y * (1 + SIZE * 4) + 1 + x * 4;
      rawData[dst] = rgba[src];
      rawData[dst + 1] = rgba[src + 1];
      rawData[dst + 2] = rgba[src + 2];
      rawData[dst + 3] = rgba[src + 3];
    }
  }

  const compressed = zlib.deflateSync(rawData);

  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(SIZE, 0);
  ihdrData.writeUInt32BE(SIZE, 4);
  ihdrData[8] = 8;  // bit depth
  ihdrData[9] = 6;  // RGBA
  ihdrData[10] = 0; ihdrData[11] = 0; ihdrData[12] = 0;

  return Buffer.concat([
    signature,
    chunk('IHDR', ihdrData),
    chunk('IDAT', compressed),
    chunk('IEND', Buffer.alloc(0))
  ]);
}

// ICO 容器封装
function createICO(pngData) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);   // reserved
  header.writeUInt16LE(1, 2);   // type: ICO
  header.writeUInt16LE(1, 4);   // count: 1

  const entry = Buffer.alloc(16);
  entry.writeUInt8(SIZE >= 256 ? 0 : SIZE, 0);  // width (0 = 256)
  entry.writeUInt8(SIZE >= 256 ? 0 : SIZE, 1);  // height (0 = 256)
  entry.writeUInt8(0, 2);                     // colors
  entry.writeUInt8(0, 3);                     // reserved
  entry.writeUInt16LE(1, 4);                  // planes
  entry.writeUInt16LE(32, 6);                 // bpp
  entry.writeUInt32LE(pngData.length, 8);     // size
  entry.writeUInt32LE(22, 12);                // offset (6 header + 16 entry)

  return Buffer.concat([header, entry, pngData]);
}

// 主流程
console.log('生成 ' + SIZE + 'x' + SIZE + ' RGBA 像素...');
const rgba = createRGBA();
console.log('编码 PNG...');
const png = createPNG(rgba);
console.log('封装 ICO...');
const ico = createICO(png);

const assetsDir = path.join(__dirname, '..', 'assets');
if (!fs.existsSync(assetsDir)) {
  fs.mkdirSync(assetsDir, { recursive: true });
}

const outputPath = path.join(assetsDir, 'icon.ico');
fs.writeFileSync(outputPath, ico);
console.log('图标已生成: ' + outputPath + ' (' + ico.length + ' 字节)');
