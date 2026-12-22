// Erzeugt Bilder und App-Icons aus dem Fischmotiv art/pez-original.webp (Ausschnitte, nichts nachgezeichnet):
// src/ui/brand/pez.webp (ganz), pez-kopf.webp (Kopf) und public/*.png. Ergebnis wird eingecheckt; nur neu laufen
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
await browser.close();
