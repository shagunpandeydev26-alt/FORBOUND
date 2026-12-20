export function DemoBadge({ className = '' }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-2.5 py-0.5 text-[10px] font-semibold tracking-[0.12em] text-amber-300 uppercase ${className}`}
    >
      <span className="size-1.5 rounded-full bg-amber-300" aria-hidden="true" />
      Simulated demo data
    </span>
  )
}
