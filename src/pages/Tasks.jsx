import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  Plus,
  Search,
  SlidersHorizontal,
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

const VIEWS = [
  { id: 'all', label: 'All Tasks' },
  { id: 'today', label: 'Today' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'completed', label: 'Completed' },
  { id: 'overdue', label: 'Overdue' },
];

export default function Tasks({ searchQuery = '' }) {
  const { tasks, recentMissedCount, addTask, editTask, removeTask, toggleTask } = useTasks();

  const [activeView, setActiveView] = useState('all');
  const [localSearch, setLocalSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [deletingTask, setDeletingTask] = useState(null);

  const todayStr = getTodayDateString();
  const combinedQuery = (localSearch || searchQuery).trim().toLowerCase();

  // View counts (unfiltered by dropdowns so user sees true counts per view)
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
      // View filter
      if (activeView === 'today' && !isTodayTask(task, todayStr)) return false;
      if (activeView === 'upcoming' && !isUpcomingTask(task, todayStr)) return false;
      if (activeView === 'completed' && !task.completed) return false;
      if (activeView === 'overdue' && !isOverdueTask(task, todayStr)) return false;

      // Priority filter
      if (priorityFilter !== 'All' && task.priority !== priorityFilter) return false;

      // Category filter
      if (categoryFilter !== 'All' && task.category !== categoryFilter) return false;

      // Status filter
      if (statusFilter === 'Pending' && task.completed) return false;
      if (statusFilter === 'Completed' && !task.completed) return false;

      // Search filter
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
    setIsModalOpen(true);
  };

  const handleOpenEdit = (task) => {
    setEditingTask(task);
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
    setDeletingTask(null);
  };

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-[#F0F6FC]">
            My Tasks
          </h2>
          <p className="mt-1 text-sm text-[#8B949E]">
            Incomplete tasks are automatically ordered by priority (P0–P3) and nearest due date.
            {recentMissedCount > 0 && (
              <span className="ml-2 inline-flex items-center rounded-md border border-[#F85149]/35 bg-[#F85149]/10 px-2 py-0.5 font-mono text-[11px] text-[#FF7B72]">
                {recentMissedCount} missed (7d)
              </span>
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenAdd}
          className="inline-flex items-center gap-2 self-start rounded-lg bg-[#26A641] px-4 py-2 text-xs font-semibold text-[#0D1117] transition-colors hover:bg-[#39D353] cursor-pointer"
        >
          <Plus className="h-4 w-4 stroke-[2.5]" />
          <span>Add Task</span>
        </button>
      </div>

      {/* View tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#30363D] pb-3">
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
                  ? 'border-[#39D353]/50 bg-[#26A641]/15 text-[#39D353]'
                  : 'border-[#30363D] bg-[#161B22] text-[#8B949E] hover:text-[#F0F6FC]'
              }`}
            >
              <span>{view.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.2 font-mono text-[10px] ${
                  isActive
                    ? 'bg-[#26A641]/25 text-[#39D353]'
                    : 'bg-[#0D1117] text-[#8B949E]'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col gap-3 rounded-xl border border-[#30363D] bg-[#161B22] p-3.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8B949E]" />
          <input
            type="search"
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            placeholder="Filter by title, description, category, or #tag..."
            aria-label="Filter tasks"
            className="h-9 w-full rounded-lg border border-[#30363D] bg-[#0D1117] pl-8.5 pr-3 text-xs text-[#F0F6FC] placeholder-[#8B949E] outline-none transition-colors focus:border-[#39D353]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SlidersHorizontal className="hidden h-3.5 w-3.5 text-[#8B949E] sm:block" />

          <select
            aria-label="Filter by priority"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="h-9 rounded-lg border border-[#30363D] bg-[#0D1117] px-2.5 text-xs text-[#F0F6FC] outline-none focus:border-[#39D353]"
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
            className="h-9 rounded-lg border border-[#30363D] bg-[#0D1117] px-2.5 text-xs text-[#F0F6FC] outline-none focus:border-[#39D353]"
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
            className="h-9 rounded-lg border border-[#30363D] bg-[#0D1117] px-2.5 text-xs text-[#F0F6FC] outline-none focus:border-[#39D353]"
          >
            <option value="All">All Status</option>
            <option value="Pending">Pending</option>
            <option value="Completed">Completed</option>
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="h-9 rounded-lg border border-[#30363D] bg-[#0D1117] px-3 text-xs font-medium text-[#8B949E] hover:text-[#F0F6FC] cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Empty state if nothing matches at all */}
      {filteredTasks.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#30363D] bg-[#161B22]/60 px-6 py-14 text-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#30363D] bg-[#0D1117] text-[#8B949E]">
            <ClipboardList className="h-5 w-5" />
          </div>
          <h3 className="mt-4 text-sm font-semibold text-[#F0F6FC]">
            {hasActiveFilters
              ? 'No tasks match your filters'
              : `No ${activeView === 'all' ? '' : `${activeView} `}tasks yet`}
          </h3>
          <p className="mt-1 max-w-sm text-xs text-[#8B949E]">
            {hasActiveFilters
              ? 'Try adjusting your search query, priority, category, or status filter.'
              : 'Create a task with a priority and due date to start tracking your execution.'}
          </p>
          <div className="mt-5 flex items-center gap-2.5">
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-lg border border-[#30363D] bg-[#0D1117] px-3.5 py-2 text-xs font-medium text-[#F0F6FC] hover:border-[#484F58] cursor-pointer"
              >
                Clear Filters
              </button>
            ) : (
              <button
                type="button"
                onClick={handleOpenAdd}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#26A641] px-3.5 py-2 text-xs font-semibold text-[#0D1117] hover:bg-[#39D353] cursor-pointer"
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
            <section className="rounded-xl border border-[#30363D] bg-[#161B22]">
              <div className="flex items-center justify-between border-b border-[#30363D] px-5 py-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#8B949E]">
                  Pending ({incompleteTasks.length})
                </h3>
                <span className="text-[11px] text-[#8B949E]">
                  Sorted by Priority → Due Date
                </span>
              </div>
              <div className="divide-y divide-[#30363D]/70">
                {incompleteTasks.map((task) => (
                  <TaskItem
                    key={task.id}
                    task={task}
                    onToggle={toggleTask}
                    onEdit={handleOpenEdit}
                    onDelete={setDeletingTask}
                  />
                ))}
              </div>
            </section>
          )}

          {/* Completed Tasks Section (shown separately) */}
          {completedTasks.length > 0 && (
            <section className="rounded-xl border border-[#30363D] bg-[#161B22]">
              <div className="flex items-center justify-between border-b border-[#30363D] px-5 py-3">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#39D353]" />
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#8B949E]">
                    Completed ({completedTasks.length})
                  </h3>
                </div>
                <span className="text-[11px] text-[#8B949E]">
                  Click checkbox to reopen
                </span>
              </div>
              <div className="divide-y divide-[#30363D]/70">
                {completedTasks.map((task) => (
                  <TaskItem
                    key={task.id}
                    task={task}
                    onToggle={toggleTask}
                    onEdit={handleOpenEdit}
                    onDelete={setDeletingTask}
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
        }}
        onSubmit={handleModalSubmit}
        initialTask={editingTask}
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
