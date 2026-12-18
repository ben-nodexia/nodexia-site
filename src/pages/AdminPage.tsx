import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Archive,
  ArrowLeft,
  CheckCircle2,
  ClipboardList,
  Eye,
  Inbox,
  KeyRound,
  LogOut,
  Mail,
  MailOpen,
  MessageCircle,
  Newspaper,
  PenSquare,
  Plus,
  RefreshCw,
  Search,
  Send,
  Settings2,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import Logo from '../components/Logo';
import ThemeToggle from '../components/ThemeToggle';
import NewsletterAdminPanel from '../components/NewsletterAdminPanel';
import RichEmailBlockEditor, { createDefaultTextBlock, RichBlocksPreview } from '../components/RichEmailBlockEditor';
import { BRAND } from '../lib/brand';
import {
  createOrder,
  deleteMailbox,
  deleteMessage,
  deleteOrder,
  fetchMailboxes,
  fetchMessages,
  fetchOrders,
  fetchWorkerHealth,
  loadSavedSession,
  loginWithKey,
  saveSession,
  sendMailMessage,
  toggleMailbox,
  updateMessageStatus,
  updateOrder,
  upsertMailbox,
  type MailboxItem,
  type EmailContentBlock,
  type MailMessage,
  type MailSession,
  type OrderItem,
  type OrderStatus,
} from '../lib/mailApi';

type MainTab = 'orders' | 'inbox' | 'compose' | 'newsletter' | 'mailboxes';
type FilterMode = 'all' | 'unread' | 'inbound' | 'outbound' | 'archived';

const SERVICE_PRESETS = [
  'Vitrine Basic',
  'Vitrine Pro',
  'E-commerce',
  "Site d'entreprise",
  'Site pour école / formation',
  'Application mobile',
  'Application web',
  'Système sur mesure / automatisation',
  'Amélioration & maintenance',
  'Autre',
];

const ORDER_STATUS_META: Record<OrderStatus, { label: string; badgeClass: string }> = {
  nouvelle: { label: 'Nouvelle', badgeClass: 'bg-coral text-[#151515]' },
  devis: { label: 'Devis envoyé', badgeClass: 'bg-sun text-[#151515]' },
  en_cours: { label: 'En cours', badgeClass: 'bg-sky text-[#151515]' },
  livree: { label: 'Livrée', badgeClass: 'bg-mint text-[#151515]' },
  annulee: { label: 'Annulée', badgeClass: 'bg-mist nx-muted' },
};

