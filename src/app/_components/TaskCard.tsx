"use client";

import { useId } from "react";
import type { Task, TaskFieldErrors, TaskFormValues } from "@/lib/tasks/types";
import { TaskForm } from "./TaskForm";

type Props = {
  task: Task;
  isEditing: boolean;
  // サーバーへの保存がまだ終わっていないタスク（編集・削除はできない）
  isSaving: boolean;
  onEdit: () => void;
  onCancelEdit: () => void;
  onSave: (values: TaskFormValues) => TaskFieldErrors | null;
  onDelete: () => void;
};

export function TaskCard({ task, isEditing, isSaving, onEdit, onCancelEdit, onSave, onDelete }: Props) {
  const titleId = useId();

  if (isEditing) {
    return (
      <div className="rounded-lg border border-zinc-300 bg-white p-3 dark:border-zinc-700 dark:bg-zinc-900">
        <TaskForm
          formLabel={`「${task.title}」を編集中`}
          initialValues={{ title: task.title, description: task.description, status: task.status }}
          submitLabel="保存"
          showStatus
          onSubmit={onSave}
          onCancel={onCancelEdit}
        />
      </div>
    );
  }

  return (
    <article
      aria-labelledby={titleId}
      aria-busy={isSaving || undefined}
      className="flex flex-col gap-2 rounded-lg border border-zinc-200 bg-white p-3 shadow-sm aria-busy:opacity-60 dark:border-zinc-800 dark:bg-zinc-900"
    >
      <h3 id={titleId} className="break-words font-medium">
        {task.title}
      </h3>
      {task.description && (
        <p className="whitespace-pre-wrap break-words text-sm text-zinc-600 dark:text-zinc-400">
          {task.description}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onEdit}
          disabled={isSaving}
          aria-label={`「${task.title}」を編集`}
          className="rounded-md px-2 py-1 text-sm text-zinc-700 hover:bg-zinc-100 disabled:opacity-50 dark:text-zinc-300 dark:hover:bg-zinc-800"
        >
          編集
        </button>
        <button
          type="button"
          onClick={onDelete}
          disabled={isSaving}
          aria-label={`「${task.title}」を削除`}
          className="rounded-md px-2 py-1 text-sm text-red-600 hover:bg-red-50 disabled:opacity-50 dark:hover:bg-red-950"
        >
          削除
        </button>
      </div>
    </article>
  );
}
