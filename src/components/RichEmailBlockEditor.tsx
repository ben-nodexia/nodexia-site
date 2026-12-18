import { useCallback, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  Copy,
  FolderOpen,
  ImagePlus,
  Link2,
  Loader2,
  Minus,
  Trash2,
  Type,
  Upload,
  X,
} from 'lucide-react';
import { compressImageForEmail, formatBytesFr } from '../lib/imageCompressor';
import {
  deleteMediaFile,
  fetchMediaLibrary,
  uploadMediaFile,
  type BlockAlign,
  type EmailContentBlock,
  type ImageWidthPct,
  type MediaAssetItem,
} from '../lib/mailApi';

interface EditorProps {
  token: string;
  blocks: EmailContentBlock[];
  onChange: (next: EmailContentBlock[]) => void;
  onNotify: (kind: 'ok' | 'err', text: string) => void;
}

const WIDTH_OPTIONS: { pct: ImageWidthPct; label: string }[] = [
  { pct: 25, label: '25% Icône' },
  { pct: 50, label: '50% Moyenne' },
  { pct: 75, label: '75% Grande' },
  { pct: 100, label: '100% Pleine' },
];

function makeId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export function createDefaultTextBlock(text = ''): EmailContentBlock {
  return { id: makeId('txt'), type: 'text', text, align: 'left' };
}

export function RichBlocksPreview({
  blocks,
  accentBg = '#FFC857',
  accentFg = '#151515',
  borderColor = '#161616',
}: {
  blocks: EmailContentBlock[];
  accentBg?: string;
  accentFg?: string;
  borderColor?: string;
}) {
  if (blocks.length === 0) {
    return (
      <p className="text-xs italic text-[#71717A]">
        Ajoutez du texte, une photo ou un bouton pour voir l’aperçu en temps réel…
      </p>
    );
  }

  return (
    <div className="space-y-3.5">
      {blocks.map((block) => {
        if (block.type === 'text') {
          const textAlignClass = block.align === 'center' ? 'text-center' : 'text-left';
          return (
            <div key={block.id} className={`space-y-1.5 ${textAlignClass}`}>
              {block.heading && (
                <h4 className="font-display font-black text-base text-[#161616] leading-snug">
                  {block.heading}
                </h4>
              )}
              {block.text && (
                <p className="text-xs leading-relaxed text-[#27272A] whitespace-pre-wrap break-words">
                  {block.text}
                </p>
              )}
            </div>
          );
        }

        if (block.type === 'image') {
          if (!block.url) {
            return (
              <div
                key={block.id}
                className="rounded-xl border-2 border-dashed border-[#D4D4D8] bg-[#FAFAFA] p-4 text-center text-[11px] text-[#71717A]"
              >
                Emplacement photo (importez une image à gauche)
              </div>
            );
          }
          const justifyClass =
            block.align === 'left'
              ? 'items-start text-left'
              : block.align === 'right'
              ? 'items-end text-right'
              : 'items-center text-center';
          return (
            <div key={block.id} className={`flex flex-col ${justifyClass}`}>
              <img
                src={block.url}
                alt={block.caption || 'Photo'}
                style={{ width: `${block.widthPct}%` }}
                className={`max-w-full h-auto border border-[#E4E4E7] ${
                  block.rounded !== false ? 'rounded-xl' : 'rounded-none'
                }`}
              />
              {block.caption && (
                <p className="mt-1 text-[11px] italic text-[#52525B]">{block.caption}</p>
              )}
            </div>
          );
        }

        if (block.type === 'button') {
          const justifyClass =
            block.align === 'center'
              ? 'justify-center'
              : block.align === 'right'
              ? 'justify-end'
              : 'justify-start';
          const isSec = block.style === 'secondary';
          return (
            <div key={block.id} className={`flex ${justifyClass} pt-1`}>
              <span
                style={{
                  backgroundColor: isSec ? '#FFFFFF' : accentBg,
                  color: isSec ? '#161616' : accentFg,
                  borderColor,
                }}
                className="inline-block rounded-full border-2 px-4 py-2 text-xs font-extrabold"
              >
                {block.label || 'Texte du bouton'}
              </span>
            </div>
          );
        }

        return <hr key={block.id} className="border-t-2 border-[#E2DED6]" />;
      })}
    </div>
  );
}

