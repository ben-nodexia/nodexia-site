export interface MediaItemMeta {
  key: string;
  filename: string;
  url: string;
  mime: string;
  size: number;
  uploadedAt: string;
  owner: string;
}

const MAX_UPLOAD_BYTES = 2 * 1024 * 1024; // 2 Mo max côté serveur
const MIN_UPLOAD_BYTES = 64;
const MAX_MEDIA_ITEMS = 500; // Protection quota gratuit R2 (10 Go)

const SAFE_PUBLIC_FILENAME_RX = /^[a-zA-Z0-9_-]{10,72}\.(jpg|png|gif|webp)$/;

/**
 * Vérification réelle par octets magiques (Magic Bytes).
 * Bloque SVG, HTML, JS, PDF et fichiers renommés (protection anti-XSS stocké).
 */
export function detectVerifiedImageType(bytes: Uint8Array): { ext: 'jpg' | 'png' | 'gif' | 'webp'; mime: string } | null {
  if (bytes.length < 12) return null;

  // JPEG : FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { ext: 'jpg', mime: 'image/jpeg' };
  }

  // PNG : 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return { ext: 'png', mime: 'image/png' };
  }

  // GIF : GIF87a / GIF89a
  if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x38) {
    return { ext: 'gif', mime: 'image/gif' };
  }

  // WebP : RIFF....WEBP
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return { ext: 'webp', mime: 'image/webp' };
  }

  return null;
}

function generateMediaId(): string {
  const bytes = new Uint8Array(10);
  crypto.getRandomValues(bytes);
  const rand = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return `img_${Date.now().toString(36)}_${rand}`;
}

/**
 * Sert uniquement les fichiers validés sous le préfixe isolé `media/` de R2.
 * Impossible d'accéder à config/, messages/, orders/ ou newsletter/.
 */
