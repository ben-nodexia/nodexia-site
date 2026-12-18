import { BRAND } from './brand';

export interface MailboxItem {
  localPart: string;
  email: string;
  displayName: string;
  roleLabel: string;
  active: boolean;
  isNoReply: boolean;
  hasAccessKey: boolean;
  createdAt: string;
}

export interface MailReply {
  id: string;
  fromAddress: string;
  toEmail: string;
  subject: string;
  body: string;
  sentAt: string;
}

export interface MailMessage {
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

export type OrderStatus = 'nouvelle' | 'devis' | 'en_cours' | 'livree' | 'annulee';

export interface OrderItem {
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

export interface MailSession {
  token: string;
  role: 'admin' | 'mailbox';
  mailbox: string | null;
  domain: string;
}

const SESSION_KEY = 'nodexia_admin_session_v2';
const API_BASE = BRAND.mailApiUrl.replace(/\/+$/, '');

export function loadSavedSession(): MailSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY) || localStorage.getItem('nodexia_mail_session_v1');
    if (!raw) return null;
    const parsed = JSON.parse(raw) as MailSession;
    return parsed?.token ? parsed : null;
  } catch {
    return null;
  }
}

export function saveSession(session: MailSession | null): void {
  try {
    if (!session) {
      localStorage.removeItem(SESSION_KEY);
      localStorage.removeItem('nodexia_mail_session_v1');
    } else {
      localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    }
  } catch {
    // ignore private browsing quota
  }
}

async function apiRequest<T>(
  path: string,
  opts: { method?: string; token?: string; body?: unknown } = {}
): Promise<T> {
  const headers: Record<string, string> = {};
  if (opts.token) headers.Authorization = `Bearer ${opts.token}`;
  if (opts.body !== undefined) headers['Content-Type'] = 'application/json';

  const res = await fetch(`${API_BASE}${path}`, {
    method: opts.method || 'GET',
    headers,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    cache: 'no-store',
  });

  const data = (await res.json().catch(() => ({}))) as T & { error?: string; detail?: string };
  if (!res.ok) {
    const err = new Error(data.error || `Erreur serveur (HTTP ${res.status})`) as Error & {
      status?: number;
      detail?: string;
    };
    err.status = res.status;
    err.detail = data.detail;
    throw err;
  }
  return data;
}

export async function loginWithKey(accessKey: string, mailbox?: string): Promise<MailSession> {
  const data = await apiRequest<{
    ok: boolean;
    token: string;
    role: 'admin' | 'mailbox';
    mailbox: string | null;
    domain: string;
  }>('/api/auth/login', {
    method: 'POST',
    body: { accessKey, mailbox: mailbox || '' },
  });
  const session: MailSession = {
    token: data.token,
    role: data.role,
    mailbox: data.mailbox,
    domain: data.domain || BRAND.domain,
  };
  saveSession(session);
  return session;
}

export async function fetchMailboxes(token: string) {
  return apiRequest<{
    ok: boolean;
    role: 'admin' | 'mailbox';
    domain: string;
    maxMailboxes: number;
    mailboxes: MailboxItem[];
  }>('/api/mailboxes', { token });
}

export async function upsertMailbox(
  token: string,
  payload: {
    localPart: string;
    displayName: string;
    roleLabel: string;
    isNoReply?: boolean;
    accessKey?: string;
    clearAccessKey?: boolean;
  }
) {
  return apiRequest<{ ok: boolean; mailboxes: MailboxItem[] }>('/api/mailboxes', {
    method: 'POST',
    token,
    body: payload,
  });
}

export async function toggleMailbox(token: string, localPart: string) {
  return apiRequest<{ ok: boolean; mailboxes: MailboxItem[] }>('/api/mailboxes/toggle', {
    method: 'POST',
    token,
    body: { localPart },
  });
}

