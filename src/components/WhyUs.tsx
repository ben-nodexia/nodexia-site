import { Trophy, Clock, Shield, Headphones, Sparkles, RefreshCw } from 'lucide-react';
import { tone } from '../lib/tone';

const reasons = [
  { icon: <Trophy className="w-6 h-6" />, title: 'Qualité pro', description: 'Chaque projet est réalisé avec soin, avec des technologies récentes et fiables.' },
  { icon: <Clock className="w-6 h-6" />, title: 'Livraison rapide', description: 'Des délais courts et respectés. Les urgences peuvent être traitées en 24h.' },
  { icon: <Shield className="w-6 h-6" />, title: 'Sécurité', description: 'Paiements sécurisés et confidentialité totale de vos informations.' },
  { icon: <Headphones className="w-6 h-6" />, title: 'Toujours joignables', description: 'Une équipe disponible 7j/7 pour répondre à vos questions.' },
  { icon: <Sparkles className="w-6 h-6" />, title: 'Design moderne', description: 'Des interfaces claires et uniques qui vous démarquent.' },
  { icon: <RefreshCw className="w-6 h-6" />, title: 'Satisfait ou on révise', description: "Nous ajustons gratuitement jusqu'à ce que le résultat vous convienne." },
];

export default function WhyUs() {
  return (
    <section id="pourquoi" className="relative py-24 bg-paper border-y-[3px] border-ink">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-14">
          <span className="nx-chip nx-tone-1 mb-4">Pourquoi nous</span>
          <h2 className="nx-title text-3xl sm:text-4xl lg:text-5xl mb-4">Pourquoi choisir Nodexia ?</h2>
          <p className="nx-muted text-lg max-w-2xl mx-auto">Votre projet entre de bonnes mains, du début à la fin.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {reasons.map((reason, i) => (
            <div key={reason.title} className={`nx-card nx-card-hover p-7 ${tone(i + 2)}`}>
              <span className="nx-icon mb-5">{reason.icon}</span>
              <h3 className="font-display font-black uppercase tracking-wide text-lg mb-2">{reason.title}</h3>
              <p className="nx-muted leading-relaxed text-sm">{reason.description}</p>
            </div>
          ))}
        </div>

        <figure className="mt-16 nx-card nx-card-ink p-8 md:p-12 text-center max-w-4xl mx-auto">
          <div className="flex justify-center gap-1 mb-4" aria-label="5 étoiles sur 5">
            {[...Array(5)].map((_, i) => (
              <span key={i} className="text-2xl text-sun">★</span>
            ))}
          </div>
          <blockquote className="nx-accent text-xl md:text-2xl mb-6 leading-relaxed">
            « Service exceptionnel ! Mon site e-commerce a été livré en 48h et il est magnifique.
            Les ventes ont doublé dès le premier mois. »
          </blockquote>
          <figcaption className="flex items-center justify-center gap-3">
            <span className="w-12 h-12 rounded-full bg-[var(--nx-invert-fg)] text-[var(--nx-invert-bg)] flex items-center justify-center font-display font-black text-lg">M</span>
            <span className="text-left">
              <span className="block font-bold">Mohamed K.</span>
              <span className="block text-sm nx-muted-dark">Boutique en ligne</span>
            </span>
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
