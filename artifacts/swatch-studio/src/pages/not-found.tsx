import { Link } from "wouter";

export default function NotFound() {
  return (
    <div className="min-h-[70dvh] grid place-items-center px-6 bg-primary weave-bg">
      <div className="text-center">
        <div className="font-display text-[clamp(6rem,20vw,14rem)] leading-none italic">4<span className="not-italic">0</span>4</div>
        <p className="font-display text-2xl mt-2">A dropped stitch. This page unravelled.</p>
        <Link href="/" className="inline-block mt-8 px-6 py-3 bg-foreground text-primary font-semibold" data-testid="link-404-home">Back to the studio</Link>
      </div>
    </div>
  );
}
