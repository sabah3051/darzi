import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, Shuffle, SlidersHorizontal } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGeneratePairingSession,
  getGetStudioStatsQueryKey,
  getListPairingSessionsQueryKey,
  getGetPairingSessionQueryKey,
  type PairingMode,
} from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";

const MODES: { v: PairingMode; label: string }[] = [
  { v: "both", label: "Both" },
  { v: "complementary", label: "Complementary" },
  { v: "contrasting", label: "Contrasting" },
];

const RANDOM_COLORS = [
  "madder crimson",
  "faded saffron",
  "deep indigo",
  "burnt terracotta",
  "chartreuse",
  "vermilion red",
  "moss green",
  "raw ecru",
  "cobalt blue",
  "marigold yellow",
  "oxblood",
  "dusty rose",
  "ochre gold",
  "peacock teal",
];

const RANDOM_TEXTURES = [
  "loose basketweave",
  "fine chalk pinstripe",
  "pebbled bouclé",
  "crisp herringbone twill",
  "hand-blocked botanical print",
  "subtle ikat weave",
  "brushed waffle texture",
  "micro houndstooth",
  "slubbed plain weave",
  "vintage windowpane check",
  "matte jacquard damask",
  "crinkled seersucker",
  "heavy ribbed corduroy",
  "delicate ticking stripe",
];

const RANDOM_FABRICS = [
  "Belgian linen",
  "raw silk noil",
  "merino wool and silk blend",
  "heavyweight organic cotton",
  "alpaca-wool blend",
  "washed hemp canvas",
  "brushed cotton velvet",
  "selvedge cotton denim",
  "handspun khadi cotton",
  "glazed cotton chintz",
  "cashmere twill",
  "mulberry silk crepe",
];

function buildRandomFabricPrompt(): string {
  const pick = <T,>(arr: T[]): T =>
    arr[Math.floor(Math.random() * arr.length)];
  return `${pick(RANDOM_COLORS)} ${pick(RANDOM_FABRICS)} with ${pick(RANDOM_TEXTURES)}`;
}

