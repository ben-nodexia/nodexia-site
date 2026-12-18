import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowUpRight, CheckCircle, Loader2, Mail, Newspaper, Send } from 'lucide-react';
import Logo from '../components/Logo';
import ThemeToggle from '../components/ThemeToggle';
import Footer from '../components/Footer';
import FloatingWhatsApp from '../components/FloatingWhatsApp';
import { BRAND } from '../lib/brand';
import type { NewsletterCampaign } from '../lib/mailApi';

const API_BASE = BRAND.mailApiUrl.replace(/\/+$/, '');

function formatDateLong(iso?: string): string {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}

export default function NewsletterPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [feedback, setFeedback] = useState('');

  const [unsubNotice, setUnsubNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [editions, setEditions] = useState<NewsletterCampaign[]>([]);
  const [loadingArchive, setLoadingArchive] = useState(true);

  useEffect(() => {
    document.title = `Newsletter — ${BRAND.name} (${BRAND.domain})`;
    window.scrollTo(0, 0);

    // Gère un clic sur un lien de désinscription (?unsubscribe=TOKEN)
    const params = new URLSearchParams(window.location.search);
    const unsubToken = params.get('unsubscribe');
    if (unsubToken) {
      fetch(`${API_BASE}/api/public/newsletter/unsubscribe?token=${encodeURIComponent(unsubToken)}`)
        .then((r) => r.json().then((d) => ({ ok: r.ok, d })))
        .then(({ ok, d }) => {
          setUnsubNotice({
            ok,
            text: ok
              ? d.message || 'Vous êtes bien désinscrit(e) de la newsletter Nodexia.'
              : d.error || 'Lien de désinscription invalide ou expiré.',
          });
        })
        .catch(() => {
          setUnsubNotice({ ok: false, text: 'Impossible de traiter la désinscription pour le moment.' });
        });
    }

    // Charge les éditions publiées
    fetch(`${API_BASE}/api/public/newsletter/archive`, { cache: 'no-store' })
      .then((r) => r.json())
      .then((data: { ok?: boolean; editions?: NewsletterCampaign[] }) => {
        if (data?.ok && Array.isArray(data.editions)) {
          setEditions(data.editions);
        }
      })
      .catch(() => undefined)
      .finally(() => setLoadingArchive(false));
  }, []);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setStatus('error');
      setFeedback('Veuillez saisir une adresse e-mail valide.');
      return;
    }
    setStatus('loading');
    setFeedback('');
    try {
      const res = await fetch(`${API_BASE}/api/public/newsletter/subscribe`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail, name: name.trim(), source: 'page_newsletter' }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; message?: string; error?: string };
      if (res.ok && data.ok) {
        setStatus('success');
        setFeedback(data.message || 'Inscription confirmée ! Vérifiez votre boîte e-mail.');
        setName('');
        setEmail('');
      } else {
        setStatus('error');
        setFeedback(data.error || 'Erreur lors de l’inscription.');
      }
    } catch {
      setStatus('error');
      setFeedback('Serveur temporairement injoignable. Réessayez dans un instant.');
    }
  };

  return (
    <div className="min-h-screen bg-mist text-ink flex flex-col overflow-x-hidden">
      <header className="sticky top-0 z-40 bg-paper border-b-[3px] border-ink">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2 flex items-center justify-between gap-4">
          <a href="/" aria-label="Nodexia — accueil">
            <Logo className="h-14 w-auto" width={66} height={56} />
          </a>
          <div className="flex items-center gap-2 sm:gap-3">
            <a href="/" className="nx-btn nx-btn-ghost !py-2 !px-4 !text-xs">
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Retour à l’accueil</span>
              <span className="sm:hidden">Accueil</span>
            </a>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-16 space-y-12">
        {unsubNotice && (
          <div
            role="status"
            className={`nx-card p-5 text-sm font-bold ${unsubNotice.ok ? 'text-mint' : 'text-coral'}`}
          >
            {unsubNotice.text}
          </div>
        )}

        {/* HERO + FORMULAIRE D'INSCRIPTION */}
        <section className="nx-card nx-card-ink p-7 sm:p-12 text-center space-y-6">
          <span className="nx-chip nx-tone-2">
            <Mail className="w-3.5 h-3.5" />
            Newsletter Officielle · newsletter@{BRAND.domain}
          </span>
          <h1 className="nx-title text-3xl sm:text-5xl">La Newsletter {BRAND.name}</h1>
          <p className="nx-muted-dark text-base sm:text-lg max-w-2xl mx-auto leading-relaxed">
            Nos lancements de projets (sites web, apps, IA, Mobile Money), nos offres promotionnelles et des conseils
            concrets pour développer votre activité en ligne.
          </p>

          {status === 'success' ? (
            <div className="inline-flex items-center gap-2 px-6 py-4 rounded-full bg-[var(--nx-invert-fg)] text-[var(--nx-invert-bg)] font-bold text-sm">
              <CheckCircle className="w-5 h-5 shrink-0" />
              <span>{feedback}</span>
            </div>
          ) : (
            <form onSubmit={handleSubscribe} className="max-w-xl mx-auto space-y-3" noValidate>
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Votre prénom (optionnel)"
                  className="nx-input sm:col-span-5"
                  disabled={status === 'loading'}
                />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (status === 'error') setStatus('idle');
                  }}
                  placeholder="Votre adresse e-mail *"
                  className="nx-input sm:col-span-7"
                  disabled={status === 'loading'}
                />
              </div>
              <button
                type="submit"
                disabled={status === 'loading'}
                className="nx-btn nx-btn-primary w-full sm:w-auto disabled:opacity-60"
              >
                {status === 'loading' ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
                {status === 'loading' ? 'Inscription…' : 'Rejoindre la newsletter'}
              </button>
              {status === 'error' && <p className="text-sm font-bold text-coral">{feedback}</p>}
              <p className="text-xs nx-muted-dark">
                100 % gratuit · Zéro spam · Désinscription en 1 clic dans chaque e-mail.
              </p>
            </form>
          )}
        </section>

        {/* ARCHIVE DES ÉDITIONS PUBLIÉES */}
        <section className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="nx-chip nx-tone-4 mb-2">
                <Newspaper className="w-3.5 h-3.5" />
                Éditions publiées
              </span>
              <h2 className="nx-title text-2xl sm:text-3xl">Dernières newsletters</h2>
            </div>
            <span className="text-xs font-bold nx-muted">
              {editions.length} édition{editions.length > 1 ? 's' : ''} en ligne
            </span>
          </div>

          {loadingArchive ? (
            <div className="nx-card p-8 text-center text-sm font-bold nx-muted">
              Chargement des éditions…
            </div>
          ) : editions.length === 0 ? (
            <div className="nx-card p-10 text-center space-y-2">
              <Newspaper className="w-9 h-9 mx-auto nx-muted" />
              <p className="font-bold">Les prochaines éditions apparaîtront ici dès leur publication.</p>
              <p className="text-sm nx-muted">
                Inscrivez-vous ci-dessus pour recevoir la toute première édition directement dans votre boîte mail.
              </p>
            </div>
          ) : (
            <div className="space-y-8">
              {editions.map((ed) => (
                <article key={ed.id} className="nx-card p-6 sm:p-8 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="nx-chip nx-tone-2 !text-[11px]">{ed.tag || 'Actualités'}</span>
                    <span className="text-xs font-bold nx-muted">{formatDateLong(ed.sentAt || ed.createdAt)}</span>
                  </div>

                  <h3 className="font-display font-black text-2xl sm:text-3xl leading-tight">{ed.title}</h3>

                  {ed.coverImageUrl && (
                    <img
                      src={ed.coverImageUrl}
                      alt={ed.title}
                      loading="lazy"
                      className="w-full rounded-2xl border-[3px] border-ink object-cover max-h-[420px]"
                    />
                  )}

                  {ed.intro && <p className="text-base font-bold leading-relaxed">{ed.intro}</p>}

                  {ed.blocks && ed.blocks.length > 0 ? (
                    <div className="space-y-4">
                      {ed.blocks.map((blk) => {
                        if (blk.type === 'text') {
                          return (
                            <div key={blk.id} className={blk.align === 'center' ? 'text-center space-y-1.5' : 'space-y-1.5'}>
                              {blk.heading && <h4 className="font-display font-black text-xl">{blk.heading}</h4>}
                              {blk.text && (
                                <p className="text-sm sm:text-base leading-relaxed nx-muted whitespace-pre-wrap">
                                  {blk.text}
                                </p>
                              )}
                            </div>
                          );
                        }
                        if (blk.type === 'image') {
                          const alignCls =
                            blk.align === 'left'
                              ? 'items-start text-left'
                              : blk.align === 'right'
                              ? 'items-end text-right'
                              : 'items-center text-center';
                          const imgEl = (
                            <img
                              src={blk.url}
                              alt={blk.caption || ed.title}
                              loading="lazy"
                              style={{ width: `${blk.widthPct}%` }}
                              className={`max-w-full h-auto border-2 border-ink ${
                                blk.rounded !== false ? 'rounded-2xl' : 'rounded-none'
                              }`}
                            />
                          );
                          return (
                            <figure key={blk.id} className={`flex flex-col ${alignCls}`}>
                              {blk.linkUrl ? (
                                <a href={blk.linkUrl} target="_blank" rel="noopener noreferrer" className="w-full flex flex-col inherit">
                                  {imgEl}
                                </a>
                              ) : (
                                imgEl
                              )}
                              {blk.caption && <figcaption className="mt-1.5 text-xs nx-muted italic">{blk.caption}</figcaption>}
                            </figure>
                          );
                        }
                        if (blk.type === 'button') {
                          const jc =
                            blk.align === 'center'
                              ? 'justify-center'
                              : blk.align === 'right'
                              ? 'justify-end'
                              : 'justify-start';
                          return (
                            <div key={blk.id} className={`flex ${jc}`}>
                              <a
                                href={blk.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={`nx-btn !py-2.5 !px-5 !text-xs ${
                                  blk.style === 'secondary' ? 'nx-btn-ghost' : 'nx-btn-primary'
                                }`}
                              >
                                <span>{blk.label}</span>
                                <ArrowUpRight className="w-4 h-4" />
                              </a>
                            </div>
                          );
                        }
                        return <hr key={blk.id} className="border-t-2 border-ink/20" />;
                      })}
                    </div>
                  ) : (
                    <div className="text-sm sm:text-base leading-relaxed nx-muted whitespace-pre-wrap">
                      {ed.body}
                    </div>
                  )}

                  {ed.images && ed.images.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                      {ed.images.map((im, idx) => (
                        <figure key={`${ed.id}-img-${idx}`} className="space-y-1.5">
                          {im.linkUrl ? (
                            <a href={im.linkUrl} target="_blank" rel="noopener noreferrer">
                              <img
                                src={im.url}
                                alt={im.caption || ed.title}
                                loading="lazy"
                                className="w-full rounded-2xl border-2 border-ink object-cover max-h-64 hover:opacity-95"
                              />
                            </a>
                          ) : (
                            <img
                              src={im.url}
                              alt={im.caption || ed.title}
                              loading="lazy"
                              className="w-full rounded-2xl border-2 border-ink object-cover max-h-64"
                            />
                          )}
                          {im.caption && <figcaption className="text-xs nx-muted italic">{im.caption}</figcaption>}
                        </figure>
                      ))}
                    </div>
                  )}

                  {ed.buttons && ed.buttons.length > 0 && (
                    <div className="flex flex-wrap gap-3 pt-2">
                      {ed.buttons.map((b, idx) => (
                        <a
                          key={`${ed.id}-btn-${idx}`}
                          href={b.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`nx-btn !py-2.5 !px-5 !text-xs ${
                            b.style === 'secondary' ? 'nx-btn-ghost' : 'nx-btn-primary'
                          }`}
                        >
                          <span>{b.label}</span>
                          <ArrowUpRight className="w-4 h-4" />
                        </a>
                      ))}
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      </main>

      <Footer />
      <FloatingWhatsApp />
    </div>
  );
}
