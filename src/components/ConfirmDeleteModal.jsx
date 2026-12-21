import { AlertTriangle, X } from 'lucide-react';

export default function ConfirmDeleteModal({ task, onCancel, onConfirm }) {
  if (!task) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-modal-title"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-md rounded-xl border border-[#30363D] bg-[#161B22] p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#F85149]/30 bg-[#F85149]/10 text-[#FF7B72]">
              <AlertTriangle className="h-4 w-4" />
            </div>
            <div>
              <h2 id="delete-modal-title" className="text-sm font-semibold text-[#F0F6FC]">
                Delete Task
              </h2>
              <p className="text-xs text-[#8B949E]">
                This action cannot be undone.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCancel}
            aria-label="Close confirmation"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#8B949E] hover:bg-[#0D1117] hover:text-[#F0F6FC] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-4 rounded-lg border border-[#30363D] bg-[#0D1117] px-3 py-2.5 text-xs text-[#F0F6FC]">
          Are you sure you want to delete <span className="font-semibold">&ldquo;{task.title}&rdquo;</span>?
        </p>

        <div className="mt-5 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-[#30363D] bg-[#0D1117] px-3.5 py-2 text-xs font-medium text-[#F0F6FC] transition-colors hover:border-[#484F58] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onConfirm(task.id)}
            className="rounded-lg border border-[#F85149]/50 bg-[#F85149]/15 px-3.5 py-2 text-xs font-semibold text-[#FF7B72] transition-colors hover:bg-[#F85149]/25 cursor-pointer"
          >
            Delete Task
          </button>
        </div>
      </div>
    </div>
  );
}
