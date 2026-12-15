import { useState } from "react";
import { Link, useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { PinOff, Sparkles } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useListSavedSwatches,
  getListSavedSwatchesQueryKey,
  useGeneratePairingSession,
  getGetPairingSessionQueryKey,
  getListPairingSessionsQueryKey,
  getGetStudioStatsQueryKey,
  type ListSavedSwatchesRelationship,
  type TextileSwatch,
} from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { FabricImage } from "@/components/loom/fabric-image";
import { SwatchDetail } from "@/components/loom/swatch-detail";
import { usePin } from "@/components/loom/use-pin";

export default function Saved() {
  const [filter, setFilter] = useState<ListSavedSwatchesRelationship>("all");
  const params = { relationship: filter };
  const { data, isLoading, isError, refetch } = useListSavedSwatches(params, { query: { queryKey: getListSavedSwatchesQueryKey(params) } });
  const pin = usePin();
  const qc = useQueryClient();
  const [, nav] = useLocation();
  const { toast } = useToast();
  const gen = useGeneratePairingSession();
  const [open, setOpen] = useState<TextileSwatch | null>(null);

  const launch = (s: TextileSwatch) => {
    gen.mutate({ data: { query: `${s.title}: ${s.colorName} ${s.pattern} in ${s.composition}, ${s.weightFinish}`, color: s.colorName, pattern: s.pattern, composition: s.composition, mode: "both" } }, {
      onSuccess: (d) => { qc.setQueryData(getGetPairingSessionQueryKey(d.id), d); qc.invalidateQueries({ queryKey: getListPairingSessionsQueryKey() }); qc.invalidateQueries({ queryKey: getGetStudioStatsQueryKey() }); nav(`/session/${d.id}`); },
      onError: () => toast({ title: "Couldn't start a new search", variant: "destructive" }),
    });
  };

  return (
    <div className="max-w-[1400px] mx-auto px-5 md:px-8 py-10 md:py-14">
      <div className="flex flex-wrap items-end justify-between gap-6 border-b-2 border-foreground pb-6">
        <div>
          <span className="font-mono text-[10px] uppercase tracking-[.25em] text-muted-foreground">The pinboard</span>
          <h1 className="font-display text-5xl md:text-7xl tracking-tight leading-none mt-2">Pinned <span className="italic font-light">swatches</span></h1>
        </div>
        <div className="flex bg-muted p-1 rounded-full">
          {(["all", "complementary", "contrasting"] as const).map((f) => (
            <button key={f} onClick={() => setFilter(f)} data-testid={`button-filter-${f}`} className={`relative px-4 py-1.5 text-xs font-semibold rounded-full capitalize ${filter === f ? "text-primary" : ""}`}>
              {filter === f && <motion.span layoutId="filter-pill" className="absolute inset-0 bg-foreground rounded-full" />}
              <span className="relative">{f}</span>
            </button>
          ))}
        </div>
      </div>
      {isLoading ? (
        <div className="mt-10 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="aspect-[4/5] bg-muted" />)}</div>
      ) : isError ? (
        <div className="py-20 text-center"><p className="font-display text-2xl">The pinboard fell off the wall.</p><button onClick={() => refetch()} className="mt-4 px-4 py-2 border-2 border-foreground font-semibold" data-testid="button-retry-saved">Retry</button></div>
      ) : !data?.length ? (
        <div className="py-24 flex flex-col items-center text-center">
          <div className="relative w-40 h-32 mb-8">
            {[-8, 4, 14].map((r, i) => <div key={i} className="absolute inset-0 border-2 border-dashed border-foreground/40 bg-card" style={{ transform: `rotate(${r}deg) translate(${i * 8}px, ${i * 4}px)` }} />)}
          </div>
          <h2 className="font-display text-3xl">Nothing pinned{filter !== "all" ? ` under ${filter}` : ""} yet.</h2>
          <p className="text-muted-foreground mt-2 max-w-sm">Tap the pin on any swatch in the studio and it lands here, ready to seed the next search.</p>
          <Link href="/" className="mt-6 px-5 py-2.5 bg-primary border-2 border-foreground font-semibold" data-testid="link-empty-studio">Go to the studio</Link>
        </div>
      ) : (
        <div className="mt-10 columns-1 sm:columns-2 lg:columns-3 xl:columns-4 gap-6">
          <AnimatePresence>
            {data.map((item, i) => {
              const s = item.swatch;
              return (
                <motion.div key={s.id} layout initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9 }} transition={{ delay: i * 0.04 }}
                  className="break-inside-avoid mb-6 bg-card border border-card-border group" data-testid={`card-saved-${s.id}`}>
                  <button onClick={() => setOpen(s)} className={`block w-full ${i % 3 === 0 ? "aspect-[4/5]" : i % 3 === 1 ? "aspect-square" : "aspect-[5/6]"} pinked`} data-testid={`button-open-saved-${s.id}`}>
                    <FabricImage status={s.imageStatus} url={s.imageUrl} hex={s.colorHex} accent={s.accentHex} alt={s.title} />
                  </button>
                  <div className="p-4">
                    <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[.18em] text-muted-foreground">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ background: item.sourceColorHex }} /> paired with {item.sourceTitle}
                    </div>
                    <h3 className="font-display text-xl mt-1.5">{s.title}</h3>
                    <p className="text-xs text-muted-foreground">{s.relationship} &middot; {s.composition}</p>
                    <div className="mt-3 flex gap-2">
                      <button onClick={() => launch(s)} disabled={gen.isPending} data-testid={`button-launch-${s.id}`} className="flex-1 inline-flex items-center justify-center gap-1.5 bg-primary border border-foreground py-1.5 text-xs font-semibold disabled:opacity-60">
                        <Sparkles className="w-3.5 h-3.5" /> Pair from this
                      </button>
                      <button onClick={() => pin(s)} aria-label="Unpin" data-testid={`button-unpin-${s.id}`} className="px-2.5 border border-foreground/30 hover:bg-accent hover:text-accent-foreground transition-colors"><PinOff className="w-3.5 h-3.5" /></button>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}
      <SwatchDetail swatch={open} onClose={() => setOpen(null)} onPin={(s) => { pin(s); setOpen(null); }} />
    </div>
  );
}
