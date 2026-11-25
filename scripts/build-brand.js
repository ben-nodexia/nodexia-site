// Génère toute l'identité visuelle Nodexia : SVG (texte + vectorisés), PNG, favicon.
// Usage : npm run brand
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import opentype from "opentype.js";
import sharp from "sharp";
import pngToIco from "png-to-ico";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BRAND = path.join(ROOT, "brand");
const SVG_DIR = path.join(BRAND, "svg");
const SRC_DIR = path.join(SVG_DIR, "source");
const PNG_DIR = path.join(BRAND, "png");
const PUBLIC = path.join(ROOT, "public");
for (const d of [SVG_DIR, SRC_DIR, PNG_DIR, path.join(PUBLIC, "brand")]) fs.mkdirSync(d, { recursive: true });

// ---------- Charte ----------
const BLACK = "#111111", WHITE = "#FFFFFF", LIGHT = "#F7F7F7";

const loadFont = (file) => {
  const b = fs.readFileSync(path.join(BRAND, "fonts", file));
  return opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
};
const FONTS = {
  montserrat: { font: loadFont("Montserrat-Black.ttf"), css: "Montserrat", weight: 900, gf: "Montserrat:wght@900" },
  quicksand: { font: loadFont("Quicksand-Bold.ttf"), css: "Quicksand", weight: 700, gf: "Quicksand:wght@700" },
  brush: { font: loadFont("CaveatBrush-Regular.ttf"), css: "Caveat Brush", weight: 400, gf: "Caveat+Brush" },
};

// opentype.js n'écrit pas la fermeture « Z » des contours : le remplissage n'en souffre pas,
// mais le contour (stroke) oublie le dernier côté de chaque lettre (ex. bord droit du « I »).
// On reconstruit donc le tracé en fermant explicitement chaque contour.
function closedPathData(p) {
  const n = (v) => +v.toFixed(2);
  let d = "", open = false;
  for (const c of p.commands) {
    if (c.type === "M") { if (open) d += "Z"; d += `M${n(c.x)} ${n(c.y)}`; open = true; }
    else if (c.type === "L") d += `L${n(c.x)} ${n(c.y)}`;
    else if (c.type === "Q") d += `Q${n(c.x1)} ${n(c.y1)} ${n(c.x)} ${n(c.y)}`;
    else if (c.type === "C") d += `C${n(c.x1)} ${n(c.y1)} ${n(c.x2)} ${n(c.y2)} ${n(c.x)} ${n(c.y)}`;
    else if (c.type === "Z") { d += "Z"; open = false; }
  }
  return open ? d + "Z" : d;
}

// Texte → tracé, avec letter-spacing et ancrage centré (comme text-anchor="middle").

function textToPath(fontKey, text, size, cx, baseline, spacing = 0) {
  const { font } = FONTS[fontKey];
  const s = size / font.unitsPerEm;
  // Lettre par lettre : certaines polices (Caveat Brush) ont des variantes contextuelles mal gérées par opentype.js.
  const glyphs = [...text].map((c) => font.charToGlyph(c));
  let width = 0;
  glyphs.forEach((g, i) => {
    width += g.advanceWidth * s + (i < glyphs.length - 1 ? spacing + font.getKerningValue(g, glyphs[i + 1]) * s : 0);
  });
  let x = cx - width / 2;
  let d = "";
  const box = { x1: Infinity, y1: Infinity, x2: -Infinity, y2: -Infinity };
  const boxes = [];
  glyphs.forEach((g, i) => {
    const gp = g.getPath(x, baseline, size);
    const b = gp.getBoundingBox();
    if (Number.isFinite(b.x1)) boxes.push(b);
    if (Number.isFinite(b.x1)) Object.assign(box, { x1: Math.min(box.x1, b.x1), y1: Math.min(box.y1, b.y1), x2: Math.max(box.x2, b.x2), y2: Math.max(box.y2, b.y2) });
    d += closedPathData(gp);
    x += g.advanceWidth * s + spacing + (i < glyphs.length - 1 ? font.getKerningValue(g, glyphs[i + 1]) * s : 0);
  });
  return { d, width, box, boxes };
}

