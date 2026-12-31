import { ChangeEvent, useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Eye,
  Scissors,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { BASE_PART_CATALOG, ZONE_SHORT_LABELS } from '../partCatalog';
import {
  applyAutoCutoutToAllLoadedPartsInIndexedDB,
  buildSlimArchiveStateForZipExport,
  FullArchiveState,
  getAllLoadedCreatureImageEntries,
  getAllLoadedPartImageEntries,
  importFullArchiveFromJsonFile,
  isLocalOfflineFusionActive,
} from '../forgeArchiveStore';
import {
  autoCutoutPartToPngBlobAndUrl,
  exportPartsAndSlimJsonAsZip,
  inspectSinglePartTransparency,
  PartAlphaInspectionResult,
  quickCheckHasAlpha,
} from '../localFusionAndInspectorUtils';

export interface DevPartsInspectorModalProps {
  archiveState: FullArchiveState;
  onArchiveRestored: (nextState: FullArchiveState, summaryMsg: string) => void;
  onPartsUpdatedInCache?: (summaryMsg: string) => void;
  onClose: () => void;
}

export function DevPartsInspectorModal({
  archiveState,
  onArchiveRestored,
  onPartsUpdatedInCache,
  onClose,
}: DevPartsInspectorModalProps) {
  const [refreshTick, setRefreshTick] = useState<number>(0);
  const [inspecting, setInspecting] = useState<boolean>(false);
  const [firstFourResults, setFirstFourResults] = useState<
    PartAlphaInspectionResult[]
  >([]);
  const [cutoutPreviewUrls, setCutoutPreviewUrls] = useState<
    Record<string, string>
  >({});
  const [showCutoutPreview, setShowCutoutPreview] = useState<boolean>(false);
  const [cutoutStrength, setCutoutStrength] = useState<'balanced' | 'strong'>(
    'balanced'
  );

  const [totalFoundCount, setTotalFoundCount] = useState<number>(0);
  const [scannedCount, setScannedCount] = useState<number>(0);
  const [transparentTotalCount, setTransparentTotalCount] = useState<number>(0);
  const [opaqueTotalCount, setOpaqueTotalCount] = useState<number>(0);

  const [busyStatus, setBusyStatus] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [autoCutoutOnZip, setAutoCutoutOnZip] = useState<boolean>(true);

  const totalCatalogCount = BASE_PART_CATALOG.length;
  const unlockedCount = Object.values(archiveState.ownedParts).filter(
    (p) => p.unlocked
  ).length;
  const offlineFusionActive = isLocalOfflineFusionActive();

  // Inspect loaded part images (first 4 in full detail + full-archive alpha scan)
  useEffect(() => {
    let cancelled = false;

    const runInspection = async () => {
      const allEntries = getAllLoadedPartImageEntries();
      setTotalFoundCount(allEntries.length);

      if (allEntries.length === 0) {
        setFirstFourResults([]);
        setCutoutPreviewUrls({});
        setScannedCount(0);
        setTransparentTotalCount(0);
        setOpaqueTotalCount(0);
        setInspecting(false);
        return;
      }

      setInspecting(true);
      const topFourSlice = allEntries.slice(0, 4);
      const detailedFour: PartAlphaInspectionResult[] = [];

      for (const item of topFourSlice) {
        try {
          const res = await inspectSinglePartTransparency(
            item.partId,
            item.dataUrl
          );
          detailedFour.push(res);
        } catch {
          // Ignore malformed entry
        }
      }

      if (cancelled) return;
      setFirstFourResults(detailedFour);

      // Default ZIP auto-cutout checkbox ON whenever solid backgrounds are detected
      const anyOpaqueInTopFour = detailedFour.some((r) => !r.hasAlphaChannel);
      setAutoCutoutOnZip(anyOpaqueInTopFour);

      // Background scan all loaded images (e.g. 256/256) in light async batches
      let transCount = 0;
      let opqCount = 0;
      for (let i = 0; i < allEntries.length; i++) {
        if (cancelled) return;
        try {
          const hasAlpha = await quickCheckHasAlpha(allEntries[i].dataUrl);
          if (hasAlpha) transCount += 1;
          else opqCount += 1;
        } catch {
          opqCount += 1;
        }

        if ((i + 1) % 16 === 0 || i === allEntries.length - 1) {
          if (cancelled) return;
          setScannedCount(i + 1);
          setTransparentTotalCount(transCount);
          setOpaqueTotalCount(opqCount);
          await new Promise<void>((r) => window.setTimeout(r, 0));
        }
      }

      if (!cancelled) {
        setAutoCutoutOnZip(opqCount > 0);
        setInspecting(false);
      }
    };

    void runInspection();

    return () => {
      cancelled = true;
    };
  }, [archiveState.updatedAt, refreshTick]);

  // Compute live Auto-Freisteller preview for the 4 checkerboard cards when toggled ON
  useEffect(() => {
    let cancelled = false;
    if (!showCutoutPreview || firstFourResults.length === 0) {
      return;
    }

    const buildPreviews = async () => {
      const nextMap: Record<string, string> = {};
      for (const item of firstFourResults) {
        if (cancelled) return;
        try {
          const cut = await autoCutoutPartToPngBlobAndUrl(
            item.dataUrl,
            cutoutStrength
          );
          nextMap[item.partId] = cut.dataUrl;
        } catch {
          nextMap[item.partId] = item.dataUrl;
        }
      }
      if (!cancelled) {
        setCutoutPreviewUrls(nextMap);
      }
    };

    void buildPreviews();
    return () => {
      cancelled = true;
    };
  }, [cutoutStrength, firstFourResults, showCutoutPreview]);

  const handleLoadLargeJsonInsideInspector = useCallback(
    async (e: ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file || busyStatus) return;

      setErrorBanner(null);
      setStatusBanner(null);
      setBusyStatus('Starte FileReader für große Savegame-JSON…');

      try {
        const result = await importFullArchiveFromJsonFile(file, (progress) => {
          setBusyStatus(progress);
        });
        setShowCutoutPreview(false);
        setCutoutPreviewUrls({});
        setRefreshTick((t) => t + 1);
        const msg = `JSON geladen: ${result.partCount}/${totalCatalogCount} Bilder in IndexedDB gespeichert (${result.unlockedPartCount} Teile freigeschaltet · 0 Bytes in localStorage)!`;
        setStatusBanner(msg);
        onArchiveRestored(result.restoredState, msg);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        setErrorBanner(`JSON-Import fehlgeschlagen: ${msg}`);
      } finally {
        setBusyStatus(null);
      }
    },
    [busyStatus, onArchiveRestored, totalCatalogCount]
  );

  const handleApplyAutoCutoutToIndexedDB = useCallback(async () => {
    if (busyStatus || totalFoundCount === 0) return;
    setErrorBanner(null);
    setStatusBanner(null);
    setBusyStatus('Starte Auto-Freisteller für alle Teile in IndexedDB…');

    try {
      const res = await applyAutoCutoutToAllLoadedPartsInIndexedDB(
        cutoutStrength,
        (done, total, partName) => {
          setBusyStatus(
            `Stelle frei & speichere in IndexedDB (${done}/${total}): ${partName}…`
          );
        }
      );
      setShowCutoutPreview(false);
      setCutoutPreviewUrls({});
      setRefreshTick((t) => t + 1);
      const msg = `Auto-Freisteller fertig: ${res.newlyCutoutCount} Teile neu freigestellt (${res.alreadyTransparentCount} waren bereits transparent) – dauerhaft in IndexedDB gespeichert!`;
      setStatusBanner(msg);
      onPartsUpdatedInCache?.(msg);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setErrorBanner(`Auto-Freisteller fehlgeschlagen: ${msg}`);
    } finally {
      setBusyStatus(null);
    }
  }, [busyStatus, cutoutStrength, onPartsUpdatedInCache, totalFoundCount]);

  const handleExportZipPackage = useCallback(async () => {
    if (busyStatus || totalFoundCount === 0) return;
    setErrorBanner(null);
    setStatusBanner(null);
    setBusyStatus('Lade JSZip über CDN & bereite Einzel-PNGs vor…');

    try {
      const partEntries = getAllLoadedPartImageEntries();
      const creatureEntries = getAllLoadedCreatureImageEntries();
      const slimState = buildSlimArchiveStateForZipExport(archiveState);

      const summary = await exportPartsAndSlimJsonAsZip({
        slimSavePayload: slimState,
        partEntries,
        creatureEntries,
        autoCutoutOpaqueParts: autoCutoutOnZip,
        onProgress: (_curr, _tot, text) => {
          setBusyStatus(text);
        },
      });

      setStatusBanner(
        `ZIP exportiert (${summary.zipFileName}): ${summary.exportedPartPngCount} Einzel-PNGs${
          summary.autoCutoutAppliedCount > 0
            ? ` (${summary.autoCutoutAppliedCount} automatisch freigestellt)`
            : ''
        } + schlanke spielstand-daten.json ohne Base64!`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setErrorBanner(`ZIP-Export fehlgeschlagen: ${msg}`);
    } finally {
      setBusyStatus(null);
    }
  }, [archiveState, autoCutoutOnZip, busyStatus, totalFoundCount]);

  const allTransparent =
    totalFoundCount > 0 && opaqueTotalCount === 0 && transparentTotalCount > 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="DEV: Geladene Teile prüfen, Auto-Freisteller & ZIP-Export"
      className="fixed inset-0 z-[10050] flex items-center justify-center bg-black/88 p-2.5 backdrop-blur-xs sm:p-4 select-text"
    >
      <div className="flex max-h-[94dvh] w-full max-w-2xl flex-col border-2 border-[#d4af63] bg-[#0e1318] p-3.5 text-[#efe3c8] shadow-[0_0_40px_rgba(0,0,0,0.95)] sm:p-4">
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-2 border-b border-[#8c7143]/60 pb-2.5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-sm font-bold tracking-wide text-[#fde68a] sm:text-base">
                🔍 DEV: Geladene Teile prüfen &amp; ZIP-Entpacker
              </h2>
              <span
                className={`border px-2 py-0.5 font-mono text-[10px] font-bold ${
                  offlineFusionActive
                    ? 'border-[#34d399]/80 bg-[#0d2920] text-[#6ee7b7]'
                    : 'border-[#7d643d] bg-[#171f26] text-[#cbb78f]'
                }`}
              >
                {offlineFusionActive
                  ? 'Offline-Fusion aktiv (0 Nano-Banana-Calls)'
                  : 'Wartet auf Teile-Import'}
              </span>
            </div>
            <p className="mt-0.5 font-mono text-[10.5px] text-[#b9a47e]">
              Speicherort: 100 % IndexedDB (SchmiedeArchiveDB) · 0 Bytes in
              localStorage
            </p>
          </div>

          <button
            type="button"
            disabled={Boolean(busyStatus)}
            onClick={onClose}
            aria-label="DEV-Inspektor schließen"
            className="flex h-9 w-9 shrink-0 items-center justify-center border border-[#7d643d] bg-[#161e25] text-[#ebd096] hover:border-[#fbbf24] hover:text-white disabled:opacity-45"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Live Busy Progress Bar */}
        {busyStatus && (
          <div
            role="status"
            className="mt-2.5 flex items-center gap-2.5 border border-[#fbbf24] bg-[#241a0a] px-3 py-2 text-xs font-semibold text-[#fff3cf]"
          >
            <Sparkles className="h-4 w-4 shrink-0 animate-spin text-[#fbbf24]" />
            <span className="min-w-0 flex-1 break-words font-mono text-[11px]">
              {busyStatus}
            </span>
          </div>
        )}

        {errorBanner && (
          <div
            role="alert"
            className="mt-2.5 border border-[#ef4444] bg-[#260d10] px-3 py-2 font-mono text-[11px] text-[#fecaca]"
          >
            {errorBanner}
          </div>
        )}

        {statusBanner && (
          <div
            role="status"
            className="mt-2.5 border border-[#34d399]/80 bg-[#0e261e] px-3 py-2 font-mono text-[11px] text-[#a7f3d0]"
          >
            {statusBanner}
          </div>
        )}

        {/* Scrollable Content */}
        <div className="mt-3 space-y-3 overflow-y-auto pr-0.5">
          {/* Quick Large-JSON FileReader Loader inside Inspector */}
          <div className="flex flex-wrap items-center justify-between gap-2 border border-[#7d643d]/70 bg-[#131a21] px-3 py-2">
            <div className="min-w-0 flex-1">
              <p className="font-display text-xs font-bold text-[#ebd096]">
                Große Savegame-JSON einlesen (FileReader → IndexedDB)
              </p>
              <p className="text-[10.5px] text-[#b9a47e]">
                Liest auch sehr große JSONs mit 256 Base64-Bildern flüssig in
                Blöcken ein, ohne localStorage zu nutzen.
              </p>
            </div>
            <label
              className={`flex min-h-[36px] shrink-0 cursor-pointer items-center gap-1.5 border border-[#e5c278] bg-gradient-to-b from-[#543c16] to-[#291c08] px-3 font-display text-xs font-bold text-[#fff3cf] shadow hover:brightness-110 active:scale-95 ${
                busyStatus ? 'pointer-events-none opacity-45' : ''
              }`}
            >
              <Upload className="h-3.5 w-3.5 text-[#fbbf24]" />
              <span>📂 JSON-Datei wählen</span>
              <input
                type="file"
                accept=".json,application/json"
                disabled={Boolean(busyStatus)}
                onChange={(e) => {
                  void handleLoadLargeJsonInsideInspector(e);
                }}
                className="sr-only"
              />
            </label>
          </div>

          {/* Automatic Summary Box: a) Found Count & b) Alpha / Solid Background Verdict */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div className="border border-[#7d643d]/80 bg-[#12181f] p-2.5">
              <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#b9a47e]">
                a) Gefundene Bilder in IndexedDB
              </p>
              <p className="mt-1 font-display text-base font-bold text-[#fff3cf]">
                {totalFoundCount} / {totalCatalogCount} Teile-Bilder gefunden
              </p>
              <p className="mt-0.5 font-mono text-[10.5px] text-[#cbb78f]">
                Inventar freigeschaltet: {unlockedCount}/{totalCatalogCount} ·
                Fusionen: {archiveState.gameSave.roster.length}
              </p>
            </div>

            <div
              className={`border p-2.5 ${
                totalFoundCount === 0
                  ? 'border-[#6b5635]/70 bg-[#12181f]'
                  : allTransparent
                    ? 'border-[#34d399]/80 bg-[#0d241c]'
                    : 'border-[#f59e0b]/85 bg-[#23190a]'
              }`}
            >
              <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#b9a47e]">
                b) Transparenz- &amp; Hintergrund-Status
              </p>
              {totalFoundCount === 0 ? (
                <p className="mt-1 font-display text-xs font-bold text-[#cbb78f]">
                  Noch keine Bilder geladen – wähle oben deine JSON-Datei über
                  „📂 LADEN“.
                </p>
              ) : allTransparent ? (
                <>
                  <p className="mt-1 flex items-center gap-1.5 font-display text-xs font-bold text-[#6ee7b7] sm:text-sm">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#34d399]" />
                    <span>Bereits transparent (Alpha-Kanal vorhanden)</span>
                  </p>
                  <p className="mt-0.5 font-mono text-[10.5px] text-[#a7f3d0]">
                    {transparentTotalCount}/{scannedCount} geprüfte PNGs haben
                    echten transparenten Hintergrund.
                  </p>
                </>
              ) : (
                <>
                  <p className="mt-1 font-display text-xs font-bold text-[#fde047] sm:text-sm">
                    Fester Karten-Hintergrund vorhanden (kein Alpha-Kanal bei{' '}
                    {opaqueTotalCount}/{scannedCount})
                  </p>
                  <p className="mt-0.5 font-mono text-[10.5px] text-[#fde68a]">
                    {transparentTotalCount} transparent · {opaqueTotalCount} mit
                    festem Hintergrund
                    {inspecting
                      ? ` (prüfe ${scannedCount}/${totalFoundCount}…)`
                      : ' – Auto-Freisteller bereit!'}
                  </p>
                </>
              )}
            </div>
          </div>

          {/* First 4 Loaded Images on Checkerboard Background */}
          <div className="border border-[#8c7143]/75 bg-[#11171d] p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-xs font-bold tracking-wide text-[#fde68a]">
                  Erste 4 geladene Bilder auf Schachbrett-Hintergrund
                </h3>
                <p className="text-[10.5px] text-[#b9a47e]">
                  Sichtbares Schachbrett = echter transparenter Alpha-Kanal.
                </p>
              </div>

              {firstFourResults.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    disabled={Boolean(busyStatus)}
                    onClick={() => setShowCutoutPreview((v) => !v)}
                    className={`flex min-h-[30px] items-center gap-1 border px-2.5 font-mono text-[10px] font-bold transition-colors ${
                      showCutoutPreview
                        ? 'border-[#34d399] bg-[#0f2c23] text-[#a7f3d0]'
                        : 'border-[#c9a96e] bg-[#1a222a] text-[#fde68a] hover:border-[#fbbf24]'
                    }`}
                  >
                    <Eye className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      {showCutoutPreview
                        ? 'Vorschau: Auto-Freisteller EIN'
                        : 'Auto-Freisteller auf Schachbrett testen'}
                    </span>
                  </button>

                  {showCutoutPreview && (
                    <button
                      type="button"
                      disabled={Boolean(busyStatus)}
                      onClick={() =>
                        setCutoutStrength((s) =>
                          s === 'balanced' ? 'strong' : 'balanced'
                        )
                      }
                      className="min-h-[30px] border border-[#7d643d] bg-[#171f26] px-2 font-mono text-[10px] font-bold text-[#ebd096] hover:border-[#fbbf24]"
                    >
                      Toleranz:{' '}
                      {cutoutStrength === 'balanced' ? 'Ausgewogen' : 'Stark'}
                    </button>
                  )}
                </div>
              )}
            </div>

            {firstFourResults.length === 0 ? (
              <div className="mt-2.5 border border-dashed border-[#6b5635] bg-[#0c1014] py-8 text-center font-mono text-xs text-[#a8946e]">
                Keine geladenen Körperteil-Bilder im IndexedDB-Archiv gefunden.
              </div>
            ) : (
              <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {firstFourResults.map((item, idx) => {
                  const displayUrl =
                    showCutoutPreview && cutoutPreviewUrls[item.partId]
                      ? cutoutPreviewUrls[item.partId]
                      : item.dataUrl;
                  const transPct = Math.round(item.transparentPixelRatio * 100);
                  return (
                    <div
                      key={item.partId}
                      className="flex flex-col overflow-hidden border border-[#8c7143]/80 bg-[#0b0f13]"
                    >
                      {/* Checkerboard Canvas Window (Tailwind conic-gradient checkerboard — zero inline styles!) */}
                      <div className="relative aspect-square w-full overflow-hidden bg-[conic-gradient(#353c46_90deg,#181c22_90deg_180deg,#353c46_180deg_270deg,#181c22_270deg)] bg-[size:16px_16px]">
                        <img
                          src={displayUrl}
                          alt={item.partName}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-contain"
                        />
                        <span className="absolute top-1 left-1 border border-[#9b7a45]/80 bg-[#0d1116]/92 px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#fde68a]">
                          #{idx + 1} · {ZONE_SHORT_LABELS[item.zone]}
                        </span>
                        <span className="absolute top-1 right-1 bg-[#0d1116]/92 px-1.5 py-0.5 font-mono text-[8.5px] font-bold text-[#cbb78f]">
                          {item.width}×{item.height}
                        </span>
                      </div>

                      {/* Metadata & Alpha Verdict Footer */}
                      <div className="border-t border-[#6b5635]/60 bg-[#131920] p-1.5">
                        <p className="truncate font-display text-[10.5px] font-bold text-[#fff3cf]">
                          {item.partName}
                        </p>
                        <p className="truncate font-mono text-[8.5px] text-[#9fb0c2]">
                          {item.partId}
                        </p>
                        <p
                          className={`mt-1 truncate font-mono text-[9px] font-bold ${
                            showCutoutPreview
                              ? 'text-[#6ee7b7]'
                              : item.hasAlphaChannel
                                ? 'text-[#6ee7b7]'
                                : 'text-[#fbbf24]'
                          }`}
                        >
                          {showCutoutPreview
                            ? '✂️ Freisteller-Vorschau'
                            : item.hasAlphaChannel
                              ? `✓ Alpha vorhanden (${transPct}% frei)`
                              : `▪ Fester Hintergrund (${
                                  item.detectedBgKind === 'light-card'
                                    ? 'Hell'
                                    : 'Dunkel'
                                })`}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Auto-Freisteller & JSZip Export Section */}
          <div className="space-y-2.5 border border-[#a68750]/80 bg-[#12181f] p-3">
            <h3 className="font-display text-xs font-bold tracking-wide text-[#fde68a]">
              Auto-Freisteller &amp; Einzel-PNG + Schlanke Daten-JSON (ZIP über
              JSZip-CDN)
            </h3>

            {opaqueTotalCount > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 border border-[#7d643d]/70 bg-[#0d1217] p-2">
                <p className="min-w-0 flex-1 text-[10.5px] leading-snug text-[#cbb78f]">
                  <strong className="text-[#fde68a]">
                    Optional für direkte In-App-Fusionen:
                  </strong>{' '}
                  Alle {opaqueTotalCount} Bilder mit festem Karten-Hintergrund
                  jetzt einmalig direkt in IndexedDB freistellen.
                </p>
                <button
                  type="button"
                  disabled={Boolean(busyStatus) || totalFoundCount === 0}
                  onClick={() => {
                    void handleApplyAutoCutoutToIndexedDB();
                  }}
                  className="flex min-h-[34px] shrink-0 items-center gap-1.5 border border-[#6ee7b7]/80 bg-[#0f2c23] px-2.5 font-display text-[10.5px] font-bold text-[#d1fae5] hover:brightness-110 active:scale-95 disabled:opacity-45"
                >
                  <Scissors className="h-3.5 w-3.5 shrink-0 text-[#34d399]" />
                  <span>
                    ✂️ Jetzt in IndexedDB freistellen ({opaqueTotalCount})
                  </span>
                </button>
              </div>
            )}

            <label className="flex cursor-pointer items-center gap-2 border border-[#5e4c30]/75 bg-[#0e1318] px-2.5 py-2 font-mono text-[10.5px] text-[#efe3c8]">
              <input
                type="checkbox"
                checked={autoCutoutOnZip}
                disabled={Boolean(busyStatus)}
                onChange={(e) => setAutoCutoutOnZip(e.target.checked)}
                className="h-4 w-4 accent-[#fbbf24]"
              />
              <span>
                Beim ZIP-Export festen Karten-Hintergrund automatisch
                freistellen (transparente Alpha-PNGs erzeugen)
              </span>
            </label>

            <button
              type="button"
              disabled={Boolean(busyStatus) || totalFoundCount === 0}
              onClick={() => {
                void handleExportZipPackage();
              }}
              className="flex min-h-[46px] w-full items-center justify-center gap-2 border-2 border-[#f2d28b] bg-gradient-to-b from-[#694c1d] via-[#483210] to-[#291b07] px-4 py-2 text-center font-display text-xs font-bold tracking-wide text-[#fff3cf] shadow-lg hover:brightness-110 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-45 sm:text-[13px]"
            >
              <Download className="h-4 w-4 shrink-0 text-[#fbbf24]" />
              <span>
                Alle 256 Bilder als einzelne PNGs + schlanke Daten-JSON (ZIP)
                exportieren
                {totalFoundCount > 0 && totalFoundCount !== 256
                  ? ` (${totalFoundCount} geladen)`
                  : ''}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
