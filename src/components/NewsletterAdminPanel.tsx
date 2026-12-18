import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Download,
  Eye,
  Image as ImageIcon,
  Link2,
  Mail,
  Newspaper,
  Plus,
  Save,
  Search,
  Send,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { BRAND } from '../lib/brand';
import {
  addNewsletterSubscriber,
  deleteNewsletterCampaign,
  deleteNewsletterSubscriber,
  fetchNewsletterCampaigns,
  fetchNewsletterSubscribers,
  saveNewsletterDraft,
  sendNewsletterCampaign,
  type NewsletterButtonBlock,
  type NewsletterCampaign,
  type NewsletterImageBlock,
  type NewsletterSubscriber,
} from '../lib/mailApi';

interface Props {
  token: string;
  onNotify: (kind: 'ok' | 'err', text: string) => void;
}

type SubTab = 'composer' | 'subscribers' | 'history';

function formatDateFr(iso?: string): string {
  if (!iso) return '—';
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

export default function NewsletterAdminPanel({ token, onNotify }: Props) {
  const [subTab, setSubTab] = useState<SubTab>('composer');
  const [subscribers, setSubscribers] = useState<NewsletterSubscriber[]>([]);
  const [campaigns, setCampaigns] = useState<NewsletterCampaign[]>([]);
  const [loading, setLoading] = useState(false);

  // Composer state
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [subject, setSubject] = useState('');
  const [tag, setTag] = useState('Actualités');
  const [title, setTitle] = useState('');
  const [intro, setIntro] = useState('');
  const [body, setBody] = useState('');
  const [coverImageUrl, setCoverImageUrl] = useState('');
  const [images, setImages] = useState<NewsletterImageBlock[]>([]);
  const [buttons, setButtons] = useState<NewsletterButtonBlock[]>([
    { label: 'Découvrir sur nodexia.cv', url: 'https://nodexia.cv', style: 'primary' },
  ]);
  const [publishToWeb, setPublishToWeb] = useState(true);
  const [testEmail, setTestEmail] = useState('');
  const [busyAction, setBusyAction] = useState<'draft' | 'test' | 'send' | null>(null);

  // Subscribers state
  const [subSearch, setSubSearch] = useState('');
  const [newSubEmail, setNewSubEmail] = useState('');
  const [newSubName, setNewSubName] = useState('');
  const [addingSub, setAddingSub] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [sRes, cRes] = await Promise.all([
        fetchNewsletterSubscribers(token),
        fetchNewsletterCampaigns(token),
      ]);
      setSubscribers(sRes.subscribers);
      setCampaigns(cRes.campaigns);
    } catch (err: unknown) {
      const e = err as Error;
      onNotify('err', e?.message || 'Impossible de charger la newsletter.');
    } finally {
      setLoading(false);
    }
  }, [token, onNotify]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const activeSubscribers = useMemo(
    () => subscribers.filter((s) => s.status === 'active'),
    [subscribers]
  );

  const filteredSubscribers = useMemo(() => {
    const q = subSearch.trim().toLowerCase();
    if (!q) return subscribers;
    return subscribers.filter((s) => `${s.email} ${s.name} ${s.source}`.toLowerCase().includes(q));
  }, [subscribers, subSearch]);

  const resetComposer = () => {
    setEditingId(undefined);
    setSubject('');
    setTag('Actualités');
    setTitle('');
    setIntro('');
    setBody('');
    setCoverImageUrl('');
    setImages([]);
    setButtons([{ label: 'Découvrir sur nodexia.cv', url: 'https://nodexia.cv', style: 'primary' }]);
    setPublishToWeb(true);
  };

  const loadCampaignIntoComposer = (c: NewsletterCampaign, asCopy = false) => {
    setEditingId(asCopy ? undefined : c.id);
    setSubject(c.subject);
    setTag(c.tag || 'Actualités');
    setTitle(c.title);
    setIntro(c.intro);
    setBody(c.body);
    setCoverImageUrl(c.coverImageUrl || '');
    setImages(c.images || []);
    setButtons(c.buttons || []);
    setPublishToWeb(c.publishToWeb !== false);
    setSubTab('composer');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const currentPayload = () => ({
    id: editingId,
    subject: subject.trim(),
    tag: tag.trim(),
    title: title.trim() || subject.trim(),
    intro: intro.trim(),
    body: body.trim(),
    coverImageUrl: coverImageUrl.trim(),
    images: images.filter((i) => i.url.trim()),
    buttons: buttons.filter((b) => b.label.trim() && b.url.trim()),
    publishToWeb,
  });

  const handleSaveDraft = async () => {
    setBusyAction('draft');
    try {
      const res = await saveNewsletterDraft(token, currentPayload());
      setEditingId(res.campaign.id);
      setCampaigns(res.campaigns);
      onNotify('ok', `Brouillon ${res.campaign.id} enregistré.`);
    } catch (err: unknown) {
      const e = err as Error;
      onNotify('err', e?.message || 'Erreur lors de la sauvegarde.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleSendTest = async () => {
    if (!testEmail.trim().includes('@')) {
      onNotify('err', 'Indiquez une adresse e-mail de test valide.');
      return;
    }
    setBusyAction('test');
    try {
      await sendNewsletterCampaign(token, { ...currentPayload(), testEmail: testEmail.trim() });
      onNotify('ok', `Newsletter de test envoyée vers ${testEmail.trim()} depuis newsletter@${BRAND.domain} !`);
    } catch (err: unknown) {
      const e = err as Error & { detail?: string };
      onNotify('err', `${e?.message || 'Échec du test'}${e?.detail ? ` (${e.detail})` : ''}`);
    } finally {
      setBusyAction(null);
    }
  };

  const handleBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    const count = activeSubscribers.length;
    if (
      !window.confirm(
        count > 0
          ? `Envoyer cette newsletter à ${count} abonné(s) actif(s) depuis newsletter@${BRAND.domain} ?`
          : 'Aucun abonné actif pour le moment. Publier uniquement sur la page publique nodexia.cv/newsletter ?'
      )
    ) {
      return;
    }
    setBusyAction('send');
    try {
      const res = await sendNewsletterCampaign(token, currentPayload());
      if (res.campaigns) setCampaigns(res.campaigns);
      resetComposer();
      onNotify(
        'ok',
        `Newsletter envoyée à ${res.sentCount || 0} abonné(s)${
          res.failedCount ? ` (${res.failedCount} échec(s))` : ''
        } !`
      );
      setSubTab('history');
    } catch (err: unknown) {
      const e2 = err as Error & { detail?: string };
      onNotify('err', `${e2?.message || 'Échec de l’envoi'}${e2?.detail ? ` (${e2.detail})` : ''}`);
    } finally {
      setBusyAction(null);
    }
  };

  const handleAddSub = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubEmail.trim()) return;
    setAddingSub(true);
    try {
      const res = await addNewsletterSubscriber(token, newSubEmail.trim(), newSubName.trim());
      setSubscribers(res.subscribers);
      setNewSubEmail('');
      setNewSubName('');
      onNotify('ok', 'Abonné ajouté à la liste.');
    } catch (err: unknown) {
      const e2 = err as Error;
      onNotify('err', e2?.message || 'Ajout impossible.');
    } finally {
      setAddingSub(false);
    }
  };

  const handleDeleteSub = async (email: string) => {
    if (!window.confirm(`Retirer ${email} de la liste des abonnés ?`)) return;
    try {
      const res = await deleteNewsletterSubscriber(token, email);
      setSubscribers(res.subscribers);
      onNotify('ok', `${email} supprimé.`);
    } catch (err: unknown) {
      const e2 = err as Error;
      onNotify('err', e2?.message || 'Suppression impossible.');
    }
  };

  const handleExportCsv = () => {
    const header = 'email,nom,statut,source,date_inscription';
    const rows = subscribers.map((s) =>
      [s.email, s.name, s.status, s.source, s.subscribedAt]
        .map((v) => `"${String(v || '').replace(/"/g, '""')}"`)
        .join(',')
    );
    const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `abonnes-newsletter-nodexia-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDeleteCampaign = async (id: string) => {
    if (!window.confirm('Supprimer cette édition de l’historique (et de la page publique) ?')) return;
    try {
      const res = await deleteNewsletterCampaign(token, id);
      setCampaigns(res.campaigns);
      onNotify('ok', 'Édition supprimée.');
    } catch (err: unknown) {
      const e2 = err as Error;
      onNotify('err', e2?.message || 'Suppression impossible.');
    }
  };

  return (
    <div className="space-y-5">
      {/* KPI & SOUS-ONGLETS */}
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
            Éditions envoyées
          </div>
          <div className="font-display font-black text-2xl sm:text-3xl text-sun mt-1">
            {campaigns.filter((c) => c.status === 'sent').length}
          </div>
        </div>
        <div className="nx-card p-4">
          <div className="text-[11px] font-display font-black uppercase tracking-wider nx-muted">
            Expéditeur actif
          </div>
          <div className="font-bold text-xs sm:text-sm text-ink mt-2 break-all">
            newsletter@{BRAND.domain}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSubTab('composer')}
            className={`px-3.5 py-2 rounded-full border-[3px] border-ink text-xs font-display font-black uppercase tracking-wider inline-flex items-center gap-1.5 ${
              subTab === 'composer' ? 'bg-sun text-[#151515]' : 'bg-paper text-ink'
            }`}
          >
            <Newspaper className="w-3.5 h-3.5" />
            Créer une newsletter
          </button>
          <button
            type="button"
            onClick={() => setSubTab('subscribers')}
            className={`px-3.5 py-2 rounded-full border-[3px] border-ink text-xs font-display font-black uppercase tracking-wider inline-flex items-center gap-1.5 ${
              subTab === 'subscribers' ? 'bg-mint text-[#151515]' : 'bg-paper text-ink'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            Abonnés ({activeSubscribers.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('history')}
            className={`px-3.5 py-2 rounded-full border-[3px] border-ink text-xs font-display font-black uppercase tracking-wider inline-flex items-center gap-1.5 ${
              subTab === 'history' ? 'bg-sky text-[#151515]' : 'bg-paper text-ink'
            }`}
          >
            <Mail className="w-3.5 h-3.5" />
            Éditions ({campaigns.length})
          </button>
        </div>

        <a
          href={`https://${BRAND.domain}/newsletter`}
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs font-bold underline nx-muted hover:text-ink"
        >
          Ouvrir la page publique /newsletter ↗
        </a>
      </div>

      {/* ================================================================= */}
      {/* SOUS-ONGLET 1 : ÉDITEUR RICHE + APERÇU EN DIRECT                  */}
      {/* ================================================================= */}
      {subTab === 'composer' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form onSubmit={handleBroadcast} className="min-w-0 lg:col-span-7 nx-card p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="nx-title text-lg">
                {editingId ? `Éditer ${editingId}` : 'Nouvelle newsletter'}
              </h2>
              {editingId && (
                <button type="button" onClick={resetComposer} className="text-xs font-bold underline nx-muted">
                  Nouveau brouillon
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2 min-w-0">
                <label htmlFor="nl-subject" className="block text-xs font-bold mb-1">
                  Objet de l’e-mail *
                </label>
                <input
                  id="nl-subject"
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Ex : Découvrez Kazilangu + nos nouvelles offres !"
                  className="nx-input !py-2 !text-sm"
                />
              </div>
              <div className="min-w-0">
                <label htmlFor="nl-tag" className="block text-xs font-bold mb-1">
                  Badge / Étiquette
                </label>
                <input
                  id="nl-tag"
                  type="text"
                  value={tag}
                  onChange={(e) => setTag(e.target.value)}
                  placeholder="Nouveauté, Promo…"
                  className="nx-input !py-2 !text-sm"
                />
              </div>
            </div>

            <div>
              <label htmlFor="nl-title" className="block text-xs font-bold mb-1">
                Grand titre dans la newsletter *
              </label>
              <input
                id="nl-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex : Kazilangu est en ligne — créez votre CV en 2 min !"
                className="nx-input !py-2 !text-sm"
              />
            </div>

            <div>
              <label htmlFor="nl-cover" className="block text-xs font-bold mb-1">
                Lien d’image de couverture (URL https://…)
              </label>
              <input
                id="nl-cover"
                type="url"
                value={coverImageUrl}
                onChange={(e) => setCoverImageUrl(e.target.value)}
                placeholder="https://nodexia.cv/projets/kazilangu/kazilangu-1600.webp"
                className="nx-input !py-2 !text-sm"
              />
            </div>

            <div>
              <label htmlFor="nl-intro" className="block text-xs font-bold mb-1">
                Accroche en gras (optionnel)
              </label>
              <input
                id="nl-intro"
                type="text"
                value={intro}
                onChange={(e) => setIntro(e.target.value)}
                placeholder="Une phrase forte qui résume cette édition…"
                className="nx-input !py-2 !text-sm"
              />
            </div>

            <div>
              <label htmlFor="nl-body" className="block text-xs font-bold mb-1">
                Texte principal (sautez une ligne pour chaque paragraphe) *
              </label>
              <textarea
                id="nl-body"
                rows={6}
                required
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Rédigez le contenu de votre newsletter ici…"
                className="nx-input !text-sm resize-y"
              />
            </div>

            {/* BLOCS IMAGES SUPPLÉMENTAIRES */}
            <div className="pt-3 border-t-2 border-ink/15 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-display font-black uppercase tracking-wider inline-flex items-center gap-1.5">
                  <ImageIcon className="w-4 h-4" />
                  Images additionnelles ({images.length})
                </span>
                <button
                  type="button"
                  onClick={() => setImages((prev) => [...prev, { url: '', caption: '', linkUrl: '' }])}
                  className="px-3 py-1 rounded-full border-2 border-ink bg-mist text-xs font-bold inline-flex items-center gap-1 hover:bg-sun hover:text-[#151515]"
                >
                  <Plus className="w-3.5 h-3.5" /> Ajouter une image
                </button>
              </div>
              {images.map((im, idx) => (
                <div key={idx} className="rounded-xl border-2 border-ink/25 bg-mist p-3 space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-bold">
                    <span>Image #{idx + 1}</span>
                    <button
                      type="button"
                      onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-coral underline"
                    >
                      Retirer
                    </button>
                  </div>
                  <input
                    type="url"
                    value={im.url}
                    onChange={(e) =>
                      setImages((prev) => prev.map((x, i) => (i === idx ? { ...x, url: e.target.value } : x)))
                    }
                    placeholder="Lien de l'image (https://...)"
                    className="nx-input !py-1.5 !text-xs"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={im.caption || ''}
                      onChange={(e) =>
                        setImages((prev) => prev.map((x, i) => (i === idx ? { ...x, caption: e.target.value } : x)))
                      }
                      placeholder="Légende (optionnel)"
                      className="nx-input !py-1.5 !text-xs"
                    />
                    <input
                      type="url"
                      value={im.linkUrl || ''}
                      onChange={(e) =>
                        setImages((prev) => prev.map((x, i) => (i === idx ? { ...x, linkUrl: e.target.value } : x)))
                      }
                      placeholder="Lien au clic sur l'image (optionnel)"
                      className="nx-input !py-1.5 !text-xs"
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* BLOCS BOUTONS & LIENS */}
            <div className="pt-3 border-t-2 border-ink/15 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-display font-black uppercase tracking-wider inline-flex items-center gap-1.5">
                  <Link2 className="w-4 h-4" />
                  Boutons d’action ({buttons.length})
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setButtons((prev) => [...prev, { label: '', url: 'https://', style: 'primary' }])
                  }
                  className="px-3 py-1 rounded-full border-2 border-ink bg-mist text-xs font-bold inline-flex items-center gap-1 hover:bg-mint hover:text-[#151515]"
                >
                  <Plus className="w-3.5 h-3.5" /> Ajouter un bouton
                </button>
              </div>
              {buttons.map((b, idx) => (
                <div key={idx} className="rounded-xl border-2 border-ink/25 bg-mist p-3 space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-bold">
                    <span>Bouton #{idx + 1}</span>
                    <button
                      type="button"
                      onClick={() => setButtons((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-coral underline"
                    >
                      Retirer
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                    <input
                      type="text"
                      value={b.label}
                      onChange={(e) =>
                        setButtons((prev) => prev.map((x, i) => (i === idx ? { ...x, label: e.target.value } : x)))
                      }
                      placeholder="Texte du bouton"
                      className="nx-input !py-1.5 !text-xs sm:col-span-4"
                    />
                    <input
                      type="url"
                      value={b.url}
                      onChange={(e) =>
                        setButtons((prev) => prev.map((x, i) => (i === idx ? { ...x, url: e.target.value } : x)))
                      }
                      placeholder="Lien https://..."
                      className="nx-input !py-1.5 !text-xs sm:col-span-5"
                    />
                    <select
                      value={b.style || 'primary'}
                      onChange={(e) =>
                        setButtons((prev) =>
                          prev.map((x, i) =>
                            i === idx ? { ...x, style: e.target.value as 'primary' | 'secondary' } : x
                          )
                        )
                      }
                      className="nx-input !py-1.5 !text-xs sm:col-span-3"
                    >
                      <option value="primary">Principal</option>
                      <option value="secondary">Secondaire</option>
                    </select>
                  </div>
                </div>
              ))}
            </div>

            <label className="flex items-center gap-2 text-xs font-bold cursor-pointer pt-2">
              <input
                type="checkbox"
                checked={publishToWeb}
                onChange={(e) => setPublishToWeb(e.target.checked)}
                className="w-4 h-4 accent-sun"
              />
              <span>Publier aussi cette édition dans l’archive publique (nodexia.cv/newsletter)</span>
            </label>

            {/* ENVOI TEST */}
            <div className="rounded-2xl border-2 border-ink/25 bg-mist p-3.5 space-y-2">
              <div className="text-xs font-bold">Tester le rendu dans votre boîte avant envoi global :</div>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="email"
                  value={testEmail}
                  onChange={(e) => setTestEmail(e.target.value)}
                  placeholder="votre-email@gmail.com"
                  className="nx-input !py-2 !text-xs flex-1 min-w-0"
                />
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() => void handleSendTest()}
                  className="nx-btn nx-btn-ghost !py-2 !px-4 !text-xs shrink-0"
                >
                  {busyAction === 'test' ? 'Envoi…' : 'Envoyer un test'}
                </button>
              </div>
            </div>

            {/* ACTIONS PRINCIPALES */}
            <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => void handleSaveDraft()}
                className="nx-btn nx-btn-ghost !py-3 !text-xs sm:flex-1"
              >
                <Save className="w-4 h-4" />
                {busyAction === 'draft' ? 'Sauvegarde…' : 'Enregistrer brouillon'}
              </button>
              <button
                type="submit"
                disabled={busyAction !== null}
                className="nx-btn nx-btn-primary !py-3 !text-xs sm:flex-[1.5]"
              >
                <Send className="w-4 h-4" />
                {busyAction === 'send'
                  ? 'Envoi en cours…'
                  : `Envoyer à ${activeSubscribers.length} abonné(s)`}
              </button>
            </div>
          </form>

          {/* APERÇU EN DIRECT DU MAIL */}
          <div className="min-w-0 lg:col-span-5 space-y-2.5 lg:sticky lg:top-28">
            <div className="text-xs font-display font-black uppercase tracking-wider inline-flex items-center gap-1.5 nx-muted">
              <Eye className="w-4 h-4" />
              Aperçu réel de l’e-mail
            </div>
            <div className="rounded-2xl border-[3px] border-[#161616] overflow-hidden bg-white text-[#161616] shadow-lg">
              <div className="bg-[#131314] px-5 py-4 border-b-4 border-[#FFC857] flex items-center justify-between gap-2">
                <span className="font-display font-black uppercase tracking-widest text-sm text-[#F8F7F4]">
                  {BRAND.name}
                </span>
                <span className="text-[11px] font-bold text-[#FFC857]">Newsletter</span>
              </div>
              <div className="p-5 space-y-3.5 text-sm">
                {tag && (
                  <span className="inline-block px-3 py-0.5 rounded-full bg-[#FFC857] text-[#151515] text-[10px] font-black uppercase tracking-wider">
                    {tag}
                  </span>
                )}
                <h3 className="font-display font-black text-xl leading-tight">
                  {title || 'Titre de votre newsletter'}
                </h3>
                {coverImageUrl && (
                  <img
                    src={coverImageUrl}
                    alt="Couverture"
                    className="w-full rounded-xl border-2 border-[#161616] object-cover max-h-52"
                  />
                )}
                <p className="font-bold text-xs">Bonjour Prénom,</p>
                {intro && <p className="font-bold text-sm leading-relaxed">{intro}</p>}
                <div className="text-xs leading-relaxed text-[#27272A] whitespace-pre-wrap">
                  {body || 'Votre texte apparaîtra ici en temps réel…'}
                </div>

                {images
                  .filter((i) => i.url.trim())
                  .map((im, idx) => (
                    <div key={idx} className="space-y-1">
                      <img
                        src={im.url}
                        alt={im.caption || 'Visuel'}
                        className="w-full rounded-xl border border-[#E4E4E7] object-cover max-h-44"
                      />
                      {im.caption && <p className="text-[11px] text-[#52525B] italic">{im.caption}</p>}
                    </div>
                  ))}

                {buttons.filter((b) => b.label.trim() && b.url.trim()).length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-2">
                    {buttons
                      .filter((b) => b.label.trim() && b.url.trim())
                      .map((b, idx) => (
                        <span
                          key={idx}
                          className={`inline-block px-4 py-2 rounded-full border-2 border-[#161616] text-xs font-extrabold ${
                            b.style === 'secondary'
                              ? 'bg-white text-[#161616]'
                              : 'bg-[#FFC857] text-[#151515]'
                          }`}
                        >
                          {b.label}
                        </span>
                      ))}
                  </div>
                )}
              </div>
              <div className="bg-[#F6F4F0] px-5 py-3 border-t border-[#E2DED6] text-[10px] text-[#52525B]">
                Envoyé par newsletter@{BRAND.domain} · Lien de désinscription automatique inclus
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* SOUS-ONGLET 2 : LISTE DES ABONNÉS INSCRITS PAR E-MAIL             */}
      {/* ================================================================= */}
      {subTab === 'subscribers' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form onSubmit={handleAddSub} className="min-w-0 lg:col-span-4 nx-card p-5 space-y-3">
            <h2 className="nx-title text-base inline-flex items-center gap-2">
              <UserPlus className="w-4 h-4" />
              Ajouter un abonné
            </h2>
            <div>
              <label htmlFor="sub-email" className="block text-xs font-bold mb-1">
                E-mail *
              </label>
              <input
                id="sub-email"
                type="email"
                required
                value={newSubEmail}
                onChange={(e) => setNewSubEmail(e.target.value)}
                placeholder="client@exemple.com"
                className="nx-input !py-2 !text-sm"
              />
            </div>
            <div>
              <label htmlFor="sub-name" className="block text-xs font-bold mb-1">
                Nom / Prénom (optionnel)
              </label>
              <input
                id="sub-name"
                type="text"
                value={newSubName}
                onChange={(e) => setNewSubName(e.target.value)}
                placeholder="Ex : Sarah"
                className="nx-input !py-2 !text-sm"
              />
            </div>
            <button type="submit" disabled={addingSub} className="nx-btn nx-btn-primary w-full !py-2.5 !text-xs">
              <Plus className="w-4 h-4" />
              {addingSub ? 'Ajout…' : 'Ajouter à la liste'}
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={subscribers.length === 0}
              className="nx-btn nx-btn-ghost w-full !py-2.5 !text-xs disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              Exporter en CSV ({subscribers.length})
            </button>
          </form>

          <div className="min-w-0 lg:col-span-8 nx-card p-5 space-y-4">
            <div className="relative">
              <Search className="w-4 h-4 nx-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={subSearch}
                onChange={(e) => setSubSearch(e.target.value)}
                placeholder="Rechercher un abonné par e-mail ou nom…"
                className="nx-input !py-2 !pl-9 !text-sm"
              />
            </div>

            {loading ? (
              <p className="text-xs nx-muted">Chargement…</p>
            ) : filteredSubscribers.length === 0 ? (
              <p className="text-sm nx-muted text-center py-8">
                Aucun abonné trouvé. Toute inscription depuis nodexia.cv/newsletter apparaîtra ici automatiquement.
              </p>
            ) : (
              <div className="space-y-2">
                {filteredSubscribers.map((s) => (
                  <div
                    key={s.email}
                    className="rounded-xl border-2 border-ink/20 bg-mist p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-sm break-all">{s.email}</div>
                      <div className="nx-muted text-[11px]">
                        {s.name ? `${s.name} · ` : ''}
                        Source : {s.source} · {formatDateFr(s.subscribedAt)}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`px-2 py-0.5 rounded-full border border-ink text-[10px] font-black uppercase ${
                          s.status === 'active' ? 'bg-mint text-[#151515]' : 'bg-paper nx-muted'
                        }`}
                      >
                        {s.status === 'active' ? 'Actif' : 'Désinscrit'}
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleDeleteSub(s.email)}
                        className="p-1.5 rounded-lg border border-coral text-coral hover:bg-coral hover:text-[#151515]"
                        title="Supprimer"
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
      {/* SOUS-ONGLET 3 : HISTORIQUE & BROUILLONS                           */}
      {/* ================================================================= */}
      {subTab === 'history' && (
        <div className="space-y-3">
          {campaigns.length === 0 ? (
            <div className="nx-card p-10 text-center text-sm nx-muted">
              Aucune édition enregistrée pour le moment.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {campaigns.map((c) => (
                <div key={c.id} className="nx-card p-4 sm:p-5 flex flex-col justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`px-2.5 py-0.5 rounded-full border-2 border-ink text-[10px] font-black uppercase ${
                          c.status === 'sent' ? 'bg-mint text-[#151515]' : 'bg-sun text-[#151515]'
                        }`}
                      >
                        {c.status === 'sent' ? `Envoyée (${c.sentCount})` : 'Brouillon'}
                      </span>
                      <span className="text-[11px] nx-muted">{formatDateFr(c.sentAt || c.updatedAt)}</span>
                    </div>
                    <h3 className="font-display font-black text-base">{c.title}</h3>
                    <p className="text-xs nx-muted">Objet : {c.subject}</p>
                    <p className="text-xs nx-muted line-clamp-2">{c.body}</p>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-2 border-t border-ink/15 text-xs font-bold">
                    <button
                      type="button"
                      onClick={() => loadCampaignIntoComposer(c, c.status === 'sent')}
                      className="px-3 py-1.5 rounded-lg border-2 border-ink bg-mist hover:bg-ink hover:text-paper"
                    >
                      {c.status === 'sent' ? 'Dupliquer' : 'Continuer'}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteCampaign(c.id)}
                      className="ml-auto px-3 py-1.5 rounded-lg border-2 border-coral text-coral bg-mist hover:bg-coral hover:text-[#151515]"
                    >
                      Supprimer
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
