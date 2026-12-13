import { rmSync } from 'node:fs';
import path from 'node:path';

import { cobaltBackdrop, eyebrow, eyebrowHeight, EYEBROW, heading, headingHeight, HEADING, ratio } from '../brand.ts';
import { checkLegibility } from '../check.ts';
import { brand, dir } from '../config.ts';
import { capHeight, measure, type FontKey } from '../fonts.ts';
import { ico, icns, ICNS_TYPES } from '../icons.ts';
import { checkCollisions, program, type Program, type ProgramInput } from '../programs.ts';
import { png, write } from '../render.ts';
import { symbols } from '../symbols.ts';
import { round, svgDocument, text } from '../svg.ts';
import { color } from '../tokens.ts';

// Program logos (program-docs ORTAK.md §15, D24–D31), one folder per program in 08-program/<slug>. The template is
// the app icon's tile: the program's letters in white Archivo 600 with the coral full stop of the headings, so every
// program logo has exactly one coral element, as the Han Dijit mark has its coral dot. When letters collide (D31),
// the full stop grows into a coral badge (the dot's shape) that carries the sector symbol; the letters stay the same.
// Printed documents never show a program logo (D30), so there is no document logo here.

const LETTER_FONT: FontKey = 'Archivo/600';
/** Cap height of the letters and the widest the letter group may be, as shares of the tile. */
const CAP = 0.34;
const MAX_WIDTH = 0.7;
/**
 * Symbol badge: side and gap before it as shares of the cap height, symbol size as a share of the side. The badge
 * is the brand dot's shape (the mark's dot: a square with chamfered corners), enlarged.
 */
const DISC = 0.82;
const DISC_GAP = 0.14;
const DISC_SYMBOL = 0.6;
const DOT_CHAMFER = 44.76 / 189.605;
/** macOS draws the icon inside 824 of 1024 px (Apple icon grid); Windows and Linux use the whole square. */
const MAC_TILE = 824 / 1024;
const ICO_SIZES = [16, 24, 32, 48, 64, 128, 256];
const PNG_SIZES = [16, 24, 32, 48, 64, 128, 256, 512, 1024];

/** The program tile: rounded square, letters and the coral full stop or symbol disc, top-left at (x, y). */
export function programTile(x: number, y: number, size: number, p: Program, fill: string = color.primary): string {
  const tracking = HEADING.tracking;
  const cap = capHeight(LETTER_FONT, 1);
  const lettersAt = (fontSize: number) => measure(p.letters, LETTER_FONT, fontSize, tracking);
  // Without a symbol the full stop belongs to the run (measured with it); with one, the disc follows the letters.
  const groupAt = (fontSize: number) =>
    p.symbol ? lettersAt(fontSize) + (DISC_GAP + DISC) * cap * fontSize + tracking * fontSize : measure(`${p.letters}.`, LETTER_FONT, fontSize, tracking);
  let fontSize = (CAP * size) / cap;
  fontSize = Math.min(fontSize, (fontSize * MAX_WIDTH * size) / groupAt(fontSize));
  const capPx = cap * fontSize;
  const left = x + (size - groupAt(fontSize)) / 2;
  const baseline = y + (size + capPx) / 2;
  const rect = `<rect x="${round(x)}" y="${round(y)}" width="${round(size)}" height="${round(size)}" rx="${round(size * ratio.tileRadius)}" fill="${fill}"/>`;
  if (!p.symbol) {
    return `${rect}${text({ x: left, y: baseline, text: p.letters, font: LETTER_FONT, size: fontSize, fill: color.onPrimary, tracking, stop: color.accent })}`;
  }
  const d = DISC * capPx;
  const cx = left + lettersAt(fontSize) + tracking * fontSize + DISC_GAP * capPx + d / 2;
  const cy = baseline - d / 2;
  const s = d * DISC_SYMBOL;
  const symbol = `<g transform="translate(${round(cx - s / 2)} ${round(cy - s / 2)}) scale(${round(s / 16, 6)})"><path fill="${color.onAccent}" d="${symbols[p.symbol]}"/></g>`;
  return `${rect}${text({ x: left, y: baseline, text: p.letters, font: LETTER_FONT, size: fontSize, fill: color.onPrimary, tracking })}${badge(cx, cy, d)}${symbol}`;
}

/** The brand dot's octagon (square with chamfered corners), centred at (cx, cy). */
function badge(cx: number, cy: number, side: number): string {
  const h = side / 2;
  const c = side * DOT_CHAMFER;
  const points = [[-h + c, -h], [h - c, -h], [h, -h + c], [h, h - c], [h - c, h], [-h + c, h], [-h, h - c], [-h, -h + c]];
  return `<path fill="${color.accent}" d="M${points.map(([px, py]) => `${round(cx + px!)} ${round(cy + py!)}`).join(' L')} Z"/>`;
}

