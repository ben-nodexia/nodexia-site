import {
  blocksToPlainText,
  escapeHtml,
  renderEmailBlocksHtml,
  safeHttpUrl,
  sanitizeEmailBlocks,
  type EmailContentBlock,
} from './blocks';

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

export interface NewsletterBrandTheme {
  brandName: string;
  slogan: string;
  domain: string;
  senderEmail: string;
  headerBg: string;
  accentBg: string;
  accentFg: string;
  pageBg: string;
  borderColor: string;
}

export function buildRichNewsletterHtml(params: {
  theme: NewsletterBrandTheme;
  campaign: Pick<
    NewsletterCampaign,
    'subject' | 'tag' | 'title' | 'intro' | 'body' | 'coverImageUrl' | 'images' | 'buttons' | 'blocks'
  >;
  recipientName?: string;
  unsubscribeUrl?: string;
}): string {
  const { theme, campaign } = params;
  const greeting = params.recipientName ? `Bonjour ${params.recipientName},` : 'Bonjour,';

  const coverUrl = safeHttpUrl(campaign.coverImageUrl);
  const coverHtml = coverUrl
    ? `<div style="margin:0 0 20px;"><img src="${escapeHtml(coverUrl)}" alt="${escapeHtml(campaign.title)}" width="548" style="display:block;width:100%;max-width:548px;height:auto;border-radius:14px;border:2px solid ${escapeHtml(theme.borderColor)};" /></div>`
    : '';

  const introHtml = campaign.intro.trim()
    ? `<p style="margin:0 0 16px;font-size:15px;line-height:1.65;font-weight:700;color:#161616;">${escapeHtml(campaign.intro.trim())}</p>`
    : '';

  let contentHtml = '';
  if (campaign.blocks && campaign.blocks.length > 0) {
    contentHtml = renderEmailBlocksHtml(campaign.blocks, {
      accentBg: theme.accentBg,
      accentFg: theme.accentFg,
      borderColor: theme.borderColor,
      textColor: '#27272A',
      mutedColor: '#52525B',
    });
  } else {
    const paragraphsHtml = campaign.body
      .split(/\n+/)
      .map((p) => p.trim())
      .filter(Boolean)
      .map(
        (p) =>
          `<p style="margin:0 0 13px;font-size:14px;line-height:1.7;color:#27272A;">${escapeHtml(p)}</p>`
      )
      .join('');

    const extraImagesHtml = (campaign.images || [])
      .filter((im) => safeHttpUrl(im.url))
      .map((im) => {
        const imgUrl = safeHttpUrl(im.url);
        const linkUrl = safeHttpUrl(im.linkUrl);
        const imgTag = `<img src="${escapeHtml(imgUrl)}" alt="${escapeHtml(im.caption || campaign.title)}" width="548" style="display:block;width:100%;max-width:548px;height:auto;border-radius:12px;border:2px solid #E4E4E7;" />`;
        const wrapped = linkUrl
          ? `<a href="${escapeHtml(linkUrl)}" target="_blank" style="text-decoration:none;">${imgTag}</a>`
          : imgTag;
        const caption = im.caption?.trim()
          ? `<p style="margin:6px 0 0;font-size:12px;color:#52525B;font-style:italic;">${escapeHtml(im.caption.trim())}</p>`
          : '';
        return `<div style="margin:18px 0;">${wrapped}${caption}</div>`;
      })
      .join('');

    const buttonsHtml = (campaign.buttons || [])
      .filter((b) => b.label?.trim() && safeHttpUrl(b.url))
      .map((b) => {
        const isSecondary = b.style === 'secondary';
        const bg = isSecondary ? '#FFFFFF' : theme.accentBg;
        const fg = isSecondary ? '#161616' : theme.accentFg;
        return `<a href="${escapeHtml(safeHttpUrl(b.url))}" target="_blank" style="display:inline-block;margin:0 8px 10px 0;background:${bg};color:${fg};border:2px solid #161616;text-decoration:none;font-weight:800;font-size:13px;padding:11px 22px;border-radius:999px;">${escapeHtml(b.label.trim())}</a>`;
      })
      .join('');

    contentHtml = `${paragraphsHtml}${extraImagesHtml}${buttonsHtml ? `<div style="margin:22px 0 8px;">${buttonsHtml}</div>` : ''}`;
  }

  const unsubHtml = params.unsubscribeUrl
    ? `<a href="${escapeHtml(params.unsubscribeUrl)}" style="color:#52525B;text-decoration:underline;">Se désinscrire en 1 clic</a>`
    : `<a href="https://${escapeHtml(theme.domain)}/newsletter" style="color:#52525B;text-decoration:underline;">Gérer mon abonnement</a>`;

  return `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;padding:20px 10px;background:${escapeHtml(theme.pageBg)};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;"><table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center"><table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;width:100%;background:#FFFFFF;border-radius:18px;overflow:hidden;border:3px solid ${escapeHtml(theme.borderColor)};"><tr><td style="background:${escapeHtml(theme.headerBg)};padding:20px 26px;border-bottom:4px solid ${escapeHtml(theme.accentBg)};"><span style="font-size:19px;font-weight:900;letter-spacing:2px;text-transform:uppercase;color:#F8F7F4;">${escapeHtml(theme.brandName)}</span><span style="display:inline-block;margin-left:10px;font-size:11px;font-weight:700;color:${escapeHtml(theme.accentBg)};">Newsletter · ${escapeHtml(theme.slogan)}</span></td></tr><tr><td style="padding:26px;">${campaign.tag?.trim() ? `<div style="display:inline-block;margin:0 0 12px;padding:4px 12px;border-radius:999px;background:${escapeHtml(theme.accentBg)};color:${escapeHtml(theme.accentFg)};font-size:11px;font-weight:900;text-transform:uppercase;letter-spacing:1px;">${escapeHtml(campaign.tag.trim())}</div>` : ''}<h1 style="margin:0 0 14px;font-size:22px;line-height:1.3;color:#161616;">${escapeHtml(campaign.title)}</h1>${coverHtml}<p style="margin:0 0 12px;font-size:14px;font-weight:700;color:#161616;">${escapeHtml(greeting)}</p>${introHtml}${contentHtml}</td></tr><tr><td style="background:#F6F4F0;padding:16px 26px;border-top:2px solid #E2DED6;font-size:11px;line-height:1.6;color:#52525B;">Vous recevez cette newsletter car vous êtes inscrit sur <a href="https://${escapeHtml(theme.domain)}/newsletter" style="color:#161616;font-weight:700;text-decoration:none;">${escapeHtml(theme.domain)}</a>.<br/>${unsubHtml} · © ${new Date().getFullYear()} ${escapeHtml(theme.brandName)}</td></tr></table></td></tr></table></body></html>`;
}

