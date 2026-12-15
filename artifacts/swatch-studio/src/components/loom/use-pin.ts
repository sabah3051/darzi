import { useQueryClient } from "@tanstack/react-query";
import {
  useTogglePinSwatch,
  getGetPairingSessionQueryKey,
  getListSavedSwatchesQueryKey,
  getGetStudioStatsQueryKey,
  getListPairingSessionsQueryKey,
  type PairingSessionDetail,
  type TextileSwatch,
} from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";

export function usePin() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const m = useTogglePinSwatch();
  return (s: TextileSwatch) => {
    const pinned = !s.pinned;
    qc.setQueryData<PairingSessionDetail>(getGetPairingSessionQueryKey(s.sessionId), (old) =>
      old ? { ...old, swatches: old.swatches.map((x) => (x.id === s.id ? { ...x, pinned } : x)) } : old);
    m.mutate({ swatchId: s.id, data: { pinned } }, {
      onSuccess: () => toast({ title: pinned ? "Pinned to your board" : "Unpinned", description: s.title }),
      onError: () => toast({ title: "Pin slipped", description: "Try again in a moment.", variant: "destructive" }),
      onSettled: () => {
        qc.invalidateQueries({ queryKey: getGetPairingSessionQueryKey(s.sessionId) });
        qc.invalidateQueries({ queryKey: getListSavedSwatchesQueryKey() });
        qc.invalidateQueries({ queryKey: getGetStudioStatsQueryKey() });
        qc.invalidateQueries({ queryKey: getListPairingSessionsQueryKey() });
      },
    });
  };
}