// Une couche de texte : <text> (source) ou <path> (vectorisé).
function textLayer({ fontKey, text, size, cx, baseline, spacing, fill, stroke, strokeWidth, vector }) {
  const strokeAttr = stroke ? ` stroke="${stroke}" stroke-width="${strokeWidth}" stroke-linejoin="round"` : "";
  if (vector) {
    const { d } = textToPath(fontKey, text, size, cx, baseline, spacing);
    return `<path d="${d}" fill="${fill}"${strokeAttr}/>`;
  }
  const f = FONTS[fontKey];
  return `<text x="${cx}" y="${baseline}" text-anchor="middle" font-family="${f.css}, sans-serif" font-weight="${f.weight}" font-size="${size}" letter-spacing="${spacing}" fill="${fill}"${strokeAttr}>${text}</text>`;
}

const fontImport = (keys) =>
  `<style>@import url('https://fonts.googleapis.com/css2?${keys.map((k) => "family=" + FONTS[k].gf).join("&amp;")}&amp;display=swap');</style>`;

const svgDoc = (viewBox, w, h, body, { bg, fonts, vector }) => {
  const [vx, vy, vw, vh] = viewBox;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox.join(" ")}" width="${w}" height="${h}">
${!vector && fonts ? fontImport(fonts) + "\n" : ""}${bg ? `<rect x="${vx}" y="${vy}" width="${vw}" height="${vh}" fill="${bg}"/>\n` : ""}${body}
</svg>
`;
};

// ---------- Souris : tracé original Looka (docs/logos/sources-looka/souris-looka.path.txt) ----------
// Sous-tracés : 4 crans de molette, le corps (avec la fente), la pointe, le côté en croissant.
const MOUSE_D = fs.readFileSync(path.join(ROOT, "..", "docs", "logos", "sources-looka", "souris-looka.path.txt"), "utf8").replace(/\s+/g, " ").trim();
const MOUSE_SUB = MOUSE_D.split(/(?=M)/).map((x) => x.trim());
const MOUSE_RIDGES = MOUSE_SUB.slice(0, 4).join(" ");
// Pour les versions à contour, la fente du bouton (encoche fine dans le corps) est retirée du contour
// — sinon le trait épais la transforme en barre — puis redessinée en trait fin (comme sur Looka).
const NOTCH = "c0,0,0.9-0.3,2.9,0.8l-1.2,0.6c0,0-0.7,0.3,0.6,0.6c0,0,6.2,2.4,12.2,7.4c0,0,0.8,0.5,0.2,0.8c0,0-0.2,0.5-1-0.2c0,0-4.3-4.4-12.4-7.6c0,0-1.1-0.7-1.9,0";
const BODY_COMPACT = MOUSE_SUB[4].replace(/\s+/g, "");
if (!BODY_COMPACT.includes(NOTCH)) throw new Error("Encoche introuvable dans le tracé de la souris");
const MOUSE_SHAPE_OUTLINE = [BODY_COMPACT.replace(NOTCH, "l-0.6,2.4"), ...MOUSE_SUB.slice(5)].join(" ");
const MOUSE_SEAM = "M40.2,15.8c0,0,6.2,2.4,12.2,7.4"; // la fente, en trait ouvert
const MOUSE_BOX = { x1: 5.55, y1: 11.5, x2: 95.15, y2: 86.45 }; // boîte englobante mesurée du tracé

// ---------- Composition : mesurée sur la référence Looka (ref-5-principal.png, en pixels) ----------
// Hauteur des capitales = 69 px · contour de la souris = 23 px · souris de 454 à 1106 px, haut à 38 px.
const CAP = 69;
const MOUSE_SCALE = 629 / (MOUSE_BOX.x2 - MOUSE_BOX.x1); // 7,02 px par unité du tracé
const MOUSE_T = `translate(${(465.5 - MOUSE_BOX.x1 * MOUSE_SCALE).toFixed(2)} ${(49.5 - MOUSE_BOX.y1 * MOUSE_SCALE).toFixed(2)}) scale(${MOUSE_SCALE.toFixed(4)})`;
const px = (v) => +(v / MOUSE_SCALE).toFixed(3); // épaisseur en pixels de référence → unités du tracé

// Mot NODEXIA : Montserrat Black (équivalent libre de Gotham), capitales, letter-spacing 0,1736 em
// (Looka : 8,555 px pour 49,29 px), centré sur le mot de la référence (459 → 1099 px), ligne de base 565 px.
const FONT_SIZE = CAP / 0.7;
const WORD = { fontKey: "montserrat", text: "NODEXIA", size: +FONT_SIZE.toFixed(2), cx: 776.5, baseline: 565, spacing: +(FONT_SIZE * 0.1736).toFixed(2) };
// Valeurs exactes du CSS Looka (text-shadow), rapportées à la taille de police (em) :
// contour fin #0A0A0A rayon 3,8123 px, contour épais #F9F9F9 rayon 8,8851 px, chacun doublé
// avec un décalage de (2,0794 ; 3,1191) px — pour une police de 49,2905 px.
const LK = 49.2905;
const LK_INK = "#0A0A0A", LK_PAPER = "#F9F9F9"; // couleurs exactes du logo Looka
const em = (v) => +((v / LK) * FONT_SIZE).toFixed(2);
const OFFSET = [em(2.0794), em(3.1191)];
const THIN = em(3.8123) * 2, THICK = em(8.8851) * 2; // épaisseurs de trait = 2 × rayon
const LOGO_VIEWBOX = [410, 0, 740, 630];

// Couches du mot, de l'extérieur vers l'intérieur : [couleur, épaisseur du trait] puis le remplissage.
const WORD_LAYERS = {
  dark: { rings: [[LK_PAPER, THICK], [LK_INK, THIN]], fill: LK_PAPER },  // le CSS Looka tel quel (ref 4)
  main: { rings: [[LK_INK, THICK], [LK_PAPER, THIN]], fill: LK_INK },    // couleurs inversées (ref 5)
  solid: { rings: [[LK_INK, THICK + THIN], [LK_PAPER, THICK], [LK_INK, THIN]], fill: LK_PAPER }, // ref 6
};

function wordLayers(variant, vector) {
  const { rings, fill } = WORD_LAYERS[variant];
  // Rectangles derrière chaque lettre (couleur du contour extérieur) : comblent les creux
  // profonds entre les branches du « X », que le contour seul laisse apparaître.
  const { boxes } = textToPath(WORD.fontKey, WORD.text, WORD.size, WORD.cx, WORD.baseline, WORD.spacing);
  const holes = boxes.map((b) => `M${b.x1.toFixed(2)} ${b.y1.toFixed(2)}H${b.x2.toFixed(2)}V${b.y2.toFixed(2)}H${b.x1.toFixed(2)}Z`).join("");
  const out = [];
  for (const [ri, [color, w]] of rings.entries()) {
    const layer = (ri === 0 ? `<path d="${holes}" fill="${color}" stroke="${color}" stroke-width="${w}" stroke-linejoin="round"/>` : "") +
      textLayer({ ...WORD, fill: color, stroke: color, strokeWidth: w, vector });
    out.push(`<g transform="translate(${OFFSET[0]} ${OFFSET[1]})">${layer}</g>`, layer);
  }
  out.push(textLayer({ ...WORD, fill, vector }));
  return out.join("\n");
}

function mouseLayers(variant) {
  const j = 'stroke-linejoin="round" stroke-linecap="round"';
  if (variant === "solid") {
    // ref 6 : souris pleine noire, liseré blanc, contour noir extérieur.
    return `<g transform="${MOUSE_T}" fill-rule="evenodd">
  <path d="${MOUSE_SHAPE_OUTLINE}" fill="${LK_INK}" stroke="${LK_INK}" stroke-width="${px(52)}" ${j}/>
  <path d="${MOUSE_SHAPE_OUTLINE}" fill="${LK_INK}" stroke="${LK_PAPER}" stroke-width="${px(24)}" ${j}/>
  <path d="${MOUSE_SHAPE_OUTLINE}" fill="${LK_INK}"/>
  <path d="${MOUSE_SEAM}" fill="none" stroke="${LK_PAPER}" stroke-width="${px(5)}" ${j}/>
  <path d="${MOUSE_RIDGES}" fill="${LK_INK}" stroke="${LK_PAPER}" stroke-width="${px(4)}" ${j}/>
