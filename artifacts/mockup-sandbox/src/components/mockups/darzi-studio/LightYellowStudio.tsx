import { useState } from "react";
import { ArrowRight, SlidersHorizontal } from "lucide-react";
import "./_group.css";

type Mode = "both" | "complementary" | "contrasting";

const MODES: { v: Mode; label: string }[] = [
  { v: "both", label: "Both" },
  { v: "complementary", label: "Complementary" },
  { v: "contrasting", label: "Contrasting" },
];

function DarziWordmark() {
  return (
    <svg
      viewBox="0 0 150 52"
      className="h-10 w-auto overflow-visible"
      role="img"
      aria-label="darzi"
    >
      <defs>
        <linearGradient id="darzi-yellow-light" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFF57A" />
          <stop offset="48%" stopColor="#FCD32B" />
          <stop offset="100%" stopColor="#E5A200" />
        </linearGradient>
      </defs>
      <text
        x="8"
        y="41"
        fontFamily="'Shrikhand', Georgia, serif"
        fontSize="41"
        letterSpacing="0.5"
        fill="#1A1410"
        stroke="#1A1410"
        strokeWidth="3.5"
        strokeLinejoin="round"
        style={{ paintOrder: "stroke fill" }}
      >
        darzi
      </text>
      <text
        x="6"
        y="39"
        fontFamily="'Shrikhand', Georgia, serif"
        fontSize="41"
        letterSpacing="0.5"
        fill="#C42B1C"
        stroke="#1A1410"
        strokeWidth="3.2"
        strokeLinejoin="round"
        style={{ paintOrder: "stroke fill" }}
      >
        darzi
      </text>
      <text
        x="4"
        y="37"
        fontFamily="'Shrikhand', Georgia, serif"
        fontSize="41"
        letterSpacing="0.5"
        fill="url(#darzi-yellow-light)"
        stroke="#1A1410"
        strokeWidth="3.2"
        strokeLinejoin="round"
        style={{ paintOrder: "stroke fill" }}
      >
        darzi
      </text>
      <path
        d="M129 6 L131 11 L136 13 L131 15 L129 20 L127 15 L122 13 L127 11 Z"
        fill="#FFF7AE"
        stroke="#1A1410"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function LightYellowStudio() {
  const [query, setQuery] = useState("");
  const [mode, setMode] = useState<Mode>("both");
  const [refine, setRefine] = useState(false);
  const [color, setColor] = useState("");
  const [pattern, setPattern] = useState("");
  const [composition, setComposition] = useState("");

  return (
    <div className="darzi-font-sans min-h-screen flex flex-col bg-[#FBF4C4] text-[#1A1410]">
      {/* Header */}
      <header className="relative z-20 border-b border-[#1A1410]/12 bg-[#FFFDF5]/90 backdrop-blur-md">
        <div className="max-w-[1400px] mx-auto px-6 md:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center">
            <DarziWordmark />
          </div>
          <nav className="flex items-center gap-1">
            <span className="px-4 py-1.5 rounded-full text-sm font-medium bg-[#1A1410] text-[#FBF4C4]">
              Studio
            </span>
            <span className="px-4 py-1.5 rounded-full text-sm font-medium text-[#1A1410]/80 hover:bg-[#1A1410]/5 cursor-pointer">
              Pinned
            </span>
            <span className="px-4 py-1.5 rounded-full text-sm font-medium text-[#1A1410]/80 hover:bg-[#1A1410]/5 cursor-pointer">
              Draws
            </span>
          </nav>
        </div>
      </header>

      {/* Main Light Yellow Canvas */}
      <main className="relative flex-1 flex items-center justify-center px-6 py-12 overflow-hidden bg-[#FBF4C4]">
        <div className="absolute inset-0 darzi-weave-light pointer-events-none" />

        <form
          onSubmit={(e) => e.preventDefault()}
          className="relative z-10 w-full max-w-3xl bg-[#FFFDF7] border-2 border-[#1A1410] shadow-[8px_8px_0_#1A1410]"
        >
          <textarea
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            rows={3}
            placeholder="A faded saffron linen with a loose basketweave, slightly slubby, for a summer jacket..."
            className="darzi-font-display w-full resize-none bg-transparent p-5 md:p-6 text-xl md:text-2xl text-[#1A1410] placeholder:text-[#1A1410]/32 focus:outline-none"
          />

          {refine && (
            <div className="grid sm:grid-cols-3 border-t border-[#1A1410]/15">
              {[
                ["Colour", color, setColor, "saffron, ink blue"],
                ["Pattern", pattern, setPattern, "houndstooth, ikat"],
                ["Composition", composition, setComposition, "70% wool / 30% silk"],
              ].map(([label, val, setVal, ph]) => (
                <label
                  key={label as string}
                  className="p-4 border-b sm:border-b-0 sm:border-r last:border-0 border-[#1A1410]/15"
                >
                  <span className="darzi-font-mono text-[10px] uppercase tracking-[0.2em] text-[#6E6454]">
                    {label as string}
                  </span>
                  <input
                    value={val as string}
                    onChange={(e) => (setVal as (v: string) => void)(e.target.value)}
                    placeholder={ph as string}
                    className="block w-full bg-transparent mt-1 text-sm text-[#1A1410] focus:outline-none placeholder:text-[#1A1410]/30"
                  />
                </label>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 border-t-2 border-[#1A1410] p-3">
            <div className="flex bg-[#F3EEDB] p-1 rounded-full" role="radiogroup">
              {MODES.map((m) => (
                <button
                  type="button"
                  key={m.v}
                  onClick={() => setMode(m.v)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-full transition-colors ${
                    mode === m.v
                      ? "bg-[#1A1410] text-[#FBF4C4]"
                      : "text-[#1A1410]/70 hover:text-[#1A1410]"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setRefine((r) => !r)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-full border border-[#1A1410]/20 transition-colors ${
                refine ? "bg-[#FBF4C4]" : "hover:bg-[#1A1410]/5"
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Refine
            </button>
            <button
              type="submit"
              className="ml-auto inline-flex items-center gap-2 bg-[#1A1410] text-[#FBF4C4] px-5 py-2.5 text-sm font-semibold hover:bg-[#2E241C] transition-colors"
            >
              Draw swatches
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
export default LightYellowStudio;
