export default function StatCard({ label, value, meta, icon: Icon, accent = false }) {
  return (
    <div className="rounded-xl border border-[#30363D] bg-[#161B22] p-4 transition-colors hover:border-[#484F58]">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-[#8B949E]">{label}</span>
        {Icon && (
          <div
            className={`flex h-7 w-7 items-center justify-center rounded-md border ${
              accent
                ? 'border-[#26A641]/30 bg-[#26A641]/10 text-[#39D353]'
                : 'border-[#30363D] bg-[#0D1117] text-[#8B949E]'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
          </div>
        )}
      </div>

      <div className="mt-2.5 flex items-baseline justify-between gap-2">
        <span className="font-mono text-2xl font-semibold tracking-tight text-[#F0F6FC]">
          {value}
        </span>
      </div>

      {meta && (
        <p className={`mt-1 text-xs ${accent ? 'text-[#39D353]' : 'text-[#8B949E]'}`}>
          {meta}
        </p>
      )}
    </div>
  );
}