</g>`;
  }
  const ink = variant === "dark" ? LK_PAPER : LK_INK;
  const paper = variant === "dark" ? LK_INK : LK_PAPER;
  return `<g transform="${MOUSE_T}" fill-rule="evenodd">
  <path d="${MOUSE_SHAPE_OUTLINE}" fill="${paper}" stroke="${ink}" stroke-width="${px(23)}" ${j}/>
  <path d="${MOUSE_SEAM}" fill="none" stroke="${ink}" stroke-width="${px(5)}" ${j}/>
  <path d="${MOUSE_RIDGES}" fill="${paper}" stroke="${ink}" stroke-width="${px(4)}" ${j}/>
</g>`;
}

const logoBody = (variant, vector) => `${mouseLayers(variant)}\n<g>\n${wordLayers(variant, vector)}\n</g>`;

// ---------- Icône : la souris pleine originale (ref 3), centrée ----------
function iconMouse(color = BLACK, zoom = 1) {
  const k = ((0.56 * 512) / (MOUSE_BOX.x2 - MOUSE_BOX.x1)) * zoom;
  const cx = (MOUSE_BOX.x1 + MOUSE_BOX.x2) / 2, cy = (MOUSE_BOX.y1 + MOUSE_BOX.y2) / 2;
  return `<path transform="translate(256 256) scale(${k.toFixed(4)}) translate(${-cx} ${-cy})" d="${MOUSE_D}" fill="${color}" fill-rule="evenodd"/>`;
}
const ICON_BG = `<rect width="512" height="512" rx="112" fill="${LIGHT}"/>`;

// ---------- Wordmarks ----------
function wordmark(fontKey, vector) {
  const size = 120;
  // Boîte englobante à partir du tracé réel.
  const { box } = textToPath(fontKey, "nodexia", size, 0, 0, 0);
  const pad = 24;
  const vb = [box.x1 - pad, box.y1 - pad, box.x2 - box.x1 + pad * 2, box.y2 - box.y1 + pad * 2];
  const body = textLayer({ fontKey, text: "nodexia", size, cx: 0, baseline: 0, spacing: 0, fill: BLACK, vector });
  return { vb, body };
}

// ---------- Écriture des SVG ----------
const written = [];
function writeSvg(name, viewBox, w, h, bodyFn, { bg, fonts }) {
  for (const transparent of [false, true]) {
    const file = transparent ? `${name}-transparent.svg` : `${name}.svg`;
    const opts = { bg: transparent ? null : bg, fonts };
    fs.writeFileSync(path.join(SRC_DIR, file), svgDoc(viewBox, w, h, bodyFn(false), { ...opts, vector: false }));
    fs.writeFileSync(path.join(SVG_DIR, file), svgDoc(viewBox, w, h, bodyFn(true), { ...opts, vector: true }));
    written.push(file);
  }
}

writeSvg("nodexia-logo", LOGO_VIEWBOX, 1480, 1260, (v) => logoBody("main", v), { bg: WHITE, fonts: ["montserrat"] });
writeSvg("nodexia-logo-dark", LOGO_VIEWBOX, 1480, 1260, (v) => logoBody("dark", v), { bg: BLACK, fonts: ["montserrat"] });
writeSvg("nodexia-logo-solid", LOGO_VIEWBOX, 1480, 1260, (v) => logoBody("solid", v), { bg: LIGHT, fonts: ["montserrat"] });
// Icône : la version « avec fond » est le carré arrondi ; la version transparente = souris seule.
fs.writeFileSync(path.join(SVG_DIR, "nodexia-icon.svg"), svgDoc([0, 0, 512, 512], 512, 512, ICON_BG + "\n" + iconMouse(), {}));
fs.writeFileSync(path.join(SVG_DIR, "nodexia-icon-transparent.svg"), svgDoc([0, 0, 512, 512], 512, 512, iconMouse(BLACK), {}));
fs.copyFileSync(path.join(SVG_DIR, "nodexia-icon.svg"), path.join(SRC_DIR, "nodexia-icon.svg"));
fs.copyFileSync(path.join(SVG_DIR, "nodexia-icon-transparent.svg"), path.join(SRC_DIR, "nodexia-icon-transparent.svg"));
written.push("nodexia-icon.svg", "nodexia-icon-transparent.svg");
for (const [name, key] of [["nodexia-wordmark-round", "quicksand"], ["nodexia-wordmark-brush", "brush"]]) {
  const { vb } = wordmark(key, true);
  const w = Math.round(vb[2] * 2), h = Math.round(vb[3] * 2);
  writeSvg(name, vb.map((n) => Math.round(n * 100) / 100), w, h, (v) => wordmark(key, v).body, { bg: WHITE, fonts: [key] });
}

// ---------- PNG ----------
const svgFile = (f) => path.join(SVG_DIR, f);
const out = (f) => path.join(PNG_DIR, f);
const pngs = [];
async function render(svg, file, width, height = width, background = null) {
  let img = sharp(typeof svg === "string" && svg.startsWith("<") ? Buffer.from(svg) : svg, { density: 384 })
    .resize(width, height, { fit: "contain", background: background ?? { r: 0, g: 0, b: 0, alpha: 0 } });
  if (background) img = img.flatten({ background });
  await img.png({ compressionLevel: 9 }).toFile(out(file));
  pngs.push(file);
}

// Favicons : souris agrandie (×1.45) pour rester lisible à 16-48 px.
const FAVICON = svgDoc([0, 0, 512, 512], 512, 512, `<rect width="512" height="512" rx="112" fill="${LIGHT}"/>\n` + iconMouse(BLACK, 1.45), {});
fs.writeFileSync(path.join(SVG_DIR, "nodexia-favicon.svg"), FAVICON);
for (const s of [16, 32, 48]) await render(FAVICON, `favicon-${s}.png`, s);
fs.writeFileSync(out("favicon.ico"), await pngToIco([16, 32, 48].map((s) => out(`favicon-${s}.png`))));
pngs.push("favicon.ico");
// Apple : pas de transparence (iOS remplit en noir), fond clair plein.
await render(svgDoc([0, 0, 512, 512], 512, 512, `<rect width="512" height="512" fill="${LIGHT}"/>\n` + iconMouse(), {}), "apple-touch-icon.png", 180);
await render(svgFile("nodexia-icon.svg"), "icon-192.png", 192);
await render(svgFile("nodexia-icon.svg"), "icon-512.png", 512);
// Maskable : fond plein, souris réduite dans la zone sûre (20 % de marge).
await render(
  svgDoc([0, 0, 512, 512], 512, 512, `<rect width="512" height="512" fill="${LIGHT}"/>\n<g transform="translate(51.2 51.2) scale(0.8)">${iconMouse()}</g>`, {}),
  "icon-maskable-512.png", 512,
);
for (const [variant, file] of [["", "nodexia-logo-transparent.svg"], ["-dark", "nodexia-logo-dark-transparent.svg"], ["-solid", "nodexia-logo-solid-transparent.svg"]]) {
  for (const w of [400, 800, 1600]) await render(svgFile(file), `logo${variant}-${w}.png`, w, Math.round((w * LOGO_VIEWBOX[3]) / LOGO_VIEWBOX[2]));
}
await render(svgFile("nodexia-wordmark-round-transparent.svg"), "wordmark-round-800.png", 800, null);
await render(svgFile("nodexia-wordmark-brush-transparent.svg"), "wordmark-brush-800.png", 800, null);
// Réseaux sociaux : logo centré sur #F7F7F7.
const social = async (file, w, h) => {
  const logo = await sharp(svgFile("nodexia-logo-transparent.svg"), { density: 384 }).resize(null, Math.round(h * 0.82)).png().toBuffer();
  await sharp({ create: { width: w, height: h, channels: 4, background: LIGHT } }).composite([{ input: logo, gravity: "center" }]).png().toFile(out(file));
  pngs.push(file);
};
await social("og-image.png", 1200, 630);
await social("twitter-card.png", 1200, 600);
await render(svgFile("nodexia-icon.svg"), "avatar-400.png", 400);

// ---------- Copie dans le site (public/) ----------
const copy = (from, to) => fs.copyFileSync(from, path.join(PUBLIC, to));
for (const f of ["favicon.ico", "favicon-16.png", "favicon-32.png", "favicon-48.png", "apple-touch-icon.png", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "og-image.png", "twitter-card.png"]) copy(out(f), f);
for (const f of ["nodexia-logo-transparent.svg", "nodexia-logo-dark-transparent.svg", "nodexia-logo-solid-transparent.svg", "nodexia-icon.svg", "nodexia-favicon.svg", "nodexia-wordmark-round-transparent.svg", "nodexia-wordmark-brush-transparent.svg"]) copy(svgFile(f), path.join("brand", f));
fs.writeFileSync(path.join(PUBLIC, "site.webmanifest"), JSON.stringify({
  name: "Nodexia", short_name: "Nodexia", start_url: "/", display: "standalone",
  theme_color: "#131314", background_color: "#131314", // thème sombre par défaut
  icons: [
    { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
    { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
  ],
}, null, 2) + "\n");

console.log(`SVG : ${written.length} fichiers (×2 : source + vectorisé)\nPNG : ${pngs.length} fichiers\npublic/ mis à jour`);
