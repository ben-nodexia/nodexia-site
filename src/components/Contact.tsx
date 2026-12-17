import { useState } from 'react';
import { Mail, MapPin, Clock, Send } from 'lucide-react';
import { tone } from '../lib/tone';
import type { ReactNode } from 'react';
import { BRAND, whatsappLink } from '../lib/brand';
import { InstagramIcon, FacebookIcon, WhatsAppIcon } from './SocialIcons';

const serviceOptions = [
  'Site vitrine',
  'Boutique en ligne',
  "Site d'entreprise",
  'Site pour école / formation',
  'Application mobile',
  'Application web',
  'Système sur mesure / automatisation',
  'Amélioration d\'un site ou d\'une app existante',
  'Autre',
];

function ContactCard({ href, icon, title, value, note, t = 0 }: { href?: string; icon: ReactNode; title: string; value: string; note?: string; t?: number }) {
  const content = (
    <>
      <span className={`nx-icon shrink-0 ${tone(t)}`}>{icon}</span>
      <span className="min-w-0">
        <span className="block font-display font-black uppercase tracking-wide">{title}</span>
        <span className="block font-bold break-words">{value}</span>
        {note && <span className="block text-xs nx-muted mt-0.5">{note}</span>}
      </span>
    </>
  );
  const cls = 'nx-card p-5 flex items-center gap-4';
  return href ? (
    <a href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer" className={`${cls} nx-card-hover`}>
      {content}
    </a>
  ) : (
    <div className={cls}>{content}</div>
  );
}

// Envoi via Worker Cloudflare Nodexia : crée automatiquement 1 commande dans admin.nodexia.cv + 1 message dans contact@nodexia.cv.
const URL_CONTACT = `${BRAND.mailApiUrl}/api/public/contact`;

