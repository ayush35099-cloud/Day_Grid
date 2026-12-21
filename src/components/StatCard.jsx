export default function StatCard({ label, value, meta, icon: Icon, accent = false }) {
  return (
    <div className="rounded-xl border border-dg-border bg-dg-card p-4 transition-colors hover:bg-dg-hover">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-dg-muted">{label}</span>
        {Icon && (
          <div
            className={`flex h-7 w-7 items-center justify-center rounded-md border ${
              accent
                ? 'border-dg-emerald/35 bg-dg-emerald/15 text-dg-emerald'
                : 'border-dg-border bg-dg-elevated text-dg-muted'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
          </div>
        )}
      </div>

      <div className="mt-2.5 flex items-baseline justify-between gap-2">
        <span className="font-mono text-2xl font-semibold tracking-tight text-dg-text">
          {value}
        </span>
      </div>

      {meta && (
        <p className={`mt-1 text-xs ${accent ? 'text-dg-emerald-soft' : 'text-dg-muted'}`}>
          {meta}
        </p>
      )}
    </div>
  );
}
