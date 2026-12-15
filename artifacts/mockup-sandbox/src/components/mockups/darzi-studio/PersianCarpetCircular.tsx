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
        <linearGradient id="darzi-yellow-carpet" x1="0%" y1="0%" x2="0%" y2="100%">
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
        fill="url(#darzi-yellow-carpet)"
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

export function PersianCarpetCircular() {
  const [query, setQuery] = useState("");
  const [mode, setMode] = useState<Mode>("both");
  const [refine, setRefine] = useState(false);
  const [color, setColor] = useState("");
  const [pattern, setPattern] = useState("");
  const [composition, setComposition] = useState("");

  return (
    <div className="darzi-font-sans min-h-screen flex flex-col bg-[#2A0E0C] text-[#1A1410]">
      {/* Header */}
      <header className="relative z-20 border-b border-[#1A1410]/20 bg-[#F8F3E6]/92 backdrop-blur-md">
        <div className="max-w-[1400px] mx-auto px-6 md:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center">
            <DarziWordmark />
          </div>
          <nav className="flex items-center gap-1">
            <span className="px-4 py-1.5 rounded-full text-sm font-medium bg-[#1A1410] text-[#FCD32B]">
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

      {/* Main Persian Carpet Canvas with Circular Search Medallion */}
      <main className="relative flex-1 flex items-center justify-center px-6 py-10 overflow-hidden">
        <img
          src="/__mockup/images/persian-carpet-red.jpg"
          alt="Antique mature red Persian carpet"
          className="absolute inset-0 w-full h-full object-cover object-center scale-[1.02]"
        />
        {/* Subtle depth vignette so the carpet stays rich and the medallion pops */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "radial-gradient(circle at center, rgba(35, 10, 8, 0.14) 0%, rgba(28, 7, 6, 0.42) 100%)",
          }}
        />

        {/* Circular Search Medallion */}
        <form
          onSubmit={(e) => e.preventDefault()}
          className="relative z-10 w-[440px] h-[440px] sm:w-[490px] sm:h-[490px] rounded-full bg-[#FAF5E8]/96 border-[3px] border-[#1A1410] shadow-[0_24px_64px_rgba(18,5,4,0.55),0_0_0_8px_rgba(250,245,232,0.18)] flex flex-col items-center justify-center p-10 sm:p-12 text-center"
        >
          {/* Decorative stitched antique-gold inner ring */}
          <div className="pointer-events-none absolute inset-3.5 rounded-full border border-dashed border-[#B6842A]/55" />

          <div className="w-full max-w-[330px] flex flex-col items-center gap-4">
            <textarea
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              rows={refine ? 2 : 3}
              placeholder="A faded saffron linen with a loose basketweave, slightly slubby, for a summer jacket..."
              className="darzi-font-display w-full resize-none bg-transparent text-center text-xl sm:text-[22px] leading-snug text-[#1A1410] placeholder:text-[#1A1410]/38 focus:outline-none"
            />

            {refine && (
              <div className="w-full grid grid-cols-3 gap-2 pt-2 border-t border-[#1A1410]/15 text-left">
                {[
                  ["Colour", color, setColor, "madder red"],
                  ["Pattern", pattern, setPattern, "ikat"],
                  ["Fibre", composition, setComposition, "wool / silk"],
                ].map(([label, val, setVal, ph]) => (
                  <label key={label as string} className="block">
                    <span className="darzi-font-mono block text-[9px] uppercase tracking-[0.18em] text-[#6B5A48]">
                      {label as string}
                    </span>
                    <input
                      value={val as string}
                      onChange={(e) => (setVal as (v: string) => void)(e.target.value)}
                      placeholder={ph as string}
                      className="w-full bg-transparent border-b border-[#1A1410]/20 py-0.5 text-xs text-[#1A1410] placeholder:text-[#1A1410]/35 focus:outline-none focus:border-[#1A1410]"
                    />
                  </label>
                ))}
              </div>
            )}

            {/* Mode pill selector */}
            <div className="flex items-center justify-center bg-[#EDE4D0] p-1 rounded-full border border-[#1A1410]/12">
              {MODES.map((m) => (
                <button
                  key={m.v}
                  type="button"
                  onClick={() => setMode(m.v)}
                  className={`px-3 py-1.5 text-[11px] font-semibold rounded-full transition-colors ${
                    mode === m.v
                      ? "bg-[#1A1410] text-[#FCD32B]"
                      : "text-[#1A1410]/70 hover:text-[#1A1410]"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {/* Refine + Submit */}
            <div className="flex items-center justify-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setRefine((r) => !r)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-full border border-[#1A1410]/25 transition-colors ${
                  refine ? "bg-[#FCD32B] text-[#1A1410]" : "bg-transparent text-[#1A1410]/80 hover:bg-[#1A1410]/5"
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Refine
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-full bg-[#1A1410] text-[#FCD32B] px-5 py-2.5 text-xs font-semibold tracking-wide hover:bg-[#2E221A] transition-colors"
              >
                Draw swatches
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </form>
      </main>
    </div>
  );
}
export default PersianCarpetCircular;
