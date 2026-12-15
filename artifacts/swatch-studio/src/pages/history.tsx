import { useState } from "react";
import { Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { Trash2, ArrowUpRight } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { useQueryClient } from "@tanstack/react-query";
import {
  useListPairingSessions,
  getListPairingSessionsQueryKey,
  useDeletePairingSession,
  getGetStudioStatsQueryKey,
  getListSavedSwatchesQueryKey,
} from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { FabricImage } from "@/components/loom/fabric-image";

export default function History() {
  const params = { limit: 50 };
  const { data, isLoading, isError, refetch } = useListPairingSessions(params, { query: { queryKey: getListPairingSessionsQueryKey(params) } });
  const del = useDeletePairingSession();
  const qc = useQueryClient();
  const { toast } = useToast();
  const [confirm, setConfirm] = useState<number | null>(null);

  const doDelete = () => {
    if (confirm == null) return;
    del.mutate({ sessionId: confirm }, {
      onSuccess: () => {
        toast({ title: "Session cleared from the table" });
        qc.invalidateQueries({ queryKey: getListPairingSessionsQueryKey() });
        qc.invalidateQueries({ queryKey: getGetStudioStatsQueryKey() });
        qc.invalidateQueries({ queryKey: getListSavedSwatchesQueryKey() });
      },
      onError: () => toast({ title: "Couldn't delete", variant: "destructive" }),
      onSettled: () => setConfirm(null),
    });
  };

  return (
    <div className="max-w-[1100px] mx-auto px-5 md:px-8 py-10 md:py-14">
      <span className="font-mono text-[10px] uppercase tracking-[.25em] text-muted-foreground">The ledger</span>
      <h1 className="font-display text-5xl md:text-7xl tracking-tight leading-none mt-2 pb-6 border-b-2 border-foreground">Recent <span className="italic font-light">draws</span></h1>
      {isLoading ? (
        <div className="divide-y divide-foreground/15">{Array.from({ length: 5 }).map((_, i) => <div key={i} className="py-5 flex gap-5"><Skeleton className="w-20 h-24 bg-muted" /><div className="flex-1 space-y-2"><Skeleton className="h-6 w-1/2 bg-muted" /><Skeleton className="h-4 w-1/3 bg-muted" /></div></div>)}</div>
      ) : isError ? (
        <div className="py-20 text-center"><p className="font-display text-2xl">The ledger is smudged.</p><button onClick={() => refetch()} className="mt-4 px-4 py-2 border-2 border-foreground font-semibold" data-testid="button-retry-history">Retry</button></div>
      ) : !data?.length ? (
        <div className="py-24 text-center">
          <p className="font-display text-3xl italic">No draws on record.</p>
          <p className="text-muted-foreground mt-2">Every description you lay on the table is kept here.</p>
          <Link href="/" className="inline-block mt-6 px-5 py-2.5 bg-primary border-2 border-foreground font-semibold" data-testid="link-history-studio">Describe a fabric</Link>
        </div>
      ) : (
        <ul className="divide-y divide-foreground/15">
          <AnimatePresence>
            {data.map((s, i) => (
              <motion.li key={s.id} layout initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, height: 0 }} transition={{ delay: i * 0.04 }}
                className="group py-5 flex items-center gap-4 md:gap-6" data-testid={`row-session-${s.id}`}>
                <span className="hidden md:block font-mono text-xs text-muted-foreground w-8">{String(i + 1).padStart(2, "0")}</span>
                <div className="w-16 h-20 md:w-20 md:h-24 shrink-0 border border-foreground/20 pinked">
                  <FabricImage status={s.sourceImageStatus} url={s.sourceImageUrl} hex={s.sourceColorHex} alt={s.sourceTitle} />
                </div>
                <Link href={`/session/${s.id}`} className="flex-1 min-w-0" data-testid={`link-session-${s.id}`}>
                  <h2 className="font-display text-xl md:text-2xl leading-tight group-hover:italic transition-all truncate">{s.sourceTitle}</h2>
                  <p className="text-sm text-muted-foreground truncate">&ldquo;{s.query}&rdquo;</p>
                  <div className="mt-2 flex flex-wrap items-center gap-3 font-mono text-[10px] uppercase tracking-[.18em] text-muted-foreground">
                    <span className="flex">{(s.previewColors ?? []).slice(0, 8).map((c, j) => <span key={j} className="w-4 h-4 border border-card -ml-1 first:ml-0 rounded-full" style={{ background: c }} />)}</span>
                    <span>{s.drawCount} draws</span><span>{s.swatchCount} swatches</span><span>{s.pinnedCount} pinned</span><span>{s.mode}</span>
                    <span>{formatDistanceToNow(new Date(s.createdAt), { addSuffix: true })}</span>
                  </div>
                </Link>
                <Link href={`/session/${s.id}`} className="hidden sm:grid w-10 h-10 place-items-center border border-foreground/30 rounded-full hover:bg-primary" data-testid={`link-reopen-${s.id}`}><ArrowUpRight className="w-4 h-4" /></Link>
                <button onClick={() => setConfirm(s.id)} aria-label="Delete" data-testid={`button-delete-${s.id}`} className="w-10 h-10 grid place-items-center border border-foreground/30 rounded-full hover:bg-destructive hover:text-destructive-foreground transition-colors"><Trash2 className="w-4 h-4" /></button>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}
      <AlertDialog open={confirm != null} onOpenChange={(o) => !o && setConfirm(null)}>
        <AlertDialogContent className="rounded-none border-2 border-foreground">
          <AlertDialogHeader><AlertDialogTitle className="font-display text-2xl">Clear this session?</AlertDialogTitle>
            <AlertDialogDescription>Its swatches, including any pinned ones, will be swept off the table.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel data-testid="button-cancel-delete">Keep it</AlertDialogCancel>
            <AlertDialogAction onClick={doDelete} className="bg-destructive text-destructive-foreground" data-testid="button-confirm-delete">Delete</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
