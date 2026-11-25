import { useEffect } from 'react';
import { ArrowLeft, ArrowUpRight, Check, Users, Store, Package } from 'lucide-react';
import Logo from '../components/Logo';
import ThemeToggle from '../components/ThemeToggle';
import Footer from '../components/Footer';
import FloatingWhatsApp from '../components/FloatingWhatsApp';

// Fiche projet aux couleurs de Kivu Store (vert foncé #193a1a, vert #006333).
const KIVU = {
  dark: '#193a1a',
  green: '#006333',
  mint: '#9fdcae', // vert clair de l'accroche « MARKETPLACE · RDC & RWANDA » sur le visuel
  text: '#eef5ef',
};

const URL = 'https://kivu-store.web.app';

const targets = [
  { icon: Users, text: "Les clients de l'est de la RDC et du Rwanda, surtout sur téléphone et avec des réseaux lents." },
  { icon: Store, text: 'Les commerçants locaux qui veulent vendre en ligne sans avoir leur propre site.' },
  { icon: Package, text: "Ceux qui commandent à l'étranger et veulent un prix clair, livraison comprise." },
];

const features = [
  'Site web installable (PWA) en français, anglais, swahili et kinyarwanda, thème clair et sombre',
  '3 applications Android — Client, Marchand, Admin — mises à jour à distance',
  'Espace marchand : produits, commandes, livreur, messages, promos, statistiques',
  "Importation : le client colle un lien ou un panier, l'équipe achète, pèse et livre",
  'Paiement Mobile Money confirmé côté serveur, avec reçu et remboursement automatique',
  'Assistant IA, notifications et messagerie entre clients et boutiques',
];

const tech = ['React', 'TypeScript', 'Tailwind', 'Expo / React Native', 'Firebase', 'Cloudflare Workers', 'pawaPay'];

export default function KivuStore() {
  useEffect(() => {
    document.title = 'Kivu Store — marketplace pour la RDC et le Rwanda · Nodexia';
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
              src="/projets/kivu-store/kivu-store-1600.webp"
              srcSet="/projets/kivu-store/kivu-store-800.webp 800w, /projets/kivu-store/kivu-store-1600.webp 1600w, /projets/kivu-store/kivu-store-2400.webp 2400w"
              sizes="(min-width: 1152px) 1104px, 100vw"
              width={2400}
              height={1500}
              alt="Kivu Store : la boutique en ligne et le tableau de bord marchand sur téléphone, avec l'accroche « Achetez localement. Importez mondialement. »"
              className="w-full h-auto block"
              fetchPriority="high"
            />
          </figure>

          {/* Fiche */}
          <div className="mt-10 rounded-[28px] border-[3px] p-6 sm:p-10 lg:p-12" style={{ background: KIVU.dark, color: KIVU.text, borderColor: KIVU.mint }}>
            <p className="font-display font-black uppercase tracking-[3px] text-xs sm:text-sm mb-3" style={{ color: KIVU.mint }}>
              Réalisation · Marketplace · RDC &amp; Rwanda
            </p>
            <h1 className="nx-title text-3xl sm:text-4xl lg:text-5xl !tracking-[2px] mb-5">
              Kivu Store <span style={{ color: KIVU.mint }}>—</span> marketplace pour la RDC et le Rwanda
            </h1>
            <p className="nx-accent text-3xl sm:text-4xl mb-8" style={{ color: KIVU.mint }}>
              « Achetez localement. Importez mondialement. »
            </p>

            <div className="grid lg:grid-cols-[1.2fr_1fr] gap-10">
              <div>
                <h2 className="font-display font-black uppercase tracking-widest text-sm mb-3" style={{ color: KIVU.mint }}>En quelques mots</h2>
                <p className="text-lg leading-relaxed mb-8">
                  Kivu Store met en ligne les boutiques de Goma, Bukavu et du Rwanda. Les clients achètent près de chez eux,
                  importent des produits depuis Shein, Amazon ou Alibaba, et paient par Mobile Money
                  (Vodacom M-Pesa, Airtel Money, Orange Money, MTN MoMo).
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
              <span className="text-sm opacity-80">kivu-store.web.app</span>
            </div>
          </div>
        </article>
      </main>

      <Footer />
      <FloatingWhatsApp />
    </div>
  );
}
