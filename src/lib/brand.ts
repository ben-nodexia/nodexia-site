// Coordonnées et liens Nodexia — à modifier ici uniquement.
export const BRAND = {
  name: 'Nodexia',
  slogan: 'Rendre vos rêves réalité',
  whatsappNumber: '243970669342',
  whatsappDisplay: '+243 970 669 342',
  whatsappChannel: 'https://whatsapp.com/channel/0029Vb7nEWe8PgsDdzKKuc2A',
  // Adresse affichée sur le site (contact principal).
  email: 'benedictmirindi@proton.me',
  // Adresse d'envoi des e-mails automatiques (SMTP alwaysdata) — jamais affichée.
  senderEmail: 'benedictmn@alwaysdata.net',
  // ⚠ Chaîne WhatsApp : ancienne chaîne BEN BUSINESS, à remplacer.
  instagram: { url: 'https://www.instagram.com/nodexia_pro', handle: '@nodexia_pro' },
  facebook: { url: 'https://www.facebook.com/nodexiabuild', handle: '@nodexiabuild' },
  github: { url: 'https://github.com/ben-nodexia', handle: 'ben-nodexia' },
  hours: '7j/7 — 8h à 23h',
};

export const whatsappLink = (text?: string) =>
  `https://wa.me/${BRAND.whatsappNumber}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
