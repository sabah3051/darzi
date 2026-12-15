import { useState } from "react";
import { Link, useLocation, useParams } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { Shuffle, ArrowLeft, Sparkles, Layers, ArrowRight } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetPairingSession,
  getGetPairingSessionQueryKey,
  useGeneratePairingSession,
  useRedrawPairingSession,
  useRedrawSingleSwatch,
  getGetStudioStatsQueryKey,
  getListPairingSessionsQueryKey,
  type TextileSwatch,
  type PairingMode,
} from "@workspace/api-client-react";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { useProgressiveImages } from "@/hooks/use-progressive-images";
import {
  buildRandomFabricPrompt,
  FABRIC_OPTIONS,
  TEXTURE_OPTIONS,
} from "@/lib/textile-presets";
import { FabricImage } from "@/components/loom/fabric-image";
import { SwatchCard, type SwatchRedrawOptions } from "@/components/loom/swatch-card";
import { SwatchDetail } from "@/components/loom/swatch-detail";
import { usePin } from "@/components/loom/use-pin";

export default function SessionPage() {
  const params = useParams<{ id: string }>();
  const [, nav] = useLocation();
  const id = Number(params.id);
  const qc = useQueryClient();
  const { toast } = useToast();
  const key = getGetPairingSessionQueryKey(id);
  const { data: s, isLoading, isError, refetch } = useGetPairingSession(id, { query: { enabled: !!id, queryKey: key } });
  const { retrySwatch, retrySource } = useProgressiveImages(s);
  const pin = usePin();
  const genNew = useGeneratePairingSession();
  const redrawAll = useRedrawPairingSession();
  const redrawOne = useRedrawSingleSwatch();
  const [keepPinned, setKeepPinned] = useState(true);
  const [mode, setMode] = useState<PairingMode | null>(null);
  const [busy, setBusy] = useState<Set<number>>(new Set());
  const [open, setOpen] = useState<TextileSwatch | null>(null);

  // Similar-style texture/fabric toggle state for redrawing the board
  const [similarPanelOpen, setSimilarPanelOpen] = useState(false);
  const [targetTexture, setTargetTexture] = useState<string | undefined>(undefined);
  const [targetFabric, setTargetFabric] = useState<string | undefined>(undefined);

  // Optional custom new-fabric input right on the results page
  const [customNewOpen, setCustomNewOpen] = useState(false);
  const [customQuery, setCustomQuery] = useState("");

  const activeMode = mode ?? s?.mode ?? "both";

  const doRedrawAll = (opts?: { styleMode?: "new" | "similar"; targetTexture?: string; targetFabric?: string }) => {
    redrawAll.mutate(
      {
        sessionId: id,
        data: {
          keepPinned,
          mode: activeMode,
          styleMode: opts?.styleMode ?? "new",
          targetTexture: opts?.targetTexture,
          targetFabric: opts?.targetFabric,
        },
      },
      {
        onSuccess: (d) => {
          qc.setQueryData(key, d);
          qc.invalidateQueries({ queryKey: getGetStudioStatsQueryKey() });
          qc.invalidateQueries({ queryKey: getListPairingSessionsQueryKey() });
        },
        onError: () => toast({ title: "Redraw failed", variant: "destructive" }),
      },
    );
  };

  const doRedrawOne = (sw: TextileSwatch, opts?: SwatchRedrawOptions) => {
    setBusy((b) => new Set(b).add(sw.id));
    redrawOne.mutate(
      {
        sessionId: id,
        swatchId: sw.id,
        data: {
          relationship: sw.relationship,
          styleMode: opts?.styleMode ?? "new",
          targetTexture: opts?.targetTexture,
          targetFabric: opts?.targetFabric,
        },
      },
      {
        onSettled: () => {
          setBusy((b) => {
            const n = new Set(b);
            n.delete(sw.id);
            return n;
          });
          qc.invalidateQueries({ queryKey: key });
        },
        onError: () => toast({ title: "That swatch wouldn't budge", variant: "destructive" }),
      },
    );
  };

  const doDrawEntirelyNewFabric = (explicitPrompt?: string) => {
    const prompt = (explicitPrompt ?? buildRandomFabricPrompt()).trim();
    if (prompt.length < 2) {
      toast({ title: "Describe a fabric first" });
      return;
    }
    genNew.mutate(
      { data: { query: prompt, mode: activeMode } },
      {
        onSuccess: (created) => {
          qc.setQueryData(getGetPairingSessionQueryKey(created.id), created);
          qc.invalidateQueries({ queryKey: getGetStudioStatsQueryKey() });
          qc.invalidateQueries({ queryKey: getListPairingSessionsQueryKey() });
          setCustomQuery("");
          setCustomNewOpen(false);
          setSimilarPanelOpen(false);
          nav(`/session/${created.id}`);
        },
        onError: () =>
          toast({
            title: "Couldn't draw a new fabric",
            description: "Please try again.",
            variant: "destructive",
          }),
      },
    );
  };

  if (isLoading) return (
    <div className="max-w-[1400px] mx-auto px-5 md:px-8 py-10 grid md:grid-cols-[340px_1fr] gap-10">
      <Skeleton className="aspect-[4/5] bg-primary/40" />
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-6">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="aspect-[4/6] bg-muted" />)}</div>
    </div>
  );
  if (isError || !s) return (
    <div className="max-w-xl mx-auto px-6 py-24 text-center">
      <h1 className="font-display text-4xl">This bolt has gone missing.</h1>
      <p className="text-muted-foreground mt-3">The session couldn't be loaded. It may have been cleared from the table.</p>
      <div className="mt-6 flex justify-center gap-3">
        <button onClick={() => refetch()} className="px-4 py-2 border-2 border-foreground font-semibold" data-testid="button-retry-session">Try again</button>
        <Link href="/" className="px-4 py-2 bg-primary border-2 border-foreground font-semibold" data-testid="link-new-search">New search</Link>
      </div>
    </div>
  );

  const groups = (["complementary", "contrasting"] as const).map((r) => ({ r, items: s.swatches.filter((x) => x.relationship === r).sort((a, b) => a.slotIndex - b.slotIndex) })).filter((g) => g.items.length);

  return (
    <div className="max-w-[1400px] mx-auto px-5 md:px-8 py-8 md:py-12">
      <Link href="/" className="inline-flex items-center gap-1.5 text-sm font-medium hover:gap-2.5 transition-all" data-testid="link-back-studio"><ArrowLeft className="w-4 h-4" /> New description</Link>
      <div className="mt-6 grid lg:grid-cols-[340px_1fr] gap-10 lg:gap-14">
        <motion.aside initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }} className="lg:sticky lg:top-24 self-start">
          <div className="bg-primary p-3 border-2 border-foreground shadow-[6px_6px_0_hsl(var(--foreground))]">
            <div className="aspect-[4/5] pinked">
              <FabricImage status={s.sourceImageStatus} url={s.sourceImageUrl} hex={s.sourceColorHex} alt={s.sourceTitle} onRetry={() => retrySource(s.id)} testId="img-source" />
            </div>
            <div className="pt-3 px-1">
              <span className="font-mono text-[10px] uppercase tracking-[.2em]">Your cloth</span>
              <h1 className="font-display text-2xl leading-tight" data-testid="text-source-title">{s.sourceTitle}</h1>
              <p className="text-sm mt-1">{s.sourceColorName} &middot; {s.sourcePattern}</p>
              <p className="text-sm opacity-75">{s.sourceComposition}</p>
            </div>
          </div>
          <p className="mt-5 font-display italic text-foreground/70 text-sm">&ldquo;{s.query}&rdquo;</p>

          <div className="mt-5 space-y-2.5">
            <button
              type="button"
              disabled={genNew.isPending}
              onClick={() => doDrawEntirelyNewFabric()}
              data-testid="button-new-random-fabric"
              className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#E31E24] text-[#FFF57A] border-2 border-[#1A1410] shadow-[3px_3px_0_#1A1410] px-4 py-2.5 font-['Shrikhand',Georgia,serif] text-base tracking-wide hover:bg-[#CC191F] active:translate-x-[1px] active:translate-y-[1px] transition-all disabled:opacity-70"
            >
              <Sparkles className={`w-4 h-4 ${genNew.isPending ? "spin-slow" : ""}`} />
              {genNew.isPending ? "Weaving new fabric..." : "Redraw new fabric"}
            </button>

            <button
              type="button"
              onClick={() => setCustomNewOpen((o) => !o)}
              data-testid="button-toggle-custom-fabric"
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-full bg-[#FCD32B] text-[#1A1410] border-2 border-[#1A1410] shadow-[2px_2px_0_#1A1410] px-4 py-2 font-['Shrikhand',Georgia,serif] text-sm tracking-wide hover:bg-[#FFF066] active:translate-x-[1px] active:translate-y-[1px] transition-all"
            >
              {customNewOpen ? "Hide custom prompt" : "Or describe another fabric"}
            </button>

            <AnimatePresence>
              {customNewOpen && (
                <motion.form
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  onSubmit={(e) => {
                    e.preventDefault();
                    doDrawEntirelyNewFabric(customQuery);
                  }}
                  className="overflow-hidden"
                >
                  <div className="p-3 bg-[#FEF9D7] border-2 border-[#1A1410] space-y-2">
                    <input
                      value={customQuery}
                      onChange={(e) => setCustomQuery(e.target.value)}
                      placeholder="e.g. emerald silk velvet with ikat..."
                      data-testid="input-custom-new-fabric"
                      className="w-full bg-transparent border-b-2 border-[#1A1410]/40 focus:border-[#E31E24] py-1 text-sm text-[#1A1410] placeholder:text-[#1A1410]/40 focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={genNew.isPending}
                      data-testid="button-submit-custom-fabric"
                      className="w-full inline-flex items-center justify-center gap-1.5 rounded-full bg-[#E31E24] text-[#FFF57A] border-2 border-[#1A1410] shadow-[2px_2px_0_#1A1410] py-1.5 font-['Shrikhand',Georgia,serif] text-sm tracking-wide hover:bg-[#CC191F] disabled:opacity-60"
                    >
                      Draw this fabric <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </motion.form>
              )}
            </AnimatePresence>
          </div>
        </motion.aside>

        <section>
          <div className="flex flex-wrap items-center gap-3 pb-5 border-b-2 border-foreground">
            <div>
              <span className="font-mono text-[10px] uppercase tracking-[.2em] text-muted-foreground">Draw no.</span>
              <AnimatePresence mode="popLayout"><motion.div key={s.drawCount} initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -20, opacity: 0 }} className="font-display text-4xl leading-none" data-testid="text-draw-count">{String(s.drawCount).padStart(2, "0")}</motion.div></AnimatePresence>
            </div>
            <div className="ml-auto flex flex-wrap items-center gap-2.5">
              <select value={activeMode} onChange={(e) => setMode(e.target.value as PairingMode)} data-testid="select-mode" className="bg-[#FFFDF7] border-2 border-[#1A1410] px-3 py-2 text-xs font-bold rounded-full">
                <option value="both">Both</option><option value="complementary">Complementary</option><option value="contrasting">Contrasting</option>
              </select>
              <label className="flex items-center gap-2 text-xs font-semibold"><Switch checked={keepPinned} onCheckedChange={setKeepPinned} data-testid="switch-keep-pinned" /> Keep pinned</label>
              <button
                type="button"
                onClick={() => setSimilarPanelOpen((o) => !o)}
                data-testid="button-toggle-similar-panel"
                className={`inline-flex items-center gap-1.5 px-4 py-2 font-['Shrikhand',Georgia,serif] text-sm tracking-wide rounded-full border-2 border-[#1A1410] shadow-[2px_2px_0_#1A1410] active:translate-x-[1px] active:translate-y-[1px] transition-all ${
                  similarPanelOpen
                    ? "bg-[#FF6B00] text-[#FFF57A]"
                    : "bg-[#FCD32B] text-[#1A1410] hover:bg-[#FFF066]"
                }`}
              >
                <Layers className="w-3.5 h-3.5" /> Similar style
              </button>
              <button onClick={() => doRedrawAll({ styleMode: "new" })} disabled={redrawAll.isPending} data-testid="button-redraw-all"
                className="inline-flex items-center gap-2 rounded-full bg-[#E31E24] text-[#FFF57A] border-2 border-[#1A1410] shadow-[2px_2px_0_#1A1410] px-5 py-2 font-['Shrikhand',Georgia,serif] text-sm tracking-wide hover:bg-[#CC191F] active:translate-x-[1px] active:translate-y-[1px] disabled:opacity-70 transition-all">
                <Shuffle className={`w-3.5 h-3.5 ${redrawAll.isPending ? "spin-slow" : ""}`} /> {redrawAll.isPending ? "Reshuffling" : "Redraw all"}
              </button>
            </div>
          </div>

          <AnimatePresence>
            {similarPanelOpen && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden"
              >
                <div className="mt-4 p-4 bg-[#FEF9D7] border-2 border-[#1A1410] shadow-[4px_4px_0_#1A1410] space-y-3" data-testid="panel-similar-style">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#E31E24] font-bold">
                      Similar style — toggle texture &amp; fabric
                    </span>
                    {(targetTexture || targetFabric) && (
                      <button
                        type="button"
                        onClick={() => {
                          setTargetTexture(undefined);
                          setTargetFabric(undefined);
                        }}
                        className="text-[11px] font-semibold underline text-[#1A1410]/70 hover:text-[#E31E24]"
                      >
                        Clear selections
                      </button>
                    )}
                  </div>

                  <div>
                    <span className="block font-mono text-[10px] uppercase tracking-[0.16em] text-[#1A1410]/70 mb-1.5">
                      Texture / Weave
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {TEXTURE_OPTIONS.map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setTargetTexture((cur) => (cur === t ? undefined : t))}
                          data-testid={`chip-texture-${t.toLowerCase().replace(/\s+/g, "-")}`}
                          className={`px-3 py-1 text-xs font-bold rounded-full border-2 border-[#1A1410] transition-all ${
                            targetTexture === t
                              ? "bg-[#E31E24] text-[#FFF57A] shadow-[2px_2px_0_#1A1410]"
                              : "bg-[#FFFDF7] text-[#1A1410] hover:bg-[#FCD32B]/60"
                          }`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <span className="block font-mono text-[10px] uppercase tracking-[0.16em] text-[#1A1410]/70 mb-1.5">
                      Fabric / Fibre
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {FABRIC_OPTIONS.map((f) => (
                        <button
                          key={f}
                          type="button"
                          onClick={() => setTargetFabric((cur) => (cur === f ? undefined : f))}
                          data-testid={`chip-fabric-${f.toLowerCase().replace(/\s+/g, "-")}`}
                          className={`px-3 py-1 text-xs font-bold rounded-full border-2 border-[#1A1410] transition-all ${
                            targetFabric === f
                              ? "bg-[#E31E24] text-[#FFF57A] shadow-[2px_2px_0_#1A1410]"
                              : "bg-[#FFFDF7] text-[#1A1410] hover:bg-[#FCD32B]/60"
                          }`}
                        >
                          {f}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="pt-1 flex justify-end">
                    <button
                      type="button"
                      disabled={redrawAll.isPending}
                      onClick={() =>
                        doRedrawAll({
                          styleMode: "similar",
                          targetTexture,
                          targetFabric,
                        })
                      }
                      data-testid="button-redraw-similar-all"
                      className="inline-flex items-center gap-2 rounded-full bg-[#E31E24] text-[#FFF57A] border-2 border-[#1A1410] shadow-[2px_2px_0_#1A1410] px-5 py-2 font-['Shrikhand',Georgia,serif] text-sm tracking-wide hover:bg-[#CC191F] active:translate-x-[1px] active:translate-y-[1px] disabled:opacity-60 transition-all"
                    >
                      <Layers className={`w-3.5 h-3.5 ${redrawAll.isPending ? "spin-slow" : ""}`} />
                      {redrawAll.isPending
                        ? "Weaving similar..."
                        : `Redraw similar${targetTexture || targetFabric ? ` (${[targetTexture, targetFabric].filter(Boolean).join(" · ")})` : ""}`}
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {groups.length === 0 && <p className="py-16 text-center text-muted-foreground font-display italic text-xl">The board is bare. Redraw to lay out new pairings.</p>}
          {groups.map((g) => (
            <div key={g.r} className="mt-10">
              <div className="flex items-baseline gap-3 mb-6">
                <h2 className="font-display text-3xl italic">{g.r === "complementary" ? "Kin" : "Foils"}</h2>
                <span className="font-mono text-[10px] uppercase tracking-[.2em] text-muted-foreground">{g.r === "complementary" ? "complementary — sits beside it" : "contrasting — argues with it"}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-x-6 gap-y-10">
                <AnimatePresence mode="popLayout">
                  {g.items.map((sw, i) => (
                    <SwatchCard key={sw.id} swatch={sw} index={i} redrawing={busy.has(sw.id) || (redrawAll.isPending && !(keepPinned && sw.pinned))}
                      onRedraw={(opts) => doRedrawOne(sw, opts)} onPin={() => pin(sw)} onOpen={() => setOpen(sw)} onRetry={() => retrySwatch(s.id, sw.id)} />
                  ))}
                </AnimatePresence>
              </div>
            </div>
          ))}
        </section>
      </div>
      <SwatchDetail swatch={open ? s.swatches.find((x) => x.id === open.id) ?? open : null} onClose={() => setOpen(null)} onPin={pin} onRedraw={doRedrawOne} />
    </div>
  );
}
