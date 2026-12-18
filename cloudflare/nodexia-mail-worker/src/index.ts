export interface Env {
  NODEXIA_MAIL_R2: R2Bucket;
  DOMAIN: string;
  BRAND_NAME: string;
  MAX_MAILBOXES?: string;
  BACKUP_FORWARD_EMAIL?: string;
  RESEND_API_KEY: string;
  ADMIN_ACCESS_KEY: string;
  SESSION_SECRET?: string;
}

interface MailboxConfig {
  localPart: string;
  displayName: string;
  roleLabel: string;
  active: boolean;
  isNoReply: boolean;
  accessKeyHash: string | null;
  hasAccessKey: boolean;
  createdAt: string;
}

interface MailReply {
  id: string;
  fromAddress: string;
  toEmail: string;
  subject: string;
  body: string;
  sentAt: string;
}

interface MailMessageRecord {
  id: string;
  key: string;
  mailbox: string;
  direction: 'inbound' | 'outbound';
  source: 'inbound_email' | 'contact_form' | 'webmail_sent';
  fromName: string;
  fromEmail: string;
  fromPhone?: string;
  service?: string;
  orderId?: string;
  toEmail: string;
  subject: string;
  body: string;
  createdAt: string;
  status: 'unread' | 'read' | 'replied' | 'archived' | 'sent';
  replies: MailReply[];
}

type OrderStatus = 'nouvelle' | 'devis' | 'en_cours' | 'livree' | 'annulee';

interface OrderRecord {
  id: string;
  key: string;
  clientName: string;
  clientEmail: string;
  clientWhatsapp: string;
  service: string;
  description: string;
  amount: number;
  depositPaid: number;
  currency: 'USD' | 'CDF' | 'EUR';
  status: OrderStatus;
  source: 'site_web' | 'whatsapp' | 'direct';
  deadline: string;
  notes: string;
  linkedMessageKey?: string;
  createdAt: string;
  updatedAt: string;
}

interface SessionPayload {
  role: 'admin' | 'mailbox';
  mailbox: string | null;
  exp: number;
}

const ALLOWED_ORIGINS = new Set([
  'https://nodexia.cv',
  'https://www.nodexia.cv',
  'https://admin.nodexia.cv',
  'https://mail.nodexia.cv',
  'https://nodexia.web.app',
  'https://nodexia.firebaseapp.com',
  'https://nodexiabuild.web.app',
  'http://localhost:5173',
  'http://localhost:4173',
]);

function corsHeaders(req: Request): HeadersInit {
  const origin = req.headers.get('Origin') || '';
  const allow =
    ALLOWED_ORIGINS.has(origin) ||
    origin.endsWith('.nodexia.cv') ||
    origin.endsWith('.web.app') ||
    origin.endsWith('.firebaseapp.com')
      ? origin
      : 'https://admin.nodexia.cv';
  return {
    'Access-Control-Allow-Origin': allow,
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  };
}

function json(req: Request, body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
      ...corsHeaders(req),
    },
  });
}

