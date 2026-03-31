'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useCallback, useDeferredValue, useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { BellRing, Bot, FolderKanban, History, Plus, Radio, Search, SlidersHorizontal } from 'lucide-react';
import { toast } from 'sonner';
import { z } from 'zod';
import { DashboardShell } from '@/components/dashboard/dashboard-shell';
import { KanbanBoard } from '@/components/dashboard/kanban-board';
import { Dialog } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { PasskeyPanel } from '@/components/dashboard/passkey-panel';
import { useActivityFeed } from '@/hooks/useActivityFeed';
import { useAiTaskSuggestions } from '@/hooks/useAiTaskSuggestions';
import { useCategories } from '@/hooks/useCategories';
import { useRealtimeFeed } from '@/hooks/useRealtimeFeed';
import { useTasks } from '@/hooks/useTasks';
import { categoryColors, priorityMeta, statusMeta } from '@/lib/constants';
import { extractApiError } from '@/lib/api';
import type { Category, CategoryPayload, Task, TaskPayload, TaskPriority, TaskStatus } from '@/types';

const taskSchema = z.object({
  title: z.string().min(1, 'Title is required.').max(160, 'Keep titles under 160 characters.'),
  description: z.string().max(4000, 'Description is too long.').optional(),
  status: z.enum(['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE']),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']),
  categoryId: z.string().optional(),
  dueDate: z.string().optional(),
  reminderAt: z.string().optional(),
});

