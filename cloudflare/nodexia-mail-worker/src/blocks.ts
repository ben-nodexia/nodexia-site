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

export interface BlockThemeColors {
  accentBg: string;
  accentFg: string;
  borderColor: string;
  textColor: string;
  mutedColor: string;
}

const VALID_WIDTHS = new Set<ImageWidthPct>([25, 50, 75, 100]);
const VALID_ALIGNS = new Set<BlockAlign>(['left', 'center', 'right']);

export function escapeHtml(raw: string): string {
  return String(raw || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function safeHttpUrl(raw?: string): string {
  const s = String(raw || '').trim();
  if (/^https?:\/\//i.test(s)) return s;
  return '';
}

export function sanitizeEmailBlocks(raw: unknown): EmailContentBlock[] {
  if (!Array.isArray(raw)) return [];
  const out: EmailContentBlock[] = [];

  for (let i = 0; i < raw.length && out.length < 30; i++) {
    const b = raw[i] as Record<string, unknown> | null;
    if (!b || typeof b !== 'object') continue;
    const id = String(b.id || `blk_${i}`).slice(0, 40);
    const type = String(b.type || '');

    if (type === 'text') {
      const heading = String(b.heading || '').trim().slice(0, 180);
      const text = String(b.text || '').trim().slice(0, 6000);
      if (!heading && !text) continue;
      out.push({
        id,
        type: 'text',
        heading: heading || undefined,
        text,
        align: b.align === 'center' ? 'center' : 'left',
      });
    } else if (type === 'image') {
      const url = safeHttpUrl(String(b.url || ''));
      if (!url) continue;
      const numW = Number(b.widthPct) as ImageWidthPct;
      const widthPct: ImageWidthPct = VALID_WIDTHS.has(numW) ? numW : 100;
      const rawAlign = String(b.align || 'center') as BlockAlign;
      const align: BlockAlign = VALID_ALIGNS.has(rawAlign) ? rawAlign : 'center';
      out.push({
        id,
        type: 'image',
        url,
        widthPct,
        align,
        rounded: b.rounded !== false,
        caption: String(b.caption || '').trim().slice(0, 220) || undefined,
        linkUrl: safeHttpUrl(String(b.linkUrl || '')) || undefined,
      });
    } else if (type === 'button') {
      const label = String(b.label || '').trim().slice(0, 64);
      const url = safeHttpUrl(String(b.url || ''));
      if (!label || !url) continue;
      const rawAlign = String(b.align || 'left') as BlockAlign;
      const align: BlockAlign = VALID_ALIGNS.has(rawAlign) ? rawAlign : 'left';
      out.push({
        id,
        type: 'button',
        label,
        url,
        style: b.style === 'secondary' ? 'secondary' : 'primary',
        align,
      });
    } else if (type === 'divider') {
      out.push({ id, type: 'divider' });
    }
  }
  return out;
}

/**
 * Rendu HTML compatible Gmail, Outlook, Apple Mail (tables + largeurs px calculées sur 548px).
 */
export function renderEmailBlocksHtml(blocks: EmailContentBlock[], colors: BlockThemeColors): string {
  const MAX_INNER_PX = 548;

  return blocks
    .map((block) => {
      if (block.type === 'text') {
        const align = block.align === 'center' ? 'center' : 'left';
        const headingHtml = block.heading
          ? `<h2 style="margin:14px 0 8px;font-size:17px;line-height:1.35;color:#161616;text-align:${align};">${escapeHtml(block.heading)}</h2>`
          : '';
        const paras = block.text
          .split(/\n+/)
          .map((p) => p.trim())
          .filter(Boolean)
          .map(
            (p) =>
              `<p style="margin:0 0 12px;font-size:14px;line-height:1.68;color:${escapeHtml(colors.textColor)};text-align:${align};">${escapeHtml(p)}</p>`
          )
          .join('');
        return `${headingHtml}${paras}`;
      }

      if (block.type === 'image') {
        const pxWidth = Math.round((MAX_INNER_PX * block.widthPct) / 100);
        const radius = block.rounded !== false ? '12px' : '0px';
        const imgTag = `<img src="${escapeHtml(block.url)}" alt="${escapeHtml(block.caption || 'Illustration')}" width="${pxWidth}" style="display:block;width:${pxWidth}px;max-width:100%;height:auto;border-radius:${radius};border:1px solid #E4E4E7;" />`;
        const wrapped = block.linkUrl
          ? `<a href="${escapeHtml(block.linkUrl)}" target="_blank" style="text-decoration:none;">${imgTag}</a>`
          : imgTag;
        const capHtml = block.caption
          ? `<div style="margin-top:6px;font-size:12px;line-height:1.45;color:${escapeHtml(colors.mutedColor)};font-style:italic;">${escapeHtml(block.caption)}</div>`
          : '';

        return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:16px 0;"><tr><td align="${block.align}">${wrapped}${capHtml}</td></tr></table>`;
      }

      if (block.type === 'button') {
        const isSecondary = block.style === 'secondary';
        const bg = isSecondary ? '#FFFFFF' : colors.accentBg;
        const fg = isSecondary ? '#161616' : colors.accentFg;
        return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:18px 0;"><tr><td align="${block.align || 'left'}"><a href="${escapeHtml(block.url)}" target="_blank" style="display:inline-block;background:${bg};color:${fg};border:2px solid ${escapeHtml(colors.borderColor)};text-decoration:none;font-weight:800;font-size:13px;padding:11px 22px;border-radius:999px;">${escapeHtml(block.label)}</a></td></tr></table>`;
      }

      return `<hr style="border:none;border-top:2px solid #E2DED6;margin:18px 0;" />`;
    })
    .join('');
}

export function blocksToPlainText(blocks: EmailContentBlock[]): string {
  const lines: string[] = [];
  for (const b of blocks) {
    if (b.type === 'text') {
      if (b.heading) lines.push(b.heading.toUpperCase());
      if (b.text) lines.push(b.text);
      lines.push('');
    } else if (b.type === 'image') {
      lines.push(`[Photo${b.caption ? ` : ${b.caption}` : ''}] ${b.linkUrl || b.url}`);
      lines.push('');
    } else if (b.type === 'button') {
      lines.push(`${b.label} : ${b.url}`);
      lines.push('');
    } else if (b.type === 'divider') {
      lines.push('---');
      lines.push('');
    }
  }
  return lines.join('\n').trim();
}
