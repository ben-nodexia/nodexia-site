// Nos projets — ajoutez un objet ici pour qu'il apparaisse dans la section « Nos projets ».
export type ProjectStatus = 'en-ligne' | 'en-developpement';

export interface Project {
  title: string;
  category: string;
  description: string;
  tags: string[];
  status: ProjectStatus;
  /** Page fiche interne (/projets/...) ou ancre. Vide = « Bientôt disponible ». */
  url?: string;
  /** Lien direct vers le site ou l'application en ligne (nouvel onglet). */
  liveUrl?: string;
  /** Visuel de la carte (sinon une icône). */
  image?: string;
  icon: 'game' | 'web' | 'app';
}

export const PROJECTS: Project[] = [
  {
    title: 'Kazilangu',
    category: 'Carrière & IA',
    description:
      'Studio de création de CV professionnels (6 modèles PDF A4) et de lettres de motivation boosté à l’IA Gemini, avec paiement Mobile Money et version PWA.',
    tags: ['Studio CV PDF', 'IA Gemini', 'Mobile Money', 'PWA'],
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
    liveUrl: 'https://club-cei-ucb.web.app',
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
    liveUrl: 'https://mboka-kivu.web.app/telecharger/',
    image: '/projets/mboka/mboka-800.webp',
    icon: 'game',
  },
  {
    title: 'Nodexia',
    category: 'Site & Messagerie',
    description:
      'Notre plateforme agence : vitrine multi-devises, gestion des commandes, boîte mail pro 20 adresses @nodexia.cv et newsletter intégrée.',
    tags: ['Multi-devises', '20 boîtes mail', 'Admin commandes', 'Newsletter'],
    status: 'en-ligne',
    url: '#accueil',
    liveUrl: 'https://nodexia.cv',
    icon: 'web',
  },
];