const SPARKLES = [
  { top: "5%", left: "6%", size: 26, color: "#E31E24", glow: "rgba(227, 30, 36, 0.55)", delay: 0 },
  { top: "12%", left: "15%", size: 14, color: "#FFFFFF", glow: "rgba(245, 158, 11, 0.75)", delay: 0.4 },
  { top: "17%", left: "24%", size: 19, color: "#C25E00", glow: "rgba(217, 119, 6, 0.65)", delay: 0.6 },
  { top: "9%", left: "32%", size: 12, color: "#E31E24", glow: "rgba(227, 30, 36, 0.5)", delay: 1.5 },
  { top: "23%", left: "7%", size: 16, color: "#D97706", glow: "rgba(245, 158, 11, 0.7)", delay: 0.9 },
  { top: "29%", left: "16%", size: 24, color: "#D97706", glow: "rgba(245, 158, 11, 0.7)", delay: 1.2 },
  { top: "36%", left: "5%", size: 13, color: "#FFFFFF", glow: "rgba(227, 30, 36, 0.5)", delay: 2.1 },
  { top: "39%", left: "24%", size: 15, color: "#C25E00", glow: "rgba(217, 119, 6, 0.6)", delay: 1.3 },
  { top: "46%", left: "11%", size: 21, color: "#E31E24", glow: "rgba(227, 30, 36, 0.55)", delay: 1.8 },
  { top: "54%", left: "4%", size: 14, color: "#D97706", glow: "rgba(245, 158, 11, 0.65)", delay: 0.3 },
  { top: "58%", left: "20%", size: 12, color: "#FFFFFF", glow: "rgba(217, 119, 6, 0.7)", delay: 1.1 },
  { top: "63%", left: "12%", size: 25, color: "#C25E00", glow: "rgba(217, 119, 6, 0.65)", delay: 0.4 },
  { top: "72%", left: "25%", size: 15, color: "#E31E24", glow: "rgba(227, 30, 36, 0.5)", delay: 1.7 },
  { top: "77%", left: "7%", size: 20, color: "#E31E24", glow: "rgba(227, 30, 36, 0.55)", delay: 1.5 },
  { top: "84%", left: "16%", size: 13, color: "#FFFFFF", glow: "rgba(245, 158, 11, 0.75)", delay: 0.2 },
  { top: "88%", left: "27%", size: 18, color: "#D97706", glow: "rgba(245, 158, 11, 0.7)", delay: 0.9 },
  { top: "93%", left: "11%", size: 14, color: "#C25E00", glow: "rgba(217, 119, 6, 0.6)", delay: 2.2 },
  { top: "79%", left: "34%", size: 17, color: "#2A2344", glow: "rgba(42, 35, 68, 0.4)", delay: 0.7 },
  { top: "6%", left: "42%", size: 15, color: "#D97706", glow: "rgba(245, 158, 11, 0.65)", delay: 2.0 },
  { top: "10%", left: "56%", size: 13, color: "#FFFFFF", glow: "rgba(217, 119, 6, 0.7)", delay: 0.5 },
  { top: "14%", left: "66%", size: 18, color: "#2A2344", glow: "rgba(42, 35, 68, 0.4)", delay: 1.0 },
  { top: "91%", left: "46%", size: 14, color: "#D97706", glow: "rgba(245, 158, 11, 0.65)", delay: 1.3 },
  { top: "93%", left: "60%", size: 17, color: "#E31E24", glow: "rgba(227, 30, 36, 0.5)", delay: 1.6 },
  { top: "87%", left: "68%", size: 13, color: "#FFFFFF", glow: "rgba(217, 119, 6, 0.75)", delay: 0.8 },
  { top: "7%", right: "7%", size: 28, color: "#C25E00", glow: "rgba(217, 119, 6, 0.65)", delay: 0.3 },
  { top: "14%", right: "18%", size: 15, color: "#FFFFFF", glow: "rgba(245, 158, 11, 0.75)", delay: 1.1 },
  { top: "21%", right: "26%", size: 17, color: "#E31E24", glow: "rgba(227, 30, 36, 0.55)", delay: 1.4 },
  { top: "24%", right: "10%", size: 13, color: "#D97706", glow: "rgba(245, 158, 11, 0.65)", delay: 0.6 },
  { top: "32%", right: "17%", size: 22, color: "#D97706", glow: "rgba(245, 158, 11, 0.7)", delay: 1.9 },
  { top: "37%", right: "6%", size: 20, color: "#E31E24", glow: "rgba(227, 30, 36, 0.55)", delay: 0.8 },
  { top: "44%", right: "22%", size: 12, color: "#FFFFFF", glow: "rgba(217, 119, 6, 0.7)", delay: 2.3 },
  { top: "51%", right: "12%", size: 26, color: "#D97706", glow: "rgba(245, 158, 11, 0.7)", delay: 1.9 },
  { top: "58%", right: "4%", size: 15, color: "#C25E00", glow: "rgba(217, 119, 6, 0.6)", delay: 0.7 },
  { top: "63%", right: "24%", size: 16, color: "#C25E00", glow: "rgba(217, 119, 6, 0.6)", delay: 0.2 },
  { top: "70%", right: "8%", size: 19, color: "#E31E24", glow: "rgba(227, 30, 36, 0.55)", delay: 0.5 },
  { top: "76%", right: "18%", size: 13, color: "#FFFFFF", glow: "rgba(245, 158, 11, 0.75)", delay: 1.4 },
  { top: "82%", right: "25%", size: 23, color: "#E31E24", glow: "rgba(227, 30, 36, 0.55)", delay: 1.1 },
  { top: "88%", right: "11%", size: 16, color: "#D97706", glow: "rgba(245, 158, 11, 0.65)", delay: 1.8 },
  { top: "94%", right: "20%", size: 12, color: "#C25E00", glow: "rgba(217, 119, 6, 0.6)", delay: 0.4 },
  { top: "48%", right: "27%", size: 14, color: "#2A2344", glow: "rgba(42, 35, 68, 0.4)", delay: 1.6 },
  { top: "28%", left: "27%", size: 12, color: "#E31E24", glow: "rgba(227, 30, 36, 0.5)", delay: 2.0 },
  { top: "67%", left: "4%", size: 15, color: "#FFFFFF", glow: "rgba(245, 158, 11, 0.7)", delay: 0.9 },
  { top: "4%", left: "19%", size: 16, color: "#FF6B00", glow: "rgba(255, 107, 0, 0.55)", delay: 0.5 },
  { top: "19%", left: "3%", size: 14, color: "#E31E24", glow: "rgba(227, 30, 36, 0.5)", delay: 1.7 },
  { top: "51%", left: "26%", size: 13, color: "#D97706", glow: "rgba(217, 119, 6, 0.65)", delay: 0.8 },
  { top: "82%", left: "4%", size: 18, color: "#FF6B00", glow: "rgba(255, 107, 0, 0.55)", delay: 1.2 },
  { top: "4%", right: "23%", size: 16, color: "#E31E24", glow: "rgba(227, 30, 36, 0.5)", delay: 0.9 },
  { top: "18%", right: "4%", size: 15, color: "#FF6B00", glow: "rgba(255, 107, 0, 0.55)", delay: 1.5 },
  { top: "46%", right: "5%", size: 13, color: "#FFFFFF", glow: "rgba(245, 158, 11, 0.75)", delay: 0.3 },
  { top: "79%", right: "5%", size: 17, color: "#FF6B00", glow: "rgba(255, 107, 0, 0.55)", delay: 1.1 },
  { top: "95%", left: "36%", size: 15, color: "#E31E24", glow: "rgba(227, 30, 36, 0.5)", delay: 0.6 },
  { top: "5%", left: "68%", size: 14, color: "#D97706", glow: "rgba(217, 119, 6, 0.65)", delay: 1.8 },
];