export async function deleteMailbox(token: string, localPart: string) {
  return apiRequest<{ ok: boolean; mailboxes: MailboxItem[] }>(
    `/api/mailboxes?localPart=${encodeURIComponent(localPart)}`,
    { method: 'DELETE', token }
  );
}

export async function fetchMessages(token: string, mailbox = 'all') {
  return apiRequest<{
    ok: boolean;
    messages: MailMessage[];
    resendConfigured: boolean;
  }>(`/api/messages?mailbox=${encodeURIComponent(mailbox)}`, { token });
}

export async function updateMessageStatus(
  token: string,
  key: string,
  status: MailMessage['status']
) {
  return apiRequest<{ ok: boolean; message: MailMessage }>('/api/messages/status', {
    method: 'POST',
    token,
    body: { key, status },
  });
}

export async function deleteMessage(token: string, key: string) {
  return apiRequest<{ ok: boolean }>(`/api/messages?key=${encodeURIComponent(key)}`, {
    method: 'DELETE',
    token,
  });
}

export async function sendMailMessage(
  token: string,
  payload: {
    fromMailbox: string;
    toEmail: string;
    toName?: string;
    subject: string;
    bodyText: string;
    blocks?: EmailContentBlock[];
    ctaLabel?: string;
    ctaUrl?: string;
    replyToMessageKey?: string;
  }
) {
  return apiRequest<{
    ok: boolean;
    from: string;
    to: string;
    updatedMessage?: MailMessage;
    sentMessage?: MailMessage;
  }>('/api/messages/send', {
    method: 'POST',
    token,
    body: payload,
  });
}

export async function fetchOrders(token: string) {
  return apiRequest<{ ok: boolean; orders: OrderItem[] }>('/api/orders', { token });
}

export async function createOrder(
  token: string,
  payload: {
    clientName: string;
    clientEmail?: string;
    clientWhatsapp?: string;
    service: string;
    description?: string;
    amount?: number;
    depositPaid?: number;
    currency?: 'USD' | 'CDF' | 'EUR';
    status?: OrderStatus;
    source?: 'site_web' | 'whatsapp' | 'direct';
    deadline?: string;
    notes?: string;
  }
) {
  return apiRequest<{ ok: boolean; order: OrderItem }>('/api/orders', {
    method: 'POST',
    token,
    body: payload,
  });
}

export async function updateOrder(
  token: string,
  payload: Partial<OrderItem> & { key: string }
) {
  return apiRequest<{ ok: boolean; order: OrderItem }>('/api/orders', {
    method: 'PATCH',
    token,
    body: payload,
  });
}

export async function deleteOrder(token: string, key: string) {
  return apiRequest<{ ok: boolean }>(`/api/orders?key=${encodeURIComponent(key)}`, {
    method: 'DELETE',
    token,
  });
}

export async function fetchWorkerHealth() {
  return apiRequest<{
    ok: boolean;
    version?: string;
    domain: string;
    maxMailboxes: number;
    r2Ready: boolean;
    resendConfigured: boolean;
    accessKeyConfigured: boolean;
  }>('/health');
}


export interface NewsletterImageBlock {
  url: string;
  caption?: string;
  linkUrl?: string;
}

export interface NewsletterButtonBlock {
  label: string;
  url: string;
  style?: 'primary' | 'secondary';
}

export interface NewsletterSubscriber {
  email: string;
  name: string;
  status: 'active' | 'unsubscribed';
  source: string;
  token: string;
  subscribedAt: string;
  unsubscribedAt?: string;
}

export interface NewsletterCampaign {
  id: string;
  subject: string;
  tag: string;
  title: string;
  intro: string;
  body: string;
  coverImageUrl: string;
  images: NewsletterImageBlock[];
  buttons: NewsletterButtonBlock[];
  blocks?: EmailContentBlock[];
  publishToWeb: boolean;
  status: 'draft' | 'sent';
  sentCount: number;
  failedCount: number;
  createdAt: string;
  updatedAt: string;
  sentAt?: string;
}

