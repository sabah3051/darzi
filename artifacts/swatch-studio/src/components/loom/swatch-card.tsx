import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Pin, Shuffle, Maximize2, Layers } from "lucide-react";
import type { TextileSwatch } from "@workspace/api-client-react";
import { FABRIC_OPTIONS, TEXTURE_OPTIONS } from "@/lib/textile-presets";
import { FabricImage } from "./fabric-image";

export type SwatchRedrawOptions = {
  styleMode?: "new" | "similar";
  targetTexture?: string;
  targetFabric?: string;
};

type Props = {
  swatch: TextileSwatch;
  index: number;
  redrawing?: boolean;
  onRedraw?: (opts?: SwatchRedrawOptions) => void;
  onPin: () => void;
  onOpen: () => void;
  onRetry?: () => void;
};

export function SwatchCard({ swatch, index, redrawing, onRedraw, onPin, onOpen, onRetry }: Props) {
  const tilt = ((swatch.id * 37) % 5) - 2;
  const contrast = swatch.relationship === "contrasting";
  const [similarOpen, setSimilarOpen] = useState(false);
  const [pickedTexture, setPickedTexture] = useState<string | undefined>(undefined);
  const [pickedFabric, setPickedFabric] = useState<string | undefined>(undefined);

  const runSimilar = () => {
    if (!onRedraw) return;
    onRedraw({
      styleMode: "similar",
      targetTexture: pickedTexture,
      targetFabric: pickedFabric,
    });
    setSimilarOpen(false);
  };
  return (
    <motion.article layout
      initial={{ opacity: 0, y: 30, rotate: tilt * 2 }}
      animate={{ opacity: redrawing ? 0.4 : 1, y: 0, rotate: tilt * 0.4, scale: redrawing ? 0.97 : 1 }}
      exit={{ opacity: 0, y: -20, rotateY: 80 }}
      transition={{ delay: index * 0.07, type: "spring", stiffness: 140, damping: 18 }}
      whileHover={{ rotate: 0, y: -4 }}
      className="group relative bg-card border border-card-border shadow-[0_1px_0_hsl(252_28%_13%/.1),0_14px_30px_-18px_hsl(252_28%_13%/.45)]"
      data-testid={`card-swatch-${swatch.id}`}>
      <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 z-10">
        <motion.button onClick={onPin} whileTap={{ scale: 0.7 }} animate={swatch.pinned ? { y: [-8, 0], rotate: [-25, 0] } : {}}
          aria-label={swatch.pinned ? "Unpin" : "Pin"} data-testid={`button-pin-${swatch.id}`}
          className={`w-7 h-7 rounded-full grid place-items-center border-2 border-foreground transition-colors ${swatch.pinned ? "bg-accent text-accent-foreground" : "bg-card text-foreground hover:bg-primary"}`}>
          <Pin className="w-3.5 h-3.5" fill={swatch.pinned ? "currentColor" : "none"} />
        </motion.button>
      </div>
      <button onClick={onOpen} className="block w-full aspect-[4/5] pinked relative" data-testid={`button-open-${swatch.id}`}>
        <FabricImage status={swatch.imageStatus} url={swatch.imageUrl} hex={swatch.colorHex} accent={swatch.accentHex} alt={swatch.title} onRetry={onRetry} testId={`img-swatch-${swatch.id}`} />
        <span className="absolute top-2.5 right-2.5 opacity-0 group-hover:opacity-100 transition-opacity bg-card/90 rounded-full p-1.5"><Maximize2 className="w-3.5 h-3.5" /></span>
      </button>
      <div className="p-3.5 pt-3">
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <span className={`font-mono text-[10px] uppercase tracking-[.18em] px-1.5 py-0.5 ${contrast ? "bg-foreground text-primary" : "bg-primary text-foreground"}`}>
            {contrast ? "Foil" : "Kin"} &middot; {String(swatch.slotIndex + 1).padStart(2, "0")}
          </span>
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded-full border border-foreground/30" style={{ background: swatch.colorHex }} />
            {swatch.accentHex && <span className="w-3 h-3 rounded-full border border-foreground/30 -ml-1.5" style={{ background: swatch.accentHex }} />}
          </span>
        </div>
        <h3 className="font-display text-lg leading-tight" data-testid={`text-swatch-title-${swatch.id}`}>{swatch.title}</h3>
        <p className="text-xs text-muted-foreground mt-1 line-clamp-1">{swatch.composition} &middot; {swatch.pattern}</p>
        {onRedraw && (
          <div className="mt-3 space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onRedraw({ styleMode: "new" })}
                disabled={redrawing}
                data-testid={`button-redraw-${swatch.id}`}
                className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#E31E24] text-[#FFF57A] border-2 border-[#1A1410] shadow-[2px_2px_0_#1A1410] py-1.5 font-['Shrikhand',Georgia,serif] text-xs tracking-wide hover:bg-[#CC191F] active:translate-x-[1px] active:translate-y-[1px] transition-all disabled:opacity-50"
              >
                <Shuffle className={`w-3.5 h-3.5 ${redrawing ? "spin-slow" : ""}`} />
                {redrawing ? "Weaving" : "Redraw"}
              </button>
              <button
                type="button"
                onClick={() => setSimilarOpen((o) => !o)}
                disabled={redrawing}
                data-testid={`button-similar-toggle-${swatch.id}`}
                className={`inline-flex items-center justify-center gap-1.5 rounded-full border-2 border-[#1A1410] shadow-[2px_2px_0_#1A1410] py-1.5 font-['Shrikhand',Georgia,serif] text-xs tracking-wide active:translate-x-[1px] active:translate-y-[1px] transition-all disabled:opacity-50 ${
                  similarOpen
                    ? "bg-[#FF6B00] text-[#FFF57A]"
                    : "bg-[#FCD32B] text-[#1A1410] hover:bg-[#FFF066]"
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                Similar
              </button>
            </div>
            <AnimatePresence>
              {similarOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden"
                >
                  <div className="p-2.5 bg-[#FEF9D7] border border-[#1A1410]/25 space-y-2 text-left">
                    <div>
                      <span className="block font-mono text-[9px] uppercase tracking-[0.16em] text-[#E31E24] font-semibold mb-1">
                        Texture
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {TEXTURE_OPTIONS.slice(0, 6).map((t) => (
                          <button
                            key={t}
                            type="button"
                            onClick={() => setPickedTexture((cur) => (cur === t ? undefined : t))}
                            className={`px-2 py-0.5 text-[10px] font-semibold rounded-full border transition-colors ${
                              pickedTexture === t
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
                        Fabric
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {FABRIC_OPTIONS.slice(0, 6).map((f) => (
                          <button
                            key={f}
                            type="button"
                            onClick={() => setPickedFabric((cur) => (cur === f ? undefined : f))}
                            className={`px-2 py-0.5 text-[10px] font-semibold rounded-full border transition-colors ${
                              pickedFabric === f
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
                      disabled={redrawing}
                      onClick={runSimilar}
                      data-testid={`button-redraw-similar-${swatch.id}`}
                      className="w-full py-1.5 font-['Shrikhand',Georgia,serif] text-xs tracking-wide rounded-full bg-[#E31E24] text-[#FFF57A] border-2 border-[#1A1410] shadow-[2px_2px_0_#1A1410] hover:bg-[#CC191F] transition-all disabled:opacity-50"
                    >
                      Redraw similar
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>
    </motion.article>
  );
}