export default function RichEmailBlockEditor({ token, blocks, onChange, onNotify }: EditorProps) {
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [compressionNote, setCompressionNote] = useState<Record<string, string>>({});
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [libraryTargetBlockId, setLibraryTargetBlockId] = useState<string | null>(null);
  const [mediaList, setMediaList] = useState<MediaAssetItem[]>([]);
  const [loadingLibrary, setLoadingLibrary] = useState(false);
  const quickPhotoInputRef = useRef<HTMLInputElement | null>(null);

  const openLibraryFor = useCallback(
    async (targetBlockId: string | null) => {
      setLibraryTargetBlockId(targetBlockId);
      setLibraryOpen(true);
      setLoadingLibrary(true);
      try {
        const res = await fetchMediaLibrary(token);
        setMediaList(res.items || []);
      } catch (err: unknown) {
        onNotify('err', (err as Error)?.message || 'Impossible d’ouvrir la médiathèque R2.');
      } finally {
        setLoadingLibrary(false);
      }
    },
    [token, onNotify]
  );

  const updateBlock = (id: string, patch: Partial<EmailContentBlock>) => {
    onChange(blocks.map((b) => (b.id === id ? ({ ...b, ...patch } as EmailContentBlock) : b)));
  };

  const moveBlock = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= blocks.length) return;
    const copy = [...blocks];
    const [item] = copy.splice(index, 1);
    copy.splice(target, 0, item!);
    onChange(copy);
  };

  const duplicateBlock = (index: number) => {
    const item = blocks[index];
    if (!item) return;
    const copy = [...blocks];
    copy.splice(index + 1, 0, { ...item, id: makeId(item.type) });
    onChange(copy);
  };

  const removeBlock = (index: number) => {
    onChange(blocks.filter((_, i) => i !== index));
  };

  const addTextBlock = () => {
    onChange([...blocks, createDefaultTextBlock('')]);
  };

  const addButtonBlock = () => {
    onChange([
      ...blocks,
      { id: makeId('btn'), type: 'button', label: 'En savoir plus', url: 'https://nodexia.cv', style: 'primary', align: 'left' },
    ]);
  };

  const addDividerBlock = () => {
    onChange([...blocks, { id: makeId('div'), type: 'divider' }]);
  };

  const handleCompressAndUpload = async (file: File, targetBlockId: string | null) => {
    const spinKey = targetBlockId || '__quick__';
    setUploadingId(spinKey);
    try {
      const compressed = await compressImageForEmail(file, { maxWidth: 1200, targetMaxBytes: 220 * 1024 });
      const uploaded = await uploadMediaFile(token, compressed.file);
      const savedPct = Math.max(
        0,
        Math.round((1 - compressed.compressedSize / Math.max(1, compressed.originalSize)) * 100)
      );
      const summary = `${formatBytesFr(compressed.originalSize)} → ${formatBytesFr(compressed.compressedSize)} (-${savedPct}%) · ${compressed.width}×${compressed.height}`;

      if (targetBlockId) {
        updateBlock(targetBlockId, { url: uploaded.url });
        setCompressionNote((prev) => ({ ...prev, [targetBlockId]: summary }));
      } else {
        const newId = makeId('img');
        const newBlock: EmailContentBlock = {
          id: newId,
          type: 'image',
          url: uploaded.url,
          widthPct: 100,
          align: 'center',
          rounded: true,
        };
        onChange([...blocks, newBlock]);
        setCompressionNote((prev) => ({ ...prev, [newId]: summary }));
      }

      onNotify('ok', `Photo importée sur R2 (${summary})`);
    } catch (err: unknown) {
      onNotify('err', (err as Error)?.message || 'Échec de l’import photo.');
    } finally {
      setUploadingId(null);
    }
  };

  const selectFromLibrary = (item: MediaAssetItem) => {
    if (libraryTargetBlockId) {
      updateBlock(libraryTargetBlockId, { url: item.url });
    } else {
      onChange([
        ...blocks,
        {
          id: makeId('img'),
          type: 'image',
          url: item.url,
          widthPct: 100,
          align: 'center',
          rounded: true,
        },
      ]);
    }
    setLibraryOpen(false);
    setLibraryTargetBlockId(null);
  };

  const handleDeleteFromLibrary = async (item: MediaAssetItem) => {
    if (!window.confirm('Supprimer définitivement cette photo de Cloudflare R2 ?')) return;
    try {
      await deleteMediaFile(token, item.key);
      setMediaList((prev) => prev.filter((m) => m.key !== item.key));
      onNotify('ok', 'Photo supprimée de R2.');
    } catch (err: unknown) {
      onNotify('err', (err as Error)?.message || 'Suppression impossible.');
    }
  };

  return (
    <div className="space-y-3">
      {/* BARRE D'OUTILS D'AJOUT DE BLOCS */}
      <div className="rounded-2xl border-2 border-ink bg-mist p-3 space-y-2">
        <div className="text-[11px] font-display font-black uppercase tracking-wider nx-muted">
          Construire le contenu (ajoutez et déplacez vos blocs librement)
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={addTextBlock}
            className="px-3 py-1.5 rounded-full border-2 border-ink bg-paper text-xs font-bold inline-flex items-center gap-1.5 hover:bg-ink hover:text-paper transition-colors"
          >
            <Type className="w-3.5 h-3.5" />
            + Texte
          </button>

          <button
            type="button"
            disabled={uploadingId === '__quick__'}
            onClick={() => quickPhotoInputRef.current?.click()}
            className="px-3 py-1.5 rounded-full border-2 border-ink bg-sun text-[#151515] text-xs font-black inline-flex items-center gap-1.5 hover:opacity-90 disabled:opacity-60"
          >
            {uploadingId === '__quick__' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <ImagePlus className="w-3.5 h-3.5" />
            )}
            {uploadingId === '__quick__' ? 'Compression & envoi…' : '+ Importer une photo'}
          </button>
          <input
            ref={quickPhotoInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (f) void handleCompressAndUpload(f, null);
            }}
          />

          <button
            type="button"
            onClick={addButtonBlock}
            className="px-3 py-1.5 rounded-full border-2 border-ink bg-mint text-[#151515] text-xs font-bold inline-flex items-center gap-1.5 hover:opacity-90"
          >
            <Link2 className="w-3.5 h-3.5" />
            + Bouton
          </button>

          <button
            type="button"
            onClick={addDividerBlock}
            className="px-3 py-1.5 rounded-full border-2 border-ink bg-paper text-xs font-bold inline-flex items-center gap-1.5 hover:bg-ink hover:text-paper transition-colors"
          >
            <Minus className="w-3.5 h-3.5" />
            + Séparateur
          </button>

          <button
            type="button"
            onClick={() => void openLibraryFor(null)}
            className="ml-auto px-3 py-1.5 rounded-full border-2 border-ink bg-sky text-[#151515] text-xs font-bold inline-flex items-center gap-1.5 hover:opacity-90"
          >
            <FolderOpen className="w-3.5 h-3.5" />
            Médiathèque R2
          </button>
        </div>
      </div>

      {/* LISTE DES BLOCS EDITABLES & DÉPLAÇABLES */}
      <div className="space-y-3">
        {blocks.map((block, idx) => (
          <div key={block.id} className="rounded-2xl border-2 border-ink/35 bg-mist p-3.5 space-y-2.5">
            {/* Barre de contrôle du bloc (monter / descendre / dupliquer / supprimer) */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-ink/15">
              <span className="text-[11px] font-display font-black uppercase tracking-wider">
                #{idx + 1} ·{' '}
                {block.type === 'text'
                  ? 'Bloc Texte'
                  : block.type === 'image'
                  ? 'Bloc Photo (R2)'
                  : block.type === 'button'
                  ? 'Bloc Bouton'
                  : 'Séparateur'}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => moveBlock(idx, -1)}
                  className="p-1.5 rounded-lg border border-ink/40 bg-paper disabled:opacity-35 hover:bg-ink hover:text-paper"
                  title="Monter ce bloc"
                  aria-label="Monter"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={idx === blocks.length - 1}
                  onClick={() => moveBlock(idx, 1)}
                  className="p-1.5 rounded-lg border border-ink/40 bg-paper disabled:opacity-35 hover:bg-ink hover:text-paper"
                  title="Descendre ce bloc"
                  aria-label="Descendre"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => duplicateBlock(idx)}
                  className="p-1.5 rounded-lg border border-ink/40 bg-paper hover:bg-ink hover:text-paper"
                  title="Dupliquer"
                  aria-label="Dupliquer"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => removeBlock(idx)}
                  className="p-1.5 rounded-lg border border-coral text-coral bg-paper hover:bg-coral hover:text-[#151515]"
                  title="Supprimer ce bloc"
                  aria-label="Supprimer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* CONTENU BLOC TEXTE */}
            {block.type === 'text' && (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={block.heading || ''}
                    onChange={(e) => updateBlock(block.id, { heading: e.target.value })}
                    placeholder="Sous-titre (optionnel)"
                    className="nx-input !py-1.5 !text-xs flex-1 min-w-0"
                  />
                  <div className="flex rounded-lg border-2 border-ink overflow-hidden shrink-0">
                    <button
                      type="button"
                      onClick={() => updateBlock(block.id, { align: 'left' })}
                      className={`p-1.5 ${block.align !== 'center' ? 'bg-ink text-paper' : 'bg-paper'}`}
                      title="Aligner à gauche"
                    >
                      <AlignLeft className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => updateBlock(block.id, { align: 'center' })}
                      className={`p-1.5 ${block.align === 'center' ? 'bg-ink text-paper' : 'bg-paper'}`}
                      title="Centrer"
                    >
                      <AlignCenter className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <textarea
                  rows={4}
                  value={block.text}
                  onChange={(e) => updateBlock(block.id, { text: e.target.value })}
                  placeholder="Écrivez votre paragraphe ici…"
                  className="nx-input !text-sm resize-y"
                />
              </div>
            )}

            {/* CONTENU BLOC PHOTO (IMPORT R2 + COMPRESSION + DIMENSION + ALIGNEMENT) */}
            {block.type === 'image' && (
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <label className="cursor-pointer px-3 py-1.5 rounded-xl border-2 border-ink bg-sun text-[#151515] text-xs font-black inline-flex items-center gap-1.5 hover:opacity-90">
                    {uploadingId === block.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Upload className="w-3.5 h-3.5" />
                    )}
                    <span>{uploadingId === block.id ? 'Compression…' : 'Changer / Importer photo'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        e.target.value = '';
                        if (f) void handleCompressAndUpload(f, block.id);
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => void openLibraryFor(block.id)}
                    className="px-3 py-1.5 rounded-xl border-2 border-ink bg-paper text-xs font-bold inline-flex items-center gap-1.5 hover:bg-ink hover:text-paper"
                  >
                    <FolderOpen className="w-3.5 h-3.5" />
                    Médiathèque R2
                  </button>
                  {compressionNote[block.id] && (
                    <span className="text-[11px] font-bold text-mint">{compressionNote[block.id]}</span>
                  )}
                </div>

                {block.url && (
                  <div className="rounded-xl border border-ink/20 bg-paper p-2 flex justify-center">
                    <img
                      src={block.url}
                      alt={block.caption || 'Aperçu'}
                      style={{ width: `${Math.min(100, block.widthPct)}%` }}
                      className={`max-h-44 object-contain ${block.rounded !== false ? 'rounded-lg' : ''}`}
                    />
                  </div>
                )}

                {/* Contrôles Dimension (25% / 50% / 75% / 100%) + Alignement + Coins arrondis */}
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex flex-wrap gap-1">
                    {WIDTH_OPTIONS.map((w) => (
                      <button
                        key={w.pct}
                        type="button"
                        onClick={() => updateBlock(block.id, { widthPct: w.pct })}
                        className={`px-2 py-1 rounded-lg border-2 border-ink text-[11px] font-bold ${
                          block.widthPct === w.pct ? 'bg-sun text-[#151515]' : 'bg-paper text-ink'
                        }`}
                      >
                        {w.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex rounded-lg border-2 border-ink overflow-hidden">
                    {(
                      [
                        { val: 'left', icon: AlignLeft, title: 'À gauche' },
                        { val: 'center', icon: AlignCenter, title: 'Centrée' },
                        { val: 'right', icon: AlignRight, title: 'À droite' },
                      ] as { val: BlockAlign; icon: typeof AlignLeft; title: string }[]
                    ).map(({ val, icon: Icon, title }) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => updateBlock(block.id, { align: val })}
                        className={`p-1.5 ${block.align === val ? 'bg-ink text-paper' : 'bg-paper'}`}
                        title={title}
                      >
                        <Icon className="w-3.5 h-3.5" />
                      </button>
                    ))}
                  </div>

                  <label className="inline-flex items-center gap-1.5 text-[11px] font-bold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={block.rounded !== false}
                      onChange={(e) => updateBlock(block.id, { rounded: e.target.checked })}
                      className="accent-sun"
                    />
                    Arrondie
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={block.caption || ''}
                    onChange={(e) => updateBlock(block.id, { caption: e.target.value })}
                    placeholder="Légende sous la photo (optionnel)"
                    className="nx-input !py-1.5 !text-xs"
                  />
                  <input
                    type="url"
                    value={block.linkUrl || ''}
                    onChange={(e) => updateBlock(block.id, { linkUrl: e.target.value })}
                    placeholder="Lien au clic sur la photo (https://…)"
                    className="nx-input !py-1.5 !text-xs"
                  />
                </div>
              </div>
            )}

            {/* CONTENU BLOC BOUTON */}
            {block.type === 'button' && (
              <div className="space-y-2">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                  <input
                    type="text"
                    value={block.label}
                    onChange={(e) => updateBlock(block.id, { label: e.target.value })}
                    placeholder="Texte du bouton"
                    className="nx-input !py-1.5 !text-xs sm:col-span-5"
                  />
                  <input
                    type="url"
                    value={block.url}
                    onChange={(e) => updateBlock(block.id, { url: e.target.value })}
                    placeholder="https://..."
                    className="nx-input !py-1.5 !text-xs sm:col-span-7"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={block.style || 'primary'}
                    onChange={(e) =>
                      updateBlock(block.id, { style: e.target.value as 'primary' | 'secondary' })
                    }
                    className="nx-input !py-1 !text-xs !w-auto"
                  >
                    <option value="primary">Bouton principal (Soleil)</option>
                    <option value="secondary">Bouton secondaire (Contour)</option>
                  </select>
                  <div className="flex rounded-lg border-2 border-ink overflow-hidden">
                    {(
                      [
                        { val: 'left', icon: AlignLeft },
                        { val: 'center', icon: AlignCenter },
                        { val: 'right', icon: AlignRight },
                      ] as { val: BlockAlign; icon: typeof AlignLeft }[]
                    ).map(({ val, icon: Icon }) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => updateBlock(block.id, { align: val })}
                        className={`p-1.5 ${(block.align || 'left') === val ? 'bg-ink text-paper' : 'bg-paper'}`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {block.type === 'divider' && (
              <div className="py-1">
                <hr className="border-t-2 border-ink/30" />
              </div>
            )}
          </div>
        ))}
      </div>

      {/* MODALE MÉDIATHÈQUE CLOUDFLARE R2 */}
      {libraryOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLibraryOpen(false)}
        >
          <div
            className="nx-card max-w-3xl w-full max-h-[82vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 border-b-2 border-ink/20 flex items-center justify-between gap-2">
              <div>
                <h3 className="nx-title text-base">Médiathèque Cloudflare R2</h3>
                <p className="text-[11px] nx-muted">
                  Photos sécurisées hébergées sur votre propre domaine ({mediaList.length} fichier(s))
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLibraryOpen(false)}
                className="w-9 h-9 rounded-full border-2 border-ink bg-mist inline-flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto flex-1">
              {loadingLibrary ? (
                <div className="py-10 text-center text-xs font-bold nx-muted">Chargement des photos R2…</div>
              ) : mediaList.length === 0 ? (
                <div className="py-10 text-center text-xs nx-muted">
                  Aucune photo importée pour le moment. Utilisez le bouton <strong>+ Importer une photo</strong>.
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {mediaList.map((item) => (
                    <div key={item.key} className="rounded-xl border-2 border-ink/30 bg-mist p-2 flex flex-col gap-2">
                      <button
                        type="button"
                        onClick={() => selectFromLibrary(item)}
                        className="aspect-[4/3] rounded-lg overflow-hidden bg-paper border border-ink/15 hover:opacity-90"
                      >
                        <img src={item.url} alt={item.filename} loading="lazy" className="w-full h-full object-cover" />
                      </button>
                      <div className="flex items-center justify-between gap-1 text-[10px]">
                        <span className="font-bold nx-muted">{formatBytesFr(item.size)}</span>
                        <div className="flex gap-1">
                          <button
                            type="button"
                            onClick={() => selectFromLibrary(item)}
                            className="px-2 py-0.5 rounded bg-sun text-[#151515] font-black"
                          >
                            Insérer
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteFromLibrary(item)}
                            className="p-1 rounded border border-coral text-coral hover:bg-coral hover:text-[#151515]"
                            title="Supprimer de R2"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
