import { useEffect } from 'react';
import { ArrowLeft, ArrowUpRight, Check, GraduationCap, Users, Ticket } from 'lucide-react';
import Logo from '../components/Logo';
import ThemeToggle from '../components/ThemeToggle';
import Footer from '../components/Footer';
import FloatingWhatsApp from '../components/FloatingWhatsApp';

// Fiche projet aux couleurs du CEI-UCB (identité monochrome noir / blanc).
const KIVU = {
  dark: '#111111',
  green: '#2a2a2a',
  mint: '#e8e8e3',
  text: '#f5f5f2',
};

const URL = 'https://club-cei-ucb.web.app';

const targets = [
  { icon: GraduationCap, text: "Les étudiants de l'UCB qui veulent transformer leurs idées en projets concrets." },
  { icon: Users, text: 'Le bureau du club : gestion des membres, finances, votes et communication en un seul endroit.' },
  { icon: Ticket, text: 'Le public des événements : billet en ligne, paiement Mobile Money et contrôle à l\'entrée par QR code.' },
];

const features = [
  'Site vitrine bilingue (français / anglais), thème clair et sombre, animations sobres',
  'Billetterie : paiement Mobile Money, billet PDF avec QR code envoyé par e-mail, ajout à l\'agenda',
  'Espace admin : actualités, événements, projets, finances avec rapports PDF / Excel, votes',
  'Scan des billets à l\'entrée (caméra, photo ou code) avec anti-double passage',
  'E-mails automatiques depuis l\'adresse du club : candidatures, billets, newsletter, relances',
  'Import de photos, aperçus de liens avec image pour WhatsApp et réseaux sociaux',
];

const tech = ['HTML / JavaScript', 'Firebase', 'Cloudflare Workers', 'Google Apps Script', 'pawaPay'];

export default function CeiUcb() {
  useEffect(() => {
    document.title = 'CEI-UCB — site du club d\'entrepreneuriat de l\'UCB · Nodexia';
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
              src="/projets/cei-ucb/cei-ucb-1600.webp"
              srcSet="/projets/cei-ucb/cei-ucb-800.webp 800w, /projets/cei-ucb/cei-ucb-1600.webp 1600w, /projets/cei-ucb/cei-ucb-2400.webp 2400w"
              sizes="(min-width: 1152px) 1104px, 100vw"
              width={2400}
              height={1500}
              alt="Le site du CEI-UCB sur ordinateur et sur téléphone"
              className="w-full h-auto block"
              fetchPriority="high"
            />
          </figure>

          {/* Fiche */}
          <div className="mt-10 rounded-[28px] border-[3px] p-6 sm:p-10 lg:p-12" style={{ background: KIVU.dark, color: KIVU.text, borderColor: KIVU.mint }}>
            <p className="font-display font-black uppercase tracking-[3px] text-xs sm:text-sm mb-3" style={{ color: KIVU.mint }}>
              Réalisation · Site associatif · Bukavu
            </p>
            <h1 className="nx-title text-3xl sm:text-4xl lg:text-5xl !tracking-[2px] mb-5">
              CEI-UCB <span style={{ color: KIVU.mint }}>—</span> le club d'entrepreneuriat de l'UCB
            </h1>
            <p className="nx-accent text-3xl sm:text-4xl mb-8" style={{ color: KIVU.mint }}>
              « L'entrepreneuriat étudiant prend forme à l'UCB »
            </p>

            <div className="grid lg:grid-cols-[1.2fr_1fr] gap-10">
              <div>
                <h2 className="font-display font-black uppercase tracking-widest text-sm mb-3" style={{ color: KIVU.mint }}>En quelques mots</h2>
                <p className="text-lg leading-relaxed mb-8">
                  Le Club d'Entrepreneuriat et d'Innovation de l'Université Catholique de Bukavu a désormais son site complet :
                  présentation du club, actualités, projets et événements, billetterie en ligne, et un espace admin
                  qui permet au bureau de tout gérer depuis un téléphone.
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
                Voir le site <ArrowUpRight className="w-5 h-5" />
              </a>
              <span className="text-sm opacity-80">club-cei-ucb.web.app</span>
            </div>
          </div>
        </article>
      </main>

      <Footer />
      <FloatingWhatsApp />
    </div>
  );
}
