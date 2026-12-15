import { motion, AnimatePresence } from "framer-motion";
import { RotateCcw, ImageOff } from "lucide-react";

type Props = {
  status: "pending" | "ready" | "error";
  url?: string | null;
  hex: string;
  accent?: string | null;
  alt: string;
  onRetry?: () => void;
  testId?: string;
};

export function FabricImage({ status, url, hex, accent, alt, onRetry, testId }: Props) {
  return (
    <div className="relative w-full h-full overflow-hidden" style={{ background: hex }} data-testid={testId}>
      <AnimatePresence mode="wait">
        {status === "ready" && url ? (
          <motion.img key={url} src={url} alt={alt} className="absolute inset-0 w-full h-full object-cover"
            initial={{ opacity: 0, scale: 1.08 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }} />
        ) : status === "error" ? (
          <motion.div key="err" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[hsl(252_28%_13%/.55)] text-[hsl(44_52%_94%)]">
            <ImageOff className="w-5 h-5" />
            <span className="font-mono text-[10px] uppercase tracking-[.2em]">Loom snagged</span>
            {onRetry && (
              <button onClick={(e) => { e.stopPropagation(); onRetry(); }} data-testid={`${testId}-retry`}
                className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-primary text-primary-foreground px-3 py-1 text-xs font-semibold hover:scale-105 transition-transform">
                <RotateCcw className="w-3 h-3" /> Retry
              </button>
            )}
          </motion.div>
        ) : (
          <motion.div key="pending" exit={{ opacity: 0 }} className="absolute inset-0 develop">
            <div className="absolute inset-0 weave-bg opacity-80" />
            {accent && <div className="absolute inset-0 opacity-30" style={{ background: `repeating-linear-gradient(45deg, ${accent} 0 2px, transparent 2px 14px)` }} />}
            <div className="absolute bottom-3 left-3 font-mono text-[10px] uppercase tracking-[.2em] text-white mix-blend-difference">Developing weave</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
