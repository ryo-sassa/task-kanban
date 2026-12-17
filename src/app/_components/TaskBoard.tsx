"use client";

import { startTransition, useCallback, useId, useOptimistic, useState } from "react";
import {
  taskStatuses,
  taskStatusLabels,
  type ActionResult,
  type Task,
  type TaskFieldErrors,
  type TaskFormValues,
  type TaskInput,
} from "@/lib/tasks/types";
import { validateTaskInput } from "@/lib/tasks/validateTaskInput";
import { DeleteConfirmDialog } from "./DeleteConfirmDialog";
import { TaskCard } from "./TaskCard";
import { TaskForm } from "./TaskForm";

type Props = {
  tasks: Task[];
  createTaskAction: (values: TaskFormValues) => Promise<ActionResult>;
  updateTaskAction: (id: string, values: TaskFormValues) => Promise<ActionResult>;
  deleteTaskAction: (id: string) => Promise<ActionResult>;
};

// サーバーの応答を待たずに画面へ先に反映する変更
type OptimisticChange =
  | { type: "create"; task: Task }
  | { type: "update"; id: string; input: TaskInput }
  | { type: "delete"; id: string };

const optimisticIdPrefix = "optimistic-";
const emptyForm: TaskFormValues = { title: "", description: "", status: "todo" };

function applyChange(tasks: Task[], change: OptimisticChange): Task[] {
  switch (change.type) {
    case "create":
      return [...tasks, change.task];
    case "update":
      return tasks.map((task) => (task.id === change.id ? { ...task, ...change.input } : task));
    case "delete":
      return tasks.filter((task) => task.id !== change.id);
  }
}

export function TaskBoard({ tasks, createTaskAction, updateTaskAction, deleteTaskAction }: Props) {
  const id = useId();
  // 操作中だけ optimisticTasks が先に変わり、サーバーから新しい tasks が届くと置き換わる。
  // 失敗したときは元の tasks に自動で戻る
  const [optimisticTasks, addOptimisticChange] = useOptimistic(tasks, applyChange);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingTask, setDeletingTask] = useState<Task | null>(null);

  function runMutation(change: OptimisticChange, action: () => Promise<ActionResult>) {
    setErrorMessage(null);
    startTransition(async () => {
      addOptimisticChange(change);
      const result = await action();
      // await のあとの更新も同じトランジションに含めるため、もう一度 startTransition で包む
      if (!result.ok) {
        const message = result.message;
        startTransition(() => setErrorMessage(message));
      }
    });
  }

  function handleCreate(values: TaskFormValues): TaskFieldErrors | null {
    const result = validateTaskInput(values);
    if (!result.ok) return result.errors;

    const now = new Date().toISOString();
    const task: Task = {
      id: `${optimisticIdPrefix}${now}`,
      ...result.value,
      created_at: now,
      updated_at: now,
    };
    runMutation({ type: "create", task }, () => createTaskAction(values));
    return null;
  }

  function handleUpdate(taskId: string, values: TaskFormValues): TaskFieldErrors | null {
    const result = validateTaskInput(values);
    if (!result.ok) return result.errors;

    setEditingId(null);
    runMutation({ type: "update", id: taskId, input: result.value }, () =>
      updateTaskAction(taskId, values),
    );
    return null;
  }

  function handleConfirmDelete() {
    if (!deletingTask) return;
    const taskId = deletingTask.id;
    setDeletingTask(null);
    runMutation({ type: "delete", id: taskId }, () => deleteTaskAction(taskId));
  }

  const handleCancelDelete = useCallback(() => setDeletingTask(null), []);

  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-lg border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-950">
        <TaskForm
          formLabel="タスクを追加"
          initialValues={emptyForm}
          submitLabel="追加"
          resetOnSuccess
          onSubmit={handleCreate}
        />
      </section>

      {errorMessage && (
        <p role="alert" className="rounded-md bg-red-50 px-4 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
          {errorMessage}
        </p>
      )}

      {optimisticTasks.length === 0 && (
        <p className="text-center text-zinc-500">タスクがありません</p>
      )}

      <div className="grid gap-4 md:grid-cols-3">
        {taskStatuses.map((status) => {
          const columnTasks = optimisticTasks.filter((task) => task.status === status);
          const headingId = `${id}-${status}`;
          return (
            <section
              key={status}
              aria-labelledby={headingId}
              className="flex flex-col gap-3 rounded-lg bg-zinc-100 p-3 dark:bg-zinc-800/50"
            >
              <div className="flex items-center justify-between">
                <h2 id={headingId} className="font-semibold">
                  {taskStatusLabels[status]}
                </h2>
                <span className="text-sm text-zinc-500">{columnTasks.length}件</span>
              </div>
              {columnTasks.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  isEditing={editingId === task.id}
                  isSaving={task.id.startsWith(optimisticIdPrefix)}
                  onEdit={() => setEditingId(task.id)}
                  onCancelEdit={() => setEditingId(null)}
                  onSave={(values) => handleUpdate(task.id, values)}
                  onDelete={() => setDeletingTask(task)}
                />
              ))}
            </section>
          );
        })}
      </div>

      {deletingTask && (
        <DeleteConfirmDialog
          task={deletingTask}
          onConfirm={handleConfirmDelete}
          onCancel={handleCancelDelete}
        />
      )}
    </div>
  );
}
