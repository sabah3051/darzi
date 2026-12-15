import type { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { useGetStudioStats } from "@workspace/api-client-react";

const NAV = [
  { href: "/", label: "Studio" },
  { href: "/saved", label: "Pinned" },
  { href: "/history", label: "Draws" },
];

export function Layout({ children }: { children: ReactNode }) {
  const [loc] = useLocation();
  const { data: stats } = useGetStudioStats();
  return (
    <div className="min-h-[100dvh] flex flex-col">
      <header className="sticky top-0 z-40">
        <div className="bg-[#0E0B0A]">
          <div className="max-w-[1680px] mx-auto px-3 sm:px-6 md:px-10 h-20 sm:h-24 flex items-center justify-between gap-2 sm:gap-4">
            <Link href="/" className="flex items-center shrink-0 group" data-testid="link-home" aria-label="darzi home">
              <svg
                viewBox="0 0 184 62"
                className="h-12 sm:h-16 md:h-[72px] w-auto overflow-visible transition-transform duration-300 group-hover:-rotate-2 group-hover:scale-[1.03]"
                role="img"
                aria-label="darzi"
              >
                <defs>
                  <linearGradient id="darzi-yellow" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#FFF685" />
                    <stop offset="50%" stopColor="#FCD32B" />
                    <stop offset="100%" stopColor="#E8A400" />
                  </linearGradient>
                </defs>
                {/* Bright red capsule */}
                <rect
                  x="14"
                  y="7"
                  width="156"
                  height="48"
                  rx="24"
                  fill="#E31E24"
                  stroke="#1A1410"
                  strokeWidth="2.5"
                />
                {/* Subtle inner highlight inside capsule */}
                <rect
                  x="18"
                  y="11"
                  width="148"
                  height="40"
                  rx="20"
                  fill="none"
                  stroke="#FF7074"
                  strokeOpacity="0.45"
                  strokeWidth="1.2"
                />
                {/* Deep 1980s 3D block shadow */}
                <text
                  x="94"
                  y="43"
                  textAnchor="middle"
                  fontFamily="'Shrikhand', Georgia, serif"
                  fontSize="36"
                  letterSpacing="0.5"
                  fill="#1A1410"
                  stroke="#1A1410"
                  strokeWidth="3.2"
                  strokeLinejoin="round"
                  style={{ paintOrder: "stroke fill" }}
                >
                  darzi
                </text>
                {/* Luminous buttercup-yellow filled foreground */}
                <text
                  x="92"
                  y="41"
                  textAnchor="middle"
                  fontFamily="'Shrikhand', Georgia, serif"
                  fontSize="36"
                  letterSpacing="0.5"
                  fill="url(#darzi-yellow)"
                  stroke="#1A1410"
                  strokeWidth="3"
                  strokeLinejoin="round"
                  style={{ paintOrder: "stroke fill" }}
                >
                  darzi
                </text>
                {/* Top-right sparkle symbol */}
                <path
                  d="M167 1 L170 9 L178 12 L170 15 L167 23 L164 15 L156 12 L164 9 Z"
                  fill="#FFF57A"
                  stroke="#1A1410"
                  strokeWidth="1.4"
                  strokeLinejoin="round"
                />
                {/* Bottom-left sparkle symbol */}
                <path
                  d="M16 39 L19 47 L27 50 L19 53 L16 61 L13 53 L5 50 L13 47 Z"
                  fill="#FFF57A"
                  stroke="#1A1410"
                  strokeWidth="1.4"
                  strokeLinejoin="round"
                />
              </svg>
            </Link>
            <nav className="flex items-center gap-1.5 sm:gap-2">
              {NAV.map((n) => {
                const active = n.href === "/" ? loc === "/" || loc.startsWith("/session") : loc.startsWith(n.href);
                return (
                  <Link key={n.href} href={n.href} data-testid={`link-nav-${n.label.toLowerCase()}`}
                    className={`relative px-2.5 sm:px-4 py-1.5 rounded-full text-xs sm:text-sm font-bold tracking-tight border-2 whitespace-nowrap transition-all ${
                      active
                        ? "bg-[#E31E24] text-[#FFF57A] border-[#FCD32B] shadow-[0_0_12px_rgba(252,211,43,0.22)]"
                        : "bg-[#1A1513] text-[#FFF57A]/90 border-[#FFF57A]/40 hover:border-[#FCD32B] hover:bg-[#FCD32B] hover:text-[#0E0B0A]"
                    }`}>
                    {n.label}
                    {n.href === "/saved" && stats && stats.savedCount > 0 && (
                      <span className="ml-1.5 font-mono text-[10px] opacity-90" data-testid="text-saved-count">{stats.savedCount}</span>
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>

        {/* Moving marquee banner (pauses on hover) */}
        <div
          className="darzi-marquee overflow-hidden bg-[#E31E24] text-[#FFF57A] border-t border-[#FCD32B]/35 border-b-2 border-[#1A1410] py-2 select-none"
          data-testid="banner-marquee"
          aria-label="Enter a fabric, color, texture of your choosing and we will provide a selection of complementary or contrasting options that coincide with your description. Explore textiles that vary across textures, fabrics, color schemes and broaden your stylistic horizons."
        >
          <div className="darzi-marquee-track items-center">
            {[0, 1].map((dup) => (
              <div
                key={dup}
                aria-hidden={dup === 1}
                className="flex items-center shrink-0 text-xs sm:text-sm font-semibold tracking-wide"
              >
                {[0, 1].map((rep) => (
                  <div key={rep} className="flex items-center shrink-0">
                    <span className="whitespace-nowrap px-3">
                      Enter a fabric, color, texture of your choosing and we will provide a selection of complementary or contrasting options that coincide with your description.
                    </span>
                    <svg
                      viewBox="0 0 24 24"
                      className="w-4 h-4 shrink-0 mx-2"
                      aria-hidden="true"
                    >
                      <path
                        d="M12 1 L14.8 9.2 L23 12 L14.8 14.8 L12 23 L9.2 14.8 L1 12 L9.2 9.2 Z"
                        fill="#FFF57A"
                        stroke="#1A1410"
                        strokeWidth="1.2"
                        strokeLinejoin="round"
                      />
                    </svg>
                    <span className="whitespace-nowrap px-3">
                      Explore textiles that vary across textures, fabrics, color schemes and broaden your stylistic horizons.
                    </span>
                    <svg
                      viewBox="0 0 24 24"
                      className="w-4 h-4 shrink-0 mx-2"
                      aria-hidden="true"
                    >
                      <path
                        d="M12 1 L14.8 9.2 L23 12 L14.8 14.8 L12 23 L9.2 14.8 L1 12 L9.2 9.2 Z"
                        fill="#FFF57A"
                        stroke="#1A1410"
                        strokeWidth="1.2"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </header>
      <main className="flex-1">{children}</main>
    </div>
  );
}
