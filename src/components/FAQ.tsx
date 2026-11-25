import { useState } from 'react';
import { tone } from '../lib/tone';
import { ChevronDown } from 'lucide-react';

const faqs = [
  {
    question: 'Quels types de sites web proposez-vous ?',
    answer: 'Nous créons tous types de sites : sites vitrine pour entreprises, boutiques e-commerce, sites pour écoles et organisations, blogs, portfolios, et bien plus. Chaque site est entièrement personnalisé selon vos besoins.',
  },
  {
    question: 'Combien de temps faut-il pour créer un site web ?',
    answer: 'Un site vitrine simple peut être livré en 2-5 jours. Un site e-commerce prend généralement 5-10 jours. Les projets plus complexes (applications) peuvent prendre 2-4 semaines. Nous proposons aussi des services d\'urgence en 24h.',
  },
  {
    question: 'Comment fonctionne le paiement ?',
    answer: 'Nous acceptons les paiements par Mobile Money (Orange Money, MTN, Wave), virement bancaire et PayPal. Un acompte de 50% est demandé pour commencer le projet, le reste à la livraison.',
  },
  {
    question: "J'ai déjà un site ou une application. Pouvez-vous l'améliorer ?",
    answer: "Oui. Nous faisons un audit gratuit de votre site ou de votre application, puis nous vous proposons des améliorations : design, vitesse, sécurité, nouvelles fonctionnalités ou refonte complète.",
  },
  {
    question: 'Pouvez-vous créer un système sur mesure pour mon activité ?',
    answer: "Oui : espace clients, logiciel de gestion, plateforme de réservation, automatisations, relances par e-mail, connexion entre vos outils… Décrivez-nous votre besoin et nous vous proposons une solution adaptée avec un devis gratuit.",
  },
  {
    question: 'Proposez-vous un service après-vente ?',
    answer: 'Absolument ! Nous offrons un support technique gratuit pendant 3 mois après la livraison. Cela inclut les corrections de bugs, les petites modifications et l\'assistance technique. Au-delà, nous proposons des forfaits de maintenance.',
  },
  {
    question: 'Comment vous contacter ?',
    answer: 'Le moyen le plus rapide est via WhatsApp. Vous pouvez aussi nous envoyer un email. Nous répondons généralement en moins de 30 minutes pendant les heures de travail et en moins de 2h en dehors.',
  },
  {
    question: 'Puis-je voir des exemples de vos réalisations ?',
    answer: 'Bien sûr ! Contactez-nous directement sur WhatsApp et nous vous enverrons notre portfolio complet avec des liens vers nos réalisations récentes.',
  },
];

function FAQItem({ faq, index }: { faq: typeof faqs[0]; index: number }) {
  const [isOpen, setIsOpen] = useState(false);
  const id = `faq-${index}`;

  return (
    <div className={`nx-card overflow-hidden ${isOpen ? '' : 'nx-card-hover'}`}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between gap-4 p-5 text-left"
        aria-expanded={isOpen}
        aria-controls={id}
      >
        <span className="flex items-center gap-4">
          <span className={`shrink-0 w-9 h-9 rounded-full nx-fill ${tone(index)} flex items-center justify-center font-display font-black text-sm`}>
            {(index + 1).toString().padStart(2, '0')}
          </span>
          <span className="font-bold text-base">{faq.question}</span>
        </span>
        <ChevronDown className={`w-5 h-5 shrink-0 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} strokeWidth={3} />
      </button>
      <div id={id} className={`grid transition-all duration-300 ${isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
        <div className="overflow-hidden">
          <p className="px-5 pb-5 sm:pl-[4.25rem] nx-muted leading-relaxed">{faq.answer}</p>
        </div>
      </div>
    </div>
  );
}

export default function FAQ() {
  return (
    <section id="faq" className="relative py-24 bg-mist">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <span className="nx-chip nx-tone-4 mb-4">FAQ</span>
          <h2 className="nx-title text-3xl sm:text-4xl lg:text-5xl mb-4">Questions fréquentes</h2>
          <p className="nx-muted text-lg">Les réponses aux questions qu'on nous pose le plus souvent.</p>
        </div>
        <div className="space-y-4">
          {faqs.map((faq, index) => (
            <FAQItem key={faq.question} faq={faq} index={index} />
          ))}
        </div>
      </div>
    </section>
  );
}
