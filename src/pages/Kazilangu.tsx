import { useEffect } from 'react';
import { ArrowLeft, ArrowUpRight, Check, FileText, Sparkles, Smartphone } from 'lucide-react';
import Logo from '../components/Logo';
import ThemeToggle from '../components/ThemeToggle';
import Footer from '../components/Footer';
import FloatingWhatsApp from '../components/FloatingWhatsApp';

// Fiche projet aux couleurs éditoriales de Kazilangu (obsidienne #0A0C0B, cuivre #B86E1D, or cuivré #F1B973).
const KZ = {
  dark: '#0A0C0B',
  copper: '#B86E1D',
  gold: '#F1B973',
  text: '#FAF8F4',
};

const SITE_URL = 'https://kazilangu.cv';
const STUDIO_URL = 'https://app.kazilangu.cv/studio';
const LETTER_URL = 'https://app.kazilangu.cv/lettre';

const targets = [
  {
    icon: FileText,
    text: "Les candidats, étudiants et professionnels en RDC et dans les Grands Lacs qui veulent un CV clair et prêt à l'emploi en PDF A4.",
  },
  {
    icon: Sparkles,
    text: "Ceux qui souhaitent un accompagnement IA pour reformuler leurs expériences et rédiger une lettre de motivation sur mesure.",
  },
  {
    icon: Smartphone,
    text: "Les utilisateurs sur téléphone : interface 100 % mobile, application web installable (PWA) et paiement par Mobile Money.",
  },
];

const features = [
  '6 modèles de CV professionnels (ATS & Design) avec aperçu en direct et export PDF A4 haute netteté',
  'Studio CV guidé en 3 étapes avec recadrage photo, ordre des rubriques glisser-déposer et sauvegarde cloud',
  'Générateur de lettres de motivation boosté à l’IA Gemini (quota quotidien gratuit + bibliothèque de lettres)',
  'Connexion rapide Google, Facebook ou e-mail avec synchronisation multi-sous-domaines',
  'Paiement Mobile Money (M-Pesa, Airtel Money, Orange Money) en USD & CDF via pawaPay v2 + codes promo',
  'Application web installable gratuitement (PWA) + espace administration complet (messages, promos, newsletter)',
];

const tech = [
  'React',
  'TypeScript',
  'Tailwind',
  'Firebase Hosting & Auth',
  'Cloudflare Workers & R2',
  'Gemini IA',
  'pawaPay',
  'Resend',
  'PWA',
];

