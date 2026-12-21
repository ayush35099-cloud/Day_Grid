import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  createTaskRecord,
  deleteTaskRecord,
  loadTasks,
  saveTasks,
  toggleTaskCompletionRecord,
  updateTaskRecord,
} from '../services/taskService';
import { getTodayDateString, isTodayTask } from '../utils/taskUtils';

const TaskContext = createContext(null);

export function TaskProvider({ children }) {
  const [tasks, setTasks] = useState(() => loadTasks());

  useEffect(() => {
    saveTasks(tasks);
  }, [tasks]);

  const addTask = (input) => {
    setTasks((prev) => createTaskRecord(prev, input));
  };

  const editTask = (id, updates) => {
    setTasks((prev) => updateTaskRecord(prev, id, updates));
  };

  const removeTask = (id) => {
    setTasks((prev) => deleteTaskRecord(prev, id));
  };

  const toggleTask = (id) => {
    setTasks((prev) => toggleTaskCompletionRecord(prev, id));
  };

  const stats = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter((t) => t.completed).length;
    const pending = total - completed;
    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;
    const todayStr = getTodayDateString();
    const dueTodayPending = tasks.filter(
      (t) => !t.completed && isTodayTask(t, todayStr)
    ).length;

    return {
      total,
      completed,
      pending,
      completionRate,
      dueTodayPending,
    };
  }, [tasks]);

  const value = useMemo(
    () => ({
      tasks,
      stats,
      addTask,
      editTask,
      removeTask,
      toggleTask,
    }),
    [tasks, stats]
  );

  return <TaskContext.Provider value={value}>{children}</TaskContext.Provider>;
}

export function useTasks() {
  const ctx = useContext(TaskContext);
  if (!ctx) {
    throw new Error('useTasks must be used within a TaskProvider');
  }
  return ctx;
}
