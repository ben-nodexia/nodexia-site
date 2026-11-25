import { Check, Globe, Star, ShoppingCart, Smartphone, Cpu, Wrench } from 'lucide-react';
import { tone } from '../lib/tone';
import type { ReactNode } from 'react';
import { useCurrency, basePricesUSD } from '../context/CurrencyContext';
import CurrencySelector from './CurrencySelector';
import { BRAND, whatsappLink } from '../lib/brand';

interface Plan {
  name: string;
  priceUSD: number | null; // null = sur devis
  description: string;
  features: string[];
  icon: ReactNode;
  popular?: boolean;
}

const categories: { category: string; plans: Plan[] }[] = [
  {
    category: 'Sites web',
    plans: [
      {
        name: 'Vitrine Basic',
        priceUSD: basePricesUSD.vitrineBasic,
        description: 'Site simple et efficace',
        features: ['1 à 5 pages', 'Adapté au mobile', 'Formulaire de contact', 'Hébergement 1 an', 'Nom de domaine'],
        icon: <Globe className="w-5 h-5" />,
      },
      {
        name: 'Vitrine Pro',
        priceUSD: basePricesUSD.vitrinePro,
        description: 'Site professionnel complet',
        features: ["Jusqu'à 10 pages", 'Design premium', 'Référencement avancé', 'Blog intégré', 'Hébergement 1 an', 'Support prioritaire'],
        icon: <Star className="w-5 h-5" />,
        popular: true,
      },
      {
        name: 'E-commerce',
        priceUSD: basePricesUSD.ecommerce,
        description: 'Boutique en ligne complète',
        features: ['Produits illimités', 'Mobile Money & carte', 'Gestion des commandes', 'Tableau de bord', 'Hébergement 1 an', 'Formation incluse'],
        icon: <ShoppingCart className="w-5 h-5" />,
      },
    ],
  },
  {
    category: 'Applications & systèmes',
    plans: [
      {
        name: 'Application mobile',
        priceUSD: basePricesUSD.application,
        description: 'App iOS & Android',
        features: ['iOS & Android', 'Design moderne', 'Notifications', 'Serveur inclus', 'Publication sur les stores', 'Support 3 mois'],
        icon: <Smartphone className="w-5 h-5" />,
        popular: true,
      },
      {
        name: 'Système sur mesure',
        priceUSD: null,
        description: 'Application web, automatisation, API',
        features: ['Analyse de votre besoin', 'Espace clients / admin', 'Base de données', 'Intégrations & API', 'Formation incluse', 'Support 3 mois'],
        icon: <Cpu className="w-5 h-5" />,
      },
      {
        name: 'Amélioration & maintenance',
        priceUSD: null,
        description: 'Pour un site ou une app existante',
        features: ['Audit gratuit', 'Refonte du design', 'Corrections', 'Vitesse & sécurité', 'Nouvelles fonctions', 'Suivi mensuel possible'],
        icon: <Wrench className="w-5 h-5" />,
      },
    ],
  },
];

export default function Pricing() {
  const { formatPrice, currency } = useCurrency();

  return (
    <section id="tarifs" className="relative py-24 bg-paper border-y-[3px] border-ink">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-14">
          <span className="nx-chip nx-tone-2 mb-4">Nos tarifs</span>
          <h2 className="nx-title text-3xl sm:text-4xl lg:text-5xl mb-4">Des prix clairs</h2>
          <p className="nx-muted text-lg max-w-2xl mx-auto mb-6">
            Qualité professionnelle à prix accessible. Chaque projet commence par un devis gratuit.
          </p>
          <div className="flex items-center justify-center gap-3">
            <span className="text-sm font-bold">Prix affichés en :</span>
            <CurrencySelector />
          </div>
        </div>

        {categories.map((category) => (
          <div key={category.category} className="mb-16 last:mb-0">
            <h3 className="nx-title text-xl sm:text-2xl text-center mb-10">{category.category}</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
              {category.plans.map((plan, planIndex) => {
                const price = plan.priceUSD === null ? null : formatPrice(plan.priceUSD);
                const message = `Bonjour ${BRAND.name} ! 👋\n\nJe suis intéressé(e) par : ${plan.name}\n${
                  price ? `Prix affiché : ${price.amount} ${price.symbol}` : 'Je souhaite un devis.'
                }\n\nMerci de me donner plus d'informations.`;

                return (
                  <div key={plan.name} className={`relative nx-card nx-card-hover p-7 flex flex-col ${plan.popular ? 'nx-card-ink' : ''}`}>
                    {plan.popular && (
                      <span className="absolute -top-4 left-1/2 -translate-x-1/2 px-4 py-1 nx-tone-2 nx-fill border-[3px] border-ink rounded-full font-display font-black text-xs uppercase tracking-widest whitespace-nowrap">
                        Populaire
                      </span>
                    )}
                    <span className={`nx-icon mb-4 ${tone(planIndex + categories.indexOf(category) * 3)}`}>{plan.icon}</span>
                    <h4 className="font-display font-black uppercase tracking-wide text-xl mb-1">{plan.name}</h4>
                    <p className={`text-sm mb-5 ${plan.popular ? 'nx-muted-dark' : 'nx-muted'}`}>{plan.description}</p>

                    <div className="mb-6">
                      {price ? (
                        <>
                          <div className="flex items-baseline gap-1.5 flex-wrap">
                            <span className="text-xs font-bold uppercase tracking-wider">À partir de</span>
                          </div>
                          <div className="flex items-baseline gap-1.5 flex-wrap">
                            <span className="font-display font-black text-4xl">{price.amount}</span>
                            <span className="font-bold">{price.symbol}</span>
                            <span className="text-lg ml-1">{currency.flag}</span>
                          </div>
                          <p className={`text-xs mt-1 ${plan.popular ? 'nx-muted-dark' : 'nx-muted'}`}>Paiement unique</p>
                        </>
                      ) : (
                        <>
                          <span className="font-display font-black text-4xl uppercase">Sur devis</span>
                          <p className={`text-xs mt-1 ${plan.popular ? 'nx-muted-dark' : 'nx-muted'}`}>Gratuit et sans engagement</p>
                        </>
                      )}
                    </div>

                    <ul className="space-y-2.5 mb-8">
                      {plan.features.map((feature) => (
                        <li key={feature} className="flex items-center gap-3 text-sm font-semibold">
                          <Check className="w-4 h-4 shrink-0 text-mint" strokeWidth={3} />
                          {feature}
                        </li>
                      ))}
                    </ul>

                    <a
                      href={whatsappLink(message)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`nx-btn mt-auto w-full ${plan.popular ? 'nx-btn-invert' : 'nx-btn-primary'}`}
                    >
                      {price ? 'Commander' : 'Demander un devis'}
                    </a>
                  </div>
                );
              })}
            </div>
          </div>
        ))}

        <p className="mt-14 text-center nx-accent text-xl">Prix négociables selon votre projet — le devis est toujours gratuit.</p>
      </div>
    </section>
  );
}
