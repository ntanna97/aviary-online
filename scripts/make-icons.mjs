// Renders the PWA icons in public/icons from one SVG mark (the Feather logo
// on the brand green). Rasterised with Playwright's Chromium, which isn't a
// project dependency: `npm i --no-save playwright && npm run icons`.
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "public/icons");
mkdirSync(out, { recursive: true });

const BG = "#35533F", INK = "#FBFAF7";
const feather = `
  <path d="M12.67 19a2 2 0 0 0 1.416-.588l6.154-6.172a6 6 0 0 0-8.49-8.49L5.586 9.914A2 2 0 0 0 5 11.328V18a1 1 0 0 0 1 1z"/>
  <path d="M16 8 2 22"/><path d="M17.5 15H9"/>`;
// scale = how much of the tile the 24px glyph fills; radius 0 = full bleed
const svg = ({ scale, radius }) => {
  const s = (512 * scale) / 24, off = (512 - 24 * s) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="${radius}" fill="${BG}"/>
  <g transform="translate(${off} ${off}) scale(${s})" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${feather}</g>
</svg>`;
};

const icons = [
  { file: "icon.svg", svg: svg({ scale: 0.62, radius: 112 }) },
  { file: "icon-192.png", size: 192, svg: svg({ scale: 0.62, radius: 112 }) },
  { file: "icon-512.png", size: 512, svg: svg({ scale: 0.62, radius: 112 }) },
  // maskable: full-bleed, glyph inside the 80% safe circle
  { file: "maskable-512.png", size: 512, svg: svg({ scale: 0.5, radius: 0 }) },
  // iOS rounds the corners itself and dislikes transparency
  { file: "apple-touch-icon.png", size: 180, svg: svg({ scale: 0.58, radius: 0 }) },
];

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
const page = await browser.newPage();
for (const ic of icons) {
  if (!ic.size) { writeFileSync(join(out, ic.file), ic.svg); continue; }
  await page.setViewportSize({ width: ic.size, height: ic.size });
  await page.setContent(`<html><body style="margin:0;background:transparent">${ic.svg.replace("<svg ", `<svg width="${ic.size}" height="${ic.size}" `)}</body></html>`);
  writeFileSync(join(out, ic.file), await page.screenshot({ omitBackground: true }));
  console.log("wrote", ic.file);
}
await browser.close();
