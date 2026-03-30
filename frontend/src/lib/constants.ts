import type { TaskPriority, TaskStatus } from '@/types';

export const statusOrder: TaskStatus[] = ['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE'];

export const statusMeta: Record<TaskStatus, { label: string; tint: string }> = {
  TODO: { label: 'To do', tint: 'bg-slate-100 text-slate-700' },
  IN_PROGRESS: { label: 'In progress', tint: 'bg-canvas-100 text-canvas-700' },
  IN_REVIEW: { label: 'In review', tint: 'bg-amber-100 text-amber-700' },
  DONE: { label: 'Done', tint: 'bg-emerald-100 text-emerald-700' },
};

export const priorityMeta: Record<TaskPriority, { label: string; tint: string }> = {
  LOW: { label: 'Low', tint: 'bg-slate-100 text-slate-700' },
  MEDIUM: { label: 'Medium', tint: 'bg-sky-100 text-sky-700' },
  HIGH: { label: 'High', tint: 'bg-orange-100 text-orange-700' },
  URGENT: { label: 'Urgent', tint: 'bg-rose-100 text-rose-700' },
};

export const categoryColors = ['#1D4ED8', '#188877', '#E4873F', '#DB2777', '#7C3AED', '#0F766E'];
