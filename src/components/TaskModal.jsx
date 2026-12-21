import { useEffect, useState } from 'react';
import { Bell, X, Tag } from 'lucide-react';
import { CATEGORIES, PRIORITIES, computeReminderAt, getTodayDateString } from '../utils/taskUtils';

export default function TaskModal({ isOpen, onClose, onSubmit, initialTask = null }) {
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
    } else {
      setTitle('');
      setDescription('');
      setPriority('Medium');
      setDueDate(getTodayDateString());
      setCategory('Work');
      setReminderDate('');
      setReminderTime('');
      setTags([]);
    }
    setTagInput('');
    setErrors({});
  }, [isOpen, initialTask]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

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

    onSubmit({
      title: title.trim(),
      description: description.trim(),
      priority,
      dueDate,
      category,
      reminderDate,
      reminderTime,
      tags: finalTags,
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
        className="w-full max-w-lg rounded-xl border border-[#30363D] bg-[#161B22] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#30363D] px-5 py-4">
          <div>
            <h2 id="task-modal-title" className="text-base font-semibold text-[#F0F6FC]">
              {isEditing ? 'Edit Task' : 'Add New Task'}
            </h2>
            <p className="text-xs text-[#8B949E]">
              {isEditing
                ? 'Update task details, priority, or schedule.'
                : 'Create a task with priority and due date.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#8B949E] hover:bg-[#0D1117] hover:text-[#F0F6FC] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} noValidate className="space-y-4 p-5">
          {/* Title */}
          <div>
            <label htmlFor="task-title" className="block text-xs font-medium text-[#F0F6FC]">
              Task Title <span className="text-[#FF7B72]">*</span>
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
              className={`mt-1.5 w-full rounded-lg border bg-[#0D1117] px-3 py-2 text-sm text-[#F0F6FC] placeholder-[#8B949E] outline-none transition-colors ${
                errors.title
                  ? 'border-[#F85149] focus:border-[#F85149]'
                  : 'border-[#30363D] focus:border-[#39D353]'
              }`}
            />
            {errors.title && (
              <p className="mt-1 text-xs text-[#FF7B72]" role="alert">
                {errors.title}
              </p>
            )}
          </div>

          {/* Description */}
          <div>
            <label htmlFor="task-description" className="block text-xs font-medium text-[#F0F6FC]">
              Description <span className="text-[#8B949E] font-normal">(optional)</span>
            </label>
            <textarea
              id="task-description"
              rows={3}
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                if (errors.description)
                  setErrors((prev) => ({ ...prev, description: undefined }));
              }}
              placeholder="Add context, acceptance criteria, or links..."
              className="mt-1.5 w-full resize-none rounded-lg border border-[#30363D] bg-[#0D1117] px-3 py-2 text-sm text-[#F0F6FC] placeholder-[#8B949E] outline-none transition-colors focus:border-[#39D353]"
            />
            {errors.description && (
              <p className="mt-1 text-xs text-[#FF7B72]" role="alert">
                {errors.description}
              </p>
            )}
          </div>

          {/* Priority, Category, Due Date */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="task-priority" className="block text-xs font-medium text-[#F0F6FC]">
                Priority
              </label>
              <select
                id="task-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#30363D] bg-[#0D1117] px-3 py-2 text-sm text-[#F0F6FC] outline-none transition-colors focus:border-[#39D353]"
              >
                {PRIORITIES.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.code} – {p.value}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="task-category" className="block text-xs font-medium text-[#F0F6FC]">
                Category
              </label>
              <select
                id="task-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#30363D] bg-[#0D1117] px-3 py-2 text-sm text-[#F0F6FC] outline-none transition-colors focus:border-[#39D353]"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="task-due-date" className="block text-xs font-medium text-[#F0F6FC]">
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
                className="mt-1.5 w-full rounded-lg border border-[#30363D] bg-[#0D1117] px-3 py-2 text-sm text-[#F0F6FC] outline-none transition-colors focus:border-[#39D353] scheme-dark"
              />
              {errors.dueDate && (
                <p className="mt-1 text-xs text-[#FF7B72]" role="alert">
                  {errors.dueDate}
                </p>
              )}
            </div>
          </div>

          {/* Optional Reminder */}
          <div>
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-1.5 text-xs font-medium text-[#F0F6FC]">
                <Bell className="h-3.5 w-3.5 text-[#8B949E]" />
                Reminder <span className="text-[#8B949E] font-normal">(optional)</span>
              </label>
              {(reminderDate || reminderTime) && (
                <button
                  type="button"
                  onClick={() => {
                    setReminderDate('');
                    setReminderTime('');
                    setErrors((prev) => ({ ...prev, reminder: undefined }));
                  }}
                  className="text-[11px] text-[#8B949E] hover:text-[#F0F6FC] cursor-pointer"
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
                className="w-full rounded-lg border border-[#30363D] bg-[#0D1117] px-3 py-2 text-sm text-[#F0F6FC] outline-none transition-colors focus:border-[#39D353] scheme-dark"
              />
              <input
                aria-label="Reminder time"
                type="time"
                value={reminderTime}
                onChange={(e) => {
                  setReminderTime(e.target.value);
                  if (errors.reminder) setErrors((prev) => ({ ...prev, reminder: undefined }));
                }}
                className="w-full rounded-lg border border-[#30363D] bg-[#0D1117] px-3 py-2 text-sm text-[#F0F6FC] outline-none transition-colors focus:border-[#39D353] scheme-dark"
              />
            </div>

            {errors.reminder && (
              <p className="mt-1 text-xs text-[#FF7B72]" role="alert">
                {errors.reminder}
              </p>
            )}
          </div>

          {/* Optional Tags */}
          <div>
            <label htmlFor="task-tags" className="block text-xs font-medium text-[#F0F6FC]">
              Tags <span className="text-[#8B949E] font-normal">(optional, press Enter or comma)</span>
            </label>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5 rounded-lg border border-[#30363D] bg-[#0D1117] px-2.5 py-2 focus-within:border-[#39D353]">
              <Tag className="h-3.5 w-3.5 text-[#8B949E] shrink-0" />
              {tags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 rounded-md border border-[#30363D] bg-[#161B22] px-2 py-0.5 text-xs text-[#F0F6FC]"
                >
                  #{tag}
                  <button
                    type="button"
                    onClick={() => removeTag(tag)}
                    aria-label={`Remove tag ${tag}`}
                    className="text-[#8B949E] hover:text-[#F0F6FC] cursor-pointer"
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
                className="min-w-[110px] flex-1 bg-transparent text-xs text-[#F0F6FC] placeholder-[#8B949E] outline-none"
              />
            </div>
          </div>

          {/* Footer actions */}
          <div className="flex items-center justify-end gap-2.5 border-t border-[#30363D] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#30363D] bg-[#0D1117] px-4 py-2 text-xs font-medium text-[#F0F6FC] transition-colors hover:border-[#484F58] hover:bg-[#111820] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#26A641] px-4 py-2 text-xs font-semibold text-[#0D1117] transition-colors hover:bg-[#39D353] cursor-pointer"
            >
              {isEditing ? 'Save Changes' : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
