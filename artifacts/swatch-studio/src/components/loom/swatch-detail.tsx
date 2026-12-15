import { useState } from "react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Pin, Shuffle, Layers } from "lucide-react";
import type { TextileSwatch } from "@workspace/api-client-react";
import { FABRIC_OPTIONS, TEXTURE_OPTIONS } from "@/lib/textile-presets";
import type { SwatchRedrawOptions } from "./swatch-card";
import { FabricImage } from "./fabric-image";

type Props = {
  swatch: TextileSwatch | null;
  onClose: () => void;
  onPin: (s: TextileSwatch) => void;
  onRedraw?: (s: TextileSwatch, opts?: SwatchRedrawOptions) => void;
};

export function SwatchDetail({ swatch, onClose, onPin, onRedraw }: Props) {
  const [similarOpen, setSimilarOpen] = useState(false);
  const [targetTexture, setTargetTexture] = useState<string | undefined>(undefined);
  const [targetFabric, setTargetFabric] = useState<string | undefined>(undefined);

  const handleClose = () => {
    setSimilarOpen(false);
    setTargetTexture(undefined);
    setTargetFabric(undefined);
    onClose();
  };

  return (
    <Dialog open={!!swatch} onOpenChange={(o) => !o && handleClose()}>
      <DialogContent className="max-w-3xl p-0 overflow-hidden bg-card border-2 border-foreground rounded-none gap-0">
        {swatch && (
          <div className="grid md:grid-cols-2">
            <div className="aspect-square md:aspect-auto md:min-h-[460px]">
              <FabricImage status={swatch.imageStatus} url={swatch.imageUrl} hex={swatch.colorHex} accent={swatch.accentHex} alt={swatch.title} testId="img-detail" />
            </div>
            <div className="p-6 md:p-8 flex flex-col">
              <span className="font-mono text-[10px] uppercase tracking-[.2em] text-muted-foreground">
                {swatch.relationship} / draw {swatch.drawNumber}
              </span>
              <DialogTitle className="font-display text-3xl leading-tight mt-2" data-testid="text-detail-title">{swatch.title}</DialogTitle>
              <DialogDescription className="font-display italic text-base text-foreground/80 mt-3">{swatch.pairingNote}</DialogDescription>
              <dl className="mt-6 grid grid-cols-[auto_1fr] gap-x-5 gap-y-2.5 text-sm border-t border-foreground/15 pt-5">
                <dt className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground pt-0.5">Colour</dt>
                <dd className="flex items-center gap-2"><span className="w-4 h-4 border border-foreground/30" style={{ background: swatch.colorHex }} />{swatch.colorName} <span className="font-mono text-xs text-muted-foreground">{swatch.colorHex}</span></dd>
                {swatch.accentHex && (<><dt className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground pt-0.5">Accent</dt>
                <dd className="flex items-center gap-2"><span className="w-4 h-4 border border-foreground/30" style={{ background: swatch.accentHex }} /><span className="font-mono text-xs">{swatch.accentHex}</span></dd></>)}
                <dt className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground pt-0.5">Pattern</dt><dd>{swatch.pattern}</dd>
                <dt className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground pt-0.5">Fibre</dt><dd>{swatch.composition}</dd>
                <dt className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground pt-0.5">Hand</dt><dd>{swatch.weightFinish}</dd>
              </dl>
              {onRedraw && similarOpen && (
                <div className="mt-4 p-3 bg-[#FEF9D7] border border-[#1A1410]/25 space-y-2.5">
                  <div>
                    <span className="block font-mono text-[9px] uppercase tracking-[0.16em] text-[#E31E24] font-semibold mb-1">
                      Toggle texture
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {TEXTURE_OPTIONS.map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setTargetTexture((c) => (c === t ? undefined : t))}
                          className={`px-2.5 py-0.5 text-[11px] font-semibold rounded-full border transition-colors ${
                            targetTexture === t
                              ? "bg-[#E31E24] text-[#FFF57A] border-[#1A1410]"
                              : "bg-[#FFFDF7] text-[#1A1410] border-[#1A1410]/25 hover:border-[#1A1410]"
                          }`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <span className="block font-mono text-[9px] uppercase tracking-[0.16em] text-[#E31E24] font-semibold mb-1">
                      Toggle fabric
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {FABRIC_OPTIONS.map((f) => (
                        <button
                          key={f}
                          type="button"
                          onClick={() => setTargetFabric((c) => (c === f ? undefined : f))}
                          className={`px-2.5 py-0.5 text-[11px] font-semibold rounded-full border transition-colors ${
                            targetFabric === f
                              ? "bg-[#E31E24] text-[#FFF57A] border-[#1A1410]"
                              : "bg-[#FFFDF7] text-[#1A1410] border-[#1A1410]/25 hover:border-[#1A1410]"
                          }`}
                        >
                          {f}
                        </button>
                      ))}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onRedraw(swatch, { styleMode: "similar", targetTexture, targetFabric });
                      handleClose();
                    }}
                    data-testid="button-detail-redraw-similar"
                    className="w-full py-2 font-['Shrikhand',Georgia,serif] text-sm tracking-wide rounded-full bg-[#E31E24] text-[#FFF57A] border-2 border-[#1A1410] shadow-[2px_2px_0_#1A1410] hover:bg-[#CC191F] transition-all"
                  >
                    Redraw similar style
                  </button>
                </div>
              )}
              <div className="mt-auto pt-6 flex flex-wrap gap-2">
                <button onClick={() => onPin(swatch)} data-testid="button-detail-pin"
                  className={`flex-1 inline-flex items-center justify-center gap-2 py-2.5 rounded-full font-semibold text-sm border-2 border-[#1A1410] shadow-[2px_2px_0_#1A1410] ${swatch.pinned ? "bg-[#FF6B00] text-[#FFF57A]" : "bg-[#FFFDF7] text-[#1A1410] hover:bg-[#FEF9D7]"}`}>
                  <Pin className="w-4 h-4" fill={swatch.pinned ? "currentColor" : "none"} /> {swatch.pinned ? "Pinned" : "Pin to board"}
                </button>
                {onRedraw && (
                  <>
                    <button
                      type="button"
                      onClick={() => setSimilarOpen((o) => !o)}
                      data-testid="button-detail-similar"
                      className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full font-['Shrikhand',Georgia,serif] text-sm tracking-wide border-2 border-[#1A1410] shadow-[2px_2px_0_#1A1410] transition-all ${
                        similarOpen ? "bg-[#FF6B00] text-[#FFF57A]" : "bg-[#FCD32B] text-[#1A1410] hover:bg-[#FFF066]"
                      }`}
                    >
                      <Layers className="w-4 h-4" /> Similar
                    </button>
                    <button onClick={() => { onRedraw(swatch, { styleMode: "new" }); handleClose(); }} data-testid="button-detail-redraw"
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#E31E24] text-[#FFF57A] font-['Shrikhand',Georgia,serif] text-sm tracking-wide border-2 border-[#1A1410] shadow-[2px_2px_0_#1A1410] hover:bg-[#CC191F] transition-all">
                      <Shuffle className="w-4 h-4" /> Redraw
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
