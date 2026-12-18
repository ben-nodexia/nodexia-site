export interface CompressedImageResult {
  file: File;
  width: number;
  height: number;
  originalSize: number;
  compressedSize: number;
  mime: string;
}

const ALLOWED_INPUT_MIMES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif']);

export function formatBytesFr(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} Mo`;
}

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Impossible de lire ce fichier image.'));
    };
    img.src = url;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, mime: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) reject(new Error('Échec de compression de l’image.'));
        else resolve(blob);
      },
      mime,
      quality
    );
  });
}

function detectTransparency(ctx: CanvasRenderingContext2D, w: number, h: number): boolean {
  try {
    const sample = ctx.getImageData(0, 0, w, h).data;
    const step = Math.max(4, Math.floor(sample.length / 4000) * 4);
    for (let i = 3; i < sample.length; i += step) {
      if (sample[i]! < 245) return true;
    }
    return false;
  } catch {
    return false;
  }
}

/**
 * Réduit automatiquement le poids et les dimensions d'une photo avant envoi sur R2 :
 * - Bloque les SVG et fichiers non-image (sécurité anti-XSS)
 * - Convertit en JPEG optimisé (compatible 100 % Gmail / Outlook / Apple Mail)
 *   ou conserve PNG si l'image possède un fond transparent (ex. logo)
 * - Vise <= 220 Ko tout en préservant la netteté visuelle
 */
export async function compressImageForEmail(
  file: File,
  opts: { maxWidth?: number; targetMaxBytes?: number } = {}
): Promise<CompressedImageResult> {
  const mimeLower = (file.type || '').toLowerCase();
  if (mimeLower.includes('svg') || file.name.toLowerCase().endsWith('.svg')) {
    throw new Error('Les fichiers SVG sont bloqués par sécurité. Importez un PNG ou JPEG.');
  }
  if (mimeLower && !ALLOWED_INPUT_MIMES.has(mimeLower)) {
    throw new Error('Format non supporté. Importez une image JPEG, PNG, WebP ou GIF.');
  }
  if (file.size > 20 * 1024 * 1024) {
    throw new Error('Image source trop volumineuse (maximum 20 Mo avant compression).');
  }

  // Conserve les GIF animés légers (< 1.5 Mo)
  if (mimeLower === 'image/gif' && file.size <= 1.5 * 1024 * 1024) {
    const img = await loadImageFromFile(file);
    return {
      file,
      width: img.naturalWidth,
      height: img.naturalHeight,
      originalSize: file.size,
      compressedSize: file.size,
      mime: 'image/gif',
    };
  }

  const maxWidth = opts.maxWidth ?? 1200;
  const targetMaxBytes = opts.targetMaxBytes ?? 220 * 1024;
  const img = await loadImageFromFile(file);

  let targetW = img.naturalWidth;
  let targetH = img.naturalHeight;
  if (targetW > maxWidth) {
    targetH = Math.max(1, Math.round((targetH * maxWidth) / targetW));
    targetW = maxWidth;
  }

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas indisponible dans ce navigateur.');

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, targetW, targetH);

  const hasAlpha = mimeLower === 'image/png' || mimeLower === 'image/webp'
    ? detectTransparency(ctx, targetW, targetH)
    : false;

  let outMime = hasAlpha ? 'image/png' : 'image/jpeg';
  let blob: Blob;

  if (outMime === 'image/png') {
    blob = await canvasToBlob(canvas, 'image/png');
    // Si PNG transparent trop lourd (> 900 Ko), réduit légèrement la largeur
    if (blob.size > 900 * 1024 && targetW > 800) {
      const ratio = 800 / targetW;
      targetW = 800;
      targetH = Math.max(1, Math.round(targetH * ratio));
      canvas.width = targetW;
      canvas.height = targetH;
      ctx.drawImage(img, 0, 0, targetW, targetH);
      blob = await canvasToBlob(canvas, 'image/png');
    }
  } else {
    // Remplit un fond blanc propre avant export JPEG
    const jpegCanvas = document.createElement('canvas');
    jpegCanvas.width = targetW;
    jpegCanvas.height = targetH;
    const jctx = jpegCanvas.getContext('2d')!;
    jctx.fillStyle = '#FFFFFF';
    jctx.fillRect(0, 0, targetW, targetH);
    jctx.imageSmoothingEnabled = true;
    jctx.imageSmoothingQuality = 'high';
    jctx.drawImage(img, 0, 0, targetW, targetH);

    let quality = 0.84;
    blob = await canvasToBlob(jpegCanvas, 'image/jpeg', quality);
    while (blob.size > targetMaxBytes && quality > 0.56) {
      quality = Math.max(0.56, Number((quality - 0.08).toFixed(2)));
      blob = await canvasToBlob(jpegCanvas, 'image/jpeg', quality);
    }

    // Dernière passe si encore > 450 Ko : réduit la largeur à 900px
    if (blob.size > 450 * 1024 && targetW > 900) {
      const ratio = 900 / targetW;
      targetW = 900;
      targetH = Math.max(1, Math.round(targetH * ratio));
      jpegCanvas.width = targetW;
      jpegCanvas.height = targetH;
      jctx.fillStyle = '#FFFFFF';
      jctx.fillRect(0, 0, targetW, targetH);
      jctx.drawImage(img, 0, 0, targetW, targetH);
      blob = await canvasToBlob(jpegCanvas, 'image/jpeg', 0.72);
    }
  }

  const ext = outMime === 'image/png' ? 'png' : 'jpg';
  const safeBase = file.name.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24) || 'photo';
  const outFile = new File([blob], `${safeBase}.${ext}`, { type: outMime });

  return {
    file: outFile,
    width: targetW,
    height: targetH,
    originalSize: file.size,
    compressedSize: outFile.size,
    mime: outMime,
  };
}
