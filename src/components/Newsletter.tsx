import { useState } from 'react';
import { tone } from '../lib/tone';
import { Send, Mail, CheckCircle, Loader2, ArrowUpRight } from 'lucide-react';
import { BRAND } from '../lib/brand';
import { subscribeNewsletterPublic } from '../lib/mailApi';

const benefits = ['Nouveaux projets', 'Offres exclusives', 'Conseils digitaux', 'En avant-première'];

export default function Newsletter() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [feedback, setFeedback] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      setFeedback('Veuillez entrer une adresse e-mail valide.');
      setStatus('error');
      return;
    }
    setStatus('loading');
    setFeedback('');
    try {
      const res = await subscribeNewsletterPublic({
        email: clean,
        name: name.trim() || undefined,
        source: 'section_accueil',
      });
      setStatus('success');
      setFeedback(
        res.alreadySubscribed
          ? `Vous êtes déjà inscrit avec ${clean}. Merci de votre fidélité !`
          : `Inscription réussie ! Un e-mail de bienvenue vient d'être envoyé depuis ${BRAND.newsletterEmail}.`
      );
      setEmail('');
      setName('');
    } catch (err: unknown) {
      const e2 = err as Error;
      setFeedback(e2?.message || 'Inscription impossible pour le moment. Réessayez.');
      setStatus('error');
    }
  };

  return (
    <section id="newsletter" className="relative py-24 bg-paper border-y-[3px] border-ink">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="nx-card nx-card-ink p-8 md:p-12 text-center">
          <span className="nx-icon nx-tone-5 mb-6">
            <Mail className="w-6 h-6" />
          </span>
          <h2 className="nx-title text-3xl sm:text-4xl mb-4">Restez informé</h2>
          <p className="nx-muted-dark text-lg max-w-xl mx-auto mb-6">
            Recevez nos nouveaux projets, nos offres et nos conseils directement depuis{' '}
            <strong className="text-[var(--nx-invert-fg)]">{BRAND.newsletterEmail}</strong>.
          </p>

          <ul className="flex flex-wrap justify-center gap-2 mb-8">
            {benefits.map((benefit, i) => (
              <li
                key={benefit}
                className={`px-3 py-1 rounded-full border-2 nx-border-tone nx-text-tone text-sm font-bold ${tone(i)}`}
              >
                {benefit}
              </li>
            ))}
          </ul>

          {status === 'success' ? (
            <div className="space-y-4">
              <p
                className="inline-flex items-center gap-2 px-6 py-4 rounded-2xl bg-[var(--nx-invert-fg)] text-[var(--nx-invert-bg)] font-bold text-sm"
                role="status"
              >
                <CheckCircle className="w-5 h-5 shrink-0" />
                <span>{feedback}</span>
              </p>
              <div>
                <button
                  type="button"
                  onClick={() => setStatus('idle')}
                  className="text-xs font-bold underline nx-muted-dark hover:opacity-100"
                >
                  Inscrire une autre adresse
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="max-w-xl mx-auto space-y-3" noValidate>
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <div className="sm:col-span-4 min-w-0">
                  <label htmlFor="newsletter-name" className="sr-only">
                    Votre prénom (optionnel)
                  </label>
                  <input
                    id="newsletter-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Prénom (optionnel)"
                    className="nx-input"
                    disabled={status === 'loading'}
                  />
                </div>
                <div className="sm:col-span-5 min-w-0">
                  <label htmlFor="newsletter-email" className="sr-only">
                    Votre adresse e-mail
                  </label>
                  <input
                    id="newsletter-email"
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (status === 'error') setStatus('idle');
                    }}
                    placeholder="Votre adresse e-mail *"
                    className="nx-input"
                    disabled={status === 'loading'}
                    aria-invalid={status === 'error'}
                  />
                </div>
                <div className="sm:col-span-3">
                  <button
                    type="submit"
                    disabled={status === 'loading'}
                    className="nx-btn nx-btn-invert w-full !px-4 disabled:opacity-60"
                  >
                    {status === 'loading' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                    <span>{status === 'loading' ? '…' : 'S’inscrire'}</span>
                  </button>
                </div>
              </div>

              {status === 'error' && (
                <p className="mt-2 font-bold text-coral text-sm" role="alert">
                  {feedback}
                </p>
              )}

              <div className="pt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs nx-muted-dark">
                <span>Pas de spam · Désinscription en 1 clic.</span>
                <a href="/newsletter" className="inline-flex items-center gap-1 font-bold underline text-[var(--nx-invert-fg)]">
                  Page dédiée Newsletter <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
