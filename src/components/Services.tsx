import { Globe, ShoppingCart, Building2, GraduationCap, Smartphone, Cpu, Wrench, Workflow, ArrowRight } from 'lucide-react';
import { tone } from '../lib/tone';
import { BRAND, whatsappLink } from '../lib/brand';

const services = [
  {
    icon: <Globe className="w-6 h-6" />,
    title: 'Sites vitrine',
    description: 'Un site moderne pour présenter votre activité et attirer de nouveaux clients.',
    features: ['Design sur mesure', 'Adapté au mobile', 'Référencement Google', 'Hébergement inclus'],
  },
  {
    icon: <ShoppingCart className="w-6 h-6" />,
    title: 'Boutiques en ligne',
    description: 'Vendez en ligne avec paiement sécurisé, gestion des stocks et des commandes.',
    features: ['Mobile Money & carte', 'Gestion des commandes', 'Tableau de bord', 'Multi-devises'],
  },
  {
    icon: <Building2 className="w-6 h-6" />,
    title: "Sites d'entreprise",
    description: 'Des sites complets pour les entreprises, associations et organisations.',
    features: ['Multi-pages', 'Blog intégré', 'Formulaires', 'Statistiques'],
  },
  {
    icon: <GraduationCap className="w-6 h-6" />,
    title: 'Écoles & formations',
    description: 'Plateformes éducatives pour établissements scolaires et centres de formation.',
    features: ['Portail élèves', 'Inscriptions en ligne', 'Emplois du temps', 'E-learning'],
  },
  {
    icon: <Smartphone className="w-6 h-6" />,
    title: 'Applications mobiles',
    description: 'Des applications iOS et Android sur mesure pour digitaliser votre activité.',
    features: ['iOS & Android', 'Notifications', 'Publication sur les stores', 'Mises à jour'],
  },
  {
    icon: <Cpu className="w-6 h-6" />,
    title: 'Applications web',
    description: 'Logiciels en ligne, espaces clients, plateformes de réservation ou de gestion.',
    features: ['Comptes utilisateurs', 'Base de données', 'Paiements', 'Administration'],
  },
  {
    icon: <Workflow className="w-6 h-6" />,
    title: 'Systèmes sur mesure',
    description: 'Automatisations, connexions entre outils, API et systèmes informatiques en ligne.',
    features: ['Automatisation', 'Intégrations & API', 'Relances e-mail', 'Tableaux de bord'],
  },
  {
    icon: <Wrench className="w-6 h-6" />,
    title: 'Amélioration & maintenance',
    description: 'Vous avez déjà un site ou une app ? On le modernise, on le corrige, on le fait évoluer.',
    features: ['Refonte', 'Corrections', 'Performance', 'Suivi mensuel'],
  },
];

export default function Services() {
  return (
    <section id="services" className="relative py-24 bg-paper border-y-[3px] border-ink">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-14">
          <span className="nx-chip nx-tone-4 mb-4">Nos services</span>
          <h2 className="nx-title text-3xl sm:text-4xl lg:text-5xl mb-4">Tout ce qu'il vous faut en ligne</h2>
          <p className="nx-muted text-lg max-w-2xl mx-auto">
            Du premier site au système complet : nous vous aidons à créer et à améliorer vos outils numériques.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {services.map((service, i) => (
            <a
              key={service.title}
              href={whatsappLink(`Bonjour ${BRAND.name} ! 👋\n\nJe suis intéressé(e) par : ${service.title}.`)}
              target="_blank"
              rel="noopener noreferrer"
              className={`group nx-card nx-card-hover p-6 flex flex-col ${tone(i)}`}
            >
              <span className="nx-icon mb-5">{service.icon}</span>
              <h3 className="font-display font-black uppercase tracking-wide text-lg mb-2">{service.title}</h3>
              <p className="text-sm nx-muted mb-4 leading-relaxed">{service.description}</p>
              <ul className="space-y-1.5 mb-5">
                {service.features.map((feature) => (
                  <li key={feature} className="flex items-center gap-2 text-sm font-semibold">
                    <span className="w-2 h-2 rounded-full nx-fill shrink-0" />
                    {feature}
                  </li>
                ))}
              </ul>
              <span className="mt-auto inline-flex items-center gap-1 text-sm font-black font-display uppercase tracking-wider nx-text-tone">
                Demander
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </span>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