export default function Kazilangu() {
  useEffect(() => {
    document.title = 'Kazilangu — Studio CV & Lettres de motivation IA · Nodexia';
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
        style={{ background: `linear-gradient(180deg, ${KZ.dark} 0%, ${KZ.dark} 55%, var(--nx-mist) 55%)` }}
      >
        <article className="max-w-6xl mx-auto px-4 sm:px-6">
          {/* Affiche haute définition Kazilangu */}
          <figure
            className="rounded-[28px] overflow-hidden border-[3px] shadow-[8px_8px_0_rgba(0,0,0,0.45)]"
            style={{ borderColor: KZ.gold }}
          >
            <img
              src="/projets/kazilangu/kazilangu-1600.webp"
              srcSet="/projets/kazilangu/kazilangu-800.webp 800w, /projets/kazilangu/kazilangu-1600.webp 1600w, /projets/kazilangu/kazilangu-2400.webp 2400w"
              sizes="(min-width: 1152px) 1104px, 100vw"
              width={2400}
              height={1500}
              alt="Kazilangu : Studio CV PDF A4, lettres de motivation IA Gemini, Mobile Money et application PWA"
              className="w-full h-auto block"
              fetchPriority="high"
            />
          </figure>

          {/* Fiche détaillée */}
          <div
            className="mt-10 rounded-[28px] border-[3px] p-6 sm:p-10 lg:p-12"
            style={{ background: KZ.dark, color: KZ.text, borderColor: KZ.gold }}
          >
            <p
              className="font-display font-black uppercase tracking-[3px] text-xs sm:text-sm mb-3"
              style={{ color: KZ.gold }}
            >
              Réalisation · Carrière &amp; IA · RDC &amp; Grands Lacs
            </p>
            <h1 className="nx-title text-3xl sm:text-4xl lg:text-5xl !tracking-[2px] mb-5">
              Kazilangu <span style={{ color: KZ.gold }}>—</span> Studio CV &amp; Lettres de motivation IA
            </h1>
            <p className="nx-accent text-3xl sm:text-4xl mb-8" style={{ color: KZ.gold }}>
              « Votre carrière mérite un dossier impeccable. »
            </p>

            <div className="grid lg:grid-cols-[1.2fr_1fr] gap-10">
              <div>
                <h2
                  className="font-display font-black uppercase tracking-widest text-sm mb-3"
                  style={{ color: KZ.gold }}
                >
                  En quelques mots
                </h2>
                <p className="text-lg leading-relaxed mb-8">
                  Kazilangu permet à chaque candidat de créer un CV structuré et une lettre de motivation convaincante
                  en quelques minutes depuis son téléphone ou son ordinateur. L’IA Gemini aide à reformuler les
                  expériences, les 6 modèles sortent en PDF A4 net, et les recharges se font en Mobile Money.
                </p>

                <h2
                  className="font-display font-black uppercase tracking-widest text-sm mb-4"
                  style={{ color: KZ.gold }}
                >
                  Pour qui ?
                </h2>
                <ul className="space-y-3">
                  {targets.map(({ icon: Icon, text }) => (
                    <li key={text} className="flex gap-3 items-start">
                      <span
                        className="shrink-0 w-10 h-10 rounded-xl flex items-center justify-center"
                        style={{ background: KZ.copper }}
                      >
                        <Icon className="w-5 h-5 text-white" aria-hidden="true" />
                      </span>
                      <span className="pt-1.5 leading-snug">{text}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h2
                  className="font-display font-black uppercase tracking-widest text-sm mb-4"
                  style={{ color: KZ.gold }}
                >
                  Ce qu’on a construit
                </h2>
                <ul className="space-y-2.5 mb-8">
                  {features.map((f) => (
                    <li key={f} className="flex gap-3 items-start">
                      <Check
                        className="w-5 h-5 shrink-0 mt-0.5"
                        strokeWidth={3}
                        style={{ color: KZ.gold }}
                        aria-hidden="true"
                      />
                      <span className="leading-snug">{f}</span>
                    </li>
                  ))}
                </ul>

                <h2
                  className="font-display font-black uppercase tracking-widest text-sm mb-3"
                  style={{ color: KZ.gold }}
                >
                  Technologies
                </h2>
                <ul className="flex flex-wrap gap-2">
                  {tech.map((t) => (
                    <li
                      key={t}
                      className="px-3 py-1 rounded-full text-sm font-bold border-2"
                      style={{ borderColor: KZ.gold, background: '#1A1E1C' }}
                    >
                      {t}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div
              className="mt-10 pt-8 border-t-2 flex flex-col sm:flex-row flex-wrap gap-3 items-center justify-between"
              style={{ borderColor: `${KZ.gold}55` }}
            >
              <div className="flex flex-wrap gap-3 w-full sm:w-auto">
                <a
                  href={SITE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="nx-btn text-sm w-full sm:w-auto"
                  style={{ background: KZ.copper, color: '#fff', borderColor: KZ.gold }}
                >
                  Voir le site <ArrowUpRight className="w-4 h-4" />
                </a>
                <a
                  href={STUDIO_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="nx-btn text-sm w-full sm:w-auto"
                  style={{ background: '#1A1E1C', color: KZ.gold, borderColor: KZ.gold }}
                >
                  Ouvrir le Studio CV <ArrowUpRight className="w-4 h-4" />
                </a>
                <a
                  href={LETTER_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="nx-btn text-sm w-full sm:w-auto"
                  style={{ background: '#1A1E1C', color: KZ.text, borderColor: `${KZ.gold}88` }}
                >
                  Lettre IA <ArrowUpRight className="w-4 h-4" />
                </a>
              </div>
              <span className="text-sm opacity-80">kazilangu.cv</span>
            </div>
          </div>
        </article>
      </main>

      <Footer />
      <FloatingWhatsApp />
    </div>
  );
}