function escapeHtml(raw: string): string {
  return String(raw)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function toBase64Url(bytes: Uint8Array): string {
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(str: string): Uint8Array {
  const pad = '='.repeat((4 - (str.length % 4)) % 4);
  const b64 = (str + pad).replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64);
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

async function sha256Hex(value: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function timingSafeEqualStr(a: string, b: string): boolean {
  const ba = new TextEncoder().encode(a);
  const bb = new TextEncoder().encode(b);
  if (ba.length !== bb.length) return false;
  let diff = 0;
  for (let i = 0; i < ba.length; i++) diff |= ba[i]! ^ bb[i]!;
  return diff === 0;
}

function getSigningSecret(env: Env): string {
  return env.SESSION_SECRET || `${env.ADMIN_ACCESS_KEY || 'nodexia'}_hmac_session_v1`;
}

async function signSession(env: Env, payload: SessionPayload): Promise<string> {
  const dataBytes = new TextEncoder().encode(JSON.stringify(payload));
  const dataB64 = toBase64Url(dataBytes);
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(getSigningSecret(env)),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(dataB64));
  return `${dataB64}.${toBase64Url(new Uint8Array(sig))}`;
}

async function verifySession(req: Request, env: Env): Promise<SessionPayload | null> {
  const auth = req.headers.get('Authorization') || '';
  if (!auth.startsWith('Bearer ')) return null;
  const token = auth.slice(7).trim();
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [dataB64, sigB64] = parts;
  if (!dataB64 || !sigB64) return null;

  try {
    const key = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(getSigningSecret(env)),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify']
    );
    const valid = await crypto.subtle.verify(
      'HMAC',
      key,
      fromBase64Url(sigB64),
      new TextEncoder().encode(dataB64)
    );
    if (!valid) return null;
    const payload = JSON.parse(new TextDecoder().decode(fromBase64Url(dataB64))) as SessionPayload;
    if (!payload.exp || payload.exp <= Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

function getMaxMailboxes(env: Env): number {
  const n = Number(env.MAX_MAILBOXES || '20');
  return Number.isFinite(n) && n >= 1 ? Math.min(50, Math.floor(n)) : 20;
}

const DEFAULT_MAILBOXES: MailboxConfig[] = [
  {
    localPart: 'contact',
    displayName: 'Nodexia Contact',
    roleLabel: 'Accueil général & demandes clients',
    active: true,
    isNoReply: false,
    accessKeyHash: null,
    hasAccessKey: false,
    createdAt: '2026-12-17T00:00:00.000Z',
  },
  {
    localPart: 'direction',
    displayName: 'Direction Nodexia',
    roleLabel: 'Direction générale',
    active: true,
    isNoReply: false,
    accessKeyHash: null,
    hasAccessKey: false,
    createdAt: '2026-12-17T00:00:00.000Z',
  },
  {
    localPart: 'support',
    displayName: 'Support Nodexia',
    roleLabel: 'Assistance technique & maintenance',
    active: true,
    isNoReply: false,
    accessKeyHash: null,
    hasAccessKey: false,
    createdAt: '2026-12-17T00:00:00.000Z',
  },
  {
    localPart: 'commercial',
    displayName: 'Nodexia Commercial',
    roleLabel: 'Devis, commandes & partenariats',
    active: true,
    isNoReply: false,
    accessKeyHash: null,
    hasAccessKey: false,
    createdAt: '2026-12-17T00:00:00.000Z',
  },
  {
    localPart: 'facturation',
    displayName: 'Nodexia Facturation',
    roleLabel: 'Factures & paiements',
    active: true,
    isNoReply: false,
    accessKeyHash: null,
    hasAccessKey: false,
    createdAt: '2026-12-17T00:00:00.000Z',
  },
  {
    localPart: 'newsletter',
    displayName: 'Nodexia Newsletter',
    roleLabel: 'Diffusions & actualités abonnés',
    active: true,
    isNoReply: false,
    accessKeyHash: null,
    hasAccessKey: false,
    createdAt: '2026-12-18T00:00:00.000Z',
  },
  {
    localPart: 'noreply',
    displayName: 'Nodexia',
    roleLabel: 'Accusés & notifications automatiques',
    active: true,
    isNoReply: true,
    accessKeyHash: null,
    hasAccessKey: false,
    createdAt: '2026-12-17T00:00:00.000Z',
  },
];

async function getMailboxes(env: Env): Promise<MailboxConfig[]> {
  const raw = await env.NODEXIA_MAIL_R2.get('config/mailboxes.json');
  if (!raw) {
    await env.NODEXIA_MAIL_R2.put('config/mailboxes.json', JSON.stringify(DEFAULT_MAILBOXES), {
      httpMetadata: { contentType: 'application/json' },
    });
    return [...DEFAULT_MAILBOXES];
  }
  try {
    const parsed = JSON.parse(await raw.text()) as MailboxConfig[];
    if (Array.isArray(parsed) && parsed.length > 0) {
      if (!parsed.some((m) => m.localPart === 'newsletter') && parsed.length < 20) {
        const nlDefault = DEFAULT_MAILBOXES.find((m) => m.localPart === 'newsletter');
        if (nlDefault) {
          parsed.push(nlDefault);
          await saveMailboxes(env, parsed);
        }
      }
      return parsed;
    }
    return [...DEFAULT_MAILBOXES];
  } catch {
    return [...DEFAULT_MAILBOXES];
  }
}

async function saveMailboxes(env: Env, list: MailboxConfig[]): Promise<void> {
  await env.NODEXIA_MAIL_R2.put('config/mailboxes.json', JSON.stringify(list), {
    httpMetadata: { contentType: 'application/json' },
  });
}

function sanitizeMailboxesForClient(list: MailboxConfig[], domain: string) {
  return list.map((m) => ({
    localPart: m.localPart,
    email: `${m.localPart}@${domain}`,
    displayName: m.displayName,
    roleLabel: m.roleLabel,
    active: m.active,
    isNoReply: m.isNoReply,
    hasAccessKey: Boolean(m.accessKeyHash || m.hasAccessKey),
    createdAt: m.createdAt,
  }));
}

function buildNodexiaEmailHtml(params: {
  domain: string;
  brandName: string;
  title: string;
  greeting: string;
  bodyText: string;
  ctaLabel?: string;
  ctaUrl?: string;
  senderEmail: string;
  isNoReply?: boolean;
}): string {
  const paragraphs = params.bodyText
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p style="margin:0 0 12px;font-size:14px;line-height:1.65;color:#1F1F22;">${escapeHtml(p)}</p>`)
    .join('');

  const cta =
    params.ctaLabel && params.ctaUrl
      ? `<p style="margin:20px 0 6px;"><a href="${escapeHtml(params.ctaUrl)}" style="display:inline-block;background:#FFC857;color:#151515;border:2px solid #161616;text-decoration:none;font-weight:800;font-size:13px;padding:11px 22px;border-radius:999px;">${escapeHtml(params.ctaLabel)}</a></p>`
      : '';

  const replyHint = params.isNoReply
    ? `Cet e-mail est envoyé automatiquement, merci de ne pas y répondre. Contact : <a href="mailto:contact@${escapeHtml(params.domain)}" style="color:#161616;font-weight:700;">contact@${escapeHtml(params.domain)}</a>.`
    : `Vous pouvez répondre directement à <a href="mailto:${escapeHtml(params.senderEmail)}" style="color:#161616;font-weight:700;">${escapeHtml(params.senderEmail)}</a>.`;

  return `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;padding:18px 10px;background:#E9E6E0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;"><table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center"><table role="presentation" width="580" cellspacing="0" cellpadding="0" style="max-width:580px;width:100%;background:#FFFFFF;border-radius:18px;overflow:hidden;border:3px solid #161616;"><tr><td style="background:#131314;padding:18px 24px;border-bottom:4px solid #FFC857;"><span style="font-size:19px;font-weight:900;letter-spacing:2px;text-transform:uppercase;color:#E8E4DE;">${escapeHtml(params.brandName)}</span><span style="display:inline-block;margin-left:10px;font-size:11px;font-weight:700;color:#FFC857;">Rendre vos rêves réalité</span></td></tr><tr><td style="padding:24px;"><h1 style="margin:0 0 12px;font-size:18px;line-height:1.35;color:#161616;">${escapeHtml(params.title)}</h1><p style="margin:0 0 12px;font-size:14px;font-weight:700;color:#161616;">${escapeHtml(params.greeting)}</p>${paragraphs}${cta}</td></tr><tr><td style="background:#F6F4F0;padding:14px 24px;border-top:2px solid #E2DED6;font-size:11px;line-height:1.6;color:#52525B;">${replyHint}<br/>© ${new Date().getFullYear()} ${escapeHtml(params.brandName)} — <a href="https://${escapeHtml(params.domain)}" style="color:#52525B;text-decoration:none;">${escapeHtml(params.domain)}</a></td></tr></table></td></tr></table></body></html>`;
}

async function sendViaResend(
  env: Env,
  payload: { from: string; to: string[]; reply_to?: string; subject: string; text: string; html: string }
): Promise<{ ok: boolean; status: number; detail?: string }> {
  if (!env.RESEND_API_KEY) {
    return { ok: false, status: 503, detail: 'Secret RESEND_API_KEY manquant dans Cloudflare.' };
  }
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
  if (res.ok) return { ok: true, status: res.status };
  return { ok: false, status: res.status, detail: (await res.text().catch(() => '')).slice(0, 260) };
}

function decodeQuotedPrintableUtf8(input: string): string {
  const unfolded = input.replace(/=\r?\n/g, '');
  const bytes: number[] = [];
  for (let i = 0; i < unfolded.length; i++) {
    const ch = unfolded[i]!;
    if (ch === '=' && /^[0-9A-Fa-f]{2}$/.test(unfolded.slice(i + 1, i + 3))) {
      bytes.push(parseInt(unfolded.slice(i + 1, i + 3), 16));
      i += 2;
    } else {
      bytes.push(unfolded.charCodeAt(i) & 0xff);
    }
  }
  try {
    return new TextDecoder('utf-8', { fatal: false }).decode(new Uint8Array(bytes));
  } catch {
    return unfolded;
  }
}

function decodeBase64Utf8(input: string): string {
  try {
    const cleaned = input.replace(/\s+/g, '');
    const bin = atob(cleaned);
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    return new TextDecoder('utf-8', { fatal: false }).decode(bytes);
  } catch {
    return input;
  }
}

function extractCleanEmailBody(rawText: string): string {
  const headerEnd = rawText.search(/\r?\n\r?\n/);
  const headersRaw = headerEnd > 0 ? rawText.slice(0, headerEnd) : '';
  const bodyRaw = headerEnd > 0 ? rawText.slice(headerEnd).replace(/^\r?\n\r?\n/, '') : rawText;

  let chosenBody = bodyRaw;
  let encoding = (headersRaw.match(/Content-Transfer-Encoding:\s*([^\r\n]+)/i)?.[1] || '').trim().toLowerCase();

  const plainPartMatch = bodyRaw.match(
    /Content-Type:\s*text\/plain[^\r\n]*((?:\r?\n[^\r\n]+)*)\r?\n\r?\n([\s\S]*?)(?:\r?\n--[A-Za-z0-9_.'()+,-/:=?]+)/i
  );
  if (plainPartMatch) {
    const partHeaders = plainPartMatch[1] || '';
    encoding = (partHeaders.match(/Content-Transfer-Encoding:\s*([^\r\n]+)/i)?.[1] || '').trim().toLowerCase();
    chosenBody = plainPartMatch[2] || '';
  }

  if (encoding.includes('quoted-printable')) {
    chosenBody = decodeQuotedPrintableUtf8(chosenBody);
  } else if (encoding.includes('base64')) {
    chosenBody = decodeBase64Utf8(chosenBody);
  }

  return chosenBody
    .replace(/--[0-9a-fA-F_=-]{14,}--?/g, ' ')
    .replace(/Content-Type:[^\r\n]*/gi, ' ')
    .replace(/Content-Transfer-Encoding:[^\r\n]*/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\r\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, 6000);
}

function extractEmailAddress(raw: string): string {
  const m = String(raw || '').match(/<([^>]+)>/);
  return (m ? m[1]! : String(raw || '')).trim().toLowerCase();
}

const VALID_ORDER_STATUSES = new Set<OrderStatus>(['nouvelle', 'devis', 'en_cours', 'livree', 'annulee']);
const VALID_CURRENCIES = new Set<'USD' | 'CDF' | 'EUR'>(['USD', 'CDF', 'EUR']);


interface NewsletterSubscriber {
  email: string;
  name: string;
  status: 'active' | 'unsubscribed';
  source: string;
  createdAt: string;
  updatedAt: string;
}

interface NewsletterCampaign {
  id: string;
  key: string;
  fromAddress: string;
  subject: string;
  title: string;
  preheader: string;
  bodyText: string;
  heroImageUrl?: string;
  heroImageAlt?: string;
  heroImageLink?: string;
  secondaryImageUrl?: string;
  secondaryImageLink?: string;
  ctaLabel?: string;
  ctaUrl?: string;
  secondaryCtaLabel?: string;
  secondaryCtaUrl?: string;
  totalTargets: number;
  sentCount: number;
  failedCount: number;
  sentAt: string;
}

async function getSubscribers(env: Env): Promise<NewsletterSubscriber[]> {
  const raw = await env.NODEXIA_MAIL_R2.get('newsletter/subscribers.json');
  if (!raw) return [];
  try {
    const parsed = JSON.parse(await raw.text()) as NewsletterSubscriber[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function saveSubscribers(env: Env, list: NewsletterSubscriber[]): Promise<void> {
  await env.NODEXIA_MAIL_R2.put('newsletter/subscribers.json', JSON.stringify(list), {
    httpMetadata: { contentType: 'application/json' },
  });
}

async function makeUnsubToken(env: Env, email: string): Promise<string> {
  const h = await sha256Hex(`${email.toLowerCase()}::${getSigningSecret(env)}::unsub`);
  return h.slice(0, 24);
}

function safeHttpUrl(raw?: string): string | undefined {
  const s = String(raw || '').trim();
  if (!s) return undefined;
  if (/^https?:\/\//i.test(s)) return s;
  return undefined;
}

function buildNodexiaNewsletterHtml(params: {
  domain: string;
  brandName: string;
  title: string;
  preheader?: string;
  greeting: string;
  bodyText: string;
  heroImageUrl?: string;
  heroImageAlt?: string;
  heroImageLink?: string;
  secondaryImageUrl?: string;
  secondaryImageLink?: string;
  ctaLabel?: string;
  ctaUrl?: string;
  secondaryCtaLabel?: string;
  secondaryCtaUrl?: string;
  senderEmail: string;
  unsubscribeUrl: string;
}): string {
  const preheaderBlock = params.preheader
    ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${escapeHtml(params.preheader)}</div>`
    : '';

  const renderImg = (imgUrl?: string, alt?: string, link?: string) => {
    const cleanImg = safeHttpUrl(imgUrl);
    if (!cleanImg) return '';
    const imgTag = `<img src="${escapeHtml(cleanImg)}" alt="${escapeHtml(alt || params.title)}" style="display:block;width:100%;max-width:532px;height:auto;border-radius:14px;border:2px solid #161616;margin:0 auto 18px;" />`;
    const cleanLink = safeHttpUrl(link);
    return cleanLink
      ? `<a href="${escapeHtml(cleanLink)}" target="_blank" style="text-decoration:none;display:block;">${imgTag}</a>`
      : imgTag;
  };

  const paragraphs = params.bodyText
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p style="margin:0 0 13px;font-size:15px;line-height:1.68;color:#1F1F22;">${escapeHtml(p)}</p>`)
    .join('');

  const cta1Url = safeHttpUrl(params.ctaUrl);
  const cta2Url = safeHttpUrl(params.secondaryCtaUrl);
  const buttons: string[] = [];
  if (params.ctaLabel && cta1Url) {
    buttons.push(
      `<a href="${escapeHtml(cta1Url)}" target="_blank" style="display:inline-block;background:#FFC857;color:#151515;border:2px solid #161616;text-decoration:none;font-weight:800;font-size:14px;padding:12px 24px;border-radius:999px;margin:4px 6px 4px 0;">${escapeHtml(params.ctaLabel)}</a>`
    );
  }
  if (params.secondaryCtaLabel && cta2Url) {
    buttons.push(
      `<a href="${escapeHtml(cta2Url)}" target="_blank" style="display:inline-block;background:#161616;color:#F6F4F0;border:2px solid #161616;text-decoration:none;font-weight:800;font-size:14px;padding:12px 24px;border-radius:999px;margin:4px 0;">${escapeHtml(params.secondaryCtaLabel)}</a>`
    );
  }
  const ctaBlock = buttons.length > 0 ? `<div style="margin:22px 0 8px;">${buttons.join('')}</div>` : '';

  return `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;padding:18px 10px;background:#E9E6E0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;">${preheaderBlock}<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center"><table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;width:100%;background:#FFFFFF;border-radius:20px;overflow:hidden;border:3px solid #161616;"><tr><td style="background:#131314;padding:20px 26px;border-bottom:4px solid #FFC857;"><span style="font-size:20px;font-weight:900;letter-spacing:2px;text-transform:uppercase;color:#E8E4DE;">${escapeHtml(params.brandName)}</span><span style="display:inline-block;margin-left:10px;font-size:11px;font-weight:700;color:#FFC857;">NEWSLETTER</span></td></tr><tr><td style="padding:26px;">${renderImg(params.heroImageUrl, params.heroImageAlt, params.heroImageLink)}<h1 style="margin:0 0 12px;font-size:21px;line-height:1.3;color:#161616;">${escapeHtml(params.title)}</h1><p style="margin:0 0 14px;font-size:15px;font-weight:700;color:#161616;">${escapeHtml(params.greeting)}</p>${paragraphs}${renderImg(params.secondaryImageUrl, params.title, params.secondaryImageLink)}${ctaBlock}</td></tr><tr><td style="background:#F6F4F0;padding:16px 26px;border-top:2px solid #E2DED6;font-size:11px;line-height:1.65;color:#52525B;">Vous recevez cette newsletter car vous êtes inscrit sur <a href="https://${escapeHtml(params.domain)}/newsletter" style="color:#161616;font-weight:700;">${escapeHtml(params.domain)}</a>.<br/>Répondre : <a href="mailto:${escapeHtml(params.senderEmail)}" style="color:#161616;font-weight:700;">${escapeHtml(params.senderEmail)}</a> · <a href="${escapeHtml(params.unsubscribeUrl)}" style="color:#B91C1C;font-weight:700;">Se désinscrire en 1 clic</a><br/>© ${new Date().getFullYear()} ${escapeHtml(params.brandName)} — Rendre vos rêves réalité.</td></tr></table></td></tr></table></body></html>`;
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders(req) });

    const url = new URL(req.url);
    const domain = (env.DOMAIN || 'nodexia.cv').toLowerCase();
    const brandName = env.BRAND_NAME || 'Nodexia';
    const maxMailboxes = getMaxMailboxes(env);

    // 1. HEALTH CHECK PUBLIC
    if (url.pathname === '/health' && req.method === 'GET') {
      return json(req, {
        ok: true,
        service: 'nodexia-mail-api',
        version: '3.0-admin-orders-newsletter',
        domain,
        maxMailboxes,
        r2Ready: Boolean(env.NODEXIA_MAIL_R2),
        resendConfigured: Boolean(env.RESEND_API_KEY),
        accessKeyConfigured: Boolean(env.ADMIN_ACCESS_KEY),
      });
    }

    // 2. CONNEXION PAR CLÉ (Clé Maître Admin -> Mail + Commandes + 20 boîtes OU Clé personnelle -> 1 boîte)
    if (url.pathname === '/api/auth/login' && req.method === 'POST') {
      if (!env.ADMIN_ACCESS_KEY) {
        return json(req, { error: 'ADMIN_ACCESS_KEY non configurée dans Cloudflare.' }, 503);
      }
      const { accessKey = '', mailbox = '' } = (await req.json().catch(() => ({}))) as {
        accessKey?: string;
        mailbox?: string;
      };
      const keyStr = String(accessKey).trim();
      if (keyStr.length < 4) {
        return json(req, { error: 'Saisissez votre clé d’accès.' }, 400);
      }

      const exp = Math.floor(Date.now() / 1000) + 60 * 60 * 24;

      if (timingSafeEqualStr(keyStr, env.ADMIN_ACCESS_KEY)) {
        const token = await signSession(env, { role: 'admin', mailbox: null, exp });
        return json(req, { ok: true, token, role: 'admin', mailbox: null, domain });
      }

      const mailboxes = await getMailboxes(env);
      const keyHash = await sha256Hex(keyStr);
      const requestedLocal = String(mailbox).trim().toLowerCase().split('@')[0] || '';
      const matched = mailboxes.find(
        (m) =>
          m.active &&
          m.accessKeyHash &&
          timingSafeEqualStr(m.accessKeyHash, keyHash) &&
          (!requestedLocal || m.localPart === requestedLocal)
      );

      if (matched) {
        const token = await signSession(env, { role: 'mailbox', mailbox: matched.localPart, exp });
        return json(req, {
          ok: true,
          token,
          role: 'mailbox',
          mailbox: matched.localPart,
          email: `${matched.localPart}@${domain}`,
          domain,
        });
      }

      return json(req, { error: 'Clé d’accès invalide.' }, 401);
    }

    // 3. FORMULAIRE DE CONTACT / DEMANDE SITE NODEXIA.CV -> crée 1 Message (contact@) + 1 Commande automatiquement !
    if (url.pathname === '/api/public/contact' && req.method === 'POST') {
      const {
        nom = '',
        service = '',
        email = '',
        whatsapp = '',
        boite = 'contact',
        sujet = '',
        message = '',
        site_web = '',
      } = (await req.json().catch(() => ({}))) as Record<string, string>;

      if (String(site_web).trim().length > 0) {
        return json(req, { ok: true });
      }

      const cleanEmail = String(email).trim().toLowerCase();
      const cleanWhatsapp = String(whatsapp).trim();
      const cleanBody = String(message).trim();
      if ((!cleanEmail.includes('@') && cleanWhatsapp.length < 6) || cleanBody.length < 5) {
        return json(req, { erreur: 'Renseignez un e-mail ou un numéro WhatsApp ainsi que votre besoin.' }, 400);
      }

      const mailboxes = await getMailboxes(env);
      const targetLocal = String(boite).trim().toLowerCase().replace(/[^a-z0-9._-]/g, '') || 'contact';
      const targetBox = mailboxes.find((m) => m.localPart === targetLocal && m.active) || mailboxes[0]!;

      const nowMs = Date.now();
      const nowIso = new Date(nowMs).toISOString();
      const suffix = nowMs.toString(36).toUpperCase();
      const msgId = `NDX-${suffix}`;
      const orderId = `CMD-${suffix}`;
      const msgKey = `messages/${targetBox.localPart}/${nowMs}_${msgId}.json`;
      const orderKey = `orders/${nowMs}_${orderId}.json`;

      const clientName = String(nom || 'Client Nodexia').trim().slice(0, 100);
      const serviceLabel = String(service || 'Projet sur mesure').trim().slice(0, 120);
      const subjectFinal =
        String(sujet).trim() || `Nouvelle commande / demande : ${serviceLabel} [${orderId}]`;

      const fullBody = [
        `Référence commande : ${orderId}`,
        `Service souhaité : ${serviceLabel}`,
        cleanWhatsapp ? `WhatsApp : ${cleanWhatsapp}` : '',
        cleanEmail ? `E-mail : ${cleanEmail}` : '',
        '',
        cleanBody,
      ]
        .filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''))
        .join('\n')
        .trim();

      const msgRecord: MailMessageRecord = {
        id: msgId,
        key: msgKey,
        mailbox: targetBox.localPart,
        direction: 'inbound',
        source: 'contact_form',
        fromName: clientName,
        fromEmail: cleanEmail || 'sans-email@nodexia.cv',
        fromPhone: cleanWhatsapp || undefined,
        service: serviceLabel,
        orderId,
        toEmail: `${targetBox.localPart}@${domain}`,
        subject: subjectFinal.slice(0, 180),
        body: fullBody.slice(0, 5000),
        createdAt: nowIso,
        status: 'unread',
        replies: [],
      };

      const orderRecord: OrderRecord = {
        id: orderId,
        key: orderKey,
        clientName,
        clientEmail: cleanEmail,
        clientWhatsapp: cleanWhatsapp,
        service: serviceLabel,
        description: cleanBody.slice(0, 4000),
        amount: 0,
        depositPaid: 0,
        currency: 'USD',
        status: 'nouvelle',
        source: 'site_web',
        deadline: '',
        notes: '',
        linkedMessageKey: msgKey,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      await Promise.all([
        env.NODEXIA_MAIL_R2.put(msgKey, JSON.stringify(msgRecord), {
          httpMetadata: { contentType: 'application/json' },
        }),
        env.NODEXIA_MAIL_R2.put(orderKey, JSON.stringify(orderRecord), {
          httpMetadata: { contentType: 'application/json' },
        }),
      ]);

      if (cleanEmail.includes('@') && env.RESEND_API_KEY) {
        const ackHtml = buildNodexiaEmailHtml({
          domain,
          brandName,
          title: `Demande bien reçue (${orderId})`,
          greeting: `Bonjour ${clientName},`,
          bodyText: `Merci d’avoir contacté ${brandName}.\n\nNous avons bien enregistré votre demande pour « ${serviceLabel} » sous la référence ${orderId}. Notre équipe vous répond en général en moins de 30 minutes.`,
          ctaLabel: 'Visiter nodexia.cv',
          ctaUrl: `https://${domain}`,
          senderEmail: `noreply@${domain}`,
          isNoReply: true,
        });
        await sendViaResend(env, {
          from: `${brandName} <noreply@${domain}>`,
          to: [cleanEmail],
          subject: `Demande bien reçue [${orderId}] — ${brandName}`,
          text: `Bonjour ${clientName},\n\nVotre demande (${orderId}) pour "${serviceLabel}" a bien été reçue par ${brandName}. Nous vous répondons très vite.`,
          html: ackHtml,
        });
      }

      return json(req, { ok: true, id: msgId, orderId, mailbox: `${targetBox.localPart}@${domain}` });
    }


    // 3B. NEWSLETTER PUBLIQUE : INSCRIPTION (avec e-mail de bienvenue depuis newsletter@nodexia.cv)
    if (url.pathname === '/api/public/newsletter/subscribe' && req.method === 'POST') {
      const { email = '', name = '', source = 'site_web', site_web = '' } = (await req.json().catch(() => ({}))) as Record<string, string>;
      if (String(site_web).trim().length > 0) return json(req, { ok: true });

      const cleanEmail = String(email).trim().toLowerCase();
      const cleanName = String(name).trim().slice(0, 80);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || cleanEmail.length > 250) {
        return json(req, { error: 'Veuillez saisir une adresse e-mail valide.' }, 400);
      }

      const list = await getSubscribers(env);
      const nowIso = new Date().toISOString();
      const existing = list.find((s) => s.email === cleanEmail);
      let isNewOrReactivated = false;

      if (existing) {
        if (existing.status === 'active') {
          if (cleanName && !existing.name) {
            existing.name = cleanName;
            existing.updatedAt = nowIso;
            await saveSubscribers(env, list);
          }
          return json(req, { ok: true, alreadySubscribed: true, email: cleanEmail });
        }
        existing.status = 'active';
        if (cleanName) existing.name = cleanName;
        existing.updatedAt = nowIso;
        isNewOrReactivated = true;
      } else {
        list.unshift({
          email: cleanEmail,
          name: cleanName,
          status: 'active',
          source: String(source || 'site_web').slice(0, 40),
          createdAt: nowIso,
          updatedAt: nowIso,
        });
        isNewOrReactivated = true;
      }

      await saveSubscribers(env, list);

      // E-mail de bienvenue automatique depuis newsletter@nodexia.cv
      if (isNewOrReactivated && env.RESEND_API_KEY) {
        const unsubToken = await makeUnsubToken(env, cleanEmail);
        const unsubscribeUrl = `https://${domain}/newsletter?unsubscribe=1&email=${encodeURIComponent(cleanEmail)}&token=${unsubToken}`;
        const senderAddr = `newsletter@${domain}`;
        const html = buildNodexiaNewsletterHtml({
          domain,
          brandName,
          title: `Bienvenue dans la newsletter ${brandName} !`,
          preheader: 'Nos nouveaux projets, offres exclusives et conseils digitaux.',
          greeting: cleanName ? `Bonjour ${cleanName},` : 'Bonjour,',
          bodyText: `Merci pour votre inscription à la newsletter officielle de ${brandName}.\n\nVous recevrez directement nos nouveaux projets (sites web, boutiques en ligne, apps mobiles et solutions IA), nos offres spéciales et nos conseils pratiques — sans spam.`,
          ctaLabel: `Découvrir ${domain}`,
          ctaUrl: `https://${domain}/#projets`,
          senderEmail: senderAddr,
          unsubscribeUrl,
        });
        await sendViaResend(env, {
          from: `${brandName} Newsletter <${senderAddr}>`,
          to: [cleanEmail],
          reply_to: `contact@${domain}`,
          subject: `Bienvenue dans la newsletter ${brandName} !`,
          text: `Bonjour ${cleanName || ''},\n\nMerci pour votre inscription à la newsletter ${brandName}. Désinscription : ${unsubscribeUrl}`,
          html,
        });
      }

      return json(req, { ok: true, subscribed: true, email: cleanEmail });
    }

    // 3C. NEWSLETTER PUBLIQUE : DÉSINSCRIPTION EN 1 CLIC
    if (url.pathname === '/api/public/newsletter/unsubscribe' && (req.method === 'POST' || req.method === 'GET')) {
      let cleanEmail = '';
      let token = '';
      if (req.method === 'GET') {
        cleanEmail = String(url.searchParams.get('email') || '').trim().toLowerCase();
        token = String(url.searchParams.get('token') || '').trim();
      } else {
        const body = (await req.json().catch(() => ({}))) as { email?: string; token?: string };
        cleanEmail = String(body.email || '').trim().toLowerCase();
        token = String(body.token || '').trim();
      }

      if (!cleanEmail.includes('@')) {
        return json(req, { error: 'Adresse e-mail invalide.' }, 400);
      }

      const expected = await makeUnsubToken(env, cleanEmail);
      if (token && !timingSafeEqualStr(token, expected)) {
        return json(req, { error: 'Lien de désinscription invalide ou expiré.' }, 403);
      }

      const list = await getSubscribers(env);
      const found = list.find((s) => s.email === cleanEmail);
      if (found) {
        found.status = 'unsubscribed';
        found.updatedAt = new Date().toISOString();
        await saveSubscribers(env, list);
      }
      return json(req, { ok: true, unsubscribed: true, email: cleanEmail });
    }

    // =========================================================================
    // ROUTES AUTHENTIFIÉES (SESSION BEARER)
    // =========================================================================
    const session = await verifySession(req, env);
    if (!session) {
      return json(req, { error: 'Session expirée ou non authentifiée.' }, 401);
    }


    // =========================================================================
    // MODULE NEWSLETTER (ABONNÉS + CAMPAGNES RICHES + ENVOI EN MASSE / TEST)
    // =========================================================================
    if (url.pathname === '/api/newsletter/subscribers' && req.method === 'GET') {
      if (session.role !== 'admin') return json(req, { error: 'Réservé à l’administrateur.' }, 403);
      const subscribers = await getSubscribers(env);
      const activeCount = subscribers.filter((s) => s.status === 'active').length;
      return json(req, { ok: true, subscribers, activeCount, totalCount: subscribers.length });
    }

    if (url.pathname === '/api/newsletter/subscribers' && req.method === 'POST') {
      if (session.role !== 'admin') return json(req, { error: 'Réservé à l’administrateur.' }, 403);
      const { email = '', name = '' } = (await req.json().catch(() => ({}))) as { email?: string; name?: string };
      const cleanEmail = String(email).trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        return json(req, { error: 'Adresse e-mail invalide.' }, 400);
      }
      const list = await getSubscribers(env);
      const nowIso = new Date().toISOString();
      const existing = list.find((s) => s.email === cleanEmail);
      if (existing) {
        existing.status = 'active';
        if (name.trim()) existing.name = name.trim().slice(0, 80);
        existing.updatedAt = nowIso;
      } else {
        list.unshift({
          email: cleanEmail,
          name: String(name || '').trim().slice(0, 80),
          status: 'active',
          source: 'admin_manuel',
          createdAt: nowIso,
          updatedAt: nowIso,
        });
      }
      await saveSubscribers(env, list);
      return json(req, { ok: true, subscribers: list, activeCount: list.filter((s) => s.status === 'active').length });
    }

    if (url.pathname === '/api/newsletter/subscribers' && req.method === 'DELETE') {
      if (session.role !== 'admin') return json(req, { error: 'Réservé à l’administrateur.' }, 403);
      const targetEmail = String(url.searchParams.get('email') || '').trim().toLowerCase();
      if (!targetEmail) return json(req, { error: 'E-mail manquant.' }, 400);
      const list = await getSubscribers(env);
      const next = list.filter((s) => s.email !== targetEmail);
      await saveSubscribers(env, next);
      return json(req, { ok: true, subscribers: next, activeCount: next.filter((s) => s.status === 'active').length });
    }

    if (url.pathname === '/api/newsletter/campaigns' && req.method === 'GET') {
      if (session.role !== 'admin') return json(req, { error: 'Réservé à l’administrateur.' }, 403);
      const listed = await env.NODEXIA_MAIL_R2.list({ prefix: 'newsletter/campaigns/', limit: 100 });
      const campaigns: NewsletterCampaign[] = [];
      for (const obj of listed.objects) {
        const raw = await env.NODEXIA_MAIL_R2.get(obj.key);
        if (!raw) continue;
        try {
          campaigns.push(JSON.parse(await raw.text()) as NewsletterCampaign);
        } catch {
          // ignore
        }
      }
      campaigns.sort((a, b) => (b.sentAt || '').localeCompare(a.sentAt || ''));
      return json(req, { ok: true, campaigns });
    }

    if (url.pathname === '/api/newsletter/send' && req.method === 'POST') {
      if (session.role !== 'admin') return json(req, { error: 'Réservé à l’administrateur.' }, 403);
      if (!env.RESEND_API_KEY) {
        return json(req, { error: 'RESEND_API_KEY manquante dans Cloudflare.' }, 503);
      }
      const body = (await req.json().catch(() => ({}))) as {
        fromMailbox?: string;
        subject?: string;
        title?: string;
        preheader?: string;
        bodyText?: string;
        heroImageUrl?: string;
        heroImageAlt?: string;
        heroImageLink?: string;
        secondaryImageUrl?: string;
        secondaryImageLink?: string;
        ctaLabel?: string;
        ctaUrl?: string;
        secondaryCtaLabel?: string;
        secondaryCtaUrl?: string;
        testEmail?: string;
      };

      const subject = String(body.subject || '').trim();
      const title = String(body.title || subject).trim();
      const bodyText = String(body.bodyText || '').trim();
      if (!subject || bodyText.length < 4) {
        return json(req, { error: 'Renseignez un objet et le contenu de la newsletter.' }, 400);
      }

      const senderLocal = String(body.fromMailbox || 'newsletter').trim().toLowerCase().replace(/[^a-z0-9._-]/g, '') || 'newsletter';
      const senderAddress = `${senderLocal}@${domain}`;
      const fromHeader = `${brandName} Newsletter <${senderAddress}>`;

      // Mode 1 : Envoi de test à 1 seule adresse
      const testEmail = String(body.testEmail || '').trim().toLowerCase();
      if (testEmail) {
        if (!testEmail.includes('@')) return json(req, { error: 'Adresse de test invalide.' }, 400);
        const token = await makeUnsubToken(env, testEmail);
        const html = buildNodexiaNewsletterHtml({
          domain,
          brandName,
          title,
          preheader: body.preheader,
          greeting: 'Bonjour (Aperçu Test),',
          bodyText,
          heroImageUrl: body.heroImageUrl,
          heroImageAlt: body.heroImageAlt,
          heroImageLink: body.heroImageLink,
          secondaryImageUrl: body.secondaryImageUrl,
          secondaryImageLink: body.secondaryImageLink,
          ctaLabel: body.ctaLabel,
          ctaUrl: body.ctaUrl,
          secondaryCtaLabel: body.secondaryCtaLabel,
          secondaryCtaUrl: body.secondaryCtaUrl,
          senderEmail: senderAddress,
          unsubscribeUrl: `https://${domain}/newsletter?unsubscribe=1&email=${encodeURIComponent(testEmail)}&token=${token}`,
        });
        const r = await sendViaResend(env, {
          from: fromHeader,
          to: [testEmail],
          reply_to: `contact@${domain}`,
          subject: `[TEST] ${subject}`,
          text: `${title}\n\n${bodyText}`,
          html,
        });
        if (!r.ok) return json(req, { error: `Échec test Resend (HTTP ${r.status})`, detail: r.detail }, 502);
        return json(req, { ok: true, mode: 'test', to: testEmail, from: senderAddress });
      }

      // Mode 2 : Envoi réel à tous les abonnés actifs
      const subscribers = (await getSubscribers(env)).filter((s) => s.status === 'active');
      if (subscribers.length === 0) {
        return json(req, { error: 'Aucun abonné actif à qui envoyer cette newsletter.' }, 400);
      }

      let sentCount = 0;
      let failedCount = 0;
      for (const sub of subscribers) {
        const token = await makeUnsubToken(env, sub.email);
        const unsubUrl = `https://${domain}/newsletter?unsubscribe=1&email=${encodeURIComponent(sub.email)}&token=${token}`;
        const html = buildNodexiaNewsletterHtml({
          domain,
          brandName,
          title,
          preheader: body.preheader,
          greeting: sub.name ? `Bonjour ${sub.name},` : 'Bonjour,',
          bodyText,
          heroImageUrl: body.heroImageUrl,
          heroImageAlt: body.heroImageAlt,
          heroImageLink: body.heroImageLink,
          secondaryImageUrl: body.secondaryImageUrl,
          secondaryImageLink: body.secondaryImageLink,
          ctaLabel: body.ctaLabel,
          ctaUrl: body.ctaUrl,
          secondaryCtaLabel: body.secondaryCtaLabel,
          secondaryCtaUrl: body.secondaryCtaUrl,
          senderEmail: senderAddress,
          unsubscribeUrl: unsubUrl,
        });
        const r = await sendViaResend(env, {
          from: fromHeader,
          to: [sub.email],
          reply_to: `contact@${domain}`,
          subject,
          text: `${title}\n\n${bodyText}\n\nSe désinscrire : ${unsubUrl}`,
          html,
        });
        if (r.ok) sentCount += 1;
        else failedCount += 1;
      }

      const nowMs = Date.now();
      const id = `NL-${nowMs.toString(36).toUpperCase()}`;
      const key = `newsletter/campaigns/${nowMs}_${id}.json`;
      const campaign: NewsletterCampaign = {
        id,
        key,
        fromAddress: senderAddress,
        subject,
        title,
        preheader: String(body.preheader || '').trim(),
        bodyText,
        heroImageUrl: safeHttpUrl(body.heroImageUrl),
        heroImageAlt: String(body.heroImageAlt || '').trim() || undefined,
        heroImageLink: safeHttpUrl(body.heroImageLink),
        secondaryImageUrl: safeHttpUrl(body.secondaryImageUrl),
        secondaryImageLink: safeHttpUrl(body.secondaryImageLink),
        ctaLabel: String(body.ctaLabel || '').trim() || undefined,
        ctaUrl: safeHttpUrl(body.ctaUrl),
        secondaryCtaLabel: String(body.secondaryCtaLabel || '').trim() || undefined,
        secondaryCtaUrl: safeHttpUrl(body.secondaryCtaUrl),
        totalTargets: subscribers.length,
        sentCount,
        failedCount,
        sentAt: new Date(nowMs).toISOString(),
      };
      await env.NODEXIA_MAIL_R2.put(key, JSON.stringify(campaign), {
        httpMetadata: { contentType: 'application/json' },
      });

      return json(req, { ok: true, mode: 'broadcast', campaign, sentCount, failedCount });
    }

    // =========================================================================
    // MODULE COMMANDES (ADMIN UNIQUEMENT)
    // =========================================================================
    if (url.pathname === '/api/orders' && req.method === 'GET') {
      if (session.role !== 'admin') {
        return json(req, { error: 'Gestion des commandes réservée à l’administrateur.' }, 403);
      }
      const listed = await env.NODEXIA_MAIL_R2.list({ prefix: 'orders/', limit: 300 });
      const orders: OrderRecord[] = [];
      for (const obj of listed.objects) {
        const raw = await env.NODEXIA_MAIL_R2.get(obj.key);
        if (!raw) continue;
        try {
          orders.push(JSON.parse(await raw.text()) as OrderRecord);
        } catch {
          // ignore
        }
      }
      orders.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
      return json(req, { ok: true, orders });
    }

    if (url.pathname === '/api/orders' && req.method === 'POST') {
      if (session.role !== 'admin') {
        return json(req, { error: 'Réservé à l’administrateur.' }, 403);
      }
      const body = (await req.json().catch(() => ({}))) as Partial<OrderRecord>;
      const clientName = String(body.clientName || '').trim();
      const service = String(body.service || '').trim();
      if (!clientName || !service) {
        return json(req, { error: 'Indiquez au moins le nom du client et le service commandé.' }, 400);
      }

      const nowMs = Date.now();
      const nowIso = new Date(nowMs).toISOString();
      const id = `CMD-${nowMs.toString(36).toUpperCase()}`;
      const key = `orders/${nowMs}_${id}.json`;
      const status: OrderStatus = VALID_ORDER_STATUSES.has(body.status as OrderStatus)
        ? (body.status as OrderStatus)
        : 'nouvelle';
      const currency = VALID_CURRENCIES.has(body.currency as 'USD' | 'CDF' | 'EUR')
        ? (body.currency as 'USD' | 'CDF' | 'EUR')
        : 'USD';

      const order: OrderRecord = {
        id,
        key,
        clientName: clientName.slice(0, 120),
        clientEmail: String(body.clientEmail || '').trim().toLowerCase().slice(0, 160),
        clientWhatsapp: String(body.clientWhatsapp || '').trim().slice(0, 40),
        service: service.slice(0, 120),
        description: String(body.description || '').trim().slice(0, 4000),
        amount: Math.max(0, Number(body.amount) || 0),
        depositPaid: Math.max(0, Number(body.depositPaid) || 0),
        currency,
        status,
        source: body.source === 'site_web' || body.source === 'direct' ? body.source : 'whatsapp',
        deadline: String(body.deadline || '').trim().slice(0, 40),
        notes: String(body.notes || '').trim().slice(0, 2000),
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      await env.NODEXIA_MAIL_R2.put(key, JSON.stringify(order), {
        httpMetadata: { contentType: 'application/json' },
      });
      return json(req, { ok: true, order });
    }

    if (url.pathname === '/api/orders' && req.method === 'PATCH') {
      if (session.role !== 'admin') {
        return json(req, { error: 'Réservé à l’administrateur.' }, 403);
      }
      const body = (await req.json().catch(() => ({}))) as Partial<OrderRecord> & { key?: string };
      const key = String(body.key || '').trim();
      if (!key.startsWith('orders/')) {
        return json(req, { error: 'Clé de commande invalide.' }, 400);
      }
      const raw = await env.NODEXIA_MAIL_R2.get(key);
      if (!raw) {
        return json(req, { error: 'Commande introuvable.' }, 404);
      }
      const existing = JSON.parse(await raw.text()) as OrderRecord;

      const updated: OrderRecord = {
        ...existing,
        clientName: body.clientName !== undefined ? String(body.clientName).trim().slice(0, 120) : existing.clientName,
        clientEmail: body.clientEmail !== undefined ? String(body.clientEmail).trim().toLowerCase().slice(0, 160) : existing.clientEmail,
        clientWhatsapp: body.clientWhatsapp !== undefined ? String(body.clientWhatsapp).trim().slice(0, 40) : existing.clientWhatsapp,
        service: body.service !== undefined ? String(body.service).trim().slice(0, 120) : existing.service,
        description: body.description !== undefined ? String(body.description).trim().slice(0, 4000) : existing.description,
        amount: body.amount !== undefined ? Math.max(0, Number(body.amount) || 0) : existing.amount,
        depositPaid: body.depositPaid !== undefined ? Math.max(0, Number(body.depositPaid) || 0) : existing.depositPaid,
        currency: VALID_CURRENCIES.has(body.currency as 'USD' | 'CDF' | 'EUR')
          ? (body.currency as 'USD' | 'CDF' | 'EUR')
          : existing.currency,
        status: VALID_ORDER_STATUSES.has(body.status as OrderStatus)
          ? (body.status as OrderStatus)
          : existing.status,
        deadline: body.deadline !== undefined ? String(body.deadline).trim().slice(0, 40) : existing.deadline,
        notes: body.notes !== undefined ? String(body.notes).trim().slice(0, 2000) : existing.notes,
        updatedAt: new Date().toISOString(),
      };

      await env.NODEXIA_MAIL_R2.put(key, JSON.stringify(updated), {
        httpMetadata: { contentType: 'application/json' },
      });
      return json(req, { ok: true, order: updated });
    }

    if (url.pathname === '/api/orders' && req.method === 'DELETE') {
      if (session.role !== 'admin') {
        return json(req, { error: 'Réservé à l’administrateur.' }, 403);
      }
      const key = String(url.searchParams.get('key') || '').trim();
      if (!key.startsWith('orders/')) return json(req, { error: 'Clé de commande invalide.' }, 400);
      await env.NODEXIA_MAIL_R2.delete(key);
      return json(req, { ok: true });
    }

    // =========================================================================
    // MODULE BOÎTES MAIL (JUSQU'À 20 BOÎTES @nodexia.cv)
    // =========================================================================
    if (url.pathname === '/api/mailboxes' && req.method === 'GET') {
      const all = await getMailboxes(env);
      const visible = session.role === 'admin' ? all : all.filter((m) => m.localPart === session.mailbox);
      return json(req, {
        ok: true,
        role: session.role,
        domain,
        maxMailboxes,
        mailboxes: sanitizeMailboxesForClient(visible, domain),
      });
    }

    if (url.pathname === '/api/mailboxes' && req.method === 'POST') {
      if (session.role !== 'admin') {
        return json(req, { error: 'Réservé à la clé Administrateur.' }, 403);
      }
      const body = (await req.json().catch(() => ({}))) as {
        localPart?: string;
        displayName?: string;
        roleLabel?: string;
        isNoReply?: boolean;
        accessKey?: string;
        clearAccessKey?: boolean;
      };

      const cleanLocal = String(body.localPart || '')
        .trim()
        .toLowerCase()
        .split('@')[0]!
        .replace(/[^a-z0-9._-]/g, '');

      if (!/^[a-z0-9][a-z0-9._-]{1,31}$/.test(cleanLocal)) {
        return json(
          req,
          { error: 'Nom d’adresse invalide (2 à 32 caractères : lettres, chiffres, point ou tiret. Ex: rh, devis, ben).' },
          400
        );
      }

      const list = await getMailboxes(env);
      const existing = list.find((m) => m.localPart === cleanLocal);
      if (!existing && list.length >= maxMailboxes) {
        return json(
          req,
          { error: `Limite atteinte (${maxMailboxes}/${maxMailboxes} boîtes). Supprimez une boîte avant d’en créer une nouvelle.` },
          400
        );
      }

      let accessKeyHash = existing?.accessKeyHash ?? null;
      if (body.clearAccessKey) {
        accessKeyHash = null;
      } else if (body.accessKey && String(body.accessKey).trim().length >= 4) {
        accessKeyHash = await sha256Hex(String(body.accessKey).trim());
      }

      const nextBox: MailboxConfig = {
        localPart: cleanLocal,
        displayName: String(body.displayName || `${brandName} ${cleanLocal}`).trim().slice(0, 80),
        roleLabel: String(body.roleLabel || 'Boîte professionnelle').trim().slice(0, 80),
        active: existing ? existing.active : true,
        isNoReply: Boolean(body.isNoReply ?? (cleanLocal === 'noreply')),
        accessKeyHash,
        hasAccessKey: Boolean(accessKeyHash),
        createdAt: existing?.createdAt || new Date().toISOString(),
      };

      const nextList = existing
        ? list.map((m) => (m.localPart === cleanLocal ? nextBox : m))
        : [...list, nextBox];

      await saveMailboxes(env, nextList);
      return json(req, {
        ok: true,
        mailboxes: sanitizeMailboxesForClient(nextList, domain),
      });
    }

    if (url.pathname === '/api/mailboxes/toggle' && req.method === 'POST') {
      if (session.role !== 'admin') return json(req, { error: 'Réservé à l’administrateur.' }, 403);
      const { localPart = '' } = (await req.json().catch(() => ({}))) as { localPart?: string };
      const target = String(localPart).trim().toLowerCase();
      const list = await getMailboxes(env);
      const nextList = list.map((m) => (m.localPart === target ? { ...m, active: !m.active } : m));
      await saveMailboxes(env, nextList);
      return json(req, { ok: true, mailboxes: sanitizeMailboxesForClient(nextList, domain) });
    }

    if (url.pathname === '/api/mailboxes' && req.method === 'DELETE') {
      if (session.role !== 'admin') return json(req, { error: 'Réservé à l’administrateur.' }, 403);
      const target = String(url.searchParams.get('localPart') || '').trim().toLowerCase();
      if (!target) return json(req, { error: 'Boîte manquante.' }, 400);
      const list = await getMailboxes(env);
      if (list.length <= 1) {
        return json(req, { error: 'Vous devez conserver au moins une boîte active.' }, 400);
      }
      const nextList = list.filter((m) => m.localPart !== target);
      await saveMailboxes(env, nextList);
      return json(req, { ok: true, mailboxes: sanitizeMailboxesForClient(nextList, domain) });
    }

    // =========================================================================
    // MODULE MESSAGES (LECTURE / STATUT / SUPPRESSION / ENVOI RESEND)
    // =========================================================================
    if (url.pathname === '/api/messages' && req.method === 'GET') {
      const requestedBox = String(url.searchParams.get('mailbox') || '').trim().toLowerCase();
      const effectiveBox =
        session.role === 'mailbox'
          ? session.mailbox || ''
          : requestedBox && requestedBox !== 'all'
          ? requestedBox
          : '';

      const prefix = effectiveBox ? `messages/${effectiveBox}/` : 'messages/';
      const listed = await env.NODEXIA_MAIL_R2.list({ prefix, limit: 250 });

      const items: MailMessageRecord[] = [];
      for (const obj of listed.objects) {
        const raw = await env.NODEXIA_MAIL_R2.get(obj.key);
        if (!raw) continue;
        try {
          const rec = JSON.parse(await raw.text()) as MailMessageRecord;
          if (session.role === 'admin' || rec.mailbox === session.mailbox) {
            items.push(rec);
          }
        } catch {
          // ignore
        }
      }
      items.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));

      return json(req, {
        ok: true,
        messages: items,
        resendConfigured: Boolean(env.RESEND_API_KEY),
      });
    }

    if (url.pathname === '/api/messages/status' && req.method === 'POST') {
      const { key = '', status = 'read' } = (await req.json().catch(() => ({}))) as {
        key?: string;
        status?: MailMessageRecord['status'];
      };
      if (!key.startsWith('messages/')) return json(req, { error: 'Clé invalide.' }, 400);
      const raw = await env.NODEXIA_MAIL_R2.get(key);
      if (!raw) return json(req, { error: 'Message introuvable.' }, 404);
      const rec = JSON.parse(await raw.text()) as MailMessageRecord;
      if (session.role === 'mailbox' && rec.mailbox !== session.mailbox) {
        return json(req, { error: 'Accès refusé.' }, 403);
      }
      rec.status = status;
      await env.NODEXIA_MAIL_R2.put(key, JSON.stringify(rec), {
        httpMetadata: { contentType: 'application/json' },
      });
      return json(req, { ok: true, message: rec });
    }

    if (url.pathname === '/api/messages' && req.method === 'DELETE') {
      const key = String(url.searchParams.get('key') || '').trim();
      if (!key.startsWith('messages/')) return json(req, { error: 'Clé invalide.' }, 400);
      const raw = await env.NODEXIA_MAIL_R2.get(key);
      if (!raw) return json(req, { ok: true });
      const rec = JSON.parse(await raw.text()) as MailMessageRecord;
      if (session.role === 'mailbox' && rec.mailbox !== session.mailbox) {
        return json(req, { error: 'Accès refusé.' }, 403);
      }
      await env.NODEXIA_MAIL_R2.delete(key);
      return json(req, { ok: true });
    }

    if (url.pathname === '/api/messages/send' && req.method === 'POST') {
      const body = (await req.json().catch(() => ({}))) as {
        fromMailbox?: string;
        toEmail?: string;
        toName?: string;
        subject?: string;
        bodyText?: string;
        ctaLabel?: string;
        ctaUrl?: string;
        replyToMessageKey?: string;
      };

      const mailboxes = await getMailboxes(env);
      const desiredLocal =
        session.role === 'mailbox'
          ? session.mailbox || ''
          : String(body.fromMailbox || 'contact').trim().toLowerCase();

      const senderBox = mailboxes.find((m) => m.localPart === desiredLocal && m.active);
      if (!senderBox) {
        return json(req, { error: `La boîte ${desiredLocal}@${domain} est introuvable ou désactivée.` }, 400);
      }

      const toEmail = String(body.toEmail || '').trim();
      const subject = String(body.subject || `Message de ${brandName}`).trim();
      const textContent = String(body.bodyText || '').trim();
      if (!toEmail.includes('@') || textContent.length < 2) {
        return json(req, { error: 'Renseignez un destinataire valide et un message.' }, 400);
      }

      const senderAddress = `${senderBox.localPart}@${domain}`;
      const html = buildNodexiaEmailHtml({
        domain,
        brandName,
        title: subject,
        greeting: body.toName ? `Bonjour ${body.toName},` : 'Bonjour,',
        bodyText: textContent,
        ctaLabel: body.ctaLabel?.trim() || undefined,
        ctaUrl: body.ctaUrl?.trim() || undefined,
        senderEmail: senderAddress,
        isNoReply: senderBox.isNoReply,
      });

      const sendRes = await sendViaResend(env, {
        from: `${senderBox.displayName} <${senderAddress}>`,
        to: [toEmail],
        reply_to: senderBox.isNoReply ? undefined : senderAddress,
        subject,
        text: textContent,
        html,
      });

      if (!sendRes.ok) {
        return json(
          req,
          { error: `Échec envoi Resend (HTTP ${sendRes.status})`, detail: sendRes.detail },
          502
        );
      }

      const now = new Date().toISOString();

      if (body.replyToMessageKey && body.replyToMessageKey.startsWith('messages/')) {
        const raw = await env.NODEXIA_MAIL_R2.get(body.replyToMessageKey);
        if (raw) {
          const rec = JSON.parse(await raw.text()) as MailMessageRecord;
          rec.status = 'replied';
          rec.replies = [
            ...(rec.replies || []),
            {
              id: `REP-${Date.now().toString(36).toUpperCase()}`,
              fromAddress: senderAddress,
              toEmail,
              subject,
              body: textContent,
              sentAt: now,
            },
          ];
          await env.NODEXIA_MAIL_R2.put(body.replyToMessageKey, JSON.stringify(rec), {
            httpMetadata: { contentType: 'application/json' },
          });
          return json(req, { ok: true, from: senderAddress, to: toEmail, updatedMessage: rec });
        }
      }

      const sentId = `SENT-${Date.now().toString(36).toUpperCase()}`;
      const sentKey = `messages/${senderBox.localPart}/${Date.now()}_${sentId}.json`;
      const sentRecord: MailMessageRecord = {
        id: sentId,
        key: sentKey,
        mailbox: senderBox.localPart,
        direction: 'outbound',
        source: 'webmail_sent',
        fromName: senderBox.displayName,
        fromEmail: senderAddress,
        toEmail,
        subject,
        body: textContent,
        createdAt: now,
        status: 'sent',
        replies: [],
      };
      await env.NODEXIA_MAIL_R2.put(sentKey, JSON.stringify(sentRecord), {
        httpMetadata: { contentType: 'application/json' },
      });

      return json(req, { ok: true, from: senderAddress, to: toEmail, sentMessage: sentRecord });
    }

    return json(req, { error: 'Route introuvable' }, 404);
  },

  // =========================================================================
  // RÉCEPTION CATCH-ALL CLOUDFLARE EMAIL ROUTING (*@nodexia.cv)
  // =========================================================================
  async email(message: any, env: Env, ctx: any): Promise<void> {
    const domain = (env.DOMAIN || 'nodexia.cv').toLowerCase();
    const toRaw = extractEmailAddress(String(message.to || ''));
    const fromRaw = extractEmailAddress(String(message.from || 'inconnu'));
    const toLocal = toRaw.split('@')[0] || 'contact';

    const mailboxes = await getMailboxes(env);
    const matchedBox = mailboxes.find((m) => m.localPart === toLocal && m.active);

    if (!matchedBox) {
      message.setReject(`Adresse ${toRaw} introuvable sur ${domain}.`);
      return;
    }

    const subject = String(message.headers?.get('subject') || '(Sans objet)').slice(0, 200);
    const fromHeader = String(message.headers?.get('from') || fromRaw);
    const nameMatch = fromHeader.match(/^"?([^"<]+)"?\s*</);
    const fromName = (nameMatch ? nameMatch[1]! : fromRaw.split('@')[0] || fromRaw).trim().slice(0, 100);

    let cleanBody = '(E-mail reçu sans contenu texte)';
    try {
      const rawText = await new Response(message.raw).text();
      cleanBody = extractCleanEmailBody(rawText) || cleanBody;
    } catch {
      // ignore
    }

    const id = `IN-${Date.now().toString(36).toUpperCase()}`;
    const key = `messages/${matchedBox.localPart}/${Date.now()}_${id}.json`;

    const record: MailMessageRecord = {
      id,
      key,
      mailbox: matchedBox.localPart,
      direction: 'inbound',
      source: 'inbound_email',
      fromName,
      fromEmail: fromRaw,
      toEmail: `${matchedBox.localPart}@${domain}`,
      subject,
      body: cleanBody,
      createdAt: new Date().toISOString(),
      status: 'unread',
      replies: [],
    };

    ctx.waitUntil(
      env.NODEXIA_MAIL_R2.put(key, JSON.stringify(record), {
        httpMetadata: { contentType: 'application/json' },
      })
    );

    if (env.BACKUP_FORWARD_EMAIL && env.BACKUP_FORWARD_EMAIL.includes('@')) {
      await message.forward(env.BACKUP_FORWARD_EMAIL);
    }
  },
};
