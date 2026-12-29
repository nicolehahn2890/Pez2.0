// Erzeugt Bilder und App-Icons aus dem Fischmotiv art/pez-original.webp (Ausschnitte, nichts nachgezeichnet):
// src/ui/brand/pez.webp (ganz), pez-kopf.webp (Kopf) und public/*.png. Dazu die zwoelf Gesichter aus
// art/pez-gesichter.webp (schon freigestellt) einzeln nach src/ui/brand/gesichter/. Ergebnis wird eingecheckt; nur neu laufen
// lassen, wenn sich das Motiv aendert. Aufruf: node scripts/make-art.mjs (Chromium: Playwright oder PW_CHROMIUM_PATH)
/* global Image, OffscreenCanvas, document -- laeuft im Browser (page.evaluate) */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = 'data:image/webp;base64,' + fs.readFileSync(path.join(ROOT, 'art/pez-original.webp')).toString('base64');

// Ausschnitte im Original (1199 x 1312): x, y, Breite, Hoehe
const FULL = [0, 0, 1199, 1312];
const HEAD = [330, 66, 570, 570];
// Android schneidet bis auf einen Kreis mit 80 % Durchmesser zu: mehr Rand um den Kopf
const HEAD_WIDE = [230, 0, 760, 760];

const FILES = [
  ['src/ui/brand/pez.webp', FULL, 768, 840],
  ['src/ui/brand/pez-kopf.webp', HEAD, 240, 240],
  ['public/favicon.png', HEAD, 48, 48],
  ['public/apple-touch-icon.png', HEAD, 180, 180],
  ['public/icon-192.png', HEAD, 192, 192],
  ['public/icon-512.png', HEAD, 512, 512],
  ['public/icon-maskable-512.png', HEAD_WIDE, 512, 512],
];

const browser = await chromium.launch(process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {});
const page = await browser.newPage();
for (const [file, crop, width, height] of FILES) {
  const data = await page.evaluate(
    async ([src, crop, width, height, type]) => {
      const img = new Image();
      img.src = src;
      await img.decode();
      // Schrittweise verkleinern, damit die feinen Punkte nicht flimmern
      let [x, y, w, h] = crop;
      let from = img;
      while (w / 2 > width) {
        const half = new OffscreenCanvas(Math.round(w / 2), Math.round(h / 2));
        const c = half.getContext('2d');
        c.imageSmoothingQuality = 'high';
        c.drawImage(from, x, y, w, h, 0, 0, half.width, half.height);
        [from, x, y, w, h] = [half, 0, 0, half.width, half.height];
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(from, x, y, w, h, 0, 0, width, height);
      return canvas.toDataURL(type, 0.82);
    },
    [src, crop, width, height, file.endsWith('.webp') ? 'image/webp' : 'image/png'],
  );
  fs.writeFileSync(path.join(ROOT, file), Buffer.from(data.split(',')[1], 'base64'));
  console.log(`${file} (${Math.round(fs.statSync(path.join(ROOT, file)).size / 1024)} KB)`);
}

// Gesichter im Bogen (1536 x 1024): Name, Ausschnitt x, y, Breite, Hoehe (jeweils knapp um Kopf samt Beiwerk)
const FACES = [
  ['cool', [10, 7, 372, 325]],
  ['wuetend', [389, 7, 369, 324]],
  ['lachen', [771, 8, 366, 323]],
  ['verliebt', [1159, 7, 371, 322]],
  ['staunen', [10, 343, 370, 312]],
  ['genervt', [395, 344, 369, 310]],
  ['zwinkern', [772, 342, 369, 313]],
  ['weinen', [1163, 343, 342, 318]],
  ['frech', [10, 677, 365, 319]],
  ['gruebeln', [394, 674, 366, 327]],
  ['kuss', [771, 675, 405, 318]],
  ['bruellen', [1162, 671, 364, 327]],
];
const FACE_SIZE = 152;
const sheet = 'data:image/webp;base64,' + fs.readFileSync(path.join(ROOT, 'art/pez-gesichter.webp')).toString('base64');
fs.mkdirSync(path.join(ROOT, 'src/ui/brand/gesichter'), { recursive: true });
for (const [name, crop] of FACES) {
  const data = await page.evaluate(
    async ([src, [x, y, w, h], size]) => {
      const img = new Image();
      img.src = src;
      await img.decode();
      const cut = new OffscreenCanvas(w, h);
      const c = cut.getContext('2d');
      c.drawImage(img, x, y, w, h, 0, 0, w, h);
      // Was vom Nachbarn hereinragt, haengt am Rand des Ausschnitts: diese Flaechen entfernen
      const px = c.getImageData(0, 0, w, h);
      const alpha = (i) => px.data[i * 4 + 3];
      const gone = new Uint8Array(w * h);
      const todo = [];
      const take = (i, min) => {
        if (!gone[i] && alpha(i) > min) {
          gone[i] = 1;
          todo.push(i);
        }
      };
      for (let i = 0; i < w; i++) [i, (h - 1) * w + i].forEach((p) => take(p, 40));
      for (let j = 0; j < h; j++) [j * w, j * w + w - 1].forEach((p) => take(p, 40));
      const spread = (min) => {
        while (todo.length) {
          const i = todo.pop();
          const col = i % w;
          if (col > 0) take(i - 1, min);
          if (col < w - 1) take(i + 1, min);
          if (i >= w) take(i - w, min);
          if (i < w * (h - 1)) take(i + w, min);
        }
      };
      spread(40);
      // ... samt ihrem blassen Saum (drei Pixel weit)
      for (let round = 0; round < 3; round++) {
        const edge = [];
        gone.forEach((g, i) => g && edge.push(i));
        const before = gone.slice();
        todo.push(...edge);
        const batch = todo.splice(0);
        for (const i of batch) {
          const col = i % w;
          for (const n of [col > 0 ? i - 1 : -1, col < w - 1 ? i + 1 : -1, i - w, i + w]) {
            if (n >= 0 && n < w * h && !before[n] && alpha(n) <= 40) gone[n] = 1;
          }
        }
      }
      gone.forEach((g, i) => g && (px.data[i * 4 + 3] = 0));
      c.putImageData(px, 0, 0);
      // Halbieren, dann mittig in ein Quadrat setzen
      const half = new OffscreenCanvas(Math.round(w / 2), Math.round(h / 2));
      const hc = half.getContext('2d');
      hc.imageSmoothingQuality = 'high';
      hc.drawImage(cut, 0, 0, half.width, half.height);
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = size;
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingQuality = 'high';
      const scale = size / Math.max(w, h);
      ctx.drawImage(half, (size - w * scale) / 2, (size - h * scale) / 2, w * scale, h * scale);
      return canvas.toDataURL('image/webp', 0.9);
    },
    [sheet, crop, FACE_SIZE],
  );
  const file = `src/ui/brand/gesichter/${name}.webp`;
  fs.writeFileSync(path.join(ROOT, file), Buffer.from(data.split(',')[1], 'base64'));
  console.log(`${file} (${Math.round(fs.statSync(path.join(ROOT, file)).size / 1024)} KB)`);
}
await browser.close();
