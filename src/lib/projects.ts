// Nos projets — ajoutez un objet ici pour qu'il apparaisse dans la section « Nos projets ».
export type ProjectStatus = 'en-ligne' | 'en-developpement';

export interface Project {
  title: string;
  category: string;
  description: string;
  tags: string[];
  status: ProjectStatus;
  /** Adresse du projet (page interne /projets/... ou lien externe). Vide = « Bientôt disponible ». */
  url?: string;
  /** Visuel de la carte (sinon une icône). */
  image?: string;
  icon: 'game' | 'web' | 'app';
}

export const PROJECTS: Project[] = [
  {
    title: 'Kivu Store',
    category: 'Marketplace',
    description: "Les boutiques de Goma, Bukavu et du Rwanda en ligne, l'importation depuis Shein, Amazon ou Alibaba, et le paiement par Mobile Money.",
    tags: ['Site PWA', '3 apps Android', 'Mobile Money', '4 langues'],
    status: 'en-ligne',
    url: '/projets/kivu-store',
    image: '/projets/kivu-store/kivu-store-800.webp',
    icon: 'web',
  },
  {
    title: 'CEI-UCB',
    category: 'Site associatif',
    description: "Le site du Club d'Entrepreneuriat et d'Innovation de l'UCB : actualités, événements, billetterie Mobile Money avec billets QR et un espace admin complet.",
    tags: ['Billetterie', 'Mobile Money', 'Espace admin', 'FR / EN'],
    status: 'en-ligne',
    url: '/projets/cei-ucb',
    image: '/projets/cei-ucb/cei-ucb-800.webp',
    icon: 'web',
  },
  {
    title: 'MBOKA — Les Ombres du Kivu',
    category: 'Jeu vidéo',
    description: "Notre jeu 2D : crée ton personnage, traverse la RDC en 140 niveaux (de Goma au Cœur de l'Ombre) et joue avec tes amis en ligne par un simple lien.",
    tags: ['Jeu 2D', '140 niveaux', 'Multijoueur', 'Web · Android · Windows'],
    status: 'en-ligne',
    url: 'https://mboka-kivu.web.app/telecharger/',
    image: 'https://mboka-kivu.web.app/partage.png',
    icon: 'game',
  },
  {
    title: 'Nodexia',
    category: 'Site web',
    description: "Le site que vous visitez : présentation des services, tarifs en devise locale, commande sur WhatsApp et inscription à la newsletter.",
    tags: ['Landing page', 'Multi-devises', 'Mode sombre', 'Newsletter'],
    status: 'en-ligne',
    url: '#accueil',
    icon: 'web',
  },
];