export async function getSubscribers(r2: R2Bucket): Promise<NewsletterSubscriber[]> {
  const raw = await r2.get('newsletter/subscribers.json');
  if (!raw) return [];
  try {
    const parsed = JSON.parse(await raw.text()) as NewsletterSubscriber[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function saveSubscribers(r2: R2Bucket, list: NewsletterSubscriber[]): Promise<void> {
  await r2.put('newsletter/subscribers.json', JSON.stringify(list), {
    httpMetadata: { contentType: 'application/json' },
  });
}

export async function getCampaigns(r2: R2Bucket): Promise<NewsletterCampaign[]> {
  const raw = await r2.get('newsletter/campaigns.json');
  if (!raw) return [];
  try {
    const parsed = JSON.parse(await raw.text()) as NewsletterCampaign[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function saveCampaigns(r2: R2Bucket, list: NewsletterCampaign[]): Promise<void> {
  await r2.put('newsletter/campaigns.json', JSON.stringify(list), {
    httpMetadata: { contentType: 'application/json' },
  });
}

export function generateUnsubToken(): string {
  const bytes = new Uint8Array(18);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function sanitizeCampaignInput(raw: Partial<NewsletterCampaign>) {
  const blocks = sanitizeEmailBlocks(raw.blocks);
  const images: NewsletterImageBlock[] = Array.isArray(raw.images)
    ? raw.images
        .filter((i) => i && safeHttpUrl(i.url))
        .slice(0, 8)
        .map((i) => ({
          url: safeHttpUrl(i.url),
          caption: String(i.caption || '').trim().slice(0, 200),
          linkUrl: safeHttpUrl(i.linkUrl),
        }))
    : [];

  const buttons: NewsletterButtonBlock[] = Array.isArray(raw.buttons)
    ? raw.buttons
        .filter((b) => b && String(b.label || '').trim() && safeHttpUrl(b.url))
        .slice(0, 6)
        .map((b) => ({
          label: String(b.label || '').trim().slice(0, 60),
          url: safeHttpUrl(b.url),
          style: b.style === 'secondary' ? 'secondary' : 'primary',
        }))
    : [];

  const rawBody = String(raw.body || '').trim().slice(0, 10000);
  const derivedBody = rawBody || (blocks.length > 0 ? blocksToPlainText(blocks).slice(0, 10000) : '');

  return {
    subject: String(raw.subject || '').trim().slice(0, 180),
    tag: String(raw.tag || 'Actualités').trim().slice(0, 40),
    title: String(raw.title || raw.subject || '').trim().slice(0, 180),
    intro: String(raw.intro || '').trim().slice(0, 600),
    body: derivedBody,
    coverImageUrl: safeHttpUrl(raw.coverImageUrl),
    images,
    buttons,
    blocks: blocks.length > 0 ? blocks : undefined,
    publishToWeb: raw.publishToWeb !== false,
  };
}
