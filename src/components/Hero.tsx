import { ArrowRight, Users, Star, Zap, Headphones } from 'lucide-react';
import { tone } from '../lib/tone';
import { BRAND, whatsappLink } from '../lib/brand';
import Logo from './Logo';

const stats = [
  { icon: <Users className="w-5 h-5" />, value: '500+', label: 'Clients' },
  { icon: <Star className="w-5 h-5" />, value: '4.9/5', label: 'Avis' },
  { icon: <Zap className="w-5 h-5" />, value: '24h', label: 'Urgences' },
  { icon: <Headphones className="w-5 h-5" />, value: '7j/7', label: 'Support' },
];

export default function Hero() {
  return (
    <section id="accueil" className="relative min-h-screen flex items-center overflow-hidden pt-28 pb-16 bg-mist">
      <div className="absolute inset-0 nx-dots" aria-hidden="true" />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-[1.1fr_0.9fr] gap-12 items-center">
        <div className="text-center lg:text-left">
          <span className="nx-chip nx-tone-3 mb-6">Web · Applications · Services</span>

          <h1 className="nx-title text-4xl sm:text-5xl lg:text-6xl mb-4">
            On construit
            <br />
            vos systèmes
            <br />
            <span className="inline-block nx-tone-1 nx-fill px-3 mt-2 rounded-xl">en ligne</span>
          </h1>

          <p className="nx-accent text-2xl sm:text-3xl mb-6 -rotate-1">{BRAND.slogan}.</p>

          <p className="text-lg nx-muted max-w-xl mx-auto lg:mx-0 mb-10 leading-relaxed">
            Sites web, boutiques en ligne, applications mobiles et systèmes sur mesure.
            Dites-nous ce dont vous avez besoin : <strong className="text-ink">on le crée, on l'améliore, on vous accompagne.</strong>
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4 mb-12">
            <a href={whatsappLink(`Bonjour ${BRAND.name} ! 👋 J'ai un projet à vous présenter.`)} target="_blank" rel="noopener noreferrer" className="nx-btn nx-btn-primary text-base">
              Commander mon projet
              <ArrowRight className="w-5 h-5" />
            </a>
            <a href="#services" className="nx-btn nx-btn-ghost text-base">
              Voir nos services
            </a>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-2xl mx-auto lg:mx-0">
            {stats.map((stat, i) => (
              <div key={stat.label} className={`nx-card px-3 py-3 text-center ${tone(i + 1)}`}>
                <div className="flex items-center justify-center gap-1.5">
                  <span className="nx-text-tone">{stat.icon}</span>
                  <span className="font-display font-black text-xl">{stat.value}</span>
                </div>
                <p className="text-xs font-bold nx-muted mt-0.5">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-center">
          <Logo alt={`${BRAND.name} — ${BRAND.slogan}`} className="w-full max-w-[460px] nx-float" width={460} height={392} />
        </div>
      </div>
    </section>
  );
}