export default function Contact() {
  const [etat, setEtat] = useState<'idle' | 'envoi' | 'ok' | 'erreur'>('idle');
  const [message, setMessage] = useState('');

  const lire = (form: HTMLFormElement) => {
    const d = new FormData(form);
    return {
      nom: String(d.get('name') ?? ''), service: String(d.get('service') ?? ''), message: String(d.get('message') ?? ''),
      email: String(d.get('email') ?? ''), whatsapp: String(d.get('whatsapp') ?? ''), site_web: String(d.get('site_web') ?? ''),
    };
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const champs = lire(form);
    if (!champs.email.trim() && !champs.whatsapp.trim()) { setEtat('erreur'); setMessage('Laissez un e-mail ou un numéro WhatsApp pour qu\'on vous réponde.'); return; }
    setEtat('envoi');
    try {
      const r = await fetch(URL_CONTACT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(champs) });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.ok) { setEtat('ok'); setMessage(champs.email ? 'Message envoyé ! Un accusé de réception vient de partir vers votre e-mail.' : 'Message envoyé ! Nous vous répondons très vite.'); form.reset(); }
      else { setEtat('erreur'); setMessage(j.erreur ?? 'Envoi impossible pour le moment. Essayez WhatsApp.'); }
    } catch {
      setEtat('erreur'); setMessage('Envoi impossible pour le moment. Essayez WhatsApp.');
    }
  };

  const viaWhatsApp = (e: React.MouseEvent<HTMLButtonElement>) => {
    const form = e.currentTarget.form;
    if (!form || !form.reportValidity()) return;
    const c = lire(form);
    const text = `Bonjour ${BRAND.name} ! 👋\n\nJe suis ${c.nom}.\n\n📦 Service souhaité : ${c.service}\n\n💬 Message :\n${c.message}\n\nMerci de me recontacter rapidement !`;
    window.open(whatsappLink(text), '_blank', 'noopener');
  };

  return (
    <section id="contact" className="relative py-24 bg-mist">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-14">
          <span className="nx-chip nx-tone-3 mb-4">Contact</span>
          <h2 className="nx-title text-3xl sm:text-4xl lg:text-5xl mb-4">Parlons de votre projet</h2>
          <p className="nx-muted text-lg max-w-2xl mx-auto">
            Dites-nous ce dont vous avez besoin. Nous répondons en général en moins de 30 minutes.
          </p>
        </div>

        <div className="grid lg:grid-cols-2 gap-10">
          <div className="space-y-4">
            <ContactCard href={whatsappLink()} icon={<WhatsAppIcon className="w-6 h-6" />} title="WhatsApp" value={BRAND.whatsappDisplay} note="Le plus rapide" t={2} />
            <ContactCard href={BRAND.whatsappChannel} icon={<WhatsAppIcon className="w-6 h-6" />} title="Chaîne WhatsApp" value={BRAND.name} note="Nos actualités et offres" t={3} />
            <ContactCard href={`mailto:${BRAND.email}`} icon={<Mail className="w-6 h-6" />} title="E-mail" value={BRAND.email} note="Pour les demandes détaillées" t={1} />
            <div className="grid sm:grid-cols-2 gap-4">
              <ContactCard href={BRAND.instagram.url} icon={<InstagramIcon />} title="Instagram" value={BRAND.instagram.handle} t={4} />
              <ContactCard href={BRAND.facebook.url} icon={<FacebookIcon />} title="Facebook" value={BRAND.facebook.handle} t={3} />
              <ContactCard icon={<MapPin className="w-5 h-5" />} title="Où ?" value="100 % en ligne" t={0} />
              <ContactCard icon={<Clock className="w-5 h-5" />} title="Quand ?" value={BRAND.hours} t={1} />
            </div>
          </div>

          <div className="nx-card p-7 md:p-8">
            <h3 className="nx-title text-2xl mb-2">Demande rapide</h3>
            <p className="nx-muted mb-6">Envoyez votre demande par e-mail, ou ouvrez-la directement dans WhatsApp.</p>
            <form className="space-y-5" onSubmit={handleSubmit}>
              <div>
                <label htmlFor="contact-name" className="block font-bold mb-2">Votre nom</label>
                <input id="contact-name" type="text" name="name" required autoComplete="name" placeholder="Ex : Jean Dupont" className="nx-input" />
              </div>
              <div>
                <label htmlFor="contact-service" className="block font-bold mb-2">Service souhaité</label>
                <select id="contact-service" name="service" required defaultValue="" className="nx-input">
                  <option value="" disabled>Choisir un service</option>
                  {serviceOptions.map((option) => (
                    <option key={option} value={option}>{option}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="contact-message" className="block font-bold mb-2">Votre besoin</label>
                <textarea id="contact-message" name="message" rows={5} required minLength={5} placeholder="Décrivez votre projet, même en quelques mots…" className="nx-input resize-y" />
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="contact-email" className="block font-bold mb-2">Votre e-mail</label>
                  <input id="contact-email" type="email" name="email" autoComplete="email" placeholder="vous@exemple.com" className="nx-input" />
                </div>
                <div>
                  <label htmlFor="contact-whatsapp" className="block font-bold mb-2">ou WhatsApp</label>
                  <input id="contact-whatsapp" type="tel" name="whatsapp" autoComplete="tel" placeholder="+243 …" className="nx-input" />
                </div>
              </div>
              {/* Piège anti-robot : invisible pour les humains, doit rester vide. */}
              <input type="text" name="site_web" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
              {etat !== 'idle' && etat !== 'envoi' && <p role="status" className={`font-bold ${etat === 'ok' ? 'text-mint' : 'text-coral'}`}>{message}</p>}
              <button type="submit" disabled={etat === 'envoi'} className="nx-btn nx-btn-primary w-full text-base disabled:opacity-60">
                <Send className="w-5 h-5" />
                {etat === 'envoi' ? 'Envoi…' : 'Envoyer la demande'}
              </button>
              <button type="button" onClick={viaWhatsApp} className="nx-btn nx-btn-ghost w-full text-base">
                <WhatsAppIcon className="w-5 h-5" />
                Ou envoyer via WhatsApp
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
