import { useState } from 'react';
import { Calendar, Check, Plus } from 'lucide-react';
import { sampleTasks } from '../data/mockData';

const PRIORITY_STYLES = {
  High: 'border-[#F85149]/30 bg-[#F85149]/10 text-[#FF7B72]',
  Medium: 'border-[#D29922]/30 bg-[#D29922]/10 text-[#E3B341]',
  Low: 'border-[#30363D] bg-[#0D1117] text-[#8B949E]',
};

const FILTERS = ['All', 'Pending', 'Completed'];

export default function Tasks({ searchQuery = '' }) {
  const [tasks, setTasks] = useState(sampleTasks);
  const [filter, setFilter] = useState('All');

  const toggleTask = (id) => {
    setTasks((prev) =>
      prev.map((task) =>
        task.id === id ? { ...task, completed: !task.completed } : task
      )
    );
  };

  const visibleTasks = tasks.filter((task) => {
    const matchesSearch = task.title
      .toLowerCase()
      .includes(searchQuery.trim().toLowerCase());
    if (!matchesSearch) return false;
    if (filter === 'Pending') return !task.completed;
    if (filter === 'Completed') return task.completed;
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-[#F0F6FC]">
            My Tasks
          </h2>
          <p className="mt-1 text-sm text-[#8B949E]">
            Preview of your daily and upcoming task queue.
          </p>
        </div>

        <button
          type="button"
          disabled
          title="Task creation will be enabled in Phase 2"
          className="inline-flex items-center gap-2 self-start rounded-lg bg-[#26A641]/60 px-3.5 py-2 text-xs font-medium text-[#0D1117] opacity-75 cursor-not-allowed"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>New Task (Phase 2)</span>
        </button>
      </div>

      {/* Filter bar */}
      <div className="flex items-center gap-2">
        {FILTERS.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setFilter(item)}
            className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              filter === item
                ? 'border-[#39D353]/50 bg-[#26A641]/15 text-[#39D353]'
                : 'border-[#30363D] bg-[#161B22] text-[#8B949E] hover:text-[#F0F6FC]'
            }`}
          >
            {item}
          </button>
        ))}
      </div>

      {/* Task list */}
      <div className="rounded-xl border border-[#30363D] bg-[#161B22] divide-y divide-[#30363D]/70">
        {visibleTasks.length === 0 ? (
          <div className="px-5 py-10 text-center text-sm text-[#8B949E]">
            No tasks found for the current filter.
          </div>
        ) : (
          visibleTasks.map((task) => (
            <div
              key={task.id}
              className="flex flex-col gap-2 px-5 py-4 transition-colors hover:bg-[#0D1117]/40 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
            >
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => toggleTask(task.id)}
                  aria-label={`Mark "${task.title}" as ${
                    task.completed ? 'incomplete' : 'complete'
                  }`}
                  className={`flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-[4px] border transition-colors cursor-pointer ${
                    task.completed
                      ? 'border-[#39D353] bg-[#26A641] text-[#0D1117]'
                      : 'border-[#30363D] bg-[#0D1117] hover:border-[#8B949E]'
                  }`}
                >
                  {task.completed && <Check className="h-3 w-3 stroke-[3]" />}
                </button>

                <div className="min-w-0">
                  <p
                    className={`truncate text-sm font-medium ${
                      task.completed
                        ? 'text-[#8B949E] line-through'
                        : 'text-[#F0F6FC]'
                    }`}
                  >
                    {task.title}
                  </p>
                  <p className="text-xs text-[#8B949E]">{task.category}</p>
                </div>
              </div>

              <div className="flex items-center gap-3 pl-7.5 sm:pl-0 shrink-0">
                <span
                  className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                    PRIORITY_STYLES[task.priority] || PRIORITY_STYLES.Low
                  }`}
                >
                  {task.priority}
                </span>

                <span className="inline-flex items-center gap-1.5 text-xs text-[#8B949E] whitespace-nowrap">
                  <Calendar className="h-3.5 w-3.5" />
                  {task.dueDate}
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
