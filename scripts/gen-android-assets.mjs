#!/usr/bin/env node
// Génère les icônes Android (classiques, rondes, adaptatives) et l'écran de démarrage
// à partir de public/icon.svg. À relancer seulement si l'icône change.
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const RES = join(ROOT, 'android', 'app', 'src', 'main', 'res');
const BG = '#060a13';
const src = readFileSync(join(ROOT, 'public', 'icon.svg'), 'utf8');
const defs = src.match(/<defs>[\s\S]*?<\/defs>/)[0];
const art = src.match(/<g id="art">[\s\S]*?<\/g>/)[0];

const svg = (viewBox, body, size) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" width="${size}" height="${size}">${defs}${body}</svg>`;
// L'illustration occupe ~360 unités de large autour de (256, 256).
const view = (ratio) => {
  const v = 380 / ratio;
  return `${(256 - v / 2).toFixed(1)} ${(256 - v / 2).toFixed(1)} ${v.toFixed(1)} ${v.toFixed(1)}`;
};
const legacy = (size) => src.replace('<svg ', `<svg width="${size}" height="${size}" `);
const foreground = (size) => svg(view(0.6), art, size); // zone sûre adaptative
const round = (size) => {
  const vb = view(0.8);
  const [x, y, v] = vb.split(' ').map(Number);
  return svg(vb, `<circle cx="${x + v / 2}" cy="${y + v / 2}" r="${v / 2}" fill="url(#bg)"/>${art}`, size);
};

const DENS = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
const png = async (text, out) => {
  mkdirSync(dirname(out), { recursive: true });
  await sharp(Buffer.from(text)).png({ compressionLevel: 9 }).toFile(out);
};

for (const [d, k] of Object.entries(DENS)) {
  await png(legacy(Math.round(48 * k)), join(RES, `mipmap-${d}`, 'ic_launcher.png'));
  await png(round(Math.round(48 * k)), join(RES, `mipmap-${d}`, 'ic_launcher_round.png'));
  await png(foreground(Math.round(108 * k)), join(RES, `mipmap-${d}`, 'ic_launcher_foreground.png'));
}
for (const f of ['drawable/ic_launcher_background.xml', 'drawable-v24/ic_launcher_foreground.xml']) {
  const p = join(RES, f);
  if (existsSync(p)) rmSync(p);
}
writeFileSync(
  join(RES, 'values', 'ic_launcher_background.xml'),
  '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#0C2A55</color>\n</resources>\n',
);
for (const d of readdirSync(RES).filter((x) => x === 'drawable' || /^drawable-(port|land)-/.test(x))) {
  const file = join(RES, d, 'splash.png');
  if (!existsSync(file)) continue;
  const { width, height } = await sharp(file).metadata();
  const side = Math.round(Math.min(width, height) * 0.34);
  const icon = await sharp(Buffer.from(legacy(side))).png().toBuffer();
  await sharp({ create: { width, height, channels: 4, background: BG } }).composite([{ input: icon, gravity: 'center' }]).png({ compressionLevel: 9 }).toFile(file);
}
console.log('Ressources Android générées.');