type MotifKind = "rosette" | "buti" | "diamond" | "sunburst";

const MOTIFS: {
  kind: MotifKind;
  top: string;
  left?: string;
  right?: string;
  size: number;
  color: string;
  accent: string;
  rotate: number;
  delay: number;
}[] = [
  { kind: "rosette", top: "13%", left: "8%", size: 42, color: "#E31E24", accent: "#FCD32B", rotate: 0, delay: 0.2 },
  { kind: "buti", top: "33%", left: "19%", size: 34, color: "#FF6B00", accent: "#E31E24", rotate: 18, delay: 0.8 },
  { kind: "diamond", top: "55%", left: "9%", size: 36, color: "#D97706", accent: "#E31E24", rotate: 0, delay: 1.4 },
  { kind: "sunburst", top: "74%", left: "18%", size: 40, color: "#E31E24", accent: "#FF6B00", rotate: 12, delay: 0.5 },
  { kind: "buti", top: "89%", left: "7%", size: 30, color: "#C25E00", accent: "#FCD32B", rotate: -15, delay: 1.7 },
  { kind: "diamond", top: "9%", left: "26%", size: 28, color: "#FF6B00", accent: "#FCD32B", rotate: 45, delay: 1.1 },
  { kind: "sunburst", top: "16%", right: "11%", size: 44, color: "#FF6B00", accent: "#E31E24", rotate: 8, delay: 0.4 },
  { kind: "diamond", top: "36%", right: "19%", size: 32, color: "#E31E24", accent: "#FCD32B", rotate: 0, delay: 1.3 },
  { kind: "rosette", top: "58%", right: "8%", size: 42, color: "#E31E24", accent: "#FCD32B", rotate: 22, delay: 0.7 },
  { kind: "buti", top: "76%", right: "17%", size: 36, color: "#D97706", accent: "#E31E24", rotate: -12, delay: 1.6 },
  { kind: "diamond", top: "90%", right: "8%", size: 30, color: "#FF6B00", accent: "#E31E24", rotate: 0, delay: 0.9 },
  { kind: "buti", top: "8%", right: "26%", size: 28, color: "#C25E00", accent: "#FCD32B", rotate: 20, delay: 1.9 },
  { kind: "rosette", top: "86%", left: "34%", size: 28, color: "#FF6B00", accent: "#FCD32B", rotate: 10, delay: 0.6 },
  { kind: "diamond", top: "8%", left: "62%", size: 26, color: "#E31E24", accent: "#FCD32B", rotate: 0, delay: 1.2 },
];

