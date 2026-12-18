import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Download,
  Eye,
  History,
  Image as ImageIcon,
  Link2,
  Mail,
  Plus,
  RefreshCw,
  Search,
  Send,
  Trash2,
  Users,
} from 'lucide-react';
import { BRAND } from '../lib/brand';
import {
  addNewsletterSubscriber,
  deleteNewsletterSubscriber,
  fetchNewsletterCampaigns,
  fetchNewsletterSubscribers,
  sendNewsletterCampaign,
  type MailboxItem,
  type NewsletterCampaign,
  type NewsletterSubscriber,
} from '../lib/mailApi';

type SubTab = 'compose' | 'subscribers' | 'campaigns';

function formatDateFr(iso: string): string {
  try {
    return new Date(iso).toLocaleString('fr-FR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export default function NewsletterManager({
  token,
  domain,
  mailboxes,
  onNotify,
}: {
  token: string;
  domain: string;
  mailboxes: MailboxItem[];
  onNotify: (kind: 'ok' | 'err', text: string) => void;
}) {
  const [subTab, setSubTab] = useState<SubTab>('compose');
  const [subscribers, setSubscribers] = useState<NewsletterSubscriber[]>([]);
  const [campaigns, setCampaigns] = useState<NewsletterCampaign[]>([]);
  const [loading, setLoading] = useState(false);

  // Formulaire Éditeur Newsletter riche
  const [fromMailbox, setFromMailbox] = useState('newsletter');
  const [subject, setSubject] = useState('');
  const [title, setTitle] = useState('');
  const [preheader, setPreheader] = useState('');
  const [bodyText, setBodyText] = useState('');
  const [heroImageUrl, setHeroImageUrl] = useState('');
  const [heroImageAlt, setHeroImageAlt] = useState('');
  const [heroImageLink, setHeroImageLink] = useState('');
  const [secondaryImageUrl, setSecondaryImageUrl] = useState('');
  const [secondaryImageLink, setSecondaryImageLink] = useState('');
  const [ctaLabel, setCtaLabel] = useState('');
  const [ctaUrl, setCtaUrl] = useState('');
  const [secondaryCtaLabel, setSecondaryCtaLabel] = useState('');
  const [secondaryCtaUrl, setSecondaryCtaUrl] = useState('');
  const [testEmail, setTestEmail] = useState('');
  const [sending, setSending] = useState(false);

  // Gestion Abonnés
  const [subSearch, setSubSearch] = useState('');
  const [newSubEmail, setNewSubEmail] = useState('');
  const [newSubName, setNewSubName] = useState('');
  const [addingSub, setAddingSub] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [subRes, campRes] = await Promise.all([
        fetchNewsletterSubscribers(token),
        fetchNewsletterCampaigns(token),
      ]);
      setSubscribers(subRes.subscribers);
      setCampaigns(campRes.campaigns);
    } catch (err: unknown) {
      const e2 = err as Error;
      onNotify('err', e2?.message || 'Impossible de charger les données newsletter.');
    } finally {
      setLoading(false);
    }
  }, [token, onNotify]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (mailboxes.some((m) => m.localPart === 'newsletter' && m.active)) {
      setFromMailbox('newsletter');
    } else if (mailboxes.length > 0 && !mailboxes.some((m) => m.localPart === fromMailbox)) {
      setFromMailbox(mailboxes[0]!.localPart);
    }
  }, [mailboxes, fromMailbox]);

  const activeSubscribers = useMemo(
    () => subscribers.filter((s) => s.status === 'active'),
    [subscribers]
  );

  const filteredSubscribers = useMemo(() => {
    const q = subSearch.trim().toLowerCase();
    if (!q) return subscribers;
    return subscribers.filter((s) =>
      `${s.email} ${s.name} ${s.source} ${s.status}`.toLowerCase().includes(q)
    );
  }, [subscribers, subSearch]);

  const handleAddSubscriber = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubEmail.trim()) return;
    setAddingSub(true);
    try {
      const res = await addNewsletterSubscriber(token, {
        email: newSubEmail.trim(),
        name: newSubName.trim() || undefined,
      });
      setSubscribers(res.subscribers);
      setNewSubEmail('');
      setNewSubName('');
      onNotify('ok', 'Abonné ajouté à votre liste.');
    } catch (err: unknown) {
      const e2 = err as Error;
      onNotify('err', e2?.message || 'Impossible d’ajouter cet abonné.');
    } finally {
      setAddingSub(false);
    }
  };

  const handleDeleteSubscriber = async (email: string) => {
    if (!window.confirm(`Supprimer définitivement ${email} de la liste newsletter ?`)) return;
    try {
      const res = await deleteNewsletterSubscriber(token, email);
      setSubscribers(res.subscribers);
      onNotify('ok', `${email} retiré de la liste.`);
    } catch (err: unknown) {
      const e2 = err as Error;
      onNotify('err', e2?.message || 'Suppression impossible.');
    }
  };

  const handleExportCsv = () => {
    const rows = [
      ['email', 'nom', 'statut', 'source', 'date_inscription'],
      ...subscribers.map((s) => [s.email, s.name || '', s.status, s.source, s.createdAt]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `abonnes-newsletter-${domain}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSend = async (mode: 'test' | 'broadcast') => {
    if (!subject.trim() || bodyText.trim().length < 4) {
      onNotify('err', 'Renseignez au minimum un objet et un texte pour votre newsletter.');
      return;
    }
    if (mode === 'test' && !testEmail.trim().includes('@')) {
      onNotify('err', 'Saisissez une adresse e-mail de test valide.');
      return;
    }
    if (mode === 'broadcast') {
      if (activeSubscribers.length === 0) {
        onNotify('err', 'Aucun abonné actif dans votre liste pour le moment.');
        return;
      }
      if (
        !window.confirm(
          `Envoyer cette newsletter depuis ${fromMailbox}@${domain} à ${activeSubscribers.length} abonné(s) actif(s) ?`
        )
      ) {
        return;
      }
    }

    setSending(true);
    try {
      const res = await sendNewsletterCampaign(token, {
        fromMailbox,
        subject: subject.trim(),
        title: title.trim() || subject.trim(),
        preheader: preheader.trim() || undefined,
        bodyText: bodyText.trim(),
        heroImageUrl: heroImageUrl.trim() || undefined,
        heroImageAlt: heroImageAlt.trim() || undefined,
        heroImageLink: heroImageLink.trim() || undefined,
        secondaryImageUrl: secondaryImageUrl.trim() || undefined,
        secondaryImageLink: secondaryImageLink.trim() || undefined,
        ctaLabel: ctaLabel.trim() || undefined,
        ctaUrl: ctaUrl.trim() || undefined,
        secondaryCtaLabel: secondaryCtaLabel.trim() || undefined,
        secondaryCtaUrl: secondaryCtaUrl.trim() || undefined,
        testEmail: mode === 'test' ? testEmail.trim() : undefined,
      });

      if (mode === 'test') {
        onNotify('ok', `Aperçu test envoyé depuis ${res.from} vers ${res.to} !`);
      } else {
        if (res.campaign) setCampaigns((prev) => [res.campaign!, ...prev]);
        onNotify(
          'ok',
          `Newsletter diffusée : ${res.sentCount ?? 0} envoyé(s)${res.failedCount ? `, ${res.failedCount} échec(s)` : ''}.`
        );
        setSubTab('campaigns');
      }
    } catch (err: unknown) {
      const e2 = err as Error & { detail?: string };
      onNotify('err', `${e2?.message || 'Erreur lors de l’envoi'}${e2?.detail ? ` (${e2.detail})` : ''}`);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* KPI & Sous-onglets */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="nx-card p-4">
          <div className="text-[11px] font-display font-black uppercase tracking-wider nx-muted">
            Abonnés actifs
          </div>
          <div className="font-display font-black text-2xl sm:text-3xl text-mint mt-1">
            {activeSubscribers.length}
          </div>
        </div>
        <div className="nx-card p-4">
          <div className="text-[11px] font-display font-black uppercase tracking-wider nx-muted">
            Total inscrits
          </div>
          <div className="font-display font-black text-2xl sm:text-3xl text-sky mt-1">
            {subscribers.length}
          </div>
        </div>
        <div className="nx-card p-4">
          <div className="text-[11px] font-display font-black uppercase tracking-wider nx-muted">
            Campagnes envoyées
          </div>
          <div className="font-display font-black text-2xl sm:text-3xl text-sun mt-1">
            {campaigns.length}
          </div>
        </div>
        <div className="nx-card p-4 flex flex-col justify-between">
          <div className="text-[11px] font-display font-black uppercase tracking-wider nx-muted">
            Adresse d’envoi
          </div>
          <div className="font-bold text-xs sm:text-sm truncate text-ink mt-1">
            {fromMailbox}@{domain}
          </div>
        </div>
      </div>

      {/* Navigation interne Newsletter */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSubTab('compose')}
            className={`px-3.5 py-2 rounded-xl border-2 border-ink text-xs font-bold inline-flex items-center gap-1.5 ${
              subTab === 'compose' ? 'bg-sun text-[#151515]' : 'bg-paper text-ink'
            }`}
          >
            <Mail className="w-3.5 h-3.5" />
            Créer une newsletter
          </button>
          <button
            type="button"
            onClick={() => setSubTab('subscribers')}
            className={`px-3.5 py-2 rounded-xl border-2 border-ink text-xs font-bold inline-flex items-center gap-1.5 ${
              subTab === 'subscribers' ? 'bg-mint text-[#151515]' : 'bg-paper text-ink'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            Abonnés ({activeSubscribers.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('campaigns')}
            className={`px-3.5 py-2 rounded-xl border-2 border-ink text-xs font-bold inline-flex items-center gap-1.5 ${
              subTab === 'campaigns' ? 'bg-sky text-[#151515]' : 'bg-paper text-ink'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            Historique ({campaigns.length})
          </button>
        </div>

        <button
          type="button"
          onClick={() => void loadAll()}
          disabled={loading}
          className="px-3 py-2 rounded-xl border-2 border-ink bg-paper text-xs font-bold inline-flex items-center gap-1.5"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Actualiser
        </button>
      </div>

      {/* ================================================================= */}
      {/* SOUS-ONGLET 1 : ÉDITEUR DE NEWSLETTER + APERÇU EN DIRECT          */}
      {/* ================================================================= */}
      {subTab === 'compose' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Colonne gauche : Formulaire complet */}
          <div className="min-w-0 lg:col-span-7 nx-card p-5 sm:p-6 space-y-4">
            <h2 className="nx-title text-lg">Composer une newsletter</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="min-w-0">
                <label htmlFor="nl-from" className="block text-xs font-bold mb-1">
                  Expéditeur *
                </label>
                <select
                  id="nl-from"
                  value={fromMailbox}
                  onChange={(e) => setFromMailbox(e.target.value)}
                  className="nx-input !py-2 !text-sm"
                >
                  <option value="newsletter">Nodexia Newsletter &lt;newsletter@{domain}&gt;</option>
                  {mailboxes
                    .filter((b) => b.active && b.localPart !== 'newsletter')
                    .map((b) => (
                      <option key={b.localPart} value={b.localPart}>
                        {b.displayName} &lt;{b.email}&gt;
                      </option>
                    ))}
                </select>
              </div>
              <div className="min-w-0">
                <label htmlFor="nl-preheader" className="block text-xs font-bold mb-1">
                  Sous-titre d’aperçu (optionnel)
                </label>
                <input
                  id="nl-preheader"
                  type="text"
                  value={preheader}
                  onChange={(e) => setPreheader(e.target.value)}
                  placeholder="Texte affiché à côté de l’objet dans Gmail"
                  className="nx-input !py-2 !text-sm"
                />
              </div>
            </div>

            <div>
              <label htmlFor="nl-subject" className="block text-xs font-bold mb-1">
                Objet de l’e-mail *
              </label>
              <input
                id="nl-subject"
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Ex : Découvrez Kazilangu + offre lancement site web !"
                className="nx-input !py-2 !text-sm"
              />
            </div>

            <div>
              <label htmlFor="nl-title" className="block text-xs font-bold mb-1">
                Grand titre dans la newsletter
              </label>
              <input
                id="nl-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Laissez vide pour reprendre l’objet"
                className="nx-input !py-2 !text-sm"
              />
            </div>

            <div>
              <label htmlFor="nl-body" className="block text-xs font-bold mb-1">
                Texte de votre newsletter *
              </label>
              <textarea
                id="nl-body"
                rows={6}
                value={bodyText}
                onChange={(e) => setBodyText(e.target.value)}
                placeholder="Rédigez vos actualités, annonces, offres ou conseils… (chaque ligne vide crée un nouveau paragraphe)"
                className="nx-input !text-sm resize-y"
              />
            </div>

            {/* Bloc Images avec liens cliquables */}
            <div className="rounded-2xl border-2 border-ink/20 bg-mist p-4 space-y-3">
              <div className="text-xs font-display font-black uppercase tracking-wider inline-flex items-center gap-1.5">
                <ImageIcon className="w-4 h-4 text-sky" />
                Images &amp; Affiches (optionnel — collez un lien https://…)
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="min-w-0">
                  <label htmlFor="nl-img1" className="block text-[11px] font-bold mb-1">
                    URL Image principale (bannière)
                  </label>
                  <input
                    id="nl-img1"
                    type="url"
                    value={heroImageUrl}
                    onChange={(e) => setHeroImageUrl(e.target.value)}
                    placeholder="https://nodexia.cv/projets/kazilangu/kazilangu-800.webp"
                    className="nx-input !py-1.5 !text-xs"
                  />
                </div>
                <div className="min-w-0">
                  <label htmlFor="nl-img1-link" className="block text-[11px] font-bold mb-1">
                    Lien au clic sur l’image 1
                  </label>
                  <input
                    id="nl-img1-link"
                    type="url"
                    value={heroImageLink}
                    onChange={(e) => setHeroImageLink(e.target.value)}
                    placeholder="https://kazilangu.cv"
                    className="nx-input !py-1.5 !text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="min-w-0">
                  <label htmlFor="nl-img2" className="block text-[11px] font-bold mb-1">
                    URL 2e image (en bas du texte, optionnel)
                  </label>
                  <input
                    id="nl-img2"
                    type="url"
                    value={secondaryImageUrl}
                    onChange={(e) => setSecondaryImageUrl(e.target.value)}
                    placeholder="https://..."
                    className="nx-input !py-1.5 !text-xs"
                  />
                </div>
                <div className="min-w-0">
                  <label htmlFor="nl-img2-link" className="block text-[11px] font-bold mb-1">
                    Lien au clic sur la 2e image
                  </label>
                  <input
                    id="nl-img2-link"
                    type="url"
                    value={secondaryImageLink}
                    onChange={(e) => setSecondaryImageLink(e.target.value)}
                    placeholder="https://..."
                    className="nx-input !py-1.5 !text-xs"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="nl-img1-alt" className="block text-[11px] font-bold mb-1">
                  Texte alternatif image (SEO / accessibilité)
                </label>
                <input
                  id="nl-img1-alt"
                  type="text"
                  value={heroImageAlt}
                  onChange={(e) => setHeroImageAlt(e.target.value)}
                  placeholder="Ex : Affiche du nouveau projet Nodexia"
                  className="nx-input !py-1.5 !text-xs"
                />
              </div>
            </div>

            {/* Bloc Boutons d'action */}
            <div className="rounded-2xl border-2 border-ink/20 bg-mist p-4 space-y-3">
              <div className="text-xs font-display font-black uppercase tracking-wider inline-flex items-center gap-1.5">
                <Link2 className="w-4 h-4 text-mint" />
                Boutons d’action (optionnel)
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="min-w-0">
                  <label htmlFor="nl-cta1-lbl" className="block text-[11px] font-bold mb-1">
                    Bouton principal (texte)
                  </label>
                  <input
                    id="nl-cta1-lbl"
                    type="text"
                    value={ctaLabel}
                    onChange={(e) => setCtaLabel(e.target.value)}
                    placeholder="Ex : Découvrir le projet"
                    className="nx-input !py-1.5 !text-xs"
                  />
                </div>
                <div className="min-w-0">
                  <label htmlFor="nl-cta1-url" className="block text-[11px] font-bold mb-1">
                    Bouton principal (lien https://…)
                  </label>
                  <input
                    id="nl-cta1-url"
                    type="url"
                    value={ctaUrl}
                    onChange={(e) => setCtaUrl(e.target.value)}
                    placeholder="https://nodexia.cv/#projets"
                    className="nx-input !py-1.5 !text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="min-w-0">
                  <label htmlFor="nl-cta2-lbl" className="block text-[11px] font-bold mb-1">
                    2e bouton optionnel (texte)
                  </label>
                  <input
                    id="nl-cta2-lbl"
                    type="text"
                    value={secondaryCtaLabel}
                    onChange={(e) => setSecondaryCtaLabel(e.target.value)}
                    placeholder="Ex : Demander un devis"
                    className="nx-input !py-1.5 !text-xs"
                  />
                </div>
                <div className="min-w-0">
                  <label htmlFor="nl-cta2-url" className="block text-[11px] font-bold mb-1">
                    2e bouton (lien https://…)
                  </label>
                  <input
                    id="nl-cta2-url"
                    type="url"
                    value={secondaryCtaUrl}
                    onChange={(e) => setSecondaryCtaUrl(e.target.value)}
                    placeholder="https://nodexia.cv/#contact"
                    className="nx-input !py-1.5 !text-xs"
                  />
                </div>
              </div>
            </div>

            {/* Envoi Test + Diffusion réelle */}
            <div className="pt-2 space-y-3">
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="email"
                  value={testEmail}
                  onChange={(e) => setTestEmail(e.target.value)}
                  placeholder="Votre e-mail pour recevoir un aperçu test…"
                  className="nx-input !py-2 !text-sm flex-1 min-w-0"
                />
                <button
                  type="button"
                  disabled={sending}
                  onClick={() => void handleSend('test')}
                  className="nx-btn nx-btn-ghost !py-2.5 !px-4 !text-xs shrink-0 disabled:opacity-50"
                >
                  Envoyer un test
                </button>
              </div>

              <button
                type="button"
                disabled={sending || activeSubscribers.length === 0}
                onClick={() => void handleSend('broadcast')}
                className="nx-btn nx-btn-primary w-full disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
                {sending
                  ? 'Diffusion en cours…'
                  : `Diffuser à ${activeSubscribers.length} abonné(s) actif(s)`}
              </button>
            </div>
          </div>

          {/* Colonne droite : Aperçu visuel en direct de la newsletter */}
          <div className="min-w-0 lg:col-span-5 space-y-2.5 lg:sticky lg:top-28">
            <div className="text-xs font-display font-black uppercase tracking-wider inline-flex items-center gap-1.5 nx-muted">
              <Eye className="w-4 h-4" />
              Aperçu en direct de l’e-mail
            </div>
            <div className="rounded-[20px] overflow-hidden border-[3px] border-[#161616] bg-white text-[#161616] shadow-lg">
              <div className="bg-[#131314] px-5 py-4 border-b-4 border-[#FFC857] flex items-center gap-2.5">
                <span className="font-display font-black uppercase tracking-widest text-base text-[#E8E4DE]">
                  {BRAND.name}
                </span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#FFC857]">
                  NEWSLETTER
                </span>
              </div>
              <div className="p-5 space-y-3 text-sm">
                {heroImageUrl.trim().startsWith('http') && (
                  <img
                    src={heroImageUrl.trim()}
                    alt={heroImageAlt || title || 'Aperçu'}
                    className="w-full h-auto rounded-xl border-2 border-[#161616]"
                  />
                )}
                <h3 className="font-bold text-lg leading-snug text-[#161616]">
                  {title.trim() || subject.trim() || 'Titre de votre newsletter'}
                </h3>
                <p className="font-bold text-xs text-[#161616]">Bonjour Prénom,</p>
                <div className="space-y-2 text-xs leading-relaxed text-[#27272A] whitespace-pre-wrap break-words">
                  {bodyText.trim() || 'Votre texte apparaîtra ici en temps réel au fur et à mesure que vous écrivez…'}
                </div>
                {secondaryImageUrl.trim().startsWith('http') && (
                  <img
                    src={secondaryImageUrl.trim()}
                    alt="Visuel secondaire"
                    className="w-full h-auto rounded-xl border-2 border-[#161616]"
                  />
                )}
                {(ctaLabel.trim() || secondaryCtaLabel.trim()) && (
                  <div className="flex flex-wrap gap-2 pt-2">
                    {ctaLabel.trim() && (
                      <span className="inline-block rounded-full bg-[#FFC857] text-[#151515] border-2 border-[#161616] px-4 py-2 text-xs font-extrabold">
                        {ctaLabel.trim()}
                      </span>
                    )}
                    {secondaryCtaLabel.trim() && (
                      <span className="inline-block rounded-full bg-[#161616] text-[#F6F4F0] border-2 border-[#161616] px-4 py-2 text-xs font-extrabold">
                        {secondaryCtaLabel.trim()}
                      </span>
                    )}
                  </div>
                )}
              </div>
              <div className="bg-[#F6F4F0] px-5 py-3 border-t border-[#E2DED6] text-[10px] text-[#52525B]">
                Envoyé depuis {fromMailbox}@{domain} · Lien de désinscription automatique inclus
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* SOUS-ONGLET 2 : LISTE DES ABONNÉS + AJOUT MANUEL + EXPORT CSV     */}
      {/* ================================================================= */}
      {subTab === 'subscribers' && (
        <div className="space-y-4">
          <form onSubmit={handleAddSubscriber} className="nx-card p-4 sm:p-5 space-y-3">
            <div className="text-xs font-display font-black uppercase tracking-wider">
              Ajouter un abonné manuellement
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <input
                type="email"
                required
                value={newSubEmail}
                onChange={(e) => setNewSubEmail(e.target.value)}
                placeholder="email@client.com *"
                className="nx-input !py-2 !text-sm sm:col-span-5"
              />
              <input
                type="text"
                value={newSubName}
                onChange={(e) => setNewSubName(e.target.value)}
                placeholder="Prénom / Nom (optionnel)"
                className="nx-input !py-2 !text-sm sm:col-span-4"
              />
              <button
                type="submit"
                disabled={addingSub}
                className="nx-btn nx-btn-primary !py-2 !text-xs sm:col-span-3 disabled:opacity-50"
              >
                <Plus className="w-4 h-4" />
                Ajouter
              </button>
            </div>
          </form>

          <div className="nx-card p-4 space-y-3">
            <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center justify-between">
              <div className="relative flex-1 min-w-0">
                <Search className="w-4 h-4 nx-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={subSearch}
                  onChange={(e) => setSubSearch(e.target.value)}
                  placeholder="Rechercher un abonné par e-mail ou nom…"
                  className="nx-input !py-2 !pl-9 !text-sm"
                />
              </div>
              <button
                type="button"
                onClick={handleExportCsv}
                disabled={subscribers.length === 0}
                className="nx-btn nx-btn-ghost !py-2 !px-4 !text-xs shrink-0 disabled:opacity-40"
              >
                <Download className="w-4 h-4" />
                Exporter CSV
              </button>
            </div>

            {filteredSubscribers.length === 0 ? (
              <p className="text-center text-sm nx-muted py-6">Aucun abonné enregistré pour le moment.</p>
            ) : (
              <div className="divide-y divide-ink/15">
                {filteredSubscribers.map((s) => (
                  <div
                    key={s.email}
                    className="py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-sm break-all">{s.email}</div>
                      <div className="nx-muted">
                        {s.name ? `${s.name} · ` : ''}
                        Source : {s.source} · Inscrit le {formatDateFr(s.createdAt)}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`px-2.5 py-0.5 rounded-full border border-ink text-[10px] font-black uppercase ${
                          s.status === 'active' ? 'bg-mint text-[#151515]' : 'bg-mist nx-muted'
                        }`}
                      >
                        {s.status === 'active' ? 'Actif' : 'Désinscrit'}
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleDeleteSubscriber(s.email)}
                        className="p-1.5 rounded-lg border-2 border-coral text-coral hover:bg-coral hover:text-[#151515]"
                        title="Supprimer cet abonné"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* SOUS-ONGLET 3 : HISTORIQUE DES CAMPAGNES ENVOYÉES                 */}
      {/* ================================================================= */}
      {subTab === 'campaigns' && (
        <div className="space-y-3">
          {campaigns.length === 0 ? (
            <div className="nx-card p-8 text-center space-y-2">
              <History className="w-8 h-8 mx-auto nx-muted" />
              <p className="font-bold text-sm">Aucune newsletter envoyée pour l’instant.</p>
              <p className="text-xs nx-muted">
                Créez votre première campagne dans l’onglet « Créer une newsletter ».
              </p>
            </div>
          ) : (
            campaigns.map((c) => (
              <div key={c.key} className="nx-card p-4 sm:p-5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-display font-black text-xs px-2.5 py-0.5 rounded-full border-2 border-ink bg-sun text-[#151515]">
                    {c.id}
                  </span>
                  <span className="text-xs nx-muted">{formatDateFr(c.sentAt)}</span>
                </div>
                <div className="font-display font-black text-base">{c.subject}</div>
                <p className="text-xs nx-muted line-clamp-2">{c.bodyText}</p>
                <div className="flex flex-wrap gap-2 pt-1 text-xs font-bold">
                  <span className="px-2.5 py-0.5 rounded-full bg-mint text-[#151515] border border-ink">
                    Envoyés : {c.sentCount}/{c.totalTargets}
                  </span>
                  {c.failedCount > 0 && (
                    <span className="px-2.5 py-0.5 rounded-full bg-coral text-[#151515] border border-ink">
                      Échecs : {c.failedCount}
                    </span>
                  )}
                  <span className="px-2.5 py-0.5 rounded-full bg-mist border border-ink/30 nx-muted">
                    Depuis : {c.fromAddress}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
