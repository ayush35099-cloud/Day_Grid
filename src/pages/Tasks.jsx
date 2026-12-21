import { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ClipboardList,
  FileText,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import { useTasks } from '../context/TaskContext';
import {
  CATEGORIES,
  PRIORITIES,
  getTodayDateString,
  isOverdueTask,
  isTodayTask,
  isUpcomingTask,
  sortCompletedTasks,
  sortIncompleteTasks,
} from '../utils/taskUtils';
import TaskItem from '../components/TaskItem';
import TaskModal from '../components/TaskModal';
import ConfirmDeleteModal from '../components/ConfirmDeleteModal';
import TemplateManagerModal from '../components/TemplateManagerModal';

const VIEWS = [
  { id: 'all', label: 'All Tasks' },
  { id: 'today', label: 'Today' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'completed', label: 'Completed' },
  { id: 'overdue', label: 'Overdue' },
];

export default function Tasks({ searchQuery = '' }) {
  const {
    tasks,
    recentMissedCount,
    addTask,
    editTask,
    removeTask,
    toggleTask,
    bulkCompleteTasks,
    bulkDeleteTasks,
    bulkUpdateTasks,
  } = useTasks();

  const [activeView, setActiveView] = useState('all');
  const [localSearch, setLocalSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [activeTemplate, setActiveTemplate] = useState(null);
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
  const [deletingTask, setDeletingTask] = useState(null);

  // Phase 6: Bulk selection & actions
  const [selectedIds, setSelectedIds] = useState([]);
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);
  const [bulkDate, setBulkDate] = useState('');
  const [bulkFeedback, setBulkFeedback] = useState('');

  const todayStr = getTodayDateString();
  const combinedQuery = (localSearch || searchQuery).trim().toLowerCase();

  const viewCounts = useMemo(() => {
    return {
      all: tasks.length,
      today: tasks.filter((t) => isTodayTask(t, todayStr)).length,
      upcoming: tasks.filter((t) => isUpcomingTask(t, todayStr)).length,
      completed: tasks.filter((t) => t.completed).length,
      overdue: tasks.filter((t) => isOverdueTask(t, todayStr)).length,
    };
  }, [tasks, todayStr]);

  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      if (activeView === 'today' && !isTodayTask(task, todayStr)) return false;
      if (activeView === 'upcoming' && !isUpcomingTask(task, todayStr)) return false;
      if (activeView === 'completed' && !task.completed) return false;
      if (activeView === 'overdue' && !isOverdueTask(task, todayStr)) return false;

      if (priorityFilter !== 'All' && task.priority !== priorityFilter) return false;
      if (categoryFilter !== 'All' && task.category !== categoryFilter) return false;
      if (statusFilter === 'Pending' && task.completed) return false;
      if (statusFilter === 'Completed' && !task.completed) return false;

      if (combinedQuery) {
        const inTitle = task.title.toLowerCase().includes(combinedQuery);
        const inDesc = (task.description || '').toLowerCase().includes(combinedQuery);
        const inCat = (task.category || '').toLowerCase().includes(combinedQuery);
        const inTags = (task.tags || []).some((tag) =>
          tag.toLowerCase().includes(combinedQuery)
        );
        if (!inTitle && !inDesc && !inCat && !inTags) return false;
      }

      return true;
    });
  }, [
    tasks,
    activeView,
    todayStr,
    priorityFilter,
    categoryFilter,
    statusFilter,
    combinedQuery,
  ]);

  const incompleteTasks = useMemo(
    () => sortIncompleteTasks(filteredTasks.filter((t) => !t.completed)),
    [filteredTasks]
  );

  const completedTasks = useMemo(
    () => sortCompletedTasks(filteredTasks.filter((t) => t.completed)),
    [filteredTasks]
  );

  const hasActiveFilters =
    Boolean(localSearch) ||
    Boolean(searchQuery) ||
    priorityFilter !== 'All' ||
    categoryFilter !== 'All' ||
    statusFilter !== 'All';

  const resetFilters = () => {
    setLocalSearch('');
    setPriorityFilter('All');
    setCategoryFilter('All');
    setStatusFilter('All');
  };

  const handleOpenAdd = () => {
    setEditingTask(null);
    setActiveTemplate(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (task) => {
    setEditingTask(task);
    setActiveTemplate(null);
    setIsModalOpen(true);
  };

  const handleUseTemplate = (tpl) => {
    setIsTemplateModalOpen(false);
    setEditingTask(null);
    setActiveTemplate(tpl);
    setIsModalOpen(true);
  };

  const handleModalSubmit = (formData) => {
    if (editingTask) {
      editTask(editingTask.id, formData);
    } else {
      addTask(formData);
    }
  };

  const handleConfirmDelete = (id) => {
    removeTask(id);
    setSelectedIds((prev) => prev.filter((item) => item !== id));
    setDeletingTask(null);
  };

  const toggleSelectId = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const selectAllVisible = () => {
    const visibleIds = filteredTasks.map((t) => t.id);
    setSelectedIds(visibleIds);
  };

  const showFeedback = (msg) => {
    setBulkFeedback(msg);
    setTimeout(() => setBulkFeedback(''), 3500);
  };

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-dg-text">
            My Tasks
          </h2>
          <p className="mt-1 text-sm text-dg-muted">
            Incomplete tasks are automatically ordered by priority (P0–P3) and nearest due date.
            {recentMissedCount > 0 && (
              <span className="ml-2 inline-flex items-center rounded-md border border-dg-border bg-dg-elevated px-2 py-0.5 font-mono text-[11px] text-dg-text">
                {recentMissedCount} missed (7d)
              </span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start">
          <button
            type="button"
            onClick={() => setIsTemplateModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-dg-border bg-dg-card px-3.5 py-2 text-xs font-medium text-dg-text hover:bg-dg-hover cursor-pointer"
          >
            <FileText className="h-3.5 w-3.5 text-dg-emerald" />
            <span>Templates</span>
          </button>

          <button
            type="button"
            onClick={handleOpenAdd}
            className="inline-flex items-center gap-2 rounded-lg bg-dg-emerald px-4 py-2 text-xs font-semibold text-dg-bg transition-colors hover:bg-dg-emerald-soft cursor-pointer"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            <span>Add Task</span>
          </button>
        </div>
      </div>

      {/* View tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-dg-border pb-3">
        <div className="flex flex-wrap items-center gap-2">
          {VIEWS.map((view) => {
            const isActive = activeView === view.id;
            const count = viewCounts[view.id];
            return (
              <button
                key={view.id}
                type="button"
                onClick={() => setActiveView(view.id)}
                className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'border-dg-emerald/50 bg-dg-emerald/15 text-dg-emerald'
                    : 'border-dg-border bg-dg-card text-dg-muted hover:bg-dg-hover hover:text-dg-text'
                }`}
              >
                <span>{view.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.2 font-mono text-[10px] ${
                    isActive
                      ? 'bg-dg-emerald/25 text-dg-emerald-soft'
                      : 'bg-dg-elevated text-dg-muted'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {filteredTasks.length > 0 && (
          <button
            type="button"
            onClick={
              selectedIds.length === filteredTasks.length
                ? () => setSelectedIds([])
                : selectAllVisible
            }
            className="text-xs text-dg-muted hover:text-dg-text cursor-pointer"
          >
            {selectedIds.length === filteredTasks.length
              ? 'Deselect All'
              : 'Select All'}
          </button>
        )}
      </div>

      {/* Bulk Feedback Banner */}
      {bulkFeedback && (
        <div
          role="status"
          className="flex items-center justify-between rounded-xl border border-dg-emerald bg-dg-card px-4 py-2.5 text-xs text-dg-text"
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-dg-emerald" />
            {bulkFeedback}
          </span>
          <button
            type="button"
            onClick={() => setBulkFeedback('')}
            className="text-dg-muted hover:text-dg-text cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dg-emerald/60 bg-dg-card px-4 py-3">
          <span className="font-mono text-xs font-semibold text-dg-emerald">
            {selectedIds.length} selected
          </span>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const { completedCount, blockedTasks } = bulkCompleteTasks(selectedIds);
                setSelectedIds([]);
                if (blockedTasks.length === 0) {
                  showFeedback(`Marked ${completedCount} task(s) complete.`);
                } else {
                  const blockedNames = blockedTasks.map((t) => t.title).join(', ');
                  showFeedback(
                    completedCount > 0
                      ? `Completed ${completedCount} task(s). Skipped ${blockedTasks.length} blocked task(s): ${blockedNames}.`
                      : `Could not complete ${blockedTasks.length} blocked task(s) due to incomplete prerequisites: ${blockedNames}.`
                  );
                }
              }}
              className="inline-flex items-center gap-1 rounded-md bg-dg-emerald px-2.5 py-1.5 text-[11px] font-semibold text-dg-bg hover:bg-dg-emerald-soft cursor-pointer"
            >
              <Check className="h-3 w-3 stroke-[2.5]" />
              Complete
            </button>

            <select
              aria-label="Bulk change priority"
              defaultValue=""
              onChange={(e) => {
                if (!e.target.value) return;
                const count = selectedIds.length;
                bulkUpdateTasks(selectedIds, { priority: e.target.value });
                showFeedback(`Updated priority to ${e.target.value} for ${count} task(s).`);
                e.target.value = '';
              }}
              className="h-7 rounded-md border border-dg-border bg-dg-elevated px-2 text-[11px] text-dg-text outline-none"
            >
              <option value="">Set Priority...</option>
              {PRIORITIES.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.code} · {p.value}
                </option>
              ))}
            </select>

            <select
              aria-label="Bulk change category"
              defaultValue=""
              onChange={(e) => {
                if (!e.target.value) return;
                const count = selectedIds.length;
                bulkUpdateTasks(selectedIds, { category: e.target.value });
                showFeedback(`Moved ${count} task(s) to ${e.target.value}.`);
                e.target.value = '';
              }}
              className="h-7 rounded-md border border-dg-border bg-dg-elevated px-2 text-[11px] text-dg-text outline-none"
            >
              <option value="">Set Category...</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-1">
              <input
                type="date"
                aria-label="Bulk reschedule due date"
                value={bulkDate}
                onChange={(e) => setBulkDate(e.target.value)}
                className="h-7 rounded-md border border-dg-border bg-dg-elevated px-2 text-[11px] text-dg-text outline-none scheme-dark"
              />
              {bulkDate && (
                <button
                  type="button"
                  onClick={() => {
                    const count = selectedIds.length;
                    bulkUpdateTasks(selectedIds, { dueDate: bulkDate });
                    setBulkDate('');
                    showFeedback(`Rescheduled ${count} task(s) to ${bulkDate}.`);
                  }}
                  className="h-7 rounded-md border border-dg-border bg-dg-elevated px-2 text-[11px] text-dg-text hover:border-dg-emerald cursor-pointer"
                >
                  Apply
                </button>
              )}
            </div>

            {!confirmBulkDelete ? (
              <button
                type="button"
                onClick={() => setConfirmBulkDelete(true)}
                className="inline-flex items-center gap-1 rounded-md border border-dg-border bg-dg-elevated px-2.5 py-1.5 text-[11px] font-medium text-dg-text hover:bg-dg-hover cursor-pointer"
              >
                <Trash2 className="h-3 w-3" />
                Delete
              </button>
            ) : (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    const count = selectedIds.length;
                    bulkDeleteTasks(selectedIds);
                    setSelectedIds([]);
                    setConfirmBulkDelete(false);
                    showFeedback(`Deleted ${count} task(s).`);
                  }}
                  className="rounded-md bg-dg-text px-2.5 py-1 text-[11px] font-semibold text-dg-bg cursor-pointer"
                >
                  Confirm Delete
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmBulkDelete(false)}
                  className="rounded-md border border-dg-border bg-dg-elevated px-2 py-1 text-[11px] text-dg-muted cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                setSelectedIds([]);
                setConfirmBulkDelete(false);
              }}
              aria-label="Clear selection"
              className="text-dg-muted hover:text-dg-text cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Search & Filters */}
      <div className="flex flex-col gap-3 rounded-xl border border-dg-border bg-dg-card p-3.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-dg-muted" />
          <input
            type="search"
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            placeholder="Filter by title, description, category, or #tag..."
            aria-label="Filter tasks"
            className="h-9 w-full rounded-lg border border-dg-border bg-dg-elevated pl-8.5 pr-3 text-xs text-dg-text placeholder-dg-muted outline-none transition-colors focus:border-dg-emerald"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SlidersHorizontal className="hidden h-3.5 w-3.5 text-dg-muted sm:block" />

          <select
            aria-label="Filter by priority"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="h-9 rounded-lg border border-dg-border bg-dg-elevated px-2.5 text-xs text-dg-text outline-none focus:border-dg-emerald"
          >
            <option value="All">All Priorities</option>
            {PRIORITIES.map((p) => (
              <option key={p.value} value={p.value}>
                {p.code} – {p.value}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="h-9 rounded-lg border border-dg-border bg-dg-elevated px-2.5 text-xs text-dg-text outline-none focus:border-dg-emerald"
          >
            <option value="All">All Categories</option>
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 rounded-lg border border-dg-border bg-dg-elevated px-2.5 text-xs text-dg-text outline-none focus:border-dg-emerald"
          >
            <option value="All">All Status</option>
            <option value="Pending">Pending</option>
            <option value="Completed">Completed</option>
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="h-9 rounded-lg border border-dg-border bg-dg-elevated px-3 text-xs font-medium text-dg-muted hover:bg-dg-hover hover:text-dg-text cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Empty state if nothing matches at all */}
      {filteredTasks.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-dg-border bg-dg-card/60 px-6 py-14 text-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-dg-border bg-dg-elevated text-dg-muted">
            <ClipboardList className="h-5 w-5" />
          </div>
          <h3 className="mt-4 text-sm font-semibold text-dg-text">
            {hasActiveFilters
              ? 'No tasks match your filters'
              : `No ${activeView === 'all' ? '' : `${activeView} `}tasks yet`}
          </h3>
          <p className="mt-1 max-w-sm text-xs text-dg-muted">
            {hasActiveFilters
              ? 'Try adjusting your search query, priority, category, or status filter.'
              : 'Create a task with a priority and due date to start tracking your execution.'}
          </p>
          <div className="mt-5 flex items-center gap-2.5">
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-lg border border-dg-border bg-dg-elevated px-3.5 py-2 text-xs font-medium text-dg-text hover:bg-dg-hover cursor-pointer"
              >
                Clear Filters
              </button>
            ) : (
              <button
                type="button"
                onClick={handleOpenAdd}
                className="inline-flex items-center gap-1.5 rounded-lg bg-dg-emerald px-3.5 py-2 text-xs font-semibold text-dg-bg hover:bg-dg-emerald-soft cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Task
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Active / Incomplete Tasks Section */}
          {activeView !== 'completed' && incompleteTasks.length > 0 && (
            <section className="rounded-xl border border-dg-border bg-dg-card">
              <div className="flex items-center justify-between border-b border-dg-border px-5 py-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-dg-muted">
                  Pending ({incompleteTasks.length})
                </h3>
                <span className="text-[11px] text-dg-muted">
                  Sorted by Priority → Due Date
                </span>
              </div>
              <div className="divide-y divide-dg-border/70">
                {incompleteTasks.map((task) => (
                  <TaskItem
                    key={task.id}
                    task={task}
                    onToggle={toggleTask}
                    onEdit={handleOpenEdit}
                    onDelete={setDeletingTask}
                    selectable
                    selected={selectedIds.includes(task.id)}
                    onSelectToggle={toggleSelectId}
                  />
                ))}
              </div>
            </section>
          )}

          {/* Completed Tasks Section */}
          {completedTasks.length > 0 && (
            <section className="rounded-xl border border-dg-border bg-dg-card">
              <div className="flex items-center justify-between border-b border-dg-border px-5 py-3">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-dg-emerald" />
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-dg-muted">
                    Completed ({completedTasks.length})
                  </h3>
                </div>
                <span className="text-[11px] text-dg-muted">
                  Click checkbox to reopen
                </span>
              </div>
              <div className="divide-y divide-dg-border/70">
                {completedTasks.map((task) => (
                  <TaskItem
                    key={task.id}
                    task={task}
                    onToggle={toggleTask}
                    onEdit={handleOpenEdit}
                    onDelete={setDeletingTask}
                    selectable
                    selected={selectedIds.includes(task.id)}
                    onSelectToggle={toggleSelectId}
                  />
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* Add / Edit Task Modal */}
      <TaskModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingTask(null);
          setActiveTemplate(null);
        }}
        onSubmit={handleModalSubmit}
        initialTask={editingTask}
        initialTemplate={activeTemplate}
      />

      {/* Task Templates Modal */}
      <TemplateManagerModal
        isOpen={isTemplateModalOpen}
        onClose={() => setIsTemplateModalOpen(false)}
        onUseTemplate={handleUseTemplate}
      />

      {/* Delete Confirmation Modal */}
      <ConfirmDeleteModal
        task={deletingTask}
        onCancel={() => setDeletingTask(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
