const STORAGE_TASKS_KEY = 'daygrid_tasks_v1';

const summaryEl = document.getElementById('pending-summary');
const listEl = document.getElementById('task-list');
const emptyEl = document.getElementById('empty-state');

async function loadExtensionTasks() {
  if (typeof chrome !== 'undefined' && chrome.storage?.local) {
    const result = await chrome.storage.local.get(STORAGE_TASKS_KEY);
    return Array.isArray(result[STORAGE_TASKS_KEY]) ? result[STORAGE_TASKS_KEY] : [];
  }
  return [];
}

async function saveExtensionTasks(tasks) {
  if (typeof chrome !== 'undefined' && chrome.storage?.local) {
    await chrome.storage.local.set({ [STORAGE_TASKS_KEY]: tasks });
  }
}

async function render() {
  const tasks = await loadExtensionTasks();
  const pending = tasks.filter((t) => !t.completed);

  summaryEl.textContent = `${pending.length} pending ${
    pending.length === 1 ? 'task' : 'tasks'
  }`;

  listEl.innerHTML = '';

  if (pending.length === 0) {
    emptyEl.hidden = false;
    return;
  }

  emptyEl.hidden = true;
  pending.slice(0, 6).forEach((task) => {
    const li = document.createElement('li');
    li.className = 'task-item';

    const left = document.createElement('div');
    left.className = 'task-left';

    const checkbox = document.createElement('button');
    checkbox.type = 'button';
    checkbox.className = 'task-check';
    checkbox.setAttribute('aria-label', `Complete ${task.title}`);
    checkbox.addEventListener('click', async () => {
      const updated = tasks.map((t) =>
        t.id === task.id
          ? {
              ...t,
              completed: true,
              completedAt: new Date().toISOString(),
              notificationStatus:
                t.notificationStatus === 'scheduled' ? 'cancelled' : t.notificationStatus,
            }
          : t
      );
      await saveExtensionTasks(updated);
      await render();
    });

    const title = document.createElement('span');
    title.className = 'task-title';
    title.textContent = task.title;

    left.appendChild(checkbox);
    left.appendChild(title);

    const priority = document.createElement('span');
    priority.className = 'task-priority';
    priority.textContent = task.priority || 'Medium';

    li.appendChild(left);
    li.appendChild(priority);
    listEl.appendChild(li);
  });
}

render();
