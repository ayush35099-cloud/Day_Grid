import { getScopedStorageKey } from '../utils/storageScope.js';

export const TEMPLATES_STORAGE_KEY = 'daygrid_templates_v1';

function generateTemplateId(existing = []) {
  const ids = new Set(existing.map((t) => t.id));
  let candidate = '';
  do {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      candidate = `tpl_${crypto.randomUUID()}`;
    } else {
      candidate = `tpl_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    }
  } while (ids.has(candidate));
  return candidate;
}

function getStarterTemplates() {
  return [
    {
      id: 'tpl_starter_1',
      name: 'Feature Release Checklist',
      title: 'Ship feature release',
      description: 'End-to-end verification before merging and deploying.',
      category: 'Coding',
      priority: 'High',
      subtasks: [
        { id: 'st_1', title: 'Run unit & integration tests' },
        { id: 'st_2', title: 'Verify production build' },
        { id: 'st_3', title: 'Update documentation & changelog' },
      ],
    },
    {
      id: 'tpl_starter_2',
      name: 'Weekly Study Review',
      title: 'Weekly study & notes synthesis',
      description: 'Consolidate key concepts and practice problems from this week.',
      category: 'Study',
      priority: 'Medium',
      subtasks: [
        { id: 'st_4', title: 'Review lecture & reading notes' },
        { id: 'st_5', title: 'Solve 3 practice problems' },
      ],
    },
    {
      id: 'tpl_starter_3',
      name: 'Deep Work Coding Block',
      title: 'Focused implementation sprint',
      description: '90-minute uninterrupted coding block on top priority issue.',
      category: 'Projects',
      priority: 'Urgent',
      subtasks: [
        { id: 'st_6', title: 'Define acceptance criteria' },
        { id: 'st_7', title: 'Implement & test core module' },
      ],
    },
  ];
}

export function loadTemplates(profileId = null) {
  try {
    const raw = localStorage.getItem(getScopedStorageKey(TEMPLATES_STORAGE_KEY, profileId));
    if (raw === null) {
      const starters = getStarterTemplates();
      saveTemplates(starters, profileId);
      return starters;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveTemplates(templates, profileId = null) {
  try {
    localStorage.setItem(
      getScopedStorageKey(TEMPLATES_STORAGE_KEY, profileId),
      JSON.stringify(templates)
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function createTemplateRecord(existing = [], input) {
  const newTemplate = {
    id: generateTemplateId(existing),
    name: (input.name || input.title || 'Untitled Template').trim(),
    title: (input.title || '').trim(),
    description: (input.description || '').trim(),
    category: input.category || 'Work',
    priority: input.priority || 'Medium',
    subtasks: Array.isArray(input.subtasks)
      ? input.subtasks
          .filter((s) => s && s.title?.trim())
          .map((s, idx) => ({
            id: s.id || `tpl_st_${Date.now()}_${idx}`,
            title: s.title.trim(),
          }))
      : [],
  };
  return [newTemplate, ...existing];
}

export function updateTemplateRecord(existing = [], id, updates) {
  return existing.map((tpl) => {
    if (tpl.id !== id) return tpl;
    return {
      ...tpl,
      name: updates.name !== undefined ? updates.name.trim() : tpl.name,
      title: updates.title !== undefined ? updates.title.trim() : tpl.title,
      description:
        updates.description !== undefined
          ? updates.description.trim()
          : tpl.description,
      category: updates.category ?? tpl.category,
      priority: updates.priority ?? tpl.priority,
      subtasks: Array.isArray(updates.subtasks) ? updates.subtasks : tpl.subtasks,
    };
  });
}

export function deleteTemplateRecord(existing = [], id) {
  return existing.filter((tpl) => tpl.id !== id);
}
