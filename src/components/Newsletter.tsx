import { useState } from 'react';
import { tone } from '../lib/tone';
import { Send, Mail, CheckCircle, Loader2, ArrowUpRight } from 'lucide-react';
import { BRAND } from '../lib/brand';

const benefits = ['Offres exclusives', 'Nouveaux projets', 'Conseils gratuits', 'En avant-première'];

export default function Newsletter() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [feedback, setFeedback] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setFeedback('Veuillez entrer une adresse e-mail valide.');
      setStatus('error');
      return;
    }
    setStatus('loading');
    setFeedback('');
    try {
      const res = await fetch(`${BRAND.mailApiUrl.replace(/\/+$/, '')}/api/public/newsletter/subscribe`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail, name: name.trim(), source: 'accueil_nodexia' }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; message?: string; error?: string };
      if (res.ok && data.ok) {
        setStatus('success');
        setFeedback(data.message || `Inscription réussie ! Bienvenue chez ${BRAND.name}.`);
        setEmail('');
        setName('');
      } else {
        setStatus('error');
        setFeedback(data.error || 'Une erreur est survenue. Réessayez.');
      }
    } catch {
      setStatus('error');
      setFeedback('Impossible de joindre le serveur pour le moment. Réessayez.');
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
            Recevez nos nouvelles réalisations, nos offres spéciales et nos conseils digitaux directement depuis{' '}
            <strong>newsletter@{BRAND.domain}</strong>.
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
                className="inline-flex items-center gap-2 px-6 py-4 rounded-full bg-[var(--nx-invert-fg)] text-[var(--nx-invert-bg)] font-bold"
                role="status"
              >
                <CheckCircle className="w-5 h-5 shrink-0" />
                <span>{feedback}</span>
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="max-w-xl mx-auto space-y-3" noValidate>
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Votre prénom (optionnel)"
                  className="nx-input sm:col-span-4"
                  disabled={status === 'loading'}
                />
                <input
                  id="newsletter-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (status === 'error') setStatus('idle');
                  }}
                  placeholder="Votre adresse e-mail *"
                  className="nx-input sm:col-span-8"
                  disabled={status === 'loading'}
                />
              </div>
              <button
                type="submit"
                disabled={status === 'loading'}
                className="nx-btn nx-btn-invert w-full sm:w-auto disabled:opacity-60"
              >
                {status === 'loading' ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
                {status === 'loading' ? 'Inscription…' : "S'inscrire gratuitement"}
              </button>
              {status === 'error' && (
                <p id="newsletter-error" className="mt-2 font-bold text-coral" role="alert">
                  {feedback}
                </p>
              )}
              <p className="mt-3 text-xs nx-muted-dark">
                Pas de spam. Désinscription en 1 clic à tout moment.
              </p>
            </form>
          )}

          <div className="mt-8 pt-6 border-t border-current/20">
            <a
              href="/newsletter"
              className="inline-flex items-center gap-1.5 font-display font-black uppercase tracking-wider text-xs hover:opacity-80 underline underline-offset-4"
            >
              <span>Ouvrir la page Newsletter &amp; voir les éditions publiées</span>
              <ArrowUpRight className="w-4 h-4" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