export async function servePublicMedia(r2: R2Bucket, pathname: string): Promise<Response> {
  const filename = pathname.replace(/^\/media\//, '');
  if (!SAFE_PUBLIC_FILENAME_RX.test(filename)) {
    return new Response('Fichier média invalide.', {
      status: 400,
      headers: { 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store' },
    });
  }

  const obj = await r2.get(`media/${filename}`);
  if (!obj) {
    return new Response('Image introuvable.', {
      status: 404,
      headers: { 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store' },
    });
  }

  const ext = filename.split('.').pop() || 'jpg';
  const fallbackMime =
    ext === 'png'
      ? 'image/png'
      : ext === 'gif'
      ? 'image/gif'
      : ext === 'webp'
      ? 'image/webp'
      : 'image/jpeg';

  return new Response(obj.body, {
    status: 200,
    headers: {
      'Content-Type': obj.httpMetadata?.contentType || fallbackMime,
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; sandbox",
      'Cross-Origin-Resource-Policy': 'cross-origin',
      'Access-Control-Allow-Origin': '*',
    },
  });
}

/**
 * Upload authentifié et vérifié vers R2 (`media/{id}.{ext}`).
 */
export async function handleMediaUpload(params: {
  req: Request;
  r2: R2Bucket;
  publicBaseUrl: string;
  owner: string;
}): Promise<{ ok: true; item: MediaItemMeta } | { ok: false; status: number; error: string }> {
  const { req, r2, publicBaseUrl, owner } = params;

  const contentType = (req.headers.get('Content-Type') || '').toLowerCase();
  let rawBytes: Uint8Array;

  if (contentType.includes('multipart/form-data')) {
    const form = await req.formData().catch(() => null);
    const file = form?.get('file');
    if (!file || typeof file === 'string') {
      return { ok: false, status: 400, error: 'Aucun fichier image fourni (champ "file").' };
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      return { ok: false, status: 413, error: 'Image trop lourde (maximum 2 Mo après compression).' };
    }
    rawBytes = new Uint8Array(await file.arrayBuffer());
  } else {
    const contentLen = Number(req.headers.get('Content-Length') || '0');
    if (contentLen > MAX_UPLOAD_BYTES) {
      return { ok: false, status: 413, error: 'Image trop lourde (maximum 2 Mo).' };
    }
    rawBytes = new Uint8Array(await req.arrayBuffer());
  }

  if (rawBytes.length < MIN_UPLOAD_BYTES) {
    return { ok: false, status: 400, error: 'Fichier image vide ou corrompu.' };
  }
  if (rawBytes.length > MAX_UPLOAD_BYTES) {
    return { ok: false, status: 413, error: 'Image trop lourde (maximum 2 Mo).' };
  }

  // Vérification stricte des octets magiques (bloque SVG / scripts / PDF)
  const verified = detectVerifiedImageType(rawBytes);
  if (!verified) {
    return {
      ok: false,
      status: 415,
      error: 'Format refusé par sécurité. Seules les vraies images JPEG, PNG, GIF ou WebP sont autorisées (SVG interdit).',
    };
  }

  // Protection quota R2
  const existing = await r2.list({ prefix: 'media/', limit: MAX_MEDIA_ITEMS + 1 });
  if (existing.objects.length >= MAX_MEDIA_ITEMS) {
    return {
      ok: false,
      status: 400,
      error: `Limite de ${MAX_MEDIA_ITEMS} photos atteinte. Supprimez d’anciennes images inutilisées dans la médiathèque.`,
    };
  }

  const filename = `${generateMediaId()}.${verified.ext}`;
  const key = `media/${filename}`;
  const uploadedAt = new Date().toISOString();

  await r2.put(key, rawBytes, {
    httpMetadata: {
      contentType: verified.mime,
      cacheControl: 'public, max-age=31536000, immutable',
    },
    customMetadata: {
      owner: owner.slice(0, 64),
      uploadedAt,
    },
  });

  const base = publicBaseUrl.replace(/\/+$/, '');
  return {
    ok: true,
    item: {
      key,
      filename,
      url: `${base}/media/${filename}`,
      mime: verified.mime,
      size: rawBytes.length,
      uploadedAt,
      owner,
    },
  };
}

export async function listMediaLibrary(params: {
  r2: R2Bucket;
  publicBaseUrl: string;
  filterOwner?: string;
}): Promise<MediaItemMeta[]> {
  const { r2, publicBaseUrl, filterOwner } = params;
  const base = publicBaseUrl.replace(/\/+$/, '');
  const listed = await r2.list({ prefix: 'media/', limit: 200, include: ['httpMetadata', 'customMetadata'] });

  const items: MediaItemMeta[] = [];
  for (const obj of listed.objects) {
    const filename = obj.key.replace(/^media\//, '');
    if (!SAFE_PUBLIC_FILENAME_RX.test(filename)) continue;
    const owner = obj.customMetadata?.owner || 'admin';
    if (filterOwner && owner !== filterOwner) continue;
    items.push({
      key: obj.key,
      filename,
      url: `${base}/media/${filename}`,
      mime: obj.httpMetadata?.contentType || 'image/jpeg',
      size: obj.size,
      uploadedAt: obj.customMetadata?.uploadedAt || obj.uploaded.toISOString(),
      owner,
    });
  }

  items.sort((a, b) => (b.uploadedAt || '').localeCompare(a.uploadedAt || ''));
  return items;
}

export async function deleteMediaObject(params: {
  r2: R2Bucket;
  key: string;
  requireOwner?: string;
}): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
  const { r2, key, requireOwner } = params;
  if (!key.startsWith('media/')) {
    return { ok: false, status: 400, error: 'Clé média invalide.' };
  }
  const filename = key.replace(/^media\//, '');
  if (!SAFE_PUBLIC_FILENAME_RX.test(filename)) {
    return { ok: false, status: 400, error: 'Nom de fichier invalide.' };
  }
  if (requireOwner) {
    const head = await r2.head(key);
    if (!head) return { ok: true };
    const owner = head.customMetadata?.owner || 'admin';
    if (owner !== requireOwner) {
      return { ok: false, status: 403, error: 'Vous ne pouvez supprimer que vos propres photos.' };
    }
  }
  await r2.delete(key);
  return { ok: true };
}
