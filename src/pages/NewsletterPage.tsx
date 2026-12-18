import { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, Loader2, Mail, Send, Sparkles, ShieldCheck, BellOff } from 'lucide-react';
import Logo from '../components/Logo';
import ThemeToggle from '../components/ThemeToggle';
import Footer from '../components/Footer';
import FloatingWhatsApp from '../components/FloatingWhatsApp';
import { BRAND } from '../lib/brand';
import { subscribeNewsletterPublic, unsubscribeNewsletterPublic } from '../lib/mailApi';

const highlights = [
  {
    title: 'Nos nouvelles réalisations',
    desc: 'Découvrez en avant-première nos derniers sites web, marketplaces, applications mobiles et outils IA.',
  },
  {
    title: 'Offres & réductions privées',
    desc: 'Des tarifs préférentiels réservés aux abonnés pour lancer votre boutique, vitrine ou système sur mesure.',
  },
  {
    title: 'Conseils concrets & outils gratuits',
    desc: 'Astuces pratiques sur le digital, la visibilité Google, WhatsApp Business et les paiements Mobile Money.',
  },
];

export default function NewsletterPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [feedback, setFeedback] = useState('');

  // Gestion automatique du lien ?unsubscribe=1&email=...&token=...
  const [unsubState, setUnsubState] = useState<'none' | 'working' | 'done' | 'error'>('none');
  const [unsubEmail, setUnsubEmail] = useState('');
  const [unsubError, setUnsubError] = useState('');

  useEffect(() => {
    document.title = `Newsletter — ${BRAND.name} (${BRAND.domain})`;
    window.scrollTo(0, 0);

    const params = new URLSearchParams(window.location.search);
    if (params.get('unsubscribe') === '1' && params.get('email')) {
      const target = params.get('email') || '';
      const token = params.get('token') || '';
      setUnsubEmail(target);
      setUnsubState('working');
      void unsubscribeNewsletterPublic({ email: target, token })
        .then(() => setUnsubState('done'))
        .catch((err: unknown) => {
          const e2 = err as Error;
          setUnsubError(e2?.message || 'Impossible de traiter la désinscription.');
          setUnsubState('error');
        });
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      setFeedback('Veuillez saisir une adresse e-mail valide.');
      setStatus('error');
      return;
    }
    setStatus('loading');
    setFeedback('');
    try {
      const res = await subscribeNewsletterPublic({
        email: clean,
        name: name.trim() || undefined,
        source: 'page_newsletter',
      });
      setStatus('success');
      setFeedback(
        res.alreadySubscribed
          ? `L'adresse ${clean} est déjà abonnée à la newsletter ${BRAND.name}.`
          : `Bienvenue ! Un e-mail de confirmation vient d'être envoyé depuis ${BRAND.newsletterEmail} vers ${clean}.`
      );
      setName('');
      setEmail('');
    } catch (err: unknown) {
      const e2 = err as Error;
      setFeedback(e2?.message || 'Inscription impossible pour le moment.');
      setStatus('error');
    }
  };

  return (
    <div className="min-h-screen bg-mist text-ink flex flex-col overflow-x-hidden">
      <header className="sticky top-0 z-40 bg-paper border-b-[3px] border-ink">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2.5 flex items-center justify-between gap-3">
          <a href="/" aria-label="Nodexia — accueil">
            <Logo className="h-14 w-auto" width={66} height={56} />
          </a>
          <div className="flex items-center gap-2 sm:gap-3">
            <a href="/" className="nx-btn nx-btn-ghost !py-2 !px-4 !text-xs">
              <ArrowLeft className="w-4 h-4" />
              <span>Accueil</span>
            </a>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-10">
        {unsubState !== 'none' && (
          <section className="nx-card p-6 sm:p-8 text-center space-y-3">
            <span className="nx-icon nx-tone-1">
              <BellOff className="w-6 h-6" />
            </span>
            {unsubState === 'working' && <p className="font-bold">Désinscription de {unsubEmail} en cours…</p>}
            {unsubState === 'done' && (
              <>
                <h1 className="nx-title text-2xl">Vous êtes désinscrit</h1>
                <p className="nx-muted text-sm max-w-md mx-auto">
                  L’adresse <strong>{unsubEmail}</strong> ne recevra plus la newsletter {BRAND.name}. Vous pouvez vous réinscrire ci-dessous quand vous voulez.
                </p>
              </>
            )}
            {unsubState === 'error' && (
              <p className="font-bold text-coral">{unsubError}</p>
            )}
          </section>
        )}

        <section className="nx-card p-6 sm:p-10 md:p-12 space-y-6">
          <div className="text-center space-y-3">
            <span className="nx-chip nx-tone-2">
              <Sparkles className="w-3.5 h-3.5" />
              Newsletter officielle · {BRAND.newsletterEmail}
            </span>
            <h1 className="nx-title text-3xl sm:text-4xl lg:text-5xl">
              Rejoignez la newsletter {BRAND.name}
            </h1>
            <p className="nx-muted text-base sm:text-lg max-w-2xl mx-auto">
              Restez au courant de nos nouveaux projets (Kazilangu, Kivu Store, applications et systèmes sur mesure),
              de nos promotions et de nos conseils pratiques.
            </p>
          </div>

          {status === 'success' ? (
            <div className="max-w-lg mx-auto rounded-2xl border-[3px] border-ink bg-mint text-[#151515] p-6 text-center space-y-3">
              <CheckCircle2 className="w-10 h-10 mx-auto" />
              <p className="font-bold text-sm sm:text-base">{feedback}</p>
              <button
                type="button"
                onClick={() => setStatus('idle')}
                className="nx-btn nx-btn-ghost !py-2 !px-4 !text-xs"
              >
                Inscrire une autre adresse
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="max-w-xl mx-auto space-y-4" noValidate>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="min-w-0">
                  <label htmlFor="nl-page-name" className="block text-sm font-bold mb-1.5">
                    Votre prénom (optionnel)
                  </label>
                  <input
                    id="nl-page-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ex : Patrick"
                    className="nx-input"
                    disabled={status === 'loading'}
                  />
                </div>
                <div className="min-w-0">
                  <label htmlFor="nl-page-email" className="block text-sm font-bold mb-1.5">
                    Votre adresse e-mail *
                  </label>
                  <input
                    id="nl-page-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (status === 'error') setStatus('idle');
                    }}
                    placeholder="vous@exemple.com"
                    className="nx-input"
                    disabled={status === 'loading'}
                  />
                </div>
              </div>

              {status === 'error' && (
                <p role="alert" className="text-sm font-bold text-coral text-center">
                  {feedback}
                </p>
              )}

              <button
                type="submit"
                disabled={status === 'loading'}
                className="nx-btn nx-btn-primary w-full text-base disabled:opacity-60"
              >
                {status === 'loading' ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
                {status === 'loading' ? 'Inscription en cours…' : 'Je m’inscris gratuitement'}
              </button>

              <p className="text-xs nx-muted text-center flex items-center justify-center gap-1.5">
                <ShieldCheck className="w-4 h-4 shrink-0 text-mint" />
                <span>Zéro spam · Désinscription possible en 1 clic à tout moment.</span>
              </p>
            </form>
          )}
        </section>

        <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {highlights.map((h, idx) => (
            <div key={h.title} className="nx-card p-6 space-y-2.5">
              <span className={`nx-icon nx-tone-${idx + 2}`}>
                <Mail className="w-5 h-5" />
              </span>
              <h2 className="font-display font-black uppercase text-base">{h.title}</h2>
              <p className="text-sm nx-muted leading-relaxed">{h.desc}</p>
            </div>
          ))}
        </section>
      </main>

      <Footer />
      <FloatingWhatsApp />
    </div>
  );
}
