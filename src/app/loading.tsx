import { LogoMark } from "@/components/Logo";

export default function Loading() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 pt-6" aria-busy="true" aria-label="Loading">
      <div className="xm-pulse flex items-center gap-3">
        <LogoMark size={38} />
        <span className="xm-mono text-lg font-bold">CodeBy<span style={{ color: "var(--xm-primary)" }}>Xolve</span></span>
      </div>
      <div className="xm-card xm-pulse mt-6 h-[320px] p-4">
        <div className="h-4 w-2/5 rounded" style={{ background: "var(--xm-soft)" }} />
        <div className="mt-4 h-[128px] rounded-xl" style={{ background: "var(--xm-soft)" }} />
        <div className="mt-4 h-12 rounded-2xl" style={{ background: "var(--xm-soft)" }} />
      </div>
    </main>
  );
}
