// Kit réseaux sociaux Nodexia : profils, couverture Facebook, publication, statut/story, réalisation.
// Usage : npm run social   →  brand/reseaux/*.png
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import opentype from "opentype.js";
import sharp from "sharp";
import QRCode from "qrcode";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "brand", "reseaux");
fs.mkdirSync(OUT, { recursive: true });

// ---------- Charte (thème sombre doux + palette) ----------
const BG = "#131314", CARD = "#1c1c1e", INK = "#e8e4de", MUTED = "#a9a49c";
const C = { coral: "#ff7a6b", sun: "#ffc857", mint: "#4fd1a1", sky: "#5ab8ff", violet: "#a78bfa" };
const TONES = [C.coral, C.sun, C.mint, C.sky, C.violet];
const SITE = "nodexia.web.app";
const WHATSAPP = "+243 970 669 342";

const font = (f) => { const b = fs.readFileSync(path.join(ROOT, "brand", "fonts", f)); return opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
const F = { title: font("Montserrat-Black.ttf"), body: font("Quicksand-Bold.ttf"), brush: font("CaveatBrush-Regular.ttf") };

// Texte → tracé SVG (pas besoin que la police soit installée), contours fermés lettre par lettre.
function closed(p) {
  const n = (v) => +v.toFixed(2); let d = "", open = false;
  for (const c of p.commands) {
    if (c.type === "M") { if (open) d += "Z"; d += `M${n(c.x)} ${n(c.y)}`; open = true; }
    else if (c.type === "L") d += `L${n(c.x)} ${n(c.y)}`;
    else if (c.type === "Q") d += `Q${n(c.x1)} ${n(c.y1)} ${n(c.x)} ${n(c.y)}`;
    else if (c.type === "C") d += `C${n(c.x1)} ${n(c.y1)} ${n(c.x2)} ${n(c.y2)} ${n(c.x)} ${n(c.y)}`;
    else if (c.type === "Z") { d += "Z"; open = false; }
  }
  return open ? d + "Z" : d;
}
function measure(f, str, size, spacing = 0) {
  const s = size / f.unitsPerEm;
  return [...str].reduce((w, ch, i) => w + f.charToGlyph(ch).advanceWidth * s + (i ? spacing : 0), 0);
}
/** Texte en tracé. anchor : start | middle | end. */
function text(str, { f = F.body, size = 40, x = 0, y = 0, fill = INK, anchor = "start", spacing = 0, upper = false, stroke = "" } = {}) {
  if (upper) str = str.toUpperCase();
  const w = measure(f, str, size, spacing);
  let cx = anchor === "middle" ? x - w / 2 : anchor === "end" ? x - w : x;
  let d = "";
  for (const ch of str) {
    const g = f.charToGlyph(ch);
    d += closed(g.getPath(cx, y, size));
    cx += g.advanceWidth * (size / f.unitsPerEm) + spacing;
  }
  return `<path d="${d}" fill="${fill}"${stroke}/>`;
}
const pill = (x, y, w, h, fill, label, { color = "#151515", size = 34, f = F.title, spacing = 2 } = {}) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="${fill}" stroke="#0a0a0a" stroke-width="5"/>` +
  text(label, { f, size, x: x + w / 2, y: y + h / 2 + size * 0.36, anchor: "middle", fill: color, spacing, upper: f === F.title });
const dots = (w, h, op = 0.07) =>
  `<defs><pattern id="pts" width="28" height="28" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.8" fill="${INK}" opacity="${op}"/></pattern></defs><rect width="${w}" height="${h}" fill="url(#pts)"/>`;
const stripes = (w, y, h) => TONES.map((c, i) => `<rect x="${(i * w) / 5}" y="${y}" width="${w / 5 + 1}" height="${h}" fill="${c}"/>`).join("");

const logoPng = (width) => sharp(path.join(ROOT, "brand", "svg", "nodexia-logo-dark-transparent.svg"), { density: 600 }).resize(width).png().toBuffer();
const qrPng = (size) => QRCode.toBuffer(`https://${SITE}`, { width: size, margin: 1, color: { dark: "#131314", light: "#e8e4de" } });

async function render(file, w, h, svgBody, layers = []) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${svgBody}</svg>`;
  await sharp(Buffer.from(svg)).composite(await Promise.all(layers.map(async (l) => ({ input: await l.input, left: Math.round(l.left), top: Math.round(l.top) }))))
    .png({ compressionLevel: 9 }).toFile(path.join(OUT, file));
  console.log("✓", file);
}

const services = ["Sites web", "Boutiques en ligne", "Applications", "Systèmes sur mesure"];

// 1. Photo de profil (logo) — tient dans le cercle de recadrage.
{
  const lw = 760, lh = Math.round((lw * 630) / 740);
  await render("profil-logo-1080.png", 1080, 1080,
    `<rect width="1080" height="1080" fill="${BG}"/>${dots(1080, 1080)}<circle cx="540" cy="540" r="520" fill="none" stroke="${C.sun}" stroke-width="10" opacity=".9"/>`,
    [{ input: logoPng(lw), left: 540 - lw / 2, top: 540 - lh / 2 + 10 }]);
}

// 2. Photo de profil (icône) : la souris pleine sur fond soleil — lisible même en tout petit.
{
  const mouse = await sharp(Buffer.from(fs.readFileSync(path.join(ROOT, "brand", "svg", "nodexia-icon-transparent.svg"), "utf8")), { density: 600 }).resize(1000).png().toBuffer();
  await render("profil-icone-1080.png", 1080, 1080, `<rect width="1080" height="1080" fill="${C.sun}"/>`, [{ input: mouse, left: 40, top: 40 }]);
}

// 3. Couverture Facebook 1640×624. Le coin bas gauche reste vide : la photo de profil s'y superpose sur ordinateur.
{
  const lw = 420, lh = Math.round((lw * 630) / 740);
  const x = 120;
  const chips = [["Sites web", 220], ["Applications", 270], ["Systèmes", 230]];
  let cx = x;
  const chipSvg = chips.map(([s, w], i) => { const out = pill(cx, 340, w, 62, TONES[i + 1], s, { size: 24, f: F.body, spacing: 0 }); cx += w + 18; return out; }).join("");
  await render("couverture-facebook-1640x624.png", 1640, 624,
    `<rect width="1640" height="624" fill="${BG}"/>${dots(1640, 624)}${stripes(1640, 600, 24)}
     ${text("On construit vos", { f: F.title, size: 66, x, y: 140, upper: true, spacing: 4 })}
     ${text("systèmes en ligne", { f: F.title, size: 66, x, y: 220, upper: true, spacing: 4, fill: C.coral })}
     ${text("Rendre vos rêves réalité.", { f: F.brush, size: 64, x, y: 302, fill: C.sun })}
     ${chipSvg}
     ${text(`WhatsApp ${WHATSAPP}`, { f: F.title, size: 30, x: 1520, y: 520, anchor: "end", spacing: 1 })}
     ${text(SITE, { f: F.body, size: 34, x: 1520, y: 568, anchor: "end", fill: C.sun })}`,
    [{ input: logoPng(lw), left: 1520 - lw, top: 40 }]);
}

// 4. Publication 1080×1350 (Instagram / Facebook) avec QR code vers le site.
{
  const lw = 520, lh = Math.round((lw * 630) / 740);
  await render("publication-1080x1350.png", 1080, 1350,
    `<rect width="1080" height="1350" fill="${BG}"/>${dots(1080, 1350)}${stripes(1080, 0, 22)}${stripes(1080, 1328, 22)}
     ${text("Votre projet", { f: F.title, size: 86, x: 540, y: 600, anchor: "middle", upper: true, spacing: 5 })}
     ${text("en ligne", { f: F.title, size: 86, x: 540, y: 696, anchor: "middle", upper: true, spacing: 5, fill: C.coral })}
     ${text("Rendre vos rêves réalité.", { f: F.brush, size: 64, x: 540, y: 780, anchor: "middle", fill: C.sun })}
     ${services.map((s, i) => pill(i % 2 ? 560 : 100, 830 + Math.floor(i / 2) * 92, 420, 72, TONES[(i + 2) % 5], s, { size: 28, f: F.body, spacing: 0 })).join("")}
     ${pill(100, 1040, 580, 86, C.mint, "Commander", { size: 34 })}
     ${text(`WhatsApp ${WHATSAPP}`, { f: F.body, size: 34, x: 390, y: 1180, anchor: "middle" })}
     ${text(SITE, { f: F.title, size: 34, x: 390, y: 1240, anchor: "middle", fill: C.sun, spacing: 1 })}
     ${text("Scannez-moi", { f: F.brush, size: 34, x: 860, y: 1290, anchor: "middle", fill: MUTED })}`,
    [{ input: logoPng(lw), left: 540 - lw / 2, top: 60 }, { input: qrPng(240), left: 740, top: 1010 }]);
}

// 5. Statut WhatsApp / Story 1080×1920 (zones du haut et du bas laissées libres pour l'interface).
{
  const lw = 640, lh = Math.round((lw * 630) / 740);
  await render("statut-story-1080x1920.png", 1080, 1920,
    `<rect width="1080" height="1920" fill="${BG}"/>${dots(1080, 1920)}${stripes(1080, 0, 26)}${stripes(1080, 1894, 26)}
     ${text("Sites web", { f: F.title, size: 82, x: 540, y: 880, anchor: "middle", upper: true, spacing: 4 })}
     ${text("Applications", { f: F.title, size: 82, x: 540, y: 976, anchor: "middle", upper: true, spacing: 4, fill: C.sky })}
     ${text("Systèmes", { f: F.title, size: 82, x: 540, y: 1072, anchor: "middle", upper: true, spacing: 4, fill: C.coral })}
     ${text("Rendre vos rêves réalité.", { f: F.brush, size: 76, x: 540, y: 1180, anchor: "middle", fill: C.sun })}
     ${pill(190, 1250, 700, 100, C.mint, "Devis gratuit", { size: 40 })}
     ${text(`WhatsApp ${WHATSAPP}`, { f: F.body, size: 42, x: 540, y: 1440, anchor: "middle" })}
     ${text(SITE, { f: F.title, size: 44, x: 540, y: 1700, anchor: "middle", fill: C.sun, spacing: 2 })}`,
    [{ input: logoPng(lw), left: 540 - lw / 2, top: 200 }, { input: qrPng(180), left: 450, top: 1480 }]);
}

// 6. Publication « Réalisation : Kivu Store » 1080×1350.
{
  const shot = await sharp(path.join(ROOT, "public", "projets", "kivu-store", "kivu-store-2400.webp")).resize(1000, 625).png().toBuffer();
  const lw = 260;
  await render("realisation-kivu-store-1080x1350.png", 1080, 1350,
    `<rect width="1080" height="1350" fill="${BG}"/>${dots(1080, 1350)}${stripes(1080, 0, 22)}
     <rect x="34" y="164" width="1012" height="637" rx="30" fill="#193a1a" stroke="#9fdcae" stroke-width="6"/>
     ${pill(60, 60, 330, 70, C.violet, "Réalisation", { size: 28 })}
     ${text("Kivu Store", { f: F.title, size: 84, x: 60, y: 912, upper: true, spacing: 4 })}
     ${text("Marketplace RDC & Rwanda — site PWA, 3 apps Android,", { f: F.body, size: 32, x: 60, y: 972, fill: MUTED })}
     ${text("paiement Mobile Money, 4 langues.", { f: F.body, size: 32, x: 60, y: 1014, fill: MUTED })}
     ${text("Et votre projet ?", { f: F.brush, size: 70, x: 60, y: 1110, fill: C.sun })}
     ${pill(60, 1150, 600, 84, C.mint, `WhatsApp ${WHATSAPP}`, { size: 26 })}
     ${text(`${SITE}/projets/kivu-store`, { f: F.body, size: 30, x: 60, y: 1300, fill: MUTED })}`,
    [{ input: shot, left: 40, top: 170 }, { input: logoPng(lw), left: 1080 - lw - 50, top: 1080 }]);
}
