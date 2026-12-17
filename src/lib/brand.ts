// Coordonnées et liens Nodexia — à modifier ici uniquement.
const viteEnv = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;

export const BRAND = {
  name: 'Nodexia',
  slogan: 'Rendre vos rêves réalité',
  domain: 'nodexia.cv',
  adminUrl: 'https://admin.nodexia.cv',
  whatsappNumber: '243970669342',
  whatsappDisplay: '+243 970 669 342',
  whatsappChannel: 'https://whatsapp.com/channel/0029Vb7nEWe8PgsDdzKKuc2A',
  // Adresse professionnelle principale affichée sur le site.
  email: 'contact@nodexia.cv',
  // Adresse d'envoi des accusés automatiques (Cloudflare Worker + Resend).
  senderEmail: 'noreply@nodexia.cv',
  // URL du Worker Cloudflare (Messagerie 20 boîtes + Commandes).
  mailApiUrl: viteEnv?.VITE_MAIL_API_URL || 'https://mail-api.nodexia.cv',
  instagram: { url: 'https://www.instagram.com/nodexia_pro', handle: '@nodexia_pro' },
  facebook: { url: 'https://www.facebook.com/nodexiabuild', handle: '@nodexiabuild' },
  github: { url: 'https://github.com/ben-nodexia', handle: 'ben-nodexia' },
  hours: '7j/7 — 8h à 23h',
};

export const whatsappLink = (text?: string) =>
  `https://wa.me/${BRAND.whatsappNumber}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