/** In-app lockup: the tile next to "HAN DİJİT" (eyebrow mono) over the short name (Archivo 600); the display name (D28). */
function lockup(p: Program, on: 'paper' | 'cobalt'): { width: number; height: number; body: string } {
  const T = 200;
  const gap = T * ratio.lockupGap;
  const nameSize = T * 0.36;
  const eyeSize = T * 0.15;
  const eyeText = brand.name.toLocaleUpperCase('tr-TR');
  const eyeCap = capHeight(EYEBROW.font, eyeSize);
  const nameCap = capHeight(HEADING.font, nameSize);
  const lineGap = T * 0.13;
  const top = (T - (eyeCap + lineGap + nameCap)) / 2;
  const x = T + gap;
  const nameFill = on === 'cobalt' ? color.onSurface : color.ink;
  const eyeFill = on === 'cobalt' ? color.onSurface : color.ink2;
  const width = x + Math.max(measure(p.short, HEADING.font, nameSize, HEADING.tracking), measure(eyeText, EYEBROW.font, eyeSize, EYEBROW.tracking));
  const body = [
    programTile(0, 0, T, p, on === 'cobalt' ? color.surfaceStrip : color.primary),
    text({ x, y: top + eyeCap, text: eyeText, font: EYEBROW.font, size: eyeSize, fill: eyeFill, tracking: EYEBROW.tracking }),
    text({ x, y: top + eyeCap + lineGap + nameCap, text: p.short, font: HEADING.font, size: nameSize, fill: nameFill, tracking: HEADING.tracking }),
  ].join('');
  return { width: Math.ceil(width), height: T, body };
}

/** Download page image 1200×630 on the cobalt surface: tile, display name with the coral stop, web address. */
function downloadImage(p: Program): { width: number; height: number; defs: string; body: string } {
  const W = 1200;
  const H = 630;
  const back = cobaltBackdrop({
    width: W,
    height: H,
    glows: [{ cx: 60, cy: 40, r: 300 }, { cx: W - 60, cy: 100, r: 330 }],
    dots: { pitch: 22, radius: 1.6, fade: 'sides' },
  });
  const tileSize = 176;
  const size = p.displayName.length <= 22 ? 72 : 60;
  const lines = [p.displayName];
  const blocks = [tileSize, 40 + headingHeight(1, size), 24 + eyebrowHeight(20)];
  let top = (H - blocks.reduce((sum, b) => sum + b, 0)) / 2;
  const tile = programTile((W - tileSize) / 2, top, tileSize, p, color.surfaceStrip);
  top += tileSize + 40;
  const title = heading({ x: W / 2, top, size, title: p.displayName, maxWidth: W - 160, align: 'center', lines }).svg;
  top += headingHeight(1, size) + 24;
  const web = eyebrow({ x: W / 2, top, size: 20, label: brand.web, align: 'center', uppercase: false });
  return { width: W, height: H, defs: back.defs, body: `${back.body}${tile}${title}${web}` };
}

async function iconDocument(p: Program, canvas: number, tileSize: number): Promise<string> {
  const offset = (canvas - tileSize) / 2;
  return svgDocument({ width: canvas, height: canvas, title: `${p.displayName} · uygulama ikonu`, body: programTile(offset, offset, tileSize, p) });
}

export async function buildProgram(p: Program): Promise<void> {
  const out = path.join(dir.program, p.slug);
  rmSync(out, { recursive: true, force: true });
  const icon = path.join(out, 'uygulama-ikonu');

  // App icon: PNG set (Linux, Electron window), Windows ICO, macOS ICNS on the Apple grid.
  const full = await iconDocument(p, 1024, 1024);
  const mac = await iconDocument(p, 1024, 1024 * MAC_TILE);
  write(path.join(icon, 'icon.svg'), full);
  write(path.join(icon, 'icon.png'), png(full, 1024));
  for (const size of PNG_SIZES) write(path.join(icon, 'png', `${size}x${size}.png`), png(full, size));
  write(path.join(icon, 'icon.ico'), ico(ICO_SIZES.map(size => ({ size, png: png(full, size) }))));
  write(path.join(icon, 'icon.icns'), icns(ICNS_TYPES.map(([type, size]) => ({ type, png: png(mac, size) }))));

  // In-app logo: the tile alone and the lockup with the display name, on light and on cobalt grounds.
  const logo = path.join(out, 'logo');
  write(path.join(logo, 'svg', 'ikon.svg'), full);
  write(path.join(logo, 'png', 'ikon.png'), png(full, 512));
  for (const [variant, on] of [['renkli', 'paper'], ['negatif', 'cobalt']] as const) {
    const l = lockup(p, on);
    const svg = await svgDocument({ width: l.width, height: l.height, title: `${p.displayName} · logo (${on === 'paper' ? 'açık zemin' : 'kobalt zemin'})`, body: l.body });
    write(path.join(logo, 'svg', `logo-yatay-${variant}.svg`), svg);
    write(path.join(logo, 'png', `logo-yatay-${variant}.png`), png(svg, Math.round((l.width * 600) / l.height)));
  }

  // Download page image.
  const image = downloadImage(p);
  const svg = await svgDocument({ width: image.width, height: image.height, title: `${p.displayName} · indirme sayfası görseli`, defs: image.defs, body: image.body });
  checkLegibility(`${p.slug} indirme görseli`, svg, image.width);
  write(path.join(out, 'indirme', 'indirme-gorseli-1200x630.svg'), svg);
  write(path.join(out, 'indirme', 'indirme-gorseli-1200x630.png'), png(svg));
  write(path.join(out, 'indirme', 'indirme-gorseli-2400x1260.png'), png(svg, 2400));

  // What the program reads: its display name, letters and symbol.
  const { name, slug, short, displayName, letters, symbol } = p;
  write(path.join(out, 'program.json'), `${JSON.stringify({ name, slug, short, displayName, letters, symbol: symbol ?? null }, null, 2)}\n`);
}

/** Builds the given programs after checking the letters of all registered ones (D31). */
export async function buildPrograms(inputs: ProgramInput[], registered: ProgramInput[] = inputs): Promise<Program[]> {
  const chosen = inputs.map(program);
  const byName = new Map(registered.map(input => [input.name, program(input)]));
  for (const item of chosen) byName.set(item.name, item);
  checkCollisions([...byName.values()]);
  for (const item of chosen) await buildProgram(item);
  return chosen;
}
