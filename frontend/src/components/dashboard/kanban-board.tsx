'use client';

import type { Dispatch, SetStateAction } from 'react';
import { useState } from 'react';
import { DndContext, DragOverlay, KeyboardSensor, PointerSensor, closestCorners, useDroppable, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { CalendarDays, Clock3, Pencil, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { extractApiError } from '@/lib/api';
import { priorityMeta, statusMeta, statusOrder } from '@/lib/constants';
import type { ReorderPayload, Task, TaskStatus } from '@/types';

interface KanbanBoardProps {
  tasks: Task[];
  onTasksChange: Dispatch<SetStateAction<Task[]>>;
  onEditTask: (task: Task) => void;
  onDeleteTask: (task: Task) => void;
  onReorder: (updates: ReorderPayload[]) => Promise<void>;
}

type TaskColumns = Record<TaskStatus, Task[]>;

const buildColumns = (tasks: Task[]): TaskColumns => {
  const columns: TaskColumns = {
    TODO: [],
    IN_PROGRESS: [],
    IN_REVIEW: [],
    DONE: [],
  };

  tasks.forEach((task) => {
    columns[task.status].push(task);
  });

  statusOrder.forEach((status) => {
    columns[status].sort((left, right) => left.position - right.position);
  });

  return columns;
};

const flattenColumns = (columns: TaskColumns) =>
  statusOrder.flatMap((status) =>
    columns[status].map((task, index) => ({
      ...task,
      status,
      position: index,
    }))
  );

function SortableTask({
  task,
  onEditTask,
  onDeleteTask,
}: {
  task: Task;
  onEditTask: (task: Task) => void;
  onDeleteTask: (task: Task) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: task.id });

  return (
    <article
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
      }}
      className={`rounded-[24px] border border-white/70 bg-white/95 p-4 shadow-sm transition ${
        isDragging ? 'opacity-70 shadow-xl' : 'hover:-translate-y-0.5'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <button className="flex-1 cursor-grab text-left active:cursor-grabbing" {...attributes} {...listeners}>
          <div className="flex flex-wrap items-center gap-2">
            <Badge className={priorityMeta[task.priority].tint}>{priorityMeta[task.priority].label}</Badge>
            {task.category ? (
              <span
                className="inline-flex items-center rounded-full px-3 py-1 text-xs font-medium text-slate-700"
                style={{ backgroundColor: `${task.category.color}22` }}
              >
                {task.category.name}
              </span>
            ) : null}
          </div>
          <h3 className="mt-3 font-display text-lg font-semibold text-slate-950">{task.title}</h3>
          {task.description ? <p className="mt-2 text-sm leading-6 text-slate-500">{task.description}</p> : null}
        </button>

        <div className="flex gap-2">
          <button
            className="rounded-full p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
            onClick={() => onEditTask(task)}
          >
            <Pencil className="h-4 w-4" />
          </button>
          <button
            className="rounded-full p-2 text-slate-500 transition hover:bg-rose-50 hover:text-rose-700"
            onClick={() => onDeleteTask(task)}
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-3 text-xs text-slate-500">
        {task.dueDate ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5">
            <CalendarDays className="h-3.5 w-3.5" />
            Due {new Date(task.dueDate).toLocaleDateString()}
          </span>
        ) : null}
        {task.reminderAt ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1.5 text-amber-700">
            <Clock3 className="h-3.5 w-3.5" />
            Reminder {new Date(task.reminderAt).toLocaleDateString()}
          </span>
        ) : null}
      </div>
    </article>
  );
}

function Column({
  status,
  tasks,
  onEditTask,
  onDeleteTask,
}: {
  status: TaskStatus;
  tasks: Task[];
  onEditTask: (task: Task) => void;
  onDeleteTask: (task: Task) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: `column-${status}`,
  });

  return (
    <section
      ref={setNodeRef}
      className={`panel flex min-h-[420px] flex-col p-4 transition ${isOver ? 'ring-2 ring-canvas-300' : ''}`}
    >
      <div className="flex items-center justify-between border-b border-slate-200/70 px-2 pb-4">
        <div>
          <p className="font-display text-xl font-semibold text-slate-950">{statusMeta[status].label}</p>
          <p className="mt-1 text-xs uppercase tracking-[0.22em] text-slate-400">{tasks.length} cards</p>
        </div>
        <Badge className={statusMeta[status].tint}>{statusMeta[status].label}</Badge>
      </div>

      <SortableContext items={tasks.map((task) => task.id)} strategy={verticalListSortingStrategy}>
        <div className="mt-4 flex flex-1 flex-col gap-3">
          {tasks.length ? (
            tasks.map((task) => (
              <SortableTask key={task.id} task={task} onEditTask={onEditTask} onDeleteTask={onDeleteTask} />
            ))
          ) : (
            <div className="flex flex-1 items-center justify-center rounded-[24px] border border-dashed border-slate-200 bg-slate-50/80 px-6 py-10 text-center text-sm text-slate-400">
              Drop a task here to update its stage.
            </div>
          )}
        </div>
      </SortableContext>
    </section>
  );
}

export function KanbanBoard({
  tasks,
  onTasksChange,
  onEditTask,
  onDeleteTask,
  onReorder,
}: KanbanBoardProps) {
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 6,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const columns = buildColumns(tasks);
  const [activeTask, setActiveTask] = useState<Task | null>(null);

  const handleDragEnd = async ({ active, over }: { active: { id: string | number }; over: { id: string | number } | null }) => {
    setActiveTask(null);

    if (!over) {
      return;
    }

    const activeId = String(active.id);
    const overId = String(over.id);

    if (activeId === overId) {
      return;
    }

    const sourceTask = tasks.find((task) => task.id === activeId);

    if (!sourceTask) {
      return;
    }

    const targetTask = tasks.find((task) => task.id === overId);
    const sourceStatus = sourceTask.status;
    const targetStatus = overId.startsWith('column-')
      ? (overId.replace('column-', '') as TaskStatus)
      : targetTask?.status || sourceStatus;

    const nextColumns = buildColumns(tasks);
    const sourceList = nextColumns[sourceStatus].filter((task) => task.id !== sourceTask.id);
    const movingTask = { ...sourceTask, status: targetStatus };
    const targetList = sourceStatus === targetStatus ? sourceList : [...nextColumns[targetStatus]];
    const overIndex = targetList.findIndex((task) => task.id === overId);
    const insertIndex = overId.startsWith('column-') ? targetList.length : Math.max(overIndex, 0);

    targetList.splice(insertIndex, 0, movingTask);

    nextColumns[sourceStatus] = sourceStatus === targetStatus ? targetList : sourceList;
    nextColumns[targetStatus] = targetList;

    const updatedTasks = flattenColumns(nextColumns);
    const affectedStatuses = Array.from(new Set([sourceStatus, targetStatus]));
    const updates = affectedStatuses.flatMap((status) =>
      nextColumns[status].map((task, index) => ({
        id: task.id,
        status,
        position: index,
      }))
    );

    onTasksChange(updatedTasks);

    try {
      await onReorder(updates);
    } catch (error) {
      onTasksChange(tasks);
      toast.error(extractApiError(error));
    }
  };

  return (
    <DndContext
      collisionDetection={closestCorners}
      sensors={sensors}
      onDragStart={({ active }) => {
        const task = tasks.find((item) => item.id === active.id);
        setActiveTask(task || null);
      }}
      onDragEnd={handleDragEnd}
    >
      <div className="grid gap-4 xl:grid-cols-4">
        {statusOrder.map((status) => (
          <Column
            key={status}
            status={status}
            tasks={columns[status]}
            onEditTask={onEditTask}
            onDeleteTask={onDeleteTask}
          />
        ))}
      </div>

      <DragOverlay>
        {activeTask ? (
          <div className="w-[320px] rounded-[24px] border border-white/70 bg-white p-4 shadow-2xl">
            <div className="flex flex-wrap gap-2">
              <Badge className={priorityMeta[activeTask.priority].tint}>{priorityMeta[activeTask.priority].label}</Badge>
              {activeTask.category ? (
                <span
                  className="inline-flex items-center rounded-full px-3 py-1 text-xs font-medium text-slate-700"
                  style={{ backgroundColor: `${activeTask.category.color}22` }}
                >
                  {activeTask.category.name}
                </span>
              ) : null}
            </div>
            <p className="mt-3 font-display text-lg font-semibold text-slate-950">{activeTask.title}</p>
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
