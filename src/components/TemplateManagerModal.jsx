import { useState } from 'react';
import { FileText, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useTasks } from '../context/TaskContext';
import { CATEGORIES, PRIORITIES } from '../utils/taskUtils';

export default function TemplateManagerModal({ isOpen, onClose, onUseTemplate }) {
  const { templates, addTemplate, editTemplate, removeTemplate } = useTasks();

  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Work');
  const [priority, setPriority] = useState('Medium');
  const [subtasksText, setSubtasksText] = useState('');

  if (!isOpen) return null;

  const resetForm = () => {
    setEditingId(null);
    setShowForm(false);
    setName('');
    setTitle('');
    setDescription('');
    setCategory('Work');
    setPriority('Medium');
    setSubtasksText('');
  };

  const handleStartEdit = (tpl) => {
    setEditingId(tpl.id);
    setShowForm(true);
    setName(tpl.name || '');
    setTitle(tpl.title || '');
    setDescription(tpl.description || '');
    setCategory(tpl.category || 'Work');
    setPriority(tpl.priority || 'Medium');
    setSubtasksText((tpl.subtasks || []).map((s) => s.title).join('\n'));
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!name.trim() || !title.trim()) return;

    const parsedSubtasks = subtasksText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line, idx) => ({ id: `tpl_sub_${Date.now()}_${idx}`, title: line }));

    const payload = {
      name: name.trim(),
      title: title.trim(),
      description: description.trim(),
      category,
      priority,
      subtasks: parsedSubtasks,
    };

    if (editingId) {
      editTemplate(editingId, payload);
    } else {
      addTemplate(payload);
    }
    resetForm();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Task Templates"
      onClick={onClose}
    >
      <div
        className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-dg-border bg-dg-card shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-dg-border bg-dg-card px-5 py-4">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-dg-emerald" />
            <h2 className="text-base font-semibold text-dg-text">
              Task Templates
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {!showForm && (
              <button
                type="button"
                onClick={() => setShowForm(true)}
                className="inline-flex items-center gap-1 rounded-lg bg-dg-emerald px-3 py-1.5 text-xs font-semibold text-dg-bg hover:bg-dg-emerald-soft cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                New Template
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close templates"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-dg-muted hover:bg-dg-hover hover:text-dg-text cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="p-5 space-y-4">
          {showForm && (
            <form
              onSubmit={handleSave}
              className="space-y-3 rounded-xl border border-dg-border bg-dg-elevated p-4"
            >
              <h3 className="text-xs font-semibold uppercase tracking-wider text-dg-muted">
                {editingId ? 'Edit Template' : 'Create Template'}
              </h3>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Template name (e.g. Sprint Review)"
                  className="h-9 rounded-lg border border-dg-border bg-dg-card px-3 text-xs text-dg-text placeholder-dg-muted outline-none focus:border-dg-emerald"
                />
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Default task title"
                  className="h-9 rounded-lg border border-dg-border bg-dg-card px-3 text-xs text-dg-text placeholder-dg-muted outline-none focus:border-dg-emerald"
                />
              </div>

              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Default description (optional)"
                className="h-9 w-full rounded-lg border border-dg-border bg-dg-card px-3 text-xs text-dg-text placeholder-dg-muted outline-none focus:border-dg-emerald"
              />

              <div className="grid grid-cols-2 gap-3">
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  className="h-9 rounded-lg border border-dg-border bg-dg-card px-3 text-xs text-dg-text outline-none focus:border-dg-emerald"
                >
                  {PRIORITIES.map((p) => (
                    <option key={p.value} value={p.value}>
                      {p.code} – {p.value}
                    </option>
                  ))}
                </select>

                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="h-9 rounded-lg border border-dg-border bg-dg-card px-3 text-xs text-dg-text outline-none focus:border-dg-emerald"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <textarea
                rows={3}
                value={subtasksText}
                onChange={(e) => setSubtasksText(e.target.value)}
                placeholder="Subtasks (one per line, optional)"
                className="w-full resize-none rounded-lg border border-dg-border bg-dg-card p-3 text-xs text-dg-text placeholder-dg-muted outline-none focus:border-dg-emerald"
              />

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-lg border border-dg-border bg-dg-card px-3 py-1.5 text-xs text-dg-muted hover:text-dg-text cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-dg-emerald px-3.5 py-1.5 text-xs font-semibold text-dg-bg hover:bg-dg-emerald-soft cursor-pointer"
                >
                  {editingId ? 'Save Template' : 'Create Template'}
                </button>
              </div>
            </form>
          )}

          {templates.length === 0 ? (
            <p className="py-8 text-center text-xs text-dg-muted">
              No templates saved yet.
            </p>
          ) : (
            <div className="space-y-3">
              {templates.map((tpl) => (
                <div
                  key={tpl.id}
                  className="flex flex-col gap-3 rounded-xl border border-dg-border bg-dg-elevated/60 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-dg-text">
                      {tpl.name}
                    </p>
                    <p className="mt-0.5 text-xs text-dg-muted">
                      {tpl.title} · {tpl.priority} · {tpl.category} ·{' '}
                      {(tpl.subtasks || []).length} subtasks
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onUseTemplate(tpl)}
                      className="rounded-lg bg-dg-emerald px-3 py-1.5 text-xs font-semibold text-dg-bg hover:bg-dg-emerald-soft cursor-pointer"
                    >
                      Use Template
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStartEdit(tpl)}
                      aria-label={`Edit template ${tpl.name}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-dg-border bg-dg-card text-dg-muted hover:text-dg-text cursor-pointer"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeTemplate(tpl.id)}
                      aria-label={`Delete template ${tpl.name}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-dg-border bg-dg-card text-dg-muted hover:text-dg-text cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
