import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Bell,
  GitBranch,
  ListChecks,
  Plus,
  Repeat,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { useTasks } from '../context/TaskContext';
import { wouldCreateCircularDependency } from '../utils/dependencyUtils';
import {
  CATEGORIES,
  PRIORITIES,
  computeReminderAt,
  getTodayDateString,
} from '../utils/taskUtils';

// Safe fallback if named export differs
const FREQ_OPTIONS = [
  { value: 'none', label: 'Does not repeat' },
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'custom', label: 'Custom (every N days)' },
];

export default function TaskModal({
  isOpen,
  onClose,
  onSubmit,
  initialTask = null,
  initialTemplate = null,
}) {
  const { tasks } = useTasks();
  const isEditing = Boolean(initialTask);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('Medium');
  const [dueDate, setDueDate] = useState('');
  const [category, setCategory] = useState('Work');
  const [reminderDate, setReminderDate] = useState('');
  const [reminderTime, setReminderTime] = useState('');
  const [tags, setTags] = useState([]);
  const [tagInput, setTagInput] = useState('');

  // Phase 6: Subtasks, Recurrence, Dependencies
  const [subtasks, setSubtasks] = useState([]);
  const [subtaskInput, setSubtaskInput] = useState('');
  const [recFrequency, setRecFrequency] = useState('none');
  const [recInterval, setRecInterval] = useState(1);
  const [recEndDate, setRecEndDate] = useState('');
  const [dependsOn, setDependsOn] = useState([]);

  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!isOpen) return;

    if (initialTask) {
      setTitle(initialTask.title || '');
      setDescription(initialTask.description || '');
      setPriority(initialTask.priority || 'Medium');
      setDueDate(initialTask.dueDate || '');
      setCategory(initialTask.category || 'Work');
      setReminderDate(initialTask.reminderDate || '');
      setReminderTime(initialTask.reminderTime || '');
      setTags(Array.isArray(initialTask.tags) ? initialTask.tags : []);
      setSubtasks(
        Array.isArray(initialTask.subtasks)
          ? initialTask.subtasks.map((s) => ({ ...s }))
          : []
      );
      setRecFrequency(initialTask.recurrence?.frequency || 'none');
      setRecInterval(initialTask.recurrence?.interval || 1);
      setRecEndDate(initialTask.recurrence?.endDate || '');
      setDependsOn(Array.isArray(initialTask.dependsOn) ? initialTask.dependsOn : []);
    } else if (initialTemplate) {
      setTitle(initialTemplate.title || '');
      setDescription(initialTemplate.description || '');
      setPriority(initialTemplate.priority || 'Medium');
      setDueDate(getTodayDateString());
      setCategory(initialTemplate.category || 'Work');
      setReminderDate('');
      setReminderTime('');
      setTags([]);
      setSubtasks(
        Array.isArray(initialTemplate.subtasks)
          ? initialTemplate.subtasks.map((s, idx) => ({
              id: `sub_${Date.now()}_${idx}`,
              title: s.title,
              completed: false,
            }))
          : []
      );
      setRecFrequency('none');
      setRecInterval(1);
      setRecEndDate('');
      setDependsOn([]);
    } else {
      setTitle('');
      setDescription('');
      setPriority('Medium');
      setDueDate(getTodayDateString());
      setCategory('Work');
      setReminderDate('');
      setReminderTime('');
      setTags([]);
      setSubtasks([]);
      setRecFrequency('none');
      setRecInterval(1);
      setRecEndDate('');
      setDependsOn([]);
    }
    setTagInput('');
    setSubtaskInput('');
    setErrors({});
  }, [isOpen, initialTask, initialTemplate]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const candidateDependencies = useMemo(() => {
    return tasks
      .filter((t) => !t.completed && t.id !== initialTask?.id)
      .map((t) => ({
        task: t,
        createsCycle: initialTask
          ? wouldCreateCircularDependency(tasks, initialTask.id, t.id)
          : false,
      }));
  }, [tasks, initialTask]);

  if (!isOpen) return null;

  const commitPendingTags = (rawInput, currentTags) => {
    const parts = rawInput
      .split(',')
      .map((t) => t.trim().toLowerCase())
      .filter((t) => t.length > 0);
    const merged = [...currentTags];
    parts.forEach((p) => {
      if (!merged.includes(p) && merged.length < 6) {
        merged.push(p);
      }
    });
    return merged;
  };

  const handleTagKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      if (tagInput.trim()) {
        setTags((prev) => commitPendingTags(tagInput, prev));
        setTagInput('');
      }
    }
  };

  const removeTag = (tagToRemove) => {
    setTags((prev) => prev.filter((t) => t !== tagToRemove));
  };

  const handleAddSubtask = () => {
    const trimmed = subtaskInput.trim();
    if (!trimmed) return;
    setSubtasks((prev) => [
      ...prev,
      {
        id: `sub_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        title: trimmed,
        completed: false,
      },
    ]);
    setSubtaskInput('');
  };

  const moveSubtask = (fromIdx, toIdx) => {
    if (toIdx < 0 || toIdx >= subtasks.length) return;
    const next = [...subtasks];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    setSubtasks(next);
  };

  const toggleDependency = (depId) => {
    setDependsOn((prev) =>
      prev.includes(depId) ? prev.filter((id) => id !== depId) : [...prev, depId]
    );
  };

  const validate = () => {
    const nextErrors = {};
    const trimmedTitle = title.trim();

    if (!trimmedTitle) {
      nextErrors.title = 'Task title is required.';
    } else if (trimmedTitle.length < 2) {
      nextErrors.title = 'Task title must be at least 2 characters.';
    } else if (trimmedTitle.length > 120) {
      nextErrors.title = 'Task title must be 120 characters or fewer.';
    }

    if (description.trim().length > 500) {
      nextErrors.description = 'Description must be 500 characters or fewer.';
    }

    if (!PRIORITIES.some((p) => p.value === priority)) {
      nextErrors.priority = 'Please select a valid priority.';
    }

    if (!CATEGORIES.includes(category)) {
      nextErrors.category = 'Please select a valid category.';
    }

    if (dueDate && !/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) {
      nextErrors.dueDate = 'Please enter a valid due date.';
    }

    if ((reminderDate && !reminderTime) || (!reminderDate && reminderTime)) {
      nextErrors.reminder = 'Set both reminder date and time, or leave both empty.';
    } else if (reminderDate && reminderTime) {
      const reminderAt = computeReminderAt(reminderDate, reminderTime);
      if (!reminderAt) {
        nextErrors.reminder = 'Please enter a valid reminder date and time.';
      }
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    const finalTags = tagInput.trim()
      ? commitPendingTags(tagInput, tags)
      : tags;

    const recurrence =
      recFrequency !== 'none'
        ? {
            frequency: recFrequency,
            interval: Math.max(1, Number(recInterval) || 1),
            startDate: dueDate || getTodayDateString(),
            endDate: recEndDate || '',
          }
        : null;

    onSubmit({
      title: title.trim(),
      description: description.trim(),
      priority,
      dueDate,
      category,
      reminderDate,
      reminderTime,
      tags: finalTags,
      subtasks,
      recurrence,
      dependsOn,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-modal-title"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl border border-dg-border bg-dg-card shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-dg-border bg-dg-card px-5 py-4">
          <div>
            <h2 id="task-modal-title" className="text-base font-semibold text-dg-text">
              {isEditing ? 'Edit Task' : 'Add New Task'}
            </h2>
            <p className="text-xs text-dg-muted">
              {isEditing
                ? 'Update task details, subtasks, recurrence, or dependencies.'
                : 'Create a task with priority, subtasks, recurrence, or dependencies.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-dg-muted hover:bg-dg-hover hover:text-dg-text transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} noValidate className="space-y-4 p-5">
          {/* Title */}
          <div>
            <label htmlFor="task-title" className="block text-xs font-medium text-dg-text">
              Task Title <span className="text-dg-emerald">*</span>
            </label>
            <input
              id="task-title"
              type="text"
              autoFocus
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (errors.title) setErrors((prev) => ({ ...prev, title: undefined }));
              }}
              placeholder="e.g. Ship authentication unit tests"
              className={`mt-1.5 w-full rounded-lg border bg-dg-elevated px-3 py-2 text-sm text-dg-text placeholder-dg-muted outline-none transition-colors ${
                errors.title
                  ? 'border-dg-text focus:border-dg-text'
                  : 'border-dg-border focus:border-dg-emerald'
              }`}
            />
            {errors.title && (
              <p className="mt-1 text-xs text-dg-text" role="alert">
                {errors.title}
              </p>
            )}
          </div>

          {/* Description */}
          <div>
            <label htmlFor="task-description" className="block text-xs font-medium text-dg-text">
              Description <span className="text-dg-muted font-normal">(optional)</span>
            </label>
            <textarea
              id="task-description"
              rows={2}
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                if (errors.description)
                  setErrors((prev) => ({ ...prev, description: undefined }));
              }}
              placeholder="Add context, acceptance criteria, or links..."
              className="mt-1.5 w-full resize-none rounded-lg border border-dg-border bg-dg-elevated px-3 py-2 text-sm text-dg-text placeholder-dg-muted outline-none transition-colors focus:border-dg-emerald"
            />
          </div>

          {/* Priority, Category, Due Date */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="task-priority" className="block text-xs font-medium text-dg-text">
                Priority
              </label>
              <select
                id="task-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-dg-border bg-dg-elevated px-3 py-2 text-sm text-dg-text outline-none transition-colors focus:border-dg-emerald"
              >
                {PRIORITIES.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.code} – {p.value}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="task-category" className="block text-xs font-medium text-dg-text">
                Category
              </label>
              <select
                id="task-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-dg-border bg-dg-elevated px-3 py-2 text-sm text-dg-text outline-none transition-colors focus:border-dg-emerald"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="task-due-date" className="block text-xs font-medium text-dg-text">
                Due Date
              </label>
              <input
                id="task-due-date"
                type="date"
                value={dueDate}
                onChange={(e) => {
                  setDueDate(e.target.value);
                  if (errors.dueDate) setErrors((prev) => ({ ...prev, dueDate: undefined }));
                }}
                className="mt-1.5 w-full rounded-lg border border-dg-border bg-dg-elevated px-3 py-2 text-sm text-dg-text outline-none transition-colors focus:border-dg-emerald scheme-dark"
              />
            </div>
          </div>

          {/* Subtasks / Checklist */}
          <div className="space-y-2 rounded-lg border border-dg-border bg-dg-elevated/50 p-3">
            <label className="flex items-center gap-1.5 text-xs font-medium text-dg-text">
              <ListChecks className="h-3.5 w-3.5 text-dg-emerald" />
              Subtasks / Checklist
            </label>

            <div className="flex gap-2">
              <input
                type="text"
                value={subtaskInput}
                onChange={(e) => setSubtaskInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddSubtask();
                  }
                }}
                placeholder="Add a subtask step..."
                className="h-8 flex-1 rounded-md border border-dg-border bg-dg-elevated px-2.5 text-xs text-dg-text placeholder-dg-muted outline-none focus:border-dg-emerald"
              />
              <button
                type="button"
                onClick={handleAddSubtask}
                className="inline-flex h-8 items-center gap-1 rounded-md border border-dg-border bg-dg-card px-2.5 text-xs font-medium text-dg-text hover:bg-dg-hover cursor-pointer"
              >
                <Plus className="h-3 w-3 text-dg-emerald" />
                Add
              </button>
            </div>

            {subtasks.length > 0 && (
              <ul className="space-y-1.5 pt-1">
                {subtasks.map((st, idx) => (
                  <li key={st.id} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={st.title}
                      onChange={(e) =>
                        setSubtasks((prev) =>
                          prev.map((item) =>
                            item.id === st.id ? { ...item, title: e.target.value } : item
                          )
                        )
                      }
                      className="h-7 flex-1 rounded border border-dg-border bg-dg-elevated px-2 text-xs text-dg-text outline-none focus:border-dg-emerald"
                    />
                    <button
                      type="button"
                      onClick={() => moveSubtask(idx, idx - 1)}
                      disabled={idx === 0}
                      aria-label="Move subtask up"
                      className="text-dg-muted hover:text-dg-text disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveSubtask(idx, idx + 1)}
                      disabled={idx === subtasks.length - 1}
                      aria-label="Move subtask down"
                      className="text-dg-muted hover:text-dg-text disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setSubtasks((prev) => prev.filter((item) => item.id !== st.id))
                      }
                      aria-label="Delete subtask"
                      className="text-dg-muted hover:text-dg-text cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Recurrence */}
          <div className="space-y-2 rounded-lg border border-dg-border bg-dg-elevated/50 p-3">
            <label className="flex items-center gap-1.5 text-xs font-medium text-dg-text">
              <Repeat className="h-3.5 w-3.5 text-dg-emerald" />
              Recurrence
            </label>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <select
                aria-label="Recurrence frequency"
                value={recFrequency}
                onChange={(e) => setRecFrequency(e.target.value)}
                className="h-8 rounded-md border border-dg-border bg-dg-elevated px-2.5 text-xs text-dg-text outline-none focus:border-dg-emerald"
              >
                {FREQ_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>

              {recFrequency !== 'none' && (
                <>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] text-dg-muted">Every</span>
                    <input
                      type="number"
                      min="1"
                      max="365"
                      aria-label="Recurrence interval"
                      value={recInterval}
                      onChange={(e) => setRecInterval(Math.max(1, Number(e.target.value) || 1))}
                      className="h-8 w-16 rounded-md border border-dg-border bg-dg-elevated px-2 text-xs text-dg-text outline-none focus:border-dg-emerald"
                    />
                  </div>

                  <input
                    type="date"
                    aria-label="Recurrence end date"
                    value={recEndDate}
                    onChange={(e) => setRecEndDate(e.target.value)}
                    title="Optional end date"
                    className="h-8 rounded-md border border-dg-border bg-dg-elevated px-2 text-xs text-dg-text outline-none focus:border-dg-emerald scheme-dark"
                  />
                </>
              )}
            </div>
          </div>

          {/* Dependencies */}
          {candidateDependencies.length > 0 && (
            <div className="space-y-2 rounded-lg border border-dg-border bg-dg-elevated/50 p-3">
              <label className="flex items-center gap-1.5 text-xs font-medium text-dg-text">
                <GitBranch className="h-3.5 w-3.5 text-dg-emerald" />
                Blocked By (Prerequisites)
              </label>
              <div className="max-h-28 space-y-1 overflow-y-auto pr-1">
                {candidateDependencies.map(({ task: depTask, createsCycle }) => {
                  const checked = dependsOn.includes(depTask.id);
                  return (
                    <label
                      key={depTask.id}
                      className={`flex items-center gap-2 text-xs ${
                        createsCycle ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'
                      }`}
                    >
                      <input
                        type="checkbox"
                        disabled={createsCycle}
                        checked={checked}
                        onChange={() => toggleDependency(depTask.id)}
                        className="accent-dg-emerald"
                      />
                      <span className="truncate text-dg-text">{depTask.title}</span>
                      {createsCycle && (
                        <span className="text-[10px] text-dg-muted">(circular)</span>
                      )}
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          {/* Optional Reminder */}
          <div>
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-1.5 text-xs font-medium text-dg-text">
                <Bell className="h-3.5 w-3.5 text-dg-muted" />
                Reminder <span className="text-dg-muted font-normal">(optional)</span>
              </label>
              {(reminderDate || reminderTime) && (
                <button
                  type="button"
                  onClick={() => {
                    setReminderDate('');
                    setReminderTime('');
                    setErrors((prev) => ({ ...prev, reminder: undefined }));
                  }}
                  className="text-[11px] text-dg-muted hover:text-dg-text cursor-pointer"
                >
                  Clear reminder
                </button>
              )}
            </div>

            <div className="mt-1.5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                aria-label="Reminder date"
                type="date"
                value={reminderDate}
                onChange={(e) => {
                  setReminderDate(e.target.value);
                  if (errors.reminder) setErrors((prev) => ({ ...prev, reminder: undefined }));
                }}
                className="w-full rounded-lg border border-dg-border bg-dg-elevated px-3 py-2 text-sm text-dg-text outline-none transition-colors focus:border-dg-emerald scheme-dark"
              />
              <input
                aria-label="Reminder time"
                type="time"
                value={reminderTime}
                onChange={(e) => {
                  setReminderTime(e.target.value);
                  if (errors.reminder) setErrors((prev) => ({ ...prev, reminder: undefined }));
                }}
                className="w-full rounded-lg border border-dg-border bg-dg-elevated px-3 py-2 text-sm text-dg-text outline-none transition-colors focus:border-dg-emerald scheme-dark"
              />
            </div>

            {errors.reminder && (
              <p className="mt-1 text-xs text-dg-text" role="alert">
                {errors.reminder}
              </p>
            )}
          </div>

          {/* Optional Tags */}
          <div>
            <label htmlFor="task-tags" className="block text-xs font-medium text-dg-text">
              Tags <span className="text-dg-muted font-normal">(optional, press Enter or comma)</span>
            </label>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5 rounded-lg border border-dg-border bg-dg-elevated px-2.5 py-2 focus-within:border-dg-emerald">
              <Tag className="h-3.5 w-3.5 text-dg-muted shrink-0" />
              {tags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 rounded-md border border-dg-border bg-dg-card px-2 py-0.5 text-xs text-dg-text"
                >
                  #{tag}
                  <button
                    type="button"
                    onClick={() => removeTag(tag)}
                    aria-label={`Remove tag ${tag}`}
                    className="text-dg-muted hover:text-dg-text cursor-pointer"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
              <input
                id="task-tags"
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={handleTagKeyDown}
                placeholder={tags.length === 0 ? 'e.g. api, sprint-4' : 'Add tag...'}
                className="min-w-[110px] flex-1 bg-transparent text-xs text-dg-text placeholder-dg-muted outline-none"
              />
            </div>
          </div>

          {/* Footer actions */}
          <div className="flex items-center justify-end gap-2.5 border-t border-dg-border pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-dg-border bg-dg-elevated px-4 py-2 text-xs font-medium text-dg-text transition-colors hover:bg-dg-hover cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-dg-emerald px-4 py-2 text-xs font-semibold text-dg-bg transition-colors hover:bg-dg-emerald-soft cursor-pointer"
            >
              {isEditing ? 'Save Changes' : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
