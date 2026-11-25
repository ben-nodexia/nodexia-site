import { useState } from 'react';
import { tone } from '../lib/tone';
import { Send, Mail, CheckCircle, Loader2 } from 'lucide-react';
import { registerNewsletter } from '../lib/firebase';
import { BRAND } from '../lib/brand';

const benefits = ['Offres exclusives', 'Nouveaux services', 'Conseils gratuits', 'En avant-première'];

export default function Newsletter() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');

  const fail = (message: string) => {
    setErrorMessage(message);
    setStatus('error');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail('Veuillez entrer une adresse e-mail valide.');
    setStatus('loading');
    try {
      if (await registerNewsletter(email)) {
        setStatus('success');
        setEmail('');
        setTimeout(() => setStatus('idle'), 5000);
      } else {
        fail('Une erreur est survenue. Réessayez.');
      }
    } catch {
      fail('Une erreur est survenue. Réessayez.');
    }
  };

  return (
    <section className="relative py-24 bg-paper border-y-[3px] border-ink">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="nx-card nx-card-ink p-8 md:p-12 text-center">
          <span className="nx-icon nx-tone-5 mb-6">
            <Mail className="w-6 h-6" />
          </span>
          <h2 className="nx-title text-3xl sm:text-4xl mb-4">Restez informé</h2>
          <p className="nx-muted-dark text-lg max-w-xl mx-auto mb-6">
            Recevez nos offres, nos nouveaux services et des conseils directement dans votre boîte mail.
          </p>

          <ul className="flex flex-wrap justify-center gap-2 mb-8">
            {benefits.map((benefit, i) => (
              <li key={benefit} className={`px-3 py-1 rounded-full border-2 nx-border-tone nx-text-tone text-sm font-bold ${tone(i)}`}>
                {benefit}
              </li>
            ))}
          </ul>

          {status === 'success' ? (
            <p className="inline-flex items-center gap-2 px-6 py-4 rounded-full bg-[var(--nx-invert-fg)] text-[var(--nx-invert-bg)] font-bold" role="status">
              <CheckCircle className="w-5 h-5" />
              Inscription réussie ! Bienvenue chez {BRAND.name}.
            </p>
          ) : (
            <form onSubmit={handleSubmit} className="max-w-lg mx-auto" noValidate>
              <div className="flex flex-col sm:flex-row gap-3">
                <label htmlFor="newsletter-email" className="sr-only">Votre adresse e-mail</label>
                <input
                  id="newsletter-email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (status === 'error') setStatus('idle');
                  }}
                  placeholder="Votre adresse e-mail"
                  className="nx-input flex-1"
                  disabled={status === 'loading'}
                  aria-invalid={status === 'error'}
                  aria-describedby={status === 'error' ? 'newsletter-error' : undefined}
                />
                <button type="submit" disabled={status === 'loading'} className="nx-btn nx-btn-invert disabled:opacity-60">
                  {status === 'loading' ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
                  {status === 'loading' ? 'Envoi…' : "S'inscrire"}
                </button>
              </div>
              {status === 'error' && (
                <p id="newsletter-error" className="mt-3 font-bold" role="alert">{errorMessage}</p>
              )}
              <p className="mt-4 text-xs nx-muted-dark">Pas de spam. Désinscription possible à tout moment.</p>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