export default function Studio() {
  const [, nav] = useLocation();
  const qc = useQueryClient();
  const { toast } = useToast();
  const gen = useGeneratePairingSession();
  const initial = new URLSearchParams(window.location.search);
  const [query, setQuery] = useState(initial.get("q") ?? "");
  const [color, setColor] = useState(initial.get("color") ?? "");
  const [pattern, setPattern] = useState(initial.get("pattern") ?? "");
  const [composition, setComposition] = useState(initial.get("composition") ?? "");
  const [mode, setMode] = useState<PairingMode>("both");
  const [refine, setRefine] = useState(!!(color || pattern || composition));

  useEffect(() => {
    document.title = "darzi — Studio";
  }, []);

  const run = (q = query) => {
    if (q.trim().length < 2) {
      toast({
        title: "Describe a fabric first",
        description: "A colour, a weave, a fibre — anything.",
      });
      return;
    }
    gen.mutate(
      {
        data: {
          query: q.trim(),
          color: color || undefined,
          pattern: pattern || undefined,
          composition: composition || undefined,
          mode,
        },
      },
      {
        onSuccess: (s) => {
          qc.setQueryData(getGetPairingSessionQueryKey(s.id), s);
          qc.invalidateQueries({ queryKey: getGetStudioStatsQueryKey() });
          qc.invalidateQueries({ queryKey: getListPairingSessionsQueryKey() });
          nav(`/session/${s.id}`);
        },
        onError: () =>
          toast({
            title: "The loom jammed",
            description: "We couldn't draw pairings. Try again.",
            variant: "destructive",
          }),
      },
    );
  };

  const runRandom = () => {
    const randomPrompt = buildRandomFabricPrompt();
    setQuery(randomPrompt);
    setColor("");
    setPattern("");
    setComposition("");
    run(randomPrompt);
  };

  return (
    <div
      className="relative overflow-hidden min-h-[calc(100dvh-7.5rem)] sm:min-h-[calc(100dvh-8.5rem)] flex items-center justify-center px-6 py-12"
      style={{
        background:
          "linear-gradient(145deg, #FFFCE6 0%, #FBF4C4 38%, #FCE49C 72%, #FAD39B 100%)",
      }}
    >
      {/* Twinkling sparkles & delicate block-print textile motifs */}
      <div aria-hidden="true" className="absolute inset-0 pointer-events-none select-none overflow-hidden">
        {MOTIFS.map((m, i) => (
          <motion.svg
            key={`motif-${i}`}
            viewBox="0 0 48 48"
            width={m.size}
            height={m.size}
            style={{
              position: "absolute",
              top: m.top,
              left: m.left,
              right: m.right,
              rotate: `${m.rotate}deg`,
            }}
            animate={{
              opacity: [0.34, 0.62, 0.34],
              scale: [0.95, 1.05, 0.95],
            }}
            transition={{
              duration: 5 + (i % 4) * 0.8,
              repeat: Infinity,
              ease: "easeInOut",
              delay: m.delay,
            }}
          >
            {m.kind === "rosette" && (
              <g fill="none" stroke={m.color} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
                  <path
                    key={deg}
                    d="M24 24 C21 17 21 11 24 6 C27 11 27 17 24 24 Z"
                    transform={`rotate(${deg} 24 24)`}
                  />
                ))}
                <circle cx="24" cy="24" r="4" fill={m.accent} stroke={m.color} strokeWidth="1.4" />
              </g>
            )}
            {m.kind === "buti" && (
              <g fill="none" stroke={m.color} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M24 6 C30 14 32 22 24 38 C16 22 18 14 24 6 Z" />
                <path d="M24 14 C27 19 27 24 24 31 C21 24 21 19 24 14 Z" fill={m.accent} fillOpacity="0.45" />
                <circle cx="13" cy="21" r="2.2" fill={m.accent} />
                <circle cx="35" cy="21" r="2.2" fill={m.accent} />
                <circle cx="24" cy="42" r="2" fill={m.color} />
              </g>
            )}
            {m.kind === "diamond" && (
              <g fill="none" stroke={m.color} strokeWidth="1.6" strokeLinejoin="round">
                <path d="M24 4 L40 24 L24 44 L8 24 Z" />
                <path d="M24 12 L33 24 L24 36 L15 24 Z" fill={m.accent} fillOpacity="0.4" />
                <circle cx="24" cy="24" r="2.6" fill={m.color} />
                <circle cx="24" cy="4" r="1.8" fill={m.color} />
                <circle cx="40" cy="24" r="1.8" fill={m.color} />
                <circle cx="24" cy="44" r="1.8" fill={m.color} />
                <circle cx="8" cy="24" r="1.8" fill={m.color} />
              </g>
            )}
            {m.kind === "sunburst" && (
              <g fill="none" stroke={m.color} strokeWidth="1.5" strokeLinecap="round">
                {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
                  <line
                    key={deg}
                    x1="24"
                    y1={deg % 60 === 0 ? "5" : "10"}
                    x2="24"
                    y2="16"
                    transform={`rotate(${deg} 24 24)`}
                  />
                ))}
                <circle cx="24" cy="24" r="6" fill={m.accent} fillOpacity="0.45" stroke={m.color} strokeWidth="1.6" />
                <circle cx="24" cy="24" r="2.2" fill={m.color} />
              </g>
            )}
          </motion.svg>
        ))}

        {SPARKLES.map((sp, i) => (
          <motion.svg
            key={`sparkle-${i}`}
            viewBox="0 0 32 32"
            width={sp.size}
            height={sp.size}
            style={{
              position: "absolute",
              top: sp.top,
              left: sp.left,
              right: sp.right,
              filter: `drop-shadow(0 0 5px ${sp.glow})`,
            }}
            animate={{
              opacity: [0.55, 1, 0.55],
              scale: [0.88, 1.14, 0.88],
            }}
            transition={{
              duration: 3 + (i % 3) * 0.6,
              repeat: Infinity,
              ease: "easeInOut",
              delay: sp.delay,
            }}
          >
            {/* Long delicate telescope diffraction spikes */}
            <path
              d="M16 0 L17.6 14.4 L32 16 L17.6 17.6 L16 32 L14.4 17.6 L0 16 L14.4 14.4 Z"
              fill={sp.color}
            />
            {/* Secondary diagonal micro-spikes */}
            <path
              d="M7 7 L15.2 14.8 L25 7 L17.2 16 L25 25 L16 17.2 L7 25 L14.8 16 Z"
              fill={sp.glow}
              opacity="0.65"
            />
            <circle cx="16" cy="16" r="2.2" fill="#FFFFFF" />
          </motion.svg>
        ))}
      </div>

      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 flex items-center justify-center w-[min(92vw,500px)] h-[min(92vw,500px)] sm:w-[548px] sm:h-[548px]"
      >
        {/* Alternating clockwise / counterclockwise rotating red & yellow rings of varying thickness */}
        <svg
          aria-hidden="true"
          viewBox="0 0 560 560"
          className="absolute inset-0 w-full h-full pointer-events-none select-none overflow-visible drop-shadow-[0_24px_48px_rgba(26,20,16,0.16)]"
        >
          {/* Outer Ring 4 (thin red, 5px) — Counterclockwise */}
          <motion.g
            style={{ transformOrigin: "280px 280px" }}
            animate={{ rotate: [0, -360] }}
            transition={{ duration: 36, repeat: Infinity, ease: "linear" }}
          >
            <circle cx="280" cy="280" r="271" fill="none" stroke="#1A1410" strokeWidth="9" />
            <circle cx="280" cy="280" r="271" fill="none" stroke="#E31E24" strokeWidth="5" />
            <circle
              cx="280"
              cy="280"
              r="271"
              fill="none"
              stroke="#FFF066"
              strokeWidth="2.2"
              strokeDasharray="10 32"
              strokeLinecap="round"
            />
          </motion.g>

          {/* Ring 3 (medium-thin yellow, 7px) — Clockwise */}
          <motion.g
            style={{ transformOrigin: "280px 280px" }}
            animate={{ rotate: [0, 360] }}
            transition={{ duration: 24, repeat: Infinity, ease: "linear" }}
          >
            <circle cx="280" cy="280" r="263" fill="none" stroke="#1A1410" strokeWidth="11" />
            <circle cx="280" cy="280" r="263" fill="none" stroke="#FFF066" strokeWidth="7" />
            <circle
              cx="280"
              cy="280"
              r="263"
              fill="none"
              stroke="#E31E24"
              strokeWidth="2.6"
              strokeDasharray="18 28"
              strokeLinecap="round"
            />
          </motion.g>

          {/* Ring 2 (thick bold red, 17px) — Counterclockwise */}
          <motion.g
            style={{ transformOrigin: "280px 280px" }}
            animate={{ rotate: [0, -360] }}
            transition={{ duration: 30, repeat: Infinity, ease: "linear" }}
          >
            <circle cx="280" cy="280" r="249" fill="none" stroke="#1A1410" strokeWidth="21" />
            <circle cx="280" cy="280" r="249" fill="none" stroke="#E31E24" strokeWidth="17" />
            <circle
              cx="280"
              cy="280"
              r="249"
              fill="none"
              stroke="#FCD32B"
              strokeWidth="3.5"
              strokeDasharray="32 36"
              strokeLinecap="round"
            />
          </motion.g>

          {/* Inner Ring 1 (medium golden yellow, 10px) — Clockwise */}
          <motion.g
            style={{ transformOrigin: "280px 280px" }}
            animate={{ rotate: [0, 360] }}
            transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
          >
            <circle cx="280" cy="280" r="233.5" fill="none" stroke="#1A1410" strokeWidth="14" />
            <circle cx="280" cy="280" r="233.5" fill="none" stroke="#FCD32B" strokeWidth="10" />
            <circle
              cx="280"
              cy="280"
              r="233.5"
              fill="none"
              stroke="#E31E24"
              strokeWidth="2.5"
              strokeDasharray="14 26"
              strokeLinecap="round"
            />
          </motion.g>
        </svg>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            run();
          }}
          className="relative z-10 w-[81.5%] h-[81.5%] rounded-full bg-[#FEF9D7] border-[2.5px] border-[#1A1410] flex flex-col items-center justify-center p-6 sm:p-11 text-center"
        >
        <div className="w-full max-w-[320px] flex flex-col items-center gap-4">
          <div className="w-full border-b-2 border-[#1A1410]/45 focus-within:border-[#E31E24] transition-colors pb-1">
            <textarea
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              rows={refine ? 2 : 2}
              aria-label="Describe a fabric, color, pattern, or composition"
              data-testid="input-query"
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  run();
                }
              }}
              className="w-full resize-none bg-transparent text-center font-display text-lg sm:text-[21px] leading-snug text-[#1A1410] caret-[#E31E24] focus:outline-none"
            />
          </div>

          <AnimatePresence>
            {refine && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="w-full overflow-hidden"
              >
                <div className="grid grid-cols-3 gap-2.5 pt-2.5 border-t border-[#1A1410]/15 text-left">
                  {[
                    ["Colour", color, setColor, "saffron, ink blue"],
                    ["Pattern", pattern, setPattern, "houndstooth, ikat"],
                    ["Composition", composition, setComposition, "wool / silk"],
                  ].map(([l, v, set, ph]) => (
                    <label key={l as string} className="block">
                      <span className="font-mono block text-[9px] uppercase tracking-[0.18em] text-[#E31E24] font-semibold">
                        {l as string}
                      </span>
                      <input
                        value={v as string}
                        onChange={(e) =>
                          (set as (s: string) => void)(e.target.value)
                        }
                        placeholder={ph as string}
                        data-testid={`input-${(l as string).toLowerCase()}`}
                        className="w-full bg-transparent border-b border-[#1A1410]/25 py-0.5 text-xs text-[#1A1410] placeholder:text-[#1A1410]/35 focus:outline-none focus:border-[#E31E24]"
                      />
                    </label>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div
            className="flex items-center justify-center bg-[#FBF4C4] p-1 rounded-full border-2 border-[#1A1410]"
            role="radiogroup"
          >
            {MODES.map((m) => (
              <button
                type="button"
                key={m.v}
                onClick={() => setMode(m.v)}
                data-testid={`button-mode-${m.v}`}
                className={`relative px-3 py-1.5 text-[11px] font-bold rounded-full transition-colors ${
                  mode === m.v
                    ? "text-[#FFF57A]"
                    : "text-[#1A1410]/80 hover:text-[#E31E24]"
                }`}
              >
                {mode === m.v && (
                  <motion.span
                    layoutId="mode-pill"
                    className="absolute inset-0 bg-[#E31E24] rounded-full border border-[#1A1410]"
                  />
                )}
                <span className="relative">{m.label}</span>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => setRefine((r) => !r)}
              data-testid="button-toggle-refine"
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-full border-2 border-[#1A1410] whitespace-nowrap transition-all ${
                refine
                  ? "bg-[#FCD32B] text-[#1A1410] shadow-[2px_2px_0_#1A1410]"
                  : "bg-[#FFFDF7] text-[#1A1410] hover:bg-[#FCD32B]/50"
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Refine
            </button>
            <button
              type="button"
              disabled={gen.isPending}
              onClick={runRandom}
              data-testid="button-random"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-full border-2 border-[#1A1410] bg-[#FCD32B] text-[#1A1410] shadow-[2px_2px_0_#1A1410] whitespace-nowrap hover:bg-[#FFF066] active:translate-x-[1px] active:translate-y-[1px] transition-all disabled:opacity-70"
            >
              <Shuffle className="w-3.5 h-3.5" />
              Random
            </button>
            <button
              type="submit"
              disabled={gen.isPending}
              data-testid="button-draw"
              className="inline-flex items-center gap-1.5 sm:gap-2 whitespace-nowrap rounded-full bg-[#E31E24] text-[#FFF57A] border-2 border-[#1A1410] shadow-[3px_3px_0_#1A1410] px-4 sm:px-5 py-2 text-xs font-bold tracking-wide hover:bg-[#CC191F] hover:gap-3 active:translate-x-[1px] active:translate-y-[1px] transition-all disabled:opacity-70"
            >
              {gen.isPending ? (
                <>
                  <span className="w-3.5 h-3.5 rounded-full border-2 border-[#FFF57A] border-t-transparent spin-slow" />
                  Weaving pairings
                </>
              ) : (
                <>
                  Draw swatches
                  <ArrowRight className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </div>
        </div>
        </form>
      </motion.div>
    </div>
  );
}