function formatDateFr(iso: string): string {
  try {
    return new Date(iso).toLocaleString('fr-FR', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

function buildClientWhatsappUrl(phone: string, text: string): string | null {
  const digits = phone.replace(/[^0-9]/g, '');
  if (digits.length < 7) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

export default function AdminPage() {
  const [session, setSession] = useState<MailSession | null>(() => loadSavedSession());
  const [loginKey, setLoginKey] = useState('');
  const [loginBox, setLoginBox] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  const [tab, setTab] = useState<MainTab>('orders');
  const [mailboxes, setMailboxes] = useState<MailboxItem[]>([]);
  const [maxMailboxes, setMaxMailboxes] = useState(20);
  const [messages, setMessages] = useState<MailMessage[]>([]);
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [resendConfigured, setResendConfigured] = useState(true);

  // Filtres Messagerie
  const [selectedMailbox, setSelectedMailbox] = useState<string>('all');
  const [filterMode, setFilterMode] = useState<FilterMode>('all');
  const [searchText, setSearchText] = useState('');
  const [selectedMessageKey, setSelectedMessageKey] = useState<string | null>(null);

  // Filtres & Formulaire Commandes
  const [orderFilter, setOrderFilter] = useState<'all' | OrderStatus>('all');
  const [orderSearch, setOrderSearch] = useState('');
  const [editingOrderKey, setEditingOrderKey] = useState<string | null>(null);
  const [showOrderForm, setShowOrderForm] = useState(false);
  const [ordClientName, setOrdClientName] = useState('');
  const [ordClientEmail, setOrdClientEmail] = useState('');
  const [ordClientWhatsapp, setOrdClientWhatsapp] = useState('');
  const [ordService, setOrdService] = useState('Vitrine Pro');
  const [ordDescription, setOrdDescription] = useState('');
  const [ordAmount, setOrdAmount] = useState('');
  const [ordDeposit, setOrdDeposit] = useState('');
  const [ordCurrency, setOrdCurrency] = useState<'USD' | 'CDF' | 'EUR'>('USD');
  const [ordStatus, setOrdStatus] = useState<OrderStatus>('nouvelle');
  const [ordSource, setOrdSource] = useState<'whatsapp' | 'site_web' | 'direct'>('whatsapp');
  const [ordDeadline, setOrdDeadline] = useState('');
  const [ordNotes, setOrdNotes] = useState('');
  const [savingOrder, setSavingOrder] = useState(false);

  const [loadingData, setLoadingData] = useState(false);
  const [toastMsg, setToastMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  // Réponse rapide inline
  const [replyFromBox, setReplyFromBox] = useState('contact');
  const [replyBody, setReplyBody] = useState('');
  const [sendingReply, setSendingReply] = useState(false);

  // Formulaire nouveau message riche (Texte + Photos R2 + Boutons déplaçables)
  const [composeFrom, setComposeFrom] = useState('contact');
  const [composeTo, setComposeTo] = useState('');
  const [composeToName, setComposeToName] = useState('');
  const [composeSubject, setComposeSubject] = useState('');
  const [composeBlocks, setComposeBlocks] = useState<EmailContentBlock[]>(() => [createDefaultTextBlock('')]);
  const [sendingCompose, setSendingCompose] = useState(false);

  // Formulaire gestion des 20 boîtes (Admin)
  const [boxLocal, setBoxLocal] = useState('');
  const [boxDisplay, setBoxDisplay] = useState('');
  const [boxRole, setBoxRole] = useState('');
  const [boxAccessKey, setBoxAccessKey] = useState('');
  const [boxIsNoReply, setBoxIsNoReply] = useState(false);
  const [savingBox, setSavingBox] = useState(false);
  const [healthInfo, setHealthInfo] = useState<string | null>(null);

  const notify = useCallback((kind: 'ok' | 'err', text: string) => {
    setToastMsg({ kind, text });
    window.setTimeout(() => {
      setToastMsg((cur) => (cur?.text === text ? null : cur));
    }, 5000);
  }, []);

  const handleLogout = useCallback(() => {
    saveSession(null);
    setSession(null);
    setMailboxes([]);
    setMessages([]);
    setOrders([]);
    setSelectedMessageKey(null);
  }, []);

  const refreshAll = useCallback(
    async (activeSession: MailSession) => {
      setLoadingData(true);
      try {
        const [mbRes, msgRes, ordRes] = await Promise.all([
          fetchMailboxes(activeSession.token),
          fetchMessages(activeSession.token, 'all'),
          activeSession.role === 'admin'
            ? fetchOrders(activeSession.token)
            : Promise.resolve({ ok: true, orders: [] as OrderItem[] }),
        ]);

        setMailboxes(mbRes.mailboxes);
        setMaxMailboxes(mbRes.maxMailboxes || 20);
        setMessages(msgRes.messages);
        setResendConfigured(msgRes.resendConfigured);
        setOrders(ordRes.orders);

        const defaultActive =
          mbRes.mailboxes.find((m) => m.localPart === 'contact' && m.active) ||
          mbRes.mailboxes.find((m) => m.active) ||
          mbRes.mailboxes[0];
        if (defaultActive) {
          setComposeFrom((prev) =>
            mbRes.mailboxes.some((m) => m.localPart === prev && m.active)
              ? prev
              : defaultActive.localPart
          );
        }
        if (activeSession.role === 'mailbox' && activeSession.mailbox) {
          setTab((prev) => (prev === 'orders' || prev === 'mailboxes' || prev === 'newsletter' ? 'inbox' : prev));
          setSelectedMailbox(activeSession.mailbox);
          setComposeFrom(activeSession.mailbox);
          setReplyFromBox(activeSession.mailbox);
        }
      } catch (err: unknown) {
        const e = err as Error & { status?: number };
        if (e?.status === 401) {
          handleLogout();
          setLoginError('Session expirée. Veuillez ressaisir votre clé d’accès.');
        } else {
          notify('err', e?.message || 'Impossible de contacter le serveur Nodexia.');
        }
      } finally {
        setLoadingData(false);
      }
    },
    [handleLogout, notify]
  );

  useEffect(() => {
    document.title = `Admin — ${BRAND.name} (Commandes & Messagerie)`;
  }, []);

  useEffect(() => {
    if (session) void refreshAll(session);
  }, [session, refreshAll]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoginLoading(true);
    try {
      const nextSession = await loginWithKey(loginKey, loginBox);
      setSession(nextSession);
      setTab(nextSession.role === 'admin' ? 'orders' : 'inbox');
      setLoginKey('');
    } catch (err: unknown) {
      const e2 = err as Error;
      setLoginError(e2?.message || 'Clé d’accès invalide ou serveur injoignable.');
    } finally {
      setLoginLoading(false);
    }
  };

  // =========================================================================
  // COMPTEURS & FILTRES
  // =========================================================================
  const unreadByMailbox = useMemo(() => {
    const map: Record<string, number> = {};
    let total = 0;
    for (const m of messages) {
      if (m.status === 'unread') {
        total += 1;
        map[m.mailbox] = (map[m.mailbox] || 0) + 1;
      }
    }
    map.all = total;
    return map;
  }, [messages]);

  const orderStats = useMemo(() => {
    let nouvelles = 0;
    let enCours = 0;
    let livrees = 0;
    let caUsd = 0;
    let encaisseUsd = 0;
    for (const o of orders) {
      if (o.status === 'nouvelle' || o.status === 'devis') nouvelles += 1;
      if (o.status === 'en_cours') enCours += 1;
      if (o.status === 'livree') livrees += 1;
      if (o.status !== 'annulee' && o.currency === 'USD') {
        caUsd += Number(o.amount) || 0;
        encaisseUsd += Number(o.depositPaid) || 0;
      }
    }
    return { total: orders.length, nouvelles, enCours, livrees, caUsd, encaisseUsd };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      if (orderFilter !== 'all' && o.status !== orderFilter) return false;
      if (q) {
        const hay = `${o.id} ${o.clientName} ${o.clientEmail} ${o.clientWhatsapp} ${o.service} ${o.description} ${o.notes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [orders, orderFilter, orderSearch]);

  const filteredMessages = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return messages.filter((m) => {
      if (selectedMailbox !== 'all' && m.mailbox !== selectedMailbox) return false;
      if (filterMode === 'unread' && m.status !== 'unread') return false;
      if (filterMode === 'inbound' && (m.direction !== 'inbound' || m.status === 'archived')) return false;
      if (filterMode === 'outbound' && m.direction !== 'outbound') return false;
      if (filterMode === 'archived' && m.status !== 'archived') return false;
      if (filterMode === 'all' && m.status === 'archived') return false;
      if (q) {
        const hay = `${m.fromName} ${m.fromEmail} ${m.toEmail} ${m.subject} ${m.body} ${m.mailbox}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [messages, selectedMailbox, filterMode, searchText]);

  const activeMessage = useMemo(
    () => messages.find((m) => m.key === selectedMessageKey) || null,
    [messages, selectedMessageKey]
  );

  // =========================================================================
  // ACTIONS COMMANDES
  // =========================================================================
  const resetOrderForm = () => {
    setEditingOrderKey(null);
    setOrdClientName('');
    setOrdClientEmail('');
    setOrdClientWhatsapp('');
    setOrdService('Vitrine Pro');
    setOrdDescription('');
    setOrdAmount('');
    setOrdDeposit('');
    setOrdCurrency('USD');
    setOrdStatus('nouvelle');
    setOrdSource('whatsapp');
    setOrdDeadline('');
    setOrdNotes('');
  };

  const startEditOrder = (o: OrderItem) => {
    setEditingOrderKey(o.key);
    setOrdClientName(o.clientName);
    setOrdClientEmail(o.clientEmail);
    setOrdClientWhatsapp(o.clientWhatsapp);
    setOrdService(o.service);
    setOrdDescription(o.description);
    setOrdAmount(o.amount ? String(o.amount) : '');
    setOrdDeposit(o.depositPaid ? String(o.depositPaid) : '');
    setOrdCurrency(o.currency);
    setOrdStatus(o.status);
    setOrdSource(o.source);
    setOrdDeadline(o.deadline);
    setOrdNotes(o.notes);
    setShowOrderForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session || session.role !== 'admin') return;
    setSavingOrder(true);
    try {
      const payload = {
        clientName: ordClientName.trim(),
        clientEmail: ordClientEmail.trim(),
        clientWhatsapp: ordClientWhatsapp.trim(),
        service: ordService.trim(),
        description: ordDescription.trim(),
        amount: Number(ordAmount) || 0,
        depositPaid: Number(ordDeposit) || 0,
        currency: ordCurrency,
        status: ordStatus,
        source: ordSource,
        deadline: ordDeadline.trim(),
        notes: ordNotes.trim(),
      };

      if (editingOrderKey) {
        const res = await updateOrder(session.token, { key: editingOrderKey, ...payload });
        setOrders((prev) => prev.map((o) => (o.key === editingOrderKey ? res.order : o)));
        notify('ok', `Commande ${res.order.id} mise à jour.`);
      } else {
        const res = await createOrder(session.token, payload);
        setOrders((prev) => [res.order, ...prev]);
        notify('ok', `Nouvelle commande ${res.order.id} créée.`);
      }
      resetOrderForm();
      setShowOrderForm(false);
    } catch (err: unknown) {
      const e2 = err as Error;
      notify('err', e2?.message || 'Impossible d’enregistrer la commande.');
    } finally {
      setSavingOrder(false);
    }
  };

  const handleQuickOrderStatus = async (order: OrderItem, nextStatus: OrderStatus) => {
    if (!session) return;
    try {
      const res = await updateOrder(session.token, { key: order.key, status: nextStatus });
      setOrders((prev) => prev.map((o) => (o.key === order.key ? res.order : o)));
      notify('ok', `${order.id} → ${ORDER_STATUS_META[nextStatus].label}`);
    } catch (err: unknown) {
      const e2 = err as Error;
      notify('err', e2?.message || 'Mise à jour impossible.');
    }
  };

  const handleDeleteOrder = async (order: OrderItem) => {
    if (!session) return;
    if (!window.confirm(`Supprimer la commande ${order.id} (${order.clientName}) ?`)) return;
    try {
      await deleteOrder(session.token, order.key);
      setOrders((prev) => prev.filter((o) => o.key !== order.key));
      notify('ok', `Commande ${order.id} supprimée.`);
    } catch (err: unknown) {
      const e2 = err as Error;
      notify('err', e2?.message || 'Suppression impossible.');
    }
  };

  const openEmailForOrder = (order: OrderItem) => {
    const commercial = mailboxes.find((m) => m.localPart === 'commercial' && m.active);
    const contact = mailboxes.find((m) => m.localPart === 'contact' && m.active);
    setComposeFrom(commercial?.localPart || contact?.localPart || mailboxes[0]?.localPart || 'contact');
    setComposeTo(order.clientEmail || '');
    setComposeToName(order.clientName);
    setComposeSubject(`Suivi de votre commande [${order.id}] — ${order.service}`);
    setComposeBlocks([
      createDefaultTextBlock(
        `Nous revenons vers vous concernant votre projet « ${order.service} » (référence ${order.id}).\n\n` +
          (order.amount > 0
            ? `Montant convenu : ${order.amount} ${order.currency}` +
              (order.depositPaid > 0 ? ` (acompte reçu : ${order.depositPaid} ${order.currency})` : '') +
              `.\n\n`
            : '') +
          `N'hésitez pas à répondre directement à cet e-mail ou sur WhatsApp (${BRAND.whatsappDisplay}) pour toute question.`
      ),
    ]);
    setTab('compose');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // =========================================================================
  // ACTIONS MESSAGERIE & BOÎTES
  // =========================================================================
  const openMessage = async (msg: MailMessage) => {
    setSelectedMessageKey(msg.key);
    setReplyBody('');
    if (session?.role === 'mailbox' && session.mailbox) {
      setReplyFromBox(session.mailbox);
    } else {
      const boxExists = mailboxes.some((b) => b.localPart === msg.mailbox && b.active && !b.isNoReply);
      setReplyFromBox(boxExists ? msg.mailbox : 'contact');
    }

    if (msg.status === 'unread' && session) {
      try {
        const res = await updateMessageStatus(session.token, msg.key, 'read');
        setMessages((prev) => prev.map((m) => (m.key === msg.key ? res.message : m)));
      } catch {
        // ignore silent read update error
      }
    }
  };

  const handleSetStatus = async (msg: MailMessage, nextStatus: MailMessage['status']) => {
    if (!session) return;
    try {
      const res = await updateMessageStatus(session.token, msg.key, nextStatus);
      setMessages((prev) => prev.map((m) => (m.key === msg.key ? res.message : m)));
      if (nextStatus === 'archived') {
        setSelectedMessageKey(null);
        notify('ok', 'Message archivé.');
      }
    } catch (err: unknown) {
      const e2 = err as Error;
      notify('err', e2?.message || 'Action impossible.');
    }
  };

  const handleDeleteMessage = async (msg: MailMessage) => {
    if (!session) return;
    if (!window.confirm(`Supprimer définitivement le message « ${msg.subject} » ?`)) return;
    try {
      await deleteMessage(session.token, msg.key);
      setMessages((prev) => prev.filter((m) => m.key !== msg.key));
      if (selectedMessageKey === msg.key) setSelectedMessageKey(null);
      notify('ok', 'Message supprimé.');
    } catch (err: unknown) {
      const e2 = err as Error;
      notify('err', e2?.message || 'Suppression impossible.');
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session || !activeMessage || !replyBody.trim()) return;
    setSendingReply(true);
    try {
      const targetEmail =
        activeMessage.direction === 'inbound' ? activeMessage.fromEmail : activeMessage.toEmail;
      const subj = activeMessage.subject.toLowerCase().startsWith('re:')
        ? activeMessage.subject
        : `Re: ${activeMessage.subject}`;

      const res = await sendMailMessage(session.token, {
        fromMailbox: replyFromBox,
        toEmail: targetEmail,
        toName: activeMessage.fromName,
        subject: subj,
        bodyText: replyBody.trim(),
        replyToMessageKey: activeMessage.key,
      });

      if (res.updatedMessage) {
        setMessages((prev) =>
          prev.map((m) => (m.key === activeMessage.key ? res.updatedMessage! : m))
        );
      }
      setReplyBody('');
      notify('ok', `Réponse envoyée depuis ${res.from} vers ${res.to}.`);
    } catch (err: unknown) {
      const e2 = err as Error & { detail?: string };
      notify('err', `${e2?.message || 'Échec de l’envoi'}${e2?.detail ? ` (${e2.detail})` : ''}`);
    } finally {
      setSendingReply(false);
    }
  };

  const handleSendCompose = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) return;
    setSendingCompose(true);
    try {
      const res = await sendMailMessage(session.token, {
        fromMailbox: composeFrom,
        toEmail: composeTo.trim(),
        toName: composeToName.trim() || undefined,
        subject: composeSubject.trim(),
        bodyText: '',
        blocks: composeBlocks,
      });
      if (res.sentMessage) {
        setMessages((prev) => [res.sentMessage!, ...prev]);
      }
      setComposeTo('');
      setComposeToName('');
      setComposeSubject('');
      setComposeBlocks([createDefaultTextBlock('')]);
      setTab('inbox');
      setFilterMode('outbound');
      notify('ok', `E-mail envoyé avec succès depuis ${res.from} vers ${res.to} !`);
    } catch (err: unknown) {
      const e2 = err as Error & { detail?: string };
      notify('err', `${e2?.message || 'Envoi impossible'}${e2?.detail ? ` (${e2.detail})` : ''}`);
    } finally {
      setSendingCompose(false);
    }
  };

  const handleSaveMailbox = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session || session.role !== 'admin') return;
    setSavingBox(true);
    try {
      const res = await upsertMailbox(session.token, {
        localPart: boxLocal.trim().toLowerCase(),
        displayName: boxDisplay.trim() || `${BRAND.name} ${boxLocal.trim()}`,
        roleLabel: boxRole.trim() || 'Boîte professionnelle',
        isNoReply: boxIsNoReply,
        accessKey: boxAccessKey.trim() || undefined,
      });
      setMailboxes(res.mailboxes);
      setBoxLocal('');
      setBoxDisplay('');
      setBoxRole('');
      setBoxAccessKey('');
      setBoxIsNoReply(false);
      notify('ok', 'Boîte e-mail enregistrée et active immédiatement !');
    } catch (err: unknown) {
      const e2 = err as Error;
      notify('err', e2?.message || 'Impossible de créer cette boîte.');
    } finally {
      setSavingBox(false);
    }
  };

  const handleToggleBox = async (localPart: string) => {
    if (!session) return;
    try {
      const res = await toggleMailbox(session.token, localPart);
      setMailboxes(res.mailboxes);
      notify('ok', `Statut de ${localPart}@${session.domain} mis à jour.`);
    } catch (err: unknown) {
      const e2 = err as Error;
      notify('err', e2?.message || 'Erreur lors du changement de statut.');
    }
  };

  const handleDeleteBox = async (localPart: string) => {
    if (!session) return;
    if (!window.confirm(`Supprimer l’adresse ${localPart}@${session.domain} ?`)) return;
    try {
      const res = await deleteMailbox(session.token, localPart);
      setMailboxes(res.mailboxes);
      if (selectedMailbox === localPart) setSelectedMailbox('all');
      notify('ok', `Adresse ${localPart}@${session.domain} supprimée.`);
    } catch (err: unknown) {
      const e2 = err as Error;
      notify('err', e2?.message || 'Suppression impossible.');
    }
  };

  const handleTestHealth = async () => {
    try {
      const h = await fetchWorkerHealth();
      setHealthInfo(
        `API OK (${h.version || 'v2'}) · Domaine: ${h.domain} · Max boîtes: ${h.maxMailboxes} · R2: ${h.r2Ready ? 'OK' : 'NON'} · Resend: ${h.resendConfigured ? 'OK' : 'MANQUANT'}`
      );
    } catch (err: unknown) {
      const e2 = err as Error;
      setHealthInfo(`Erreur diagnostic : ${e2?.message || 'Worker inaccessible'}`);
    }
  };

  // =========================================================================
  // ÉCRAN DE CONNEXION (admin.nodexia.cv)
  // =========================================================================
  if (!session) {
    return (
      <div className="min-h-screen bg-mist text-ink flex flex-col justify-between p-4 sm:p-6">
        <header className="max-w-5xl w-full mx-auto flex items-center justify-between gap-3">
          <a href={`https://${BRAND.domain}`} className="inline-flex items-center gap-2 font-bold text-sm hover:opacity-80">
            <ArrowLeft className="w-4 h-4" />
            <span>Retour sur {BRAND.domain}</span>
          </a>
          <ThemeToggle />
        </header>

        <main className="w-full max-w-md mx-auto my-8">
          <div className="nx-card p-6 sm:p-8 space-y-6">
            <div className="flex flex-col items-center text-center space-y-3">
              <Logo width={118} height={100} className="h-20 w-auto" />
              <span className="nx-chip nx-tone-2">
                <ShieldCheck className="w-3.5 h-3.5" />
                Espace Admin · Commandes &amp; Mail
              </span>
              <h1 className="nx-title text-2xl">Admin {BRAND.name}</h1>
              <p className="text-sm nx-muted">
                Connectez-vous avec votre <strong>clé Administrateur</strong> (commandes + 20 boîtes @{BRAND.domain}) ou la <strong>clé personnelle</strong> d’une boîte.
              </p>
            </div>

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label htmlFor="mail-key" className="block text-sm font-bold mb-1.5">
                  Clé d’accès *
                </label>
                <div className="relative">
                  <input
                    id="mail-key"
                    type="password"
                    required
                    autoFocus
                    autoComplete="current-password"
                    value={loginKey}
                    onChange={(e) => setLoginKey(e.target.value)}
                    placeholder="Saisissez votre clé secrète…"
                    className="nx-input pr-11"
                  />
                  <KeyRound className="w-4 h-4 nx-muted absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              <div>
                <label htmlFor="mail-box-opt" className="block text-xs font-bold nx-muted mb-1">
                  Adresse spécifique (optionnel — laisser vide pour la clé Admin)
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    id="mail-box-opt"
                    type="text"
                    value={loginBox}
                    onChange={(e) => setLoginBox(e.target.value.toLowerCase())}
                    placeholder="ex: commercial"
                    className="nx-input flex-1 min-w-0"
                  />
                  <span className="font-bold text-xs nx-muted shrink-0">@{BRAND.domain}</span>
                </div>
              </div>

              {loginError && (
                <p role="alert" className="text-sm font-bold text-coral">
                  {loginError}
                </p>
              )}

              <button
                type="submit"
                disabled={loginLoading}
                className="nx-btn nx-btn-primary w-full disabled:opacity-60"
              >
                <KeyRound className="w-4 h-4" />
                {loginLoading ? 'Vérification…' : 'Accéder au tableau de bord'}
              </button>
            </form>
          </div>
        </main>

        <footer className="text-center text-xs nx-muted">
          © {new Date().getFullYear()} {BRAND.name} · admin.{BRAND.domain}
        </footer>
      </div>
    );
  }

  // =========================================================================
  // TABLEAU DE BORD AUTHENTIFIÉ (COMMANDES + 20 BOÎTES MAIL)
  // =========================================================================
  const activeBoxesCount = mailboxes.filter((m) => m.active).length;

  return (
    <div className="min-h-screen bg-mist text-ink flex flex-col overflow-x-clip">
      {/* BARRE SUPÉRIEURE */}
      <header className="sticky top-0 z-40 border-b-[3px] border-ink bg-paper/95 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <a
              href={`https://${BRAND.domain}`}
              className="w-10 h-10 shrink-0 inline-flex items-center justify-center rounded-full border-[3px] border-ink bg-mist hover:bg-ink hover:text-paper transition-colors"
              title={`Retour sur ${BRAND.domain}`}
              aria-label="Retour sur le site"
            >
              <ArrowLeft className="w-4 h-4" />
            </a>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-display font-black uppercase tracking-wider text-sm sm:text-base truncate">
                  {BRAND.name} Admin
                </span>
                <span className="hidden sm:inline-flex nx-chip nx-tone-2 !py-0.5 !px-2.5 !text-[10px]">
                  {session.role === 'admin'
                    ? `Admin · ${orders.length} cmd · ${mailboxes.length}/${maxMailboxes} boîtes`
                    : `${session.mailbox}@${session.domain}`}
                </span>
              </div>
              <div className="text-[11px] nx-muted truncate">
                {session.role === 'admin'
                  ? `${orderStats.nouvelles} nouvelle(s) cmd · ${unreadByMailbox.all || 0} mail(s) non lu(s)`
                  : `${unreadByMailbox.all || 0} mail(s) non lu(s) · ${session.domain}`}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void refreshAll(session)}
              disabled={loadingData}
              className="w-10 h-10 inline-flex items-center justify-center rounded-full border-[3px] border-ink bg-mist hover:bg-ink hover:text-paper transition-colors disabled:opacity-50"
              title="Actualiser"
              aria-label="Actualiser"
            >
              <RefreshCw className={`w-4 h-4 ${loadingData ? 'animate-spin' : ''}`} />
            </button>
            <ThemeToggle />
            <button
              type="button"
              onClick={handleLogout}
              className="h-10 px-3 sm:px-4 inline-flex items-center gap-1.5 rounded-full border-[3px] border-ink bg-mist hover:bg-coral hover:text-[#151515] text-xs font-bold transition-colors"
              title="Déconnexion"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Sortir</span>
            </button>
          </div>
        </div>

        {/* ONGLETS PRINCIPAUX */}
        <div className="max-w-7xl mx-auto px-3 sm:px-6 pb-3 flex flex-wrap gap-2">
          {session.role === 'admin' && (
            <button
              type="button"
              onClick={() => setTab('orders')}
              className={`px-3.5 py-2 rounded-full border-[3px] border-ink text-xs font-display font-black uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors ${
                tab === 'orders' ? 'bg-violet text-[#151515]' : 'bg-mist text-ink hover:bg-paper'
              }`}
            >
              <ClipboardList className="w-3.5 h-3.5" />
              <span>Commandes ({orders.length})</span>
              {orderStats.nouvelles > 0 && (
                <span className="rounded-full bg-coral text-[#151515] px-1.5 py-0.5 text-[10px] leading-none">
                  {orderStats.nouvelles}
                </span>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => setTab('inbox')}
            className={`px-3.5 py-2 rounded-full border-[3px] border-ink text-xs font-display font-black uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors ${
              tab === 'inbox' ? 'bg-sun text-[#151515]' : 'bg-mist text-ink hover:bg-paper'
            }`}
          >
            <Inbox className="w-3.5 h-3.5" />
            <span>Messages ({messages.length})</span>
            {(unreadByMailbox.all || 0) > 0 && (
              <span className="rounded-full bg-coral text-[#151515] px-1.5 py-0.5 text-[10px] leading-none">
                {unreadByMailbox.all}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setTab('compose')}
            className={`px-3.5 py-2 rounded-full border-[3px] border-ink text-xs font-display font-black uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors ${
              tab === 'compose' ? 'bg-mint text-[#151515]' : 'bg-mist text-ink hover:bg-paper'
            }`}
          >
            <PenSquare className="w-3.5 h-3.5" />
            <span>Écrire</span>
          </button>

          {session.role === 'admin' && (
            <button
              type="button"
              onClick={() => setTab('newsletter')}
              className={`px-3.5 py-2 rounded-full border-[3px] border-ink text-xs font-display font-black uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors ${
                tab === 'newsletter' ? 'bg-coral text-[#151515]' : 'bg-mist text-ink hover:bg-paper'
              }`}
            >
              <Newspaper className="w-3.5 h-3.5" />
              <span>Newsletter</span>
            </button>
          )}

          {session.role === 'admin' && (
            <button
              type="button"
              onClick={() => setTab('mailboxes')}
              className={`px-3.5 py-2 rounded-full border-[3px] border-ink text-xs font-display font-black uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors ${
                tab === 'mailboxes' ? 'bg-sky text-[#151515]' : 'bg-mist text-ink hover:bg-paper'
              }`}
            >
              <Settings2 className="w-3.5 h-3.5" />
              <span>Boîtes ({mailboxes.length}/{maxMailboxes})</span>
            </button>
          )}
        </div>
      </header>

      {/* ALERTES / NOTIFICATIONS */}
      <div className="max-w-7xl w-full mx-auto px-3 sm:px-6 pt-4 space-y-2">
        {!resendConfigured && (
          <div className="nx-card p-3.5 border-coral text-xs font-bold text-coral">
            Attention : la clé secrète <code>RESEND_API_KEY</code> n’est pas encore ajoutée dans Cloudflare. La réception et les commandes fonctionnent, mais ajoutez votre clé Resend pour envoyer des e-mails.
          </div>
        )}
        {toastMsg && (
          <div
            role="status"
            className={`nx-card p-3.5 text-xs font-bold flex items-center justify-between gap-2 ${
              toastMsg.kind === 'ok' ? 'text-mint' : 'text-coral'
            }`}
          >
            <span>{toastMsg.text}</span>
            <button type="button" onClick={() => setToastMsg(null)} className="underline shrink-0">
              OK
            </button>
          </div>
        )}
      </div>

      {/* CONTENU PRINCIPAL */}
      <main className="max-w-7xl w-full mx-auto px-3 sm:px-6 py-4 flex-1">
        {/* ================================================================= */}
        {/* ONGLET 1 : GESTION DES COMMANDES & DEMANDES CLIENTS (ADMIN)       */}
        {/* ================================================================= */}
        {tab === 'orders' && session.role === 'admin' && (
          <div className="space-y-5">
            {/* Cartes KPI */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="nx-card p-4">
                <div className="text-[11px] font-display font-black uppercase tracking-wider nx-muted">
                  À traiter / Devis
                </div>
                <div className="font-display font-black text-2xl sm:text-3xl text-coral mt-1">
                  {orderStats.nouvelles}
                </div>
              </div>
              <div className="nx-card p-4">
                <div className="text-[11px] font-display font-black uppercase tracking-wider nx-muted">
                  Projets en cours
                </div>
                <div className="font-display font-black text-2xl sm:text-3xl text-sky mt-1">
                  {orderStats.enCours}
                </div>
              </div>
              <div className="nx-card p-4">
                <div className="text-[11px] font-display font-black uppercase tracking-wider nx-muted">
                  Commandes livrées
                </div>
                <div className="font-display font-black text-2xl sm:text-3xl text-mint mt-1">
                  {orderStats.livrees}
                </div>
              </div>
              <div className="nx-card p-4">
                <div className="text-[11px] font-display font-black uppercase tracking-wider nx-muted">
                  Encaissé / Total (USD)
                </div>
                <div className="font-display font-black text-lg sm:text-2xl text-sun mt-1">
                  {orderStats.encaisseUsd} $ <span className="text-xs nx-muted">/ {orderStats.caUsd} $</span>
                </div>
              </div>
            </div>

            {/* Barre de recherche + Filtres + Bouton Nouvelle Commande */}
            <div className="nx-card p-4 space-y-3">
              <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
                <div className="relative flex-1 min-w-0">
                  <Search className="w-4 h-4 nx-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    placeholder="Rechercher un client, réf. CMD-..., service, WhatsApp…"
                    className="nx-input !py-2 !pl-9 !text-sm"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (showOrderForm && editingOrderKey) {
                      resetOrderForm();
                    } else {
                      resetOrderForm();
                      setShowOrderForm((v) => !v);
                    }
                  }}
                  className="nx-btn nx-btn-primary !py-2.5 !px-4 !text-xs shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  {showOrderForm ? 'Fermer le formulaire' : 'Nouvelle commande'}
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5 text-xs font-bold">
                {(
                  [
                    { id: 'all', label: `Toutes (${orders.length})` },
                    { id: 'nouvelle', label: 'Nouvelles' },
                    { id: 'devis', label: 'Devis envoyé' },
                    { id: 'en_cours', label: 'En cours' },
                    { id: 'livree', label: 'Livrées' },
                    { id: 'annulee', label: 'Annulées' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setOrderFilter(f.id)}
                    className={`px-3 py-1.5 rounded-xl border-2 border-ink transition-colors ${
                      orderFilter === f.id ? 'bg-ink text-paper' : 'bg-mist text-ink'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Formulaire Ajout / Modification de commande */}
            {showOrderForm && (
              <form onSubmit={handleSaveOrder} className="nx-card p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="nx-title text-lg">
                    {editingOrderKey ? 'Modifier la commande' : 'Ajouter une commande (WhatsApp / Direct)'}
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      resetOrderForm();
                      setShowOrderForm(false);
                    }}
                    className="text-xs font-bold underline nx-muted"
                  >
                    Annuler
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="min-w-0">
                    <label htmlFor="ord-client" className="block text-xs font-bold mb-1">
                      Nom du client *
                    </label>
                    <input
                      id="ord-client"
                      type="text"
                      required
                      value={ordClientName}
                      onChange={(e) => setOrdClientName(e.target.value)}
                      placeholder="Ex : Établissement Lumière"
                      className="nx-input !py-2 !text-sm"
                    />
                  </div>
                  <div className="min-w-0">
                    <label htmlFor="ord-wa" className="block text-xs font-bold mb-1">
                      WhatsApp / Téléphone
                    </label>
                    <input
                      id="ord-wa"
                      type="tel"
                      value={ordClientWhatsapp}
                      onChange={(e) => setOrdClientWhatsapp(e.target.value)}
                      placeholder="+243 ..."
                      className="nx-input !py-2 !text-sm"
                    />
                  </div>
                  <div className="min-w-0">
                    <label htmlFor="ord-mail" className="block text-xs font-bold mb-1">
                      E-mail client
                    </label>
                    <input
                      id="ord-mail"
                      type="email"
                      value={ordClientEmail}
                      onChange={(e) => setOrdClientEmail(e.target.value)}
                      placeholder="client@exemple.com"
                      className="nx-input !py-2 !text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="min-w-0">
                    <label htmlFor="ord-service" className="block text-xs font-bold mb-1">
                      Service / Pack *
                    </label>
                    <select
                      id="ord-service"
                      value={ordService}
                      onChange={(e) => setOrdService(e.target.value)}
                      className="nx-input !py-2 !text-sm"
                    >
                      {SERVICE_PRESETS.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                      {!SERVICE_PRESETS.includes(ordService) && ordService && (
                        <option value={ordService}>{ordService}</option>
                      )}
                    </select>
                  </div>
                  <div className="min-w-0">
                    <label htmlFor="ord-status" className="block text-xs font-bold mb-1">
                      Statut
                    </label>
                    <select
                      id="ord-status"
                      value={ordStatus}
                      onChange={(e) => setOrdStatus(e.target.value as OrderStatus)}
                      className="nx-input !py-2 !text-sm"
                    >
                      <option value="nouvelle">Nouvelle</option>
                      <option value="devis">Devis envoyé</option>
                      <option value="en_cours">En cours</option>
                      <option value="livree">Livrée</option>
                      <option value="annulee">Annulée</option>
                    </select>
                  </div>
                  <div className="min-w-0">
                    <label htmlFor="ord-source" className="block text-xs font-bold mb-1">
                      Origine
                    </label>
                    <select
                      id="ord-source"
                      value={ordSource}
                      onChange={(e) => setOrdSource(e.target.value as 'whatsapp' | 'site_web' | 'direct')}
                      className="nx-input !py-2 !text-sm"
                    >
                      <option value="whatsapp">WhatsApp</option>
                      <option value="site_web">Formulaire site web</option>
                      <option value="direct">Appel / Direct</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="min-w-0">
                    <label htmlFor="ord-amount" className="block text-xs font-bold mb-1">
                      Montant total
                    </label>
                    <input
                      id="ord-amount"
                      type="number"
                      min="0"
                      step="any"
                      value={ordAmount}
                      onChange={(e) => setOrdAmount(e.target.value)}
                      placeholder="Ex : 250"
                      className="nx-input !py-2 !text-sm"
                    />
                  </div>
                  <div className="min-w-0">
                    <label htmlFor="ord-deposit" className="block text-xs font-bold mb-1">
                      Acompte reçu
                    </label>
                    <input
                      id="ord-deposit"
                      type="number"
                      min="0"
                      step="any"
                      value={ordDeposit}
                      onChange={(e) => setOrdDeposit(e.target.value)}
                      placeholder="Ex : 100"
                      className="nx-input !py-2 !text-sm"
                    />
                  </div>
                  <div className="min-w-0">
                    <label htmlFor="ord-curr" className="block text-xs font-bold mb-1">
                      Devise
                    </label>
                    <select
                      id="ord-curr"
                      value={ordCurrency}
                      onChange={(e) => setOrdCurrency(e.target.value as 'USD' | 'CDF' | 'EUR')}
                      className="nx-input !py-2 !text-sm"
                    >
                      <option value="USD">USD ($)</option>
                      <option value="CDF">CDF (FC)</option>
                      <option value="EUR">EUR (€)</option>
                    </select>
                  </div>
                  <div className="min-w-0">
                    <label htmlFor="ord-deadline" className="block text-xs font-bold mb-1">
                      Délai prévu
                    </label>
                    <input
                      id="ord-deadline"
                      type="text"
                      value={ordDeadline}
                      onChange={(e) => setOrdDeadline(e.target.value)}
                      placeholder="Ex : 25 déc."
                      className="nx-input !py-2 !text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="min-w-0">
                    <label htmlFor="ord-desc" className="block text-xs font-bold mb-1">
                      Besoin / Cahier des charges
                    </label>
                    <textarea
                      id="ord-desc"
                      rows={3}
                      value={ordDescription}
                      onChange={(e) => setOrdDescription(e.target.value)}
                      placeholder="Détails demandés par le client…"
                      className="nx-input !text-sm resize-y"
                    />
                  </div>
                  <div className="min-w-0">
                    <label htmlFor="ord-notes" className="block text-xs font-bold mb-1">
                      Notes internes (privées)
                    </label>
                    <textarea
                      id="ord-notes"
                      rows={3}
                      value={ordNotes}
                      onChange={(e) => setOrdNotes(e.target.value)}
                      placeholder="Suivi, lien maquette, solde restant…"
                      className="nx-input !text-sm resize-y"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={savingOrder}
                  className="nx-btn nx-btn-primary w-full sm:w-auto disabled:opacity-60"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {savingOrder
                    ? 'Enregistrement…'
                    : editingOrderKey
                    ? 'Enregistrer les modifications'
                    : 'Créer la commande'}
                </button>
              </form>
            )}

            {/* Liste des commandes */}
            {filteredOrders.length === 0 ? (
              <div className="nx-card p-10 text-center space-y-2">
                <ClipboardList className="w-9 h-9 mx-auto nx-muted" />
                <p className="font-bold text-sm">Aucune commande dans ce filtre.</p>
                <p className="text-xs nx-muted max-w-md mx-auto">
                  Chaque demande envoyée depuis <strong>{BRAND.domain}</strong> apparaît automatiquement ici, et vous pouvez ajouter vos commandes WhatsApp en 1 clic ci-dessus.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredOrders.map((o) => {
                  const meta = ORDER_STATUS_META[o.status] || ORDER_STATUS_META.nouvelle;
                  const reste = Math.max(0, (Number(o.amount) || 0) - (Number(o.depositPaid) || 0));
                  const waHref = buildClientWhatsappUrl(
                    o.clientWhatsapp,
                    `Bonjour ${o.clientName}, ici l'équipe ${BRAND.name} concernant votre commande ${o.id} (${o.service}).`
                  );

                  return (
                    <div key={o.key} className="nx-card p-4 sm:p-5 flex flex-col justify-between gap-4">
                      <div className="space-y-2.5 min-w-0">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="font-display font-black text-xs px-2.5 py-0.5 rounded-full border-2 border-ink bg-mist">
                              {o.id}
                            </span>
                            <span
                              className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full border-2 border-ink ${meta.badgeClass}`}
                            >
                              {meta.label}
                            </span>
                          </div>
                          <span className="text-[11px] nx-muted">{formatDateFr(o.createdAt)}</span>
                        </div>

                        <div>
                          <div className="font-display font-black text-base break-words">{o.clientName}</div>
                          <div className="text-xs font-bold text-sky">{o.service}</div>
                        </div>

                        <div className="text-xs nx-muted space-y-0.5 break-all">
                          {o.clientWhatsapp && <div>WhatsApp : <strong className="text-ink">{o.clientWhatsapp}</strong></div>}
                          {o.clientEmail && <div>E-mail : <strong className="text-ink">{o.clientEmail}</strong></div>}
                          {o.deadline && <div>Délai : <strong className="text-ink">{o.deadline}</strong></div>}
                        </div>

                        {(o.amount > 0 || o.depositPaid > 0) && (
                          <div className="rounded-xl border-2 border-ink/20 bg-mist px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
                            <span>Total : {o.amount} {o.currency}</span>
                            <span className="text-mint">Reçu : {o.depositPaid} {o.currency}</span>
                            {reste > 0 && <span className="text-coral">Reste : {reste} {o.currency}</span>}
                          </div>
                        )}

                        {o.description && (
                          <p className="text-xs bg-mist rounded-xl p-3 border border-ink/15 whitespace-pre-wrap break-words line-clamp-4">
                            {o.description}
                          </p>
                        )}
                        {o.notes && (
                          <p className="text-[11px] nx-muted italic break-words">Note : {o.notes}</p>
                        )}
                      </div>

                      <div className="space-y-2.5 pt-3 border-t-2 border-ink/15">
                        {/* Changement rapide de statut */}
                        <div className="flex items-center gap-2">
                          <label htmlFor={`st-${o.id}`} className="text-[11px] font-bold nx-muted shrink-0">
                            Statut :
                          </label>
                          <select
                            id={`st-${o.id}`}
                            value={o.status}
                            onChange={(e) => void handleQuickOrderStatus(o, e.target.value as OrderStatus)}
                            className="nx-input !py-1.5 !text-xs flex-1 min-w-0"
                          >
                            <option value="nouvelle">Nouvelle</option>
                            <option value="devis">Devis envoyé</option>
                            <option value="en_cours">En cours</option>
                            <option value="livree">Livrée</option>
                            <option value="annulee">Annulée</option>
                          </select>
                        </div>

                        {/* Boutons d'action */}
                        <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold">
                          <button
                            type="button"
                            onClick={() => startEditOrder(o)}
                            className="px-2.5 py-1.5 rounded-lg border-2 border-ink bg-mist hover:bg-ink hover:text-paper transition-colors"
                          >
                            Modifier
                          </button>

                          {waHref && (
                            <a
                              href={waHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-2.5 py-1.5 rounded-lg border-2 border-ink bg-mint text-[#151515] inline-flex items-center gap-1 hover:opacity-90"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                              WhatsApp
                            </a>
                          )}

                          {o.clientEmail && (
                            <button
                              type="button"
                              onClick={() => openEmailForOrder(o)}
                              className="px-2.5 py-1.5 rounded-lg border-2 border-ink bg-sun text-[#151515] inline-flex items-center gap-1 hover:opacity-90"
                            >
                              <Mail className="w-3.5 h-3.5" />
                              E-mail
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => void handleDeleteOrder(o)}
                            className="ml-auto px-2.5 py-1.5 rounded-lg border-2 border-coral text-coral bg-mist hover:bg-coral hover:text-[#151515] transition-colors"
                            title="Supprimer la commande"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ================================================================= */}
        {/* ONGLET 2 : BOÎTE DE RÉCEPTION & LECTEUR DE FIL (20 BOÎTES)        */}
        {/* ================================================================= */}
        {tab === 'inbox' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div
              className={`min-w-0 lg:col-span-5 space-y-3 ${
                activeMessage ? 'hidden lg:block' : 'block'
              }`}
            >
              {session.role === 'admin' && (
                <div className="nx-card p-3 space-y-2">
                  <div className="text-[11px] font-display font-black uppercase tracking-wider nx-muted">
                    Filtrer par boîte ({activeBoxesCount} actives)
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => setSelectedMailbox('all')}
                      className={`px-2.5 py-1.5 rounded-xl border-2 border-ink text-xs font-bold transition-colors ${
                        selectedMailbox === 'all' ? 'bg-sun text-[#151515]' : 'bg-mist text-ink'
                      }`}
                    >
                      Toutes ({unreadByMailbox.all || 0})
                    </button>
                    {mailboxes.map((mb) => {
                      const unread = unreadByMailbox[mb.localPart] || 0;
                      return (
                        <button
                          key={mb.localPart}
                          type="button"
                          onClick={() => setSelectedMailbox(mb.localPart)}
                          className={`px-2.5 py-1.5 rounded-xl border-2 border-ink text-xs font-bold transition-colors ${
                            selectedMailbox === mb.localPart
                              ? 'bg-sky text-[#151515]'
                              : 'bg-mist text-ink'
                          } ${!mb.active ? 'opacity-50' : ''}`}
                        >
                          {mb.localPart}@
                          {unread > 0 && (
                            <span className="ml-1 inline-block rounded-full bg-coral text-[#151515] px-1.5 text-[10px] font-black">
                              {unread}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="nx-card p-3 space-y-2.5">
                <div className="relative">
                  <Search className="w-4 h-4 nx-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={searchText}
                    onChange={(e) => setSearchText(e.target.value)}
                    placeholder="Rechercher un expéditeur, objet, mot…"
                    className="nx-input !py-2 !pl-9 !text-sm"
                  />
                </div>
                <div className="grid grid-cols-5 gap-1 text-[11px] font-bold">
                  {(
                    [
                      { id: 'all', label: 'Tous' },
                      { id: 'unread', label: 'Non lus' },
                      { id: 'inbound', label: 'Reçus' },
                      { id: 'outbound', label: 'Envoyés' },
                      { id: 'archived', label: 'Archiv.' },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setFilterMode(f.id)}
                      className={`py-1.5 rounded-lg border-2 border-ink text-center transition-colors ${
                        filterMode === f.id ? 'bg-ink text-paper' : 'bg-mist text-ink'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5">
                {filteredMessages.length === 0 ? (
                  <div className="nx-card p-8 text-center space-y-2">
                    <Mail className="w-8 h-8 mx-auto nx-muted" />
                    <p className="font-bold text-sm">Aucun message dans cette vue.</p>
                    <p className="text-xs nx-muted">
                      Tout e-mail envoyé à vos adresses @{session.domain} apparaîtra ici instantanément.
                    </p>
                  </div>
                ) : (
                  filteredMessages.map((msg) => {
                    const isSelected = msg.key === selectedMessageKey;
                    const isUnread = msg.status === 'unread';
                    return (
                      <button
                        key={msg.key}
                        type="button"
                        onClick={() => void openMessage(msg)}
                        className={`w-full text-left nx-card p-3.5 transition-transform ${
                          isSelected ? 'border-sun ring-2 ring-sun' : 'hover:-translate-y-0.5'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wide px-2 py-0.5 rounded-full border border-ink bg-mist">
                            {isUnread && <span className="w-2 h-2 rounded-full bg-coral" />}
                            {msg.mailbox}@
                          </span>
                          <span className="text-[11px] nx-muted shrink-0">
                            {formatDateFr(msg.createdAt)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className={`text-sm truncate ${isUnread ? 'font-black' : 'font-bold'}`}>
                            {msg.direction === 'outbound' ? `À : ${msg.toEmail}` : msg.fromName}
                          </span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-mist nx-muted shrink-0">
                            {msg.status === 'replied'
                              ? 'Répondu'
                              : msg.status === 'sent'
                              ? 'Envoyé'
                              : msg.source === 'contact_form'
                              ? 'Commande'
                              : isUnread
                              ? 'Nouveau'
                              : 'Lu'}
                          </span>
                        </div>
                        <div className={`text-xs truncate mt-0.5 ${isUnread ? 'font-bold' : ''}`}>
                          {msg.subject}
                        </div>
                        <p className="text-xs nx-muted line-clamp-2 mt-1">{msg.body}</p>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* COLONNE DROITE : LECTURE & RÉPONSE */}
            <div
              className={`min-w-0 lg:col-span-7 ${
                activeMessage ? 'block' : 'hidden lg:block'
              }`}
            >
              {!activeMessage ? (
                <div className="nx-card p-10 text-center space-y-3">
                  <MailOpen className="w-10 h-10 mx-auto nx-muted" />
                  <h2 className="nx-title text-lg">Sélectionnez un message</h2>
                  <p className="text-sm nx-muted max-w-md mx-auto">
                    Choisissez un message à gauche pour lire son contenu complet et répondre directement depuis @{session.domain}.
                  </p>
                </div>
              ) : (
                <div className="nx-card p-4 sm:p-6 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b-2 border-ink/20">
                    <button
                      type="button"
                      onClick={() => setSelectedMessageKey(null)}
                      className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border-2 border-ink bg-mist text-xs font-bold"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      Liste
                    </button>

                    <div className="flex flex-wrap items-center gap-1.5 ml-auto">
                      {activeMessage.status !== 'unread' && (
                        <button
                          type="button"
                          onClick={() => void handleSetStatus(activeMessage, 'unread')}
                          className="px-3 py-1.5 rounded-full border-2 border-ink bg-mist text-xs font-bold hover:bg-ink hover:text-paper transition-colors"
                        >
                          Marquer non lu
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          void handleSetStatus(
                            activeMessage,
                            activeMessage.status === 'archived' ? 'read' : 'archived'
                          )
                        }
                        className="px-3 py-1.5 rounded-full border-2 border-ink bg-mist text-xs font-bold inline-flex items-center gap-1 hover:bg-ink hover:text-paper transition-colors"
                      >
                        <Archive className="w-3.5 h-3.5" />
                        {activeMessage.status === 'archived' ? 'Désarchiver' : 'Archiver'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteMessage(activeMessage)}
                        className="px-3 py-1.5 rounded-full border-2 border-coral text-coral bg-mist text-xs font-bold inline-flex items-center gap-1 hover:bg-coral hover:text-[#151515] transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Supprimer
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="nx-chip nx-tone-4 !py-0.5 !px-2.5 !text-[10px]">
                        Boîte : {activeMessage.mailbox}@{session.domain}
                      </span>
                      {activeMessage.orderId && (
                        <button
                          type="button"
                          onClick={() => {
                            setOrderSearch(activeMessage.orderId || '');
                            setTab('orders');
                          }}
                          className="nx-chip nx-tone-5 !py-0.5 !px-2.5 !text-[10px]"
                        >
                          Voir {activeMessage.orderId}
                        </button>
                      )}
                      <span className="text-xs nx-muted">{formatDateFr(activeMessage.createdAt)}</span>
                    </div>
                    <h2 className="font-display font-black text-lg sm:text-xl break-words">
                      {activeMessage.subject}
                    </h2>
                    <div className="text-xs nx-muted space-y-0.5 break-all">
                      <div>
                        <strong className="text-ink">De :</strong> {activeMessage.fromName} &lt;{activeMessage.fromEmail}&gt;
                      </div>
                      <div>
                        <strong className="text-ink">À :</strong> {activeMessage.toEmail}
                      </div>
                      {activeMessage.fromPhone && (
                        <div>
                          <strong className="text-ink">WhatsApp :</strong> {activeMessage.fromPhone}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="rounded-2xl border-2 border-ink/25 bg-mist p-4 text-sm leading-relaxed whitespace-pre-wrap break-words">
                    {activeMessage.body}
                  </div>

                  {activeMessage.replies && activeMessage.replies.length > 0 && (
                    <div className="space-y-2.5 pt-2">
                      <div className="text-xs font-display font-black uppercase tracking-wider nx-muted">
                        Réponses envoyées ({activeMessage.replies.length})
                      </div>
                      {activeMessage.replies.map((rep) => (
                        <div
                          key={rep.id}
                          className="rounded-2xl border-2 border-mint/60 bg-mist p-3.5 space-y-1.5 text-xs"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 font-bold text-mint">
                            <span>Envoyé depuis {rep.fromAddress}</span>
                            <span className="nx-muted">{formatDateFr(rep.sentAt)}</span>
                          </div>
                          <p className="text-sm text-ink whitespace-pre-wrap break-words">{rep.body}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {activeMessage.fromEmail.includes('@') &&
                    activeMessage.fromEmail !== 'sans-email@nodexia.cv' && (
                      <form onSubmit={handleSendReply} className="pt-4 border-t-2 border-ink/20 space-y-3">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <label htmlFor="reply-from" className="text-xs font-display font-black uppercase tracking-wider">
                            Répondre depuis :
                          </label>
                          <select
                            id="reply-from"
                            value={replyFromBox}
                            onChange={(e) => setReplyFromBox(e.target.value)}
                            disabled={session.role === 'mailbox'}
                            className="nx-input !py-1.5 !text-xs sm:max-w-xs"
                          >
                            {mailboxes
                              .filter((b) => b.active)
                              .map((b) => (
                                <option key={b.localPart} value={b.localPart}>
                                  {b.displayName} ({b.email})
                                </option>
                              ))}
                          </select>
                        </div>

                        <textarea
                          rows={4}
                          required
                          value={replyBody}
                          onChange={(e) => setReplyBody(e.target.value)}
                          placeholder={`Écrivez votre réponse à ${activeMessage.fromName}…`}
                          className="nx-input text-sm resize-y"
                        />

                        <button
                          type="submit"
                          disabled={sendingReply || !replyBody.trim()}
                          className="nx-btn nx-btn-primary w-full sm:w-auto disabled:opacity-60"
                        >
                          <Send className="w-4 h-4" />
                          {sendingReply ? 'Envoi en cours…' : 'Envoyer la réponse'}
                        </button>
                      </form>
                    )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* ONGLET 3 : RÉDIGER UN NOUVEL E-MAIL RICHE (PHOTOS R2 + BOUTONS) */}
        {/* ================================================================= */}
        {tab === 'compose' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form onSubmit={handleSendCompose} className="min-w-0 lg:col-span-7 nx-card p-5 sm:p-6 space-y-4">
              <div className="space-y-1">
                <span className="nx-chip nx-tone-3">Éditeur Pro · Photos R2 &amp; Blocs</span>
                <h2 className="nx-title text-xl">Nouveau message</h2>
                <p className="text-xs nx-muted">
                  Importez des photos directement (compression auto), choisissez leur taille et déplacez vos blocs.
                </p>
              </div>

              <div>
                <label htmlFor="compose-from" className="block text-xs font-bold mb-1">
                  Expéditeur (boîte @{session.domain}) *
                </label>
                <select
                  id="compose-from"
                  value={composeFrom}
                  onChange={(e) => setComposeFrom(e.target.value)}
                  disabled={session.role === 'mailbox'}
                  className="nx-input !py-2 !text-sm"
                >
                  {mailboxes
                    .filter((b) => b.active)
                    .map((b) => (
                      <option key={b.localPart} value={b.localPart}>
                        {b.displayName} &lt;{b.email}&gt;
                      </option>
                    ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="min-w-0">
                  <label htmlFor="compose-to" className="block text-xs font-bold mb-1">
                    E-mail du destinataire *
                  </label>
                  <input
                    id="compose-to"
                    type="email"
                    required
                    value={composeTo}
                    onChange={(e) => setComposeTo(e.target.value)}
                    placeholder="client@exemple.com"
                    className="nx-input !py-2 !text-sm"
                  />
                </div>
                <div className="min-w-0">
                  <label htmlFor="compose-name" className="block text-xs font-bold mb-1">
                    Nom du destinataire (optionnel)
                  </label>
                  <input
                    id="compose-name"
                    type="text"
                    value={composeToName}
                    onChange={(e) => setComposeToName(e.target.value)}
                    placeholder="Ex : Patrick Kabongo"
                    className="nx-input !py-2 !text-sm"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="compose-subject" className="block text-xs font-bold mb-1">
                  Objet *
                </label>
                <input
                  id="compose-subject"
                  type="text"
                  required
                  value={composeSubject}
                  onChange={(e) => setComposeSubject(e.target.value)}
                  placeholder="Ex : Proposition & maquettes pour votre projet — Nodexia"
                  className="nx-input !py-2 !text-sm"
                />
              </div>

              <RichEmailBlockEditor
                token={session.token}
                blocks={composeBlocks}
                onChange={setComposeBlocks}
                onNotify={notify}
              />

              <button
                type="submit"
                disabled={sendingCompose}
                className="nx-btn nx-btn-primary w-full disabled:opacity-60"
              >
                <Send className="w-4 h-4" />
                {sendingCompose ? 'Envoi en cours…' : `Envoyer depuis ${composeFrom}@${session.domain}`}
              </button>
            </form>

            {/* APERÇU EN DIRECT DU MAIL */}
            <div className="min-w-0 lg:col-span-5 space-y-2.5 lg:sticky lg:top-28">
              <div className="text-xs font-display font-black uppercase tracking-wider inline-flex items-center gap-1.5 nx-muted">
                <Eye className="w-4 h-4" />
                Aperçu de l’e-mail reçu par le client
              </div>
              <div className="rounded-2xl border-[3px] border-[#161616] overflow-hidden bg-white text-[#161616] shadow-lg">
                <div className="bg-[#131314] px-5 py-4 border-b-4 border-[#FFC857] flex items-center justify-between gap-2">
                  <span className="font-display font-black uppercase tracking-widest text-sm text-[#F8F7F4]">
                    {BRAND.name}
                  </span>
                  <span className="text-[11px] font-bold text-[#FFC857]">{composeFrom}@{session.domain}</span>
                </div>
                <div className="p-5 space-y-3.5 text-sm">
                  <h3 className="font-display font-black text-lg leading-tight">
                    {composeSubject || 'Objet de votre message'}
                  </h3>
                  <p className="font-bold text-xs">
                    {composeToName ? `Bonjour ${composeToName},` : 'Bonjour,'}
                  </p>
                  <RichBlocksPreview blocks={composeBlocks} />
                </div>
                <div className="bg-[#F6F4F0] px-5 py-3 border-t border-[#E2DED6] text-[10px] text-[#52525B]">
                  Réponse directe à {composeFrom}@{session.domain} · © {new Date().getFullYear()} {BRAND.name}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ONGLET NEWSLETTER : ABONNÉS + CRÉATION RICHE + ENVOI RESEND */}
        {tab === 'newsletter' && session.role === 'admin' && (
          <NewsletterAdminPanel token={session.token} onNotify={notify} />
        )}

        {/* ONGLET 4 : GESTION DES 20 BOÎTES & CLÉS D'ACCÈS (ADMIN UNIQUEMENT)*/}
        {/* ================================================================= */}
        {tab === 'mailboxes' && session.role === 'admin' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={handleSaveMailbox}
              className="min-w-0 lg:col-span-5 nx-card p-5 sm:p-6 space-y-4"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="nx-title text-lg">Créer / Modifier</h2>
                <span className="nx-chip nx-tone-4 !text-[10px]">
                  {mailboxes.length} / {maxMailboxes}
                </span>
              </div>

              <div className="w-full h-3 rounded-full border-2 border-ink bg-mist overflow-hidden">
                <div
                  className="h-full bg-mint transition-all"
                  style={{ width: `${Math.min(100, Math.round((mailboxes.length / maxMailboxes) * 100))}%` }}
                />
              </div>

              <div>
                <label htmlFor="mb-local" className="block text-xs font-bold mb-1">
                  Identifiant de l’adresse *
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    id="mb-local"
                    type="text"
                    required
                    value={boxLocal}
                    onChange={(e) => setBoxLocal(e.target.value.toLowerCase().replace(/[^a-z0-9._-]/g, ''))}
                    placeholder="ex: devis, rh, ben"
                    className="nx-input flex-1 min-w-0 !py-2 !text-sm"
                  />
                  <span className="font-bold text-xs nx-muted shrink-0">@{session.domain}</span>
                </div>
              </div>

              <div>
                <label htmlFor="mb-display" className="block text-xs font-bold mb-1">
                  Nom d’expéditeur affiché *
                </label>
                <input
                  id="mb-display"
                  type="text"
                  required
                  value={boxDisplay}
                  onChange={(e) => setBoxDisplay(e.target.value)}
                  placeholder="Ex : Équipe Commerciale Nodexia"
                  className="nx-input !py-2 !text-sm"
                />
              </div>

              <div>
                <label htmlFor="mb-role" className="block text-xs font-bold mb-1">
                  Rôle / service
                </label>
                <input
                  id="mb-role"
                  type="text"
                  value={boxRole}
                  onChange={(e) => setBoxRole(e.target.value)}
                  placeholder="Ex : Suivi clients & devis"
                  className="nx-input !py-2 !text-sm"
                />
              </div>

              <div>
                <label htmlFor="mb-key" className="block text-xs font-bold mb-1">
                  Clé d’accès dédiée à cette boîte (optionnel)
                </label>
                <input
                  id="mb-key"
                  type="text"
                  value={boxAccessKey}
                  onChange={(e) => setBoxAccessKey(e.target.value)}
                  placeholder="Ex : NDX-COMM-2026 (min. 4 caractères)"
                  className="nx-input !py-2 !text-sm"
                />
                <p className="text-[11px] nx-muted mt-1">
                  Permet à un collaborateur d’ouvrir <strong>uniquement cette boîte</strong> (sans voir les Commandes ni les autres boîtes).
                </p>
              </div>

              <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={boxIsNoReply}
                  onChange={(e) => setBoxIsNoReply(e.target.checked)}
                  className="w-4 h-4 accent-sun"
                />
                <span>Boîte « Ne pas répondre » (notifications automatiques)</span>
              </label>

              <button
                type="submit"
                disabled={savingBox || (!mailboxes.some((m) => m.localPart === boxLocal) && mailboxes.length >= maxMailboxes)}
                className="nx-btn nx-btn-primary w-full disabled:opacity-50"
              >
                <Plus className="w-4 h-4" />
                {savingBox ? 'Enregistrement…' : 'Enregistrer cette boîte'}
              </button>

              <div className="pt-3 border-t-2 border-ink/15 space-y-2">
                <button
                  type="button"
                  onClick={() => void handleTestHealth()}
                  className="nx-btn nx-btn-ghost w-full !py-2.5 !text-xs"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Tester Cloudflare / R2 / Resend
                </button>
                {healthInfo && (
                  <p className="text-[11px] font-bold p-2.5 rounded-xl bg-mist border border-ink/20 break-words">
                    {healthInfo}
                  </p>
                )}
              </div>
            </form>

            <div className="min-w-0 lg:col-span-7 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="nx-title text-lg inline-flex items-center gap-2">
                  <Users className="w-5 h-5" />
                  Vos adresses @{session.domain}
                </h2>
                <span className="text-xs font-bold nx-muted">
                  {activeBoxesCount} actives · {maxMailboxes - mailboxes.length} places libres
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {mailboxes.map((mb) => (
                  <div key={mb.localPart} className="nx-card p-4 flex flex-col justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-sm truncate">{mb.email}</span>
                        <span
                          className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full border border-ink shrink-0 ${
                            mb.active ? 'bg-mint text-[#151515]' : 'bg-mist nx-muted'
                          }`}
                        >
                          {mb.active ? 'Active' : 'Pause'}
                        </span>
                      </div>
                      <div className="text-xs font-bold nx-muted truncate">{mb.displayName}</div>
                      <div className="text-[11px] nx-muted truncate">{mb.roleLabel}</div>
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {mb.hasAccessKey && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-sun/20 border border-sun text-ink">
                            Clé dédiée active
                          </span>
                        )}
                        {mb.isNoReply && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-mist border border-ink/30 nx-muted">
                            No-Reply
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-ink/15 text-xs font-bold">
                      <button
                        type="button"
                        onClick={() => {
                          setBoxLocal(mb.localPart);
                          setBoxDisplay(mb.displayName);
                          setBoxRole(mb.roleLabel);
                          setBoxIsNoReply(mb.isNoReply);
                          setBoxAccessKey('');
                        }}
                        className="px-2.5 py-1 rounded-lg border-2 border-ink bg-mist hover:bg-ink hover:text-paper transition-colors"
                      >
                        Modifier / Clé
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleToggleBox(mb.localPart)}
                        className="px-2.5 py-1 rounded-lg border-2 border-ink bg-mist hover:bg-sun hover:text-[#151515] transition-colors"
                      >
                        {mb.active ? 'Pause' : 'Activer'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteBox(mb.localPart)}
                        className="ml-auto px-2.5 py-1 rounded-lg border-2 border-coral text-coral bg-mist hover:bg-coral hover:text-[#151515] transition-colors"
                      >
                        Suppr.
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