const categorySchema = z.object({
  name: z.string().min(2, 'Category name is required.').max(80, 'Keep names under 80 characters.'),
  color: z.string().regex(/^#[0-9A-F]{6}$/i, 'Use a valid hex color.'),
  description: z.string().max(300, 'Description is too long.').optional(),
});

type TaskFormValues = z.infer<typeof taskSchema>;
type CategoryFormValues = z.infer<typeof categorySchema>;

const toDateTimeLocal = (value?: string | null) => (value ? new Date(value).toISOString().slice(0, 16) : '');
const toApiDate = (value?: string) => (value ? new Date(value).toISOString() : null);

const emptyTaskValues: TaskFormValues = {
  title: '',
  description: '',
  status: 'TODO',
  priority: 'MEDIUM',
  categoryId: '',
  dueDate: '',
  reminderAt: '',
};

const emptyCategoryValues: CategoryFormValues = {
  name: '',
  color: categoryColors[0],
  description: '',
};

export function DashboardClient() {
  const [search, setSearch] = useState('');
  const deferredSearch = useDeferredValue(search);
  const [statusFilter, setStatusFilter] = useState<TaskStatus | ''>('');
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | ''>('');
  const [categoryId, setCategoryId] = useState('');
  const [page, setPage] = useState(1);
  const [taskDialogOpen, setTaskDialogOpen] = useState(false);
  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [aiPrompt, setAiPrompt] = useState('');
  const refreshTimeoutRef = useRef<number | null>(null);

  const {
    tasks,
    setTasks,
    pagination,
    loading,
    error,
    refetch,
    createTask,
    updateTask,
    deleteTask,
    reorderTasks,
  } = useTasks({
    search: deferredSearch,
    status: statusFilter,
    priority: priorityFilter,
    categoryId,
    page,
    limit: 40,
  });

  const {
    categories,
    loading: categoriesLoading,
    createCategory,
    updateCategory,
    deleteCategory,
    refetch: refetchCategories,
  } = useCategories();
  const { activities, loading: activityLoading, refetch: refetchActivity } = useActivityFeed(10);
  const {
    suggestions,
    setSuggestions,
    loading: aiLoading,
    generateSuggestions,
  } = useAiTaskSuggestions();

  const taskForm = useForm<TaskFormValues>({
    resolver: zodResolver(taskSchema),
    defaultValues: emptyTaskValues,
  });

  const categoryForm = useForm<CategoryFormValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: emptyCategoryValues,
  });

  useEffect(() => {
    if (!taskDialogOpen) {
      taskForm.reset(emptyTaskValues);
      setEditingTask(null);
      return;
    }

    if (editingTask) {
      taskForm.reset({
        title: editingTask.title,
        description: editingTask.description || '',
        status: editingTask.status,
        priority: editingTask.priority,
        categoryId: editingTask.categoryId || '',
        dueDate: toDateTimeLocal(editingTask.dueDate),
        reminderAt: toDateTimeLocal(editingTask.reminderAt),
      });
      return;
    }

    taskForm.reset(emptyTaskValues);
  }, [editingTask, taskDialogOpen, taskForm]);

  useEffect(() => {
    if (!categoryDialogOpen) {
      categoryForm.reset(emptyCategoryValues);
      setEditingCategory(null);
      return;
    }

    if (editingCategory) {
      categoryForm.reset({
        name: editingCategory.name,
        color: editingCategory.color,
        description: editingCategory.description || '',
      });
      return;
    }

    categoryForm.reset(emptyCategoryValues);
  }, [categoryDialogOpen, categoryForm, editingCategory]);

  const scheduleLiveRefresh = useCallback(() => {
    if (refreshTimeoutRef.current) {
      window.clearTimeout(refreshTimeoutRef.current);
    }

    refreshTimeoutRef.current = window.setTimeout(() => {
      void Promise.all([refetch(), refetchCategories(), refetchActivity()]);
    }, 250);
  }, [refetch, refetchActivity, refetchCategories]);

  useEffect(() => () => {
    if (refreshTimeoutRef.current) {
      window.clearTimeout(refreshTimeoutRef.current);
    }
  }, []);

  const { connected } = useRealtimeFeed({
    enabled: true,
    onEvent: (event) => {
      if (event.type === 'realtime.connected') {
        return;
      }

      scheduleLiveRefresh();
    },
  });

  const stats = {
    total: pagination?.total || 0,
    overdue: tasks.filter((task) => task.dueDate && task.status !== 'DONE' && new Date(task.dueDate) < new Date()).length,
    dueSoon: tasks.filter((task) => {
      if (!task.dueDate || task.status === 'DONE') {
        return false;
      }

      const dueDate = new Date(task.dueDate).getTime();
      const now = Date.now();
      const threeDays = 3 * 24 * 60 * 60 * 1000;
      return dueDate >= now && dueDate <= now + threeDays;
    }).length,
    completed: tasks.filter((task) => task.status === 'DONE').length,
  };

  const upcomingReminders = [...tasks]
    .filter((task) => task.reminderAt && new Date(task.reminderAt) >= new Date() && task.status !== 'DONE')
    .sort((left, right) => new Date(left.reminderAt as string).getTime() - new Date(right.reminderAt as string).getTime())
    .slice(0, 4);

  const handleTaskSubmit = taskForm.handleSubmit(async (values) => {
    const payload: TaskPayload = {
      title: values.title,
      description: values.description || null,
      status: values.status,
      priority: values.priority,
      categoryId: values.categoryId || null,
      dueDate: toApiDate(values.dueDate),
      reminderAt: toApiDate(values.reminderAt),
    };

    try {
      if (editingTask) {
        await updateTask(editingTask.id, payload);
        toast.success('Task updated.');
      } else {
        await createTask(payload);
        toast.success('Task created.');
      }

      setTaskDialogOpen(false);
      taskForm.reset(emptyTaskValues);
      await refetch();
    } catch (submitError) {
      toast.error(extractApiError(submitError));
    }
  });

  const handleCategorySubmit = categoryForm.handleSubmit(async (values) => {
    const payload: CategoryPayload = {
      name: values.name,
      color: values.color,
      description: values.description || null,
    };

    try {
      if (editingCategory) {
        await updateCategory(editingCategory.id, payload);
        toast.success('Category updated.');
      } else {
        await createCategory(payload);
        toast.success('Category created.');
      }

      setCategoryDialogOpen(false);
      categoryForm.reset(emptyCategoryValues);
    } catch (submitError) {
      toast.error(extractApiError(submitError));
    }
  });

  const handleDeleteTask = async (task: Task) => {
    if (!window.confirm(`Delete "${task.title}"?`)) {
      return;
    }

    try {
      await deleteTask(task.id);
      toast.success('Task deleted.');
    } catch (deleteError) {
      toast.error(extractApiError(deleteError));
    }
  };

  const handleDeleteCategory = async (category: Category) => {
    if (!window.confirm(`Delete category "${category.name}"? Tasks will be uncategorized.`)) {
      return;
    }

    try {
      await deleteCategory(category.id);
      toast.success('Category deleted.');
      if (categoryId === category.id) {
        setCategoryId('');
      }
      await refetch();
    } catch (deleteError) {
      toast.error(extractApiError(deleteError));
    }
  };

  const handleGenerateSuggestions = async () => {
    if (!aiPrompt.trim()) {
      toast.error('Tell the AI what you want to plan first.');
      return;
    }

    try {
      await generateSuggestions(aiPrompt.trim(), 5);
      toast.success('AI suggestions generated.');
    } catch (generateError) {
      toast.error(extractApiError(generateError));
    }
  };

  const handleAddSuggestedTask = async (index: number) => {
    const suggestion = suggestions[index];

    if (!suggestion) {
      return;
    }

    const matchedCategory = categories.find(
      (category) => category.name.trim().toLowerCase() === suggestion.categoryName.trim().toLowerCase()
    );

    try {
      await createTask({
        title: suggestion.title,
        description: `${suggestion.description}\n\nAI rationale: ${suggestion.rationale}`,
        status: suggestion.status,
        priority: suggestion.priority,
        categoryId: matchedCategory?.id || null,
        dueDate: null,
        reminderAt: null,
      });
      setSuggestions((current) => current.filter((_, currentIndex) => currentIndex !== index));
      toast.success(`Added "${suggestion.title}" to the board.`);
    } catch (createError) {
      toast.error(extractApiError(createError));
    }
  };

  return (
    <DashboardShell
      title="Mission control"
      subtitle="Track work, move priorities across the board, and keep reminders visible before due dates sneak up on you."
      actions={
        <>
          <Button variant="secondary" onClick={() => setCategoryDialogOpen(true)}>
            <FolderKanban className="mr-2 h-4 w-4" />
            Categories
          </Button>
          <Button onClick={() => setTaskDialogOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            New task
          </Button>
        </>
      }
    >
      <section className="grid gap-4 xl:grid-cols-5">
        {[
          { label: 'Total tasks', value: stats.total, tone: 'bg-canvas-100 text-canvas-800' },
          { label: 'Overdue', value: stats.overdue, tone: 'bg-rose-100 text-rose-700' },
          { label: 'Due in 3 days', value: stats.dueSoon, tone: 'bg-amber-100 text-amber-700' },
          { label: 'Done on page', value: stats.completed, tone: 'bg-emerald-100 text-emerald-700' },
          { label: 'Live sync', value: connected ? 'Online' : 'Reconnecting', tone: connected ? 'bg-teal-100 text-teal-700' : 'bg-slate-100 text-slate-600' },
        ].map((stat) => (
          <article key={stat.label} className="panel p-5">
            <Badge className={stat.tone}>{stat.label}</Badge>
            <p className="mt-5 font-display text-4xl font-semibold text-slate-950">{stat.value}</p>
          </article>
        ))}
      </section>

      <section className="grid gap-6 xl:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <div className="panel p-5">
            <div className="grid gap-4 lg:grid-cols-[1.2fr_repeat(3,0.7fr)]">
              <label className="relative block">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  className="field pl-11"
                  placeholder="Search titles and descriptions"
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(1);
                  }}
                />
              </label>

              <select
                className="field"
                value={statusFilter}
                onChange={(event) => {
                  setStatusFilter(event.target.value as TaskStatus | '');
                  setPage(1);
                }}
              >
                <option value="">All statuses</option>
                {Object.entries(statusMeta).map(([value, meta]) => (
                  <option key={value} value={value}>
                    {meta.label}
                  </option>
                ))}
              </select>

              <select
                className="field"
                value={priorityFilter}
                onChange={(event) => {
                  setPriorityFilter(event.target.value as TaskPriority | '');
                  setPage(1);
                }}
              >
                <option value="">All priorities</option>
                {Object.entries(priorityMeta).map(([value, meta]) => (
                  <option key={value} value={value}>
                    {meta.label}
                  </option>
                ))}
              </select>

              <select
                className="field"
                value={categoryId}
                onChange={(event) => {
                  setCategoryId(event.target.value);
                  setPage(1);
                }}
              >
                <option value="">All categories</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {loading ? (
            <div className="panel flex min-h-[420px] items-center justify-center">
              <Spinner className="h-8 w-8 text-canvas-600" />
            </div>
          ) : error ? (
            <div className="panel p-6 text-sm text-rose-600">{error}</div>
          ) : (
            <KanbanBoard
              tasks={tasks}
              onTasksChange={setTasks}
              onEditTask={(task) => {
                setEditingTask(task);
                setTaskDialogOpen(true);
              }}
              onDeleteTask={handleDeleteTask}
              onReorder={reorderTasks}
            />
          )}

          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">
              Page {pagination?.page || 1} of {pagination?.totalPages || 1}
            </p>
            <div className="flex gap-3">
              <Button variant="secondary" disabled={!pagination || pagination.page <= 1} onClick={() => setPage((value) => Math.max(value - 1, 1))}>
                Previous
              </Button>
              <Button
                variant="secondary"
                disabled={!pagination || pagination.page >= pagination.totalPages}
                onClick={() => setPage((value) => value + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        </div>

        <aside className="space-y-6">
          <PasskeyPanel />

          <section className="panel p-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Radio className="h-4 w-4 text-teal-700" />
                <h2 className="font-display text-2xl font-semibold text-slate-950">Live workspace</h2>
              </div>
              <Badge className={connected ? 'bg-teal-100 text-teal-700' : 'bg-slate-100 text-slate-600'}>
                {connected ? 'Connected' : 'Reconnecting'}
              </Badge>
            </div>
            <p className="mt-3 text-sm leading-6 text-slate-500">
              Board changes, reminders, and audit entries stream back into this dashboard in real time.
            </p>
          </section>

          <section className="panel p-5">
            <div className="flex items-center gap-2">
              <BellRing className="h-4 w-4 text-canvas-700" />
              <h2 className="font-display text-2xl font-semibold text-slate-950">Upcoming reminders</h2>
            </div>
            <div className="mt-5 space-y-3">
              {upcomingReminders.length ? (
                upcomingReminders.map((task) => (
                  <article key={task.id} className="rounded-3xl border border-slate-200/70 bg-slate-50/70 p-4">
                    <p className="font-medium text-slate-900">{task.title}</p>
                    <p className="mt-2 text-sm text-slate-500">
                      {task.reminderAt ? new Date(task.reminderAt).toLocaleString() : 'No reminder'}
                    </p>
                  </article>
                ))
              ) : (
                <p className="rounded-3xl border border-dashed border-slate-200 px-4 py-8 text-center text-sm text-slate-400">
                  No upcoming reminders on this page.
                </p>
              )}
            </div>
            <p className="mt-4 text-xs leading-6 text-slate-400">
              Reminder emails go out automatically when the scheduled time arrives.
            </p>
          </section>

          <section className="panel p-5">
            <div className="flex items-center gap-2">
              <Bot className="h-4 w-4 text-canvas-700" />
              <h2 className="font-display text-2xl font-semibold text-slate-950">AI task coach</h2>
            </div>
            <p className="mt-3 text-sm leading-6 text-slate-500">
              Describe the outcome you want and get a fresh set of actionable task suggestions.
            </p>
            <textarea
              className="field mt-4 min-h-[120px]"
              placeholder="Example: Plan a product launch for our new mobile app over the next 3 weeks."
              value={aiPrompt}
              onChange={(event) => setAiPrompt(event.target.value)}
            />
            <Button className="mt-4 w-full" type="button" onClick={() => void handleGenerateSuggestions()} disabled={aiLoading}>
              {aiLoading ? 'Generating suggestions...' : 'Generate AI suggestions'}
            </Button>
            <div className="mt-4 space-y-3">
              {suggestions.length ? (
                suggestions.map((suggestion, index) => (
                  <article key={`${suggestion.title}-${index}`} className="rounded-3xl border border-slate-200/70 bg-slate-50/70 p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge className={priorityMeta[suggestion.priority].tint}>{priorityMeta[suggestion.priority].label}</Badge>
                      <Badge className={statusMeta[suggestion.status].tint}>{statusMeta[suggestion.status].label}</Badge>
                    </div>
                    <p className="mt-3 font-medium text-slate-900">{suggestion.title}</p>
                    <p className="mt-2 text-sm leading-6 text-slate-500">{suggestion.description}</p>
                    <p className="mt-3 text-xs uppercase tracking-[0.18em] text-slate-400">
                      {suggestion.categoryName || 'No category preference'}
                    </p>
                    <p className="mt-2 text-sm leading-6 text-canvas-800">{suggestion.rationale}</p>
                    <Button className="mt-4 w-full" type="button" variant="secondary" onClick={() => void handleAddSuggestedTask(index)}>
                      Add to board
                    </Button>
                  </article>
                ))
              ) : (
                <p className="rounded-3xl border border-dashed border-slate-200 px-4 py-8 text-center text-sm text-slate-400">
                  No AI suggestions yet. Prompt the assistant to sketch out your next tasks.
                </p>
              )}
            </div>
          </section>

          <section className="panel p-5">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-teal-700" />
              <h2 className="font-display text-2xl font-semibold text-slate-950">Category palette</h2>
            </div>
            <div className="mt-5 space-y-3">
              {categoriesLoading ? (
                <Spinner className="h-5 w-5 text-canvas-600" />
              ) : (
                categories.map((category) => (
                  <div key={category.id} className="rounded-3xl border border-slate-200/70 bg-white/85 p-4">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span className="h-3 w-3 rounded-full" style={{ backgroundColor: category.color }} />
                        <div>
                          <p className="font-medium text-slate-900">{category.name}</p>
                          <p className="text-xs text-slate-500">{category._count?.tasks || 0} tasks</p>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          className="px-3 py-2 text-xs"
                          variant="ghost"
                          onClick={() => {
                            setEditingCategory(category);
                            setCategoryDialogOpen(true);
                          }}
                        >
                          Edit
                        </Button>
                        <Button className="px-3 py-2 text-xs" variant="ghost" onClick={() => void handleDeleteCategory(category)}>
                          Delete
                        </Button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>

          <section className="panel p-5">
            <div className="flex items-center gap-2">
              <History className="h-4 w-4 text-canvas-700" />
              <h2 className="font-display text-2xl font-semibold text-slate-950">Recent activity</h2>
            </div>
            <div className="mt-5 space-y-3">
              {activityLoading ? (
                <Spinner className="h-5 w-5 text-canvas-600" />
              ) : activities.length ? (
                activities.map((activity) => (
                  <article key={activity.id} className="rounded-3xl border border-slate-200/70 bg-slate-50/70 p-4">
                    <p className="text-sm font-medium text-slate-900">{activity.summary}</p>
                    <p className="mt-2 text-xs uppercase tracking-[0.18em] text-slate-400">
                      {(activity.actor?.firstName || 'System')} {activity.actor?.lastName || ''} · {new Date(activity.createdAt).toLocaleString()}
                    </p>
                  </article>
                ))
              ) : (
                <p className="rounded-3xl border border-dashed border-slate-200 px-4 py-8 text-center text-sm text-slate-400">
                  No activity logged yet.
                </p>
              )}
            </div>
          </section>
        </aside>
      </section>

      <Dialog
        open={taskDialogOpen}
        onClose={() => setTaskDialogOpen(false)}
        title={editingTask ? 'Edit task' : 'Create task'}
        description="Capture the essential work details, then place it directly on the board."
      >
        <form className="space-y-5" onSubmit={handleTaskSubmit}>
          <label className="block text-sm font-medium text-slate-700">
            Title
            <input className="field mt-2" {...taskForm.register('title')} />
            <span className="mt-2 block text-xs text-rose-600">{taskForm.formState.errors.title?.message}</span>
          </label>

          <label className="block text-sm font-medium text-slate-700">
            Description
            <textarea className="field mt-2 min-h-[120px]" {...taskForm.register('description')} />
            <span className="mt-2 block text-xs text-rose-600">{taskForm.formState.errors.description?.message}</span>
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium text-slate-700">
              Status
              <select className="field mt-2" {...taskForm.register('status')}>
                {Object.entries(statusMeta).map(([value, meta]) => (
                  <option key={value} value={value}>
                    {meta.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Priority
              <select className="field mt-2" {...taskForm.register('priority')}>
                {Object.entries(priorityMeta).map(([value, meta]) => (
                  <option key={value} value={value}>
                    {meta.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium text-slate-700">
              Category
              <select className="field mt-2" {...taskForm.register('categoryId')}>
                <option value="">No category</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Due date
              <input className="field mt-2" type="datetime-local" {...taskForm.register('dueDate')} />
            </label>
          </div>

          <label className="block text-sm font-medium text-slate-700">
            Reminder
            <input className="field mt-2" type="datetime-local" {...taskForm.register('reminderAt')} />
          </label>

          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setTaskDialogOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={taskForm.formState.isSubmitting}>
              {taskForm.formState.isSubmitting ? 'Saving...' : editingTask ? 'Update task' : 'Create task'}
            </Button>
          </div>
        </form>
      </Dialog>

      <Dialog
        open={categoryDialogOpen}
        onClose={() => setCategoryDialogOpen(false)}
        title={editingCategory ? 'Edit category' : 'Manage categories'}
        description="Group related tasks with clear labels and color coding."
      >
        <form className="space-y-5" onSubmit={handleCategorySubmit}>
          <label className="block text-sm font-medium text-slate-700">
            Name
            <input className="field mt-2" {...categoryForm.register('name')} />
            <span className="mt-2 block text-xs text-rose-600">{categoryForm.formState.errors.name?.message}</span>
          </label>

          <div className="grid gap-4 sm:grid-cols-[140px_1fr]">
            <label className="block text-sm font-medium text-slate-700">
              Color
              <input className="field mt-2 h-[52px]" type="color" {...categoryForm.register('color')} />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Description
              <textarea className="field mt-2 min-h-[110px]" {...categoryForm.register('description')} />
              <span className="mt-2 block text-xs text-rose-600">{categoryForm.formState.errors.description?.message}</span>
            </label>
          </div>

          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setCategoryDialogOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={categoryForm.formState.isSubmitting}>
              {categoryForm.formState.isSubmitting ? 'Saving...' : editingCategory ? 'Update category' : 'Create category'}
            </Button>
          </div>
        </form>
      </Dialog>
    </DashboardShell>
  );
}
