import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useRenderSourceSwatchImage,
  useRenderSwatchImage,
  getGetPairingSessionQueryKey,
  getListPairingSessionsQueryKey,
  getListSavedSwatchesQueryKey,
  type PairingSessionDetail,
} from "@workspace/api-client-react";

export function useProgressiveImages(session: PairingSessionDetail | undefined) {
  const qc = useQueryClient();
  const inflight = useRef<Set<string>>(new Set());
  const renderSource = useRenderSourceSwatchImage();
  const renderSwatch = useRenderSwatchImage();
  const srcRef = useRef(renderSource.mutate);
  srcRef.current = renderSource.mutate;
  const swRef = useRef(renderSwatch.mutate);
  swRef.current = renderSwatch.mutate;

  useEffect(() => {
    if (!session) return;
    const key = getGetPairingSessionQueryKey(session.id);
    const refresh = () => {
      qc.invalidateQueries({ queryKey: key });
      qc.invalidateQueries({ queryKey: getListPairingSessionsQueryKey() });
      qc.invalidateQueries({ queryKey: getListSavedSwatchesQueryKey() });
    };
    if (session.sourceImageStatus === "pending") {
      const k = `src-${session.id}`;
      if (!inflight.current.has(k)) {
        inflight.current.add(k);
        srcRef.current({ sessionId: session.id }, { onSettled: () => { inflight.current.delete(k); refresh(); } });
      }
    }
    for (const sw of session.swatches) {
      if (sw.imageStatus !== "pending") continue;
      const k = `sw-${sw.id}`;
      if (inflight.current.has(k)) continue;
      inflight.current.add(k);
      swRef.current({ swatchId: sw.id }, { onSettled: () => { inflight.current.delete(k); refresh(); } });
    }
  }, [session, qc]);

  const retrySource = (sessionId: number) => {
    srcRef.current({ sessionId }, { onSettled: () => qc.invalidateQueries({ queryKey: getGetPairingSessionQueryKey(sessionId) }) });
  };
  const retrySwatch = (sessionId: number, swatchId: number) => {
    qc.setQueryData<PairingSessionDetail>(getGetPairingSessionQueryKey(sessionId), (old) =>
      old ? { ...old, swatches: old.swatches.map((s) => (s.id === swatchId ? { ...s, imageStatus: "pending" } : s)) } : old);
  };
  const retrySourceOpt = (sessionId: number) => {
    qc.setQueryData<PairingSessionDetail>(getGetPairingSessionQueryKey(sessionId), (old) => (old ? { ...old, sourceImageStatus: "pending" } : old));
  };
  return { retrySwatch, retrySource: (id: number) => { retrySourceOpt(id); void retrySource; } };
}
