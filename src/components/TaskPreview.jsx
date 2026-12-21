import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, Check } from 'lucide-react';
import { sampleTasks } from '../data/mockData';

const PRIORITY_STYLES = {
  High: 'border-[#F85149]/30 bg-[#F85149]/10 text-[#FF7B72]',
  Medium: 'border-[#D29922]/30 bg-[#D29922]/10 text-[#E3B341]',
  Low: 'border-[#30363D] bg-[#0D1117] text-[#8B949E]',
};

export default function TaskPreview({ searchQuery = '' }) {
  const [tasks, setTasks] = useState(sampleTasks.slice(0, 5));

  const toggleTask = (id) => {
    setTasks((prev) =>
      prev.map((task) =>
        task.id === id ? { ...task, completed: !task.completed } : task
      )
    );
  };

  const filteredTasks = tasks.filter((t) =>
    t.title.toLowerCase().includes(searchQuery.trim().toLowerCase())
  );

  return (
    <section
      aria-label="Today's tasks preview"
      className="rounded-xl border border-[#30363D] bg-[#161B22]"
    >
      <div className="flex items-center justify-between border-b border-[#30363D] px-5 py-4">
        <div className="flex items-center gap-2.5">
          <h2 className="text-sm font-semibold text-[#F0F6FC]">
            Today&apos;s Tasks
          </h2>
          <span className="rounded-full border border-[#30363D] bg-[#0D1117] px-2 py-0.5 font-mono text-[11px] text-[#8B949E]">
            {tasks.filter((t) => t.completed).length}/{tasks.length}
          </span>
        </div>

        <Link
          to="/tasks"
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#30363D] bg-[#0D1117] px-3 py-1.5 text-xs font-medium text-[#F0F6FC] transition-colors hover:border-[#484F58] hover:bg-[#111820]"
        >
          <span>View All</span>
          <ArrowRight className="h-3.5 w-3.5 text-[#8B949E]" />
        </Link>
      </div>

      <div className="divide-y divide-[#30363D]/70">
        {filteredTasks.length === 0 ? (
          <div className="px-5 py-8 text-center text-xs text-[#8B949E]">
            No tasks match &ldquo;{searchQuery}&rdquo;.
          </div>
        ) : (
          filteredTasks.map((task) => (
            <div
              key={task.id}
              className="flex flex-col gap-2 px-5 py-3.5 transition-colors hover:bg-[#0D1117]/40 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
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

                <span
                  className={`truncate text-sm ${
                    task.completed
                      ? 'text-[#8B949E] line-through'
                      : 'text-[#F0F6FC]'
                  }`}
                >
                  {task.title}
                </span>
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
    </section>
  );
}
