// Nos projets — ajoutez un objet ici pour qu'il apparaisse dans la section « Nos projets ».
export type ProjectStatus = 'en-ligne' | 'en-developpement';

export interface Project {
  title: string;
  category: string;
  description: string;
  tags: string[];
  status: ProjectStatus;
  /** Adresse de la fiche interne (/projets/...) ou du site. Vide = « Bientôt disponible ». */
  url?: string;
  /** Lien direct vers le site en production (bouton secondaire sur la carte). */
  liveUrl?: string;
  /** Visuel de la carte (sinon une icône). */
  image?: string;
  icon: 'game' | 'web' | 'app';
}

export const PROJECTS: Project[] = [
  {
    title: 'Kazilangu',
    category: 'SaaS & IA · Carrière',
    description:
      "Studio de création de CV professionnels et de lettres de motivation boosté à l'IA (Gemini), avec 6 modèles PDF A4, paiement Mobile Money (pawaPay) et version application installable (PWA).",
    tags: ['Studio CV & IA', '6 modèles PDF', 'pawaPay USD/CDF', 'PWA Mobile'],
    status: 'en-ligne',
    url: '/projets/kazilangu',
    liveUrl: 'https://kazilangu.cv',
    image: '/projets/kazilangu/kazilangu-800.webp',
    icon: 'app',
  },
  {
    title: 'Kivu Store',
    category: 'Marketplace',
    description:
      "Les boutiques de Goma, Bukavu et du Rwanda en ligne, l'importation depuis Shein, Amazon ou Alibaba, et le paiement par Mobile Money.",
    tags: ['Site PWA', '3 apps Android', 'Mobile Money', '4 langues'],
    status: 'en-ligne',
    url: '/projets/kivu-store',
    liveUrl: 'https://kivu-store.web.app',
    image: '/projets/kivu-store/kivu-store-800.webp',
    icon: 'web',
  },
  {
    title: 'CEI-UCB',
    category: 'Site associatif',
    description:
      "Le site du Club d'Entrepreneuriat et d'Innovation de l'UCB : actualités, événements, billetterie Mobile Money avec billets QR et un espace admin complet.",
    tags: ['Billetterie', 'Mobile Money', 'Espace admin', 'FR / EN'],
    status: 'en-ligne',
    url: '/projets/cei-ucb',
    image: '/projets/cei-ucb/cei-ucb-800.webp',
    icon: 'web',
  },
  {
    title: 'MBOKA — Les Ombres du Kivu',
    category: 'Jeu vidéo',
    description:
      "Notre jeu 2D : crée ton personnage, traverse la RDC en 140 niveaux (de Goma au Cœur de l'Ombre) et joue avec tes amis en ligne par un simple lien.",
    tags: ['Jeu 2D', '140 niveaux', 'Multijoueur', 'Web · Android · Windows'],
    status: 'en-ligne',
    url: '/projets/mboka',
    image: '/projets/mboka/mboka-800.webp',
    icon: 'game',
  },
  {
    title: 'Nodexia',
    category: 'Site web & Messagerie',
    description:
      "Notre plateforme vitrine, suivi des commandes, gestion de 20 boîtes mail @nodexia.cv et studio newsletter sur mesure.",
    tags: ['Site & Admin', '20 boîtes mail', 'Newsletter', 'Multi-devises'],
    status: 'en-ligne',
    url: '#accueil',
    liveUrl: 'https://nodexia.cv',
    icon: 'web',
  },
];