export async function fetchNewsletterSubscribers(token: string) {
  return apiRequest<{ ok: boolean; subscribers: NewsletterSubscriber[]; activeCount: number }>(
    '/api/newsletter/subscribers',
    { token }
  );
}

export async function addNewsletterSubscriber(token: string, email: string, name = '') {
  return apiRequest<{ ok: boolean; subscribers: NewsletterSubscriber[] }>(
    '/api/newsletter/subscribers',
    { method: 'POST', token, body: { email, name } }
  );
}

export async function deleteNewsletterSubscriber(token: string, email: string) {
  return apiRequest<{ ok: boolean; subscribers: NewsletterSubscriber[] }>(
    `/api/newsletter/subscribers?email=${encodeURIComponent(email)}`,
    { method: 'DELETE', token }
  );
}

export async function fetchNewsletterCampaigns(token: string) {
  return apiRequest<{ ok: boolean; campaigns: NewsletterCampaign[] }>(
    '/api/newsletter/campaigns',
    { token }
  );
}

export async function saveNewsletterDraft(token: string, payload: Partial<NewsletterCampaign>) {
  return apiRequest<{ ok: boolean; campaign: NewsletterCampaign; campaigns: NewsletterCampaign[] }>(
    '/api/newsletter/campaigns',
    { method: 'POST', token, body: payload }
  );
}

export async function deleteNewsletterCampaign(token: string, id: string) {
  return apiRequest<{ ok: boolean; campaigns: NewsletterCampaign[] }>(
    `/api/newsletter/campaigns?id=${encodeURIComponent(id)}`,
    { method: 'DELETE', token }
  );
}

export async function sendNewsletterCampaign(
  token: string,
  payload: Partial<NewsletterCampaign> & { testEmail?: string }
) {
  return apiRequest<{
    ok: boolean;
    mode: 'test' | 'broadcast';
    to?: string;
    sentCount?: number;
    failedCount?: number;
    errors?: string[];
    campaign?: NewsletterCampaign;
    campaigns?: NewsletterCampaign[];
  }>('/api/newsletter/send', {
    method: 'POST',
    token,
    body: payload,
  });
}


export type BlockAlign = 'left' | 'center' | 'right';
export type ImageWidthPct = 25 | 50 | 75 | 100;

export type EmailContentBlock =
  | {
      id: string;
      type: 'text';
      heading?: string;
      text: string;
      align?: 'left' | 'center';
    }
  | {
      id: string;
      type: 'image';
      url: string;
      widthPct: ImageWidthPct;
      align: BlockAlign;
      rounded?: boolean;
      caption?: string;
      linkUrl?: string;
    }
  | {
      id: string;
      type: 'button';
      label: string;
      url: string;
      style?: 'primary' | 'secondary';
      align?: BlockAlign;
    }
  | {
      id: string;
      type: 'divider';
    };

export interface MediaAssetItem {
  key: string;
  filename: string;
  url: string;
  mime: string;
  size: number;
  uploadedAt: string;
  owner: string;
}

export async function uploadMediaFile(token: string, file: File) {
  const form = new FormData();
  form.append('file', file);
  const res = await fetch(`${API_BASE}/api/media/upload`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });
  const data = (await res.json().catch(() => ({}))) as { ok?: boolean; item?: MediaAssetItem; error?: string };
  if (!res.ok || !data.item) {
    throw new Error(data.error || `Échec d'importation (HTTP ${res.status})`);
  }
  return data.item;
}

export async function fetchMediaLibrary(token: string) {
  return apiRequest<{ ok: boolean; items: MediaAssetItem[] }>('/api/media/list', { token });
}

export async function deleteMediaFile(token: string, key: string) {
  return apiRequest<{ ok: boolean }>(`/api/media?key=${encodeURIComponent(key)}`, {
    method: 'DELETE',
    token,
  });
}
