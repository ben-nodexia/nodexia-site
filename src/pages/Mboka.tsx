import { useEffect } from 'react';
import { ArrowLeft, ArrowUpRight, Check, Gamepad2, Users, Smartphone } from 'lucide-react';
import Logo from '../components/Logo';
import ThemeToggle from '../components/ThemeToggle';
import Footer from '../components/Footer';
import FloatingWhatsApp from '../components/FloatingWhatsApp';

// Fiche projet aux couleurs de MBOKA (violet nuit #2b1d4d, or).
const KIVU = {
  dark: '#2b1d4d',
  green: '#3d2a6b',
  mint: '#ffc857',
  text: '#f3eefc',
};

const URL = 'https://mboka-kivu.web.app/telecharger/';

const targets = [
  { icon: Gamepad2, text: 'Les joueurs qui veulent une aventure ancrée dans la RDC, de Goma au Cœur de l\'Ombre.' },
  { icon: Users, text: 'Les amis qui jouent ensemble : une partie en ligne se partage par un simple lien.' },
  { icon: Smartphone, text: 'Tout le monde, sur l\'appareil qu\'il a : navigateur, téléphone Android ou ordinateur Windows.' },
];

const features = [
  '140 niveaux à travers la RDC, avec création de personnage',
  'Multijoueur en ligne : on rejoint une partie par un lien, sans compte',
  'Disponible sur le web, en application Android et en version Windows',
  'Plein écran et mode paysage sur téléphone, sons et musique d\'ambiance',
  'Serveur de jeu temps réel avec protections anti-triche',
];

const tech = ['PixiJS', 'TypeScript', 'Vite', 'Capacitor (Android)', 'Electron (Windows)', 'Cloudflare Workers', 'Durable Objects', 'Firebase'];

export default function Mboka() {
  useEffect(() => {
    document.title = 'MBOKA — Les Ombres du Kivu · jeu vidéo · Nodexia';
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="min-h-screen bg-mist text-ink overflow-x-hidden">
      <header className="sticky top-0 z-40 bg-paper border-b-[3px] border-ink">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2 flex items-center justify-between gap-4">
          <a href="/" aria-label="Nodexia — accueil">
            <Logo className="h-14 w-auto" width={66} height={56} />
          </a>
          <div className="flex items-center gap-2 sm:gap-3">
            <a href="/#projets" className="nx-btn nx-btn-ghost !py-2 !px-4 !text-xs">
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Tous les projets</span>
              <span className="sm:hidden">Projets</span>
            </a>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main
        className="py-10 sm:py-14"
        style={{ background: `linear-gradient(180deg, ${KIVU.dark} 0%, ${KIVU.dark} 55%, var(--nx-mist) 55%)` }}
      >
        <article className="max-w-6xl mx-auto px-4 sm:px-6">
          {/* Visuel principal */}
          <figure className="rounded-[28px] overflow-hidden border-[3px] shadow-[8px_8px_0_rgba(0,0,0,0.35)]" style={{ borderColor: KIVU.mint }}>
            <img
              src="/projets/mboka/mboka-1200.webp"
              srcSet="/projets/mboka/mboka-800.webp 800w, /projets/mboka/mboka-1200.webp 1200w"
              sizes="(min-width: 1152px) 1104px, 100vw"
              width={1200}
              height={630}
              alt="MBOKA — Les Ombres du Kivu, visuel du jeu"
              className="w-full h-auto block"
              fetchPriority="high"
            />
          </figure>

          {/* Fiche */}
          <div className="mt-10 rounded-[28px] border-[3px] p-6 sm:p-10 lg:p-12" style={{ background: KIVU.dark, color: KIVU.text, borderColor: KIVU.mint }}>
            <p className="font-display font-black uppercase tracking-[3px] text-xs sm:text-sm mb-3" style={{ color: KIVU.mint }}>
              Réalisation · Jeu vidéo · RDC
            </p>
            <h1 className="nx-title text-3xl sm:text-4xl lg:text-5xl !tracking-[2px] mb-5">
              MBOKA <span style={{ color: KIVU.mint }}>—</span> Les Ombres du Kivu
            </h1>
            <p className="nx-accent text-3xl sm:text-4xl mb-8" style={{ color: KIVU.mint }}>
              « Traverse la RDC, affronte l'Ombre »
            </p>

            <div className="grid lg:grid-cols-[1.2fr_1fr] gap-10">
              <div>
                <h2 className="font-display font-black uppercase tracking-widest text-sm mb-3" style={{ color: KIVU.mint }}>En quelques mots</h2>
                <p className="text-lg leading-relaxed mb-8">
                  MBOKA est notre jeu 2D : on crée son personnage et on traverse la République démocratique du Congo
                  en 140 niveaux, seul ou avec ses amis en ligne. Il se joue directement dans le navigateur,
                  ou s'installe sur Android et Windows.
                </p>

                <h2 className="font-display font-black uppercase tracking-widest text-sm mb-4" style={{ color: KIVU.mint }}>Pour qui ?</h2>
                <ul className="space-y-3">
                  {targets.map(({ icon: Icon, text }) => (
                    <li key={text} className="flex gap-3 items-start">
                      <span className="shrink-0 w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: KIVU.green }}>
                        <Icon className="w-5 h-5" aria-hidden="true" />
                      </span>
                      <span className="pt-2 leading-snug">{text}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h2 className="font-display font-black uppercase tracking-widest text-sm mb-4" style={{ color: KIVU.mint }}>Ce qu'on a construit</h2>
                <ul className="space-y-2.5 mb-8">
                  {features.map((f) => (
                    <li key={f} className="flex gap-3 items-start">
                      <Check className="w-5 h-5 shrink-0 mt-0.5" strokeWidth={3} style={{ color: KIVU.mint }} aria-hidden="true" />
                      <span className="leading-snug">{f}</span>
                    </li>
                  ))}
                </ul>

                <h2 className="font-display font-black uppercase tracking-widest text-sm mb-3" style={{ color: KIVU.mint }}>Technologies</h2>
                <ul className="flex flex-wrap gap-2">
                  {tech.map((t) => (
                    <li key={t} className="px-3 py-1 rounded-full text-sm font-bold border-2" style={{ borderColor: KIVU.mint, background: KIVU.green }}>
                      {t}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="mt-10 pt-8 border-t-2 flex flex-col sm:flex-row gap-4 items-center justify-between" style={{ borderColor: `${KIVU.mint}55` }}>
              <a
                href={URL}
                target="_blank"
                rel="noopener noreferrer"
                className="nx-btn text-base w-full sm:w-auto"
                style={{ background: KIVU.green, color: '#fff', borderColor: KIVU.mint }}
              >
                Jouer / télécharger <ArrowUpRight className="w-5 h-5" />
              </a>
              <span className="text-sm opacity-80">mboka-kivu.web.app</span>
            </div>
          </div>
        </article>
      </main>

      <Footer />
      <FloatingWhatsApp />
    </div>
  );
}
