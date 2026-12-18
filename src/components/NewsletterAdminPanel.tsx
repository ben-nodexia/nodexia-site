import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  Eye,
  ImagePlus,
  Loader2,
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
import { compressImageForEmail, formatBytesFr } from '../lib/imageCompressor';
import {
  addNewsletterSubscriber,
  deleteNewsletterCampaign,
  deleteNewsletterSubscriber,
  fetchNewsletterCampaigns,
  fetchNewsletterSubscribers,
  saveNewsletterDraft,
  sendNewsletterCampaign,
  uploadMediaFile,
  type EmailContentBlock,
  type NewsletterCampaign,
  type NewsletterSubscriber,
} from '../lib/mailApi';
import RichEmailBlockEditor, { createDefaultTextBlock, RichBlocksPreview } from './RichEmailBlockEditor';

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

function legacyCampaignToBlocks(c: NewsletterCampaign): EmailContentBlock[] {
  if (c.blocks && c.blocks.length > 0) return c.blocks;
  const list: EmailContentBlock[] = [];
  if (c.body) list.push({ id: `txt_${c.id}`, type: 'text', text: c.body, align: 'left' });
  (c.images || []).forEach((im, idx) => {
    list.push({
      id: `img_${idx}`,
      type: 'image',
      url: im.url,
      widthPct: 100,
      align: 'center',
      rounded: true,
      caption: im.caption,
      linkUrl: im.linkUrl,
    });
  });
  (c.buttons || []).forEach((b, idx) => {
    list.push({
      id: `btn_${idx}`,
      type: 'button',
      label: b.label,
      url: b.url,
      style: b.style || 'primary',
      align: 'left',
    });
  });
  return list.length > 0 ? list : [createDefaultTextBlock('')];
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
  const [coverImageUrl, setCoverImageUrl] = useState('');
  const [uploadingCover, setUploadingCover] = useState(false);
  const [blocks, setBlocks] = useState<EmailContentBlock[]>([
    createDefaultTextBlock(''),
    {
      id: 'btn_init',
      type: 'button',
      label: 'Découvrir sur nodexia.cv',
      url: 'https://nodexia.cv',
      style: 'primary',
      align: 'left',
    },
  ]);
  const [publishToWeb, setPublishToWeb] = useState(true);
  const [testEmail, setTestEmail] = useState('');
  const [busyAction, setBusyAction] = useState<'draft' | 'test' | 'send' | null>(null);
  const coverInputRef = useRef<HTMLInputElement | null>(null);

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
      onNotify('err', (err as Error)?.message || 'Impossible de charger la newsletter.');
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
    setCoverImageUrl('');
    setBlocks([
      createDefaultTextBlock(''),
      {
        id: `btn_${Date.now()}`,
        type: 'button',
        label: 'Découvrir sur nodexia.cv',
        url: 'https://nodexia.cv',
        style: 'primary',
        align: 'left',
      },
    ]);
    setPublishToWeb(true);
  };

  const loadCampaignIntoComposer = (c: NewsletterCampaign, asCopy = false) => {
    setEditingId(asCopy ? undefined : c.id);
    setSubject(c.subject);
    setTag(c.tag || 'Actualités');
    setTitle(c.title);
    setIntro(c.intro);
    setCoverImageUrl(c.coverImageUrl || '');
    setBlocks(legacyCampaignToBlocks(c));
    setPublishToWeb(c.publishToWeb !== false);
    setSubTab('composer');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleUploadCover = async (file: File) => {
    setUploadingCover(true);
    try {
      const compressed = await compressImageForEmail(file, { maxWidth: 1200, targetMaxBytes: 220 * 1024 });
      const item = await uploadMediaFile(token, compressed.file);
      setCoverImageUrl(item.url);
      onNotify(
        'ok',
        `Bannière importée (${formatBytesFr(compressed.originalSize)} → ${formatBytesFr(compressed.compressedSize)})`
      );
    } catch (err: unknown) {
      onNotify('err', (err as Error)?.message || 'Échec de l’import de la bannière.');
    } finally {
      setUploadingCover(false);
    }
  };

  const currentPayload = () => ({
    id: editingId,
    subject: subject.trim(),
    tag: tag.trim(),
    title: title.trim() || subject.trim(),
    intro: intro.trim(),
    body: '',
    coverImageUrl: coverImageUrl.trim(),
    images: [],
    buttons: [],
    blocks,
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
      onNotify('err', (err as Error)?.message || 'Erreur lors de la sauvegarde.');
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
          : 'Aucun abonné actif. Publier uniquement sur la page publique nodexia.cv/newsletter ?'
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
      onNotify('ok', 'Abonné ajouté.');
    } catch (err: unknown) {
      onNotify('err', (err as Error)?.message || 'Ajout impossible.');
    } finally {
      setAddingSub(false);
    }
  };

  const handleDeleteSub = async (email: string) => {
    if (!window.confirm(`Retirer ${email} de la liste ?`)) return;
    try {
      const res = await deleteNewsletterSubscriber(token, email);
      setSubscribers(res.subscribers);
      onNotify('ok', `${email} supprimé.`);
    } catch (err: unknown) {
      onNotify('err', (err as Error)?.message || 'Suppression impossible.');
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
    if (!window.confirm('Supprimer cette édition ?')) return;
    try {
      const res = await deleteNewsletterCampaign(token, id);
      setCampaigns(res.campaigns);
      onNotify('ok', 'Édition supprimée.');
    } catch (err: unknown) {
      onNotify('err', (err as Error)?.message || 'Suppression impossible.');
    }
  };

  return (
    <div className="space-y-5">
      {/* KPI */}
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

      {/* SOUS-ONGLETS */}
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
            Éditeur Newsletter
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
          Page publique /newsletter ↗
        </a>
      </div>

      {/* COMPOSER VISUEL PAR BLOCS */}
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
                  placeholder="Ex : Découvrez nos dernières nouveautés !"
                  className="nx-input !py-2 !text-sm"
                />
              </div>
              <div className="min-w-0">
                <label htmlFor="nl-tag" className="block text-xs font-bold mb-1">
                  Badge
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
                Grand titre *
              </label>
              <input
                id="nl-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Titre principal affiché en haut de la newsletter"
                className="nx-input !py-2 !text-sm"
              />
            </div>

            {/* BANNIÈRE DE COUVERTURE AVEC IMPORT PHOTO R2 */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold">Bannière de couverture (optionnel)</label>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={uploadingCover}
                  onClick={() => coverInputRef.current?.click()}
                  className="px-3 py-2 rounded-xl border-2 border-ink bg-sun text-[#151515] text-xs font-black inline-flex items-center gap-1.5"
                >
                  {uploadingCover ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <ImagePlus className="w-4 h-4" />
                  )}
                  {uploadingCover ? 'Compression…' : 'Importer une bannière'}
                </button>
                <input
                  ref={coverInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = '';
                    if (f) void handleUploadCover(f);
                  }}
                />
                {coverImageUrl && (
                  <button
                    type="button"
                    onClick={() => setCoverImageUrl('')}
                    className="px-3 py-2 rounded-xl border-2 border-coral text-coral text-xs font-bold"
                  >
                    Retirer la bannière
                  </button>
                )}
              </div>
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
                placeholder="Phrase d'introduction courte…"
                className="nx-input !py-2 !text-sm"
              />
            </div>

            {/* ÉDITEUR VISUEL PAR BLOCS (TEXTE, PHOTOS R2 REDIMENSIONNABLES, BOUTONS, DÉPLACEMENT) */}
            <RichEmailBlockEditor
              token={token}
              blocks={blocks}
              onChange={setBlocks}
              onNotify={onNotify}
            />

            <label className="flex items-center gap-2 text-xs font-bold cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={publishToWeb}
                onChange={(e) => setPublishToWeb(e.target.checked)}
                className="w-4 h-4 accent-sun"
              />
              <span>Publier aussi sur la page publique nodexia.cv/newsletter</span>
            </label>

            {/* TEST */}
            <div className="rounded-2xl border-2 border-ink/25 bg-mist p-3.5 space-y-2">
              <div className="text-xs font-bold">Tester le rendu dans votre boîte mail avant envoi global :</div>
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

            <div className="flex flex-col sm:flex-row gap-2.5">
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

          {/* APERÇU RÉEL DE L'E-MAIL */}
          <div className="min-w-0 lg:col-span-5 space-y-2.5 lg:sticky lg:top-28">
            <div className="text-xs font-display font-black uppercase tracking-wider inline-flex items-center gap-1.5 nx-muted">
              <Eye className="w-4 h-4" />
              Aperçu réel (Gmail / Outlook / Mobile)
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
                    alt="Bannière"
                    className="w-full rounded-xl border-2 border-[#161616] object-cover max-h-52"
                  />
                )}
                <p className="font-bold text-xs">Bonjour Prénom,</p>
                {intro && <p className="font-bold text-sm leading-relaxed">{intro}</p>}
                <RichBlocksPreview blocks={blocks} />
              </div>
              <div className="bg-[#F6F4F0] px-5 py-3 border-t border-[#E2DED6] text-[10px] text-[#52525B]">
                Envoyé par newsletter@{BRAND.domain} · Désinscription en 1 clic incluse
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ABONNÉS */}
      {subTab === 'subscribers' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form onSubmit={handleAddSub} className="min-w-0 lg:col-span-4 nx-card p-5 space-y-3">
            <h2 className="nx-title text-base inline-flex items-center gap-2">
              <UserPlus className="w-4 h-4" />
              Ajouter un abonné
            </h2>
            <input
              type="email"
              required
              value={newSubEmail}
              onChange={(e) => setNewSubEmail(e.target.value)}
              placeholder="client@exemple.com *"
              className="nx-input !py-2 !text-sm"
            />
            <input
              type="text"
              value={newSubName}
              onChange={(e) => setNewSubName(e.target.value)}
              placeholder="Prénom (optionnel)"
              className="nx-input !py-2 !text-sm"
            />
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
              Exporter CSV ({subscribers.length})
            </button>
          </form>

          <div className="min-w-0 lg:col-span-8 nx-card p-5 space-y-4">
            <div className="relative">
              <Search className="w-4 h-4 nx-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={subSearch}
                onChange={(e) => setSubSearch(e.target.value)}
                placeholder="Rechercher un abonné…"
                className="nx-input !py-2 !pl-9 !text-sm"
              />
            </div>
            {loading ? (
              <p className="text-xs nx-muted">Chargement…</p>
            ) : filteredSubscribers.length === 0 ? (
              <p className="text-sm nx-muted text-center py-8">Aucun abonné trouvé.</p>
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
                        {s.source} · {formatDateFr(s.subscribedAt)}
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

      {/* HISTORIQUE */}
      {subTab === 'history' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {campaigns.length === 0 ? (
            <div className="md:col-span-2 nx-card p-10 text-center text-sm nx-muted">
              Aucune édition enregistrée pour le moment.
            </div>
          ) : (
            campaigns.map((c) => (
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
            ))
          )}
        </div>
      )}
    </div>
  );
}
