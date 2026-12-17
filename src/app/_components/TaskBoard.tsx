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
  type TaskStatus,
} from "@/lib/tasks/types";
import { validateTaskInput } from "@/lib/tasks/validateTaskInput";
import { CircleAlertIcon, InboxIcon, PlusIcon } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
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

// 列の見出しの横に出す色の点
const statusDotClass: Record<TaskStatus, string> = {
  todo: "bg-slate-400",
  in_progress: "bg-amber-500",
  done: "bg-emerald-500",
};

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
  // ダイアログの開閉と、ダイアログに出すタスクは分けて持つ（閉じるアニメーションの間も文言を残すため）
  const [deletingTask, setDeletingTask] = useState<Task | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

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

  function handleRequestDelete(task: Task) {
    setDeletingTask(task);
    setIsDeleteDialogOpen(true);
  }

  function handleConfirmDelete() {
    if (!deletingTask) return;
    const taskId = deletingTask.id;
    setIsDeleteDialogOpen(false);
    runMutation({ type: "delete", id: taskId }, () => deleteTaskAction(taskId));
  }

  const handleCancelDelete = useCallback(() => setIsDeleteDialogOpen(false), []);
  const handleDeleteDialogClosed = useCallback(() => setDeletingTask(null), []);

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[18rem_1fr]">
      <Card className="shadow-sm lg:sticky lg:top-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <PlusIcon className="size-4 text-muted-foreground" />
            新しいタスク
          </CardTitle>
          <CardDescription>追加したタスクは「未着手」に入ります</CardDescription>
        </CardHeader>
        <CardContent>
          <TaskForm
            formLabel="タスクを追加"
            initialValues={emptyForm}
            submitLabel="追加"
            submitIcon={<PlusIcon />}
            resetOnSuccess
            onSubmit={handleCreate}
          />
        </CardContent>
      </Card>

      <div className="flex min-w-0 flex-col gap-4">
        {errorMessage && (
          <Alert variant="destructive">
            <CircleAlertIcon />
            <AlertTitle>{errorMessage}</AlertTitle>
            <AlertDescription>変更は元に戻しました。時間をおいてもう一度お試しください。</AlertDescription>
          </Alert>
        )}

        {optimisticTasks.length === 0 && (
          <div className="flex flex-col items-center gap-1 rounded-xl border border-dashed bg-card/50 px-4 py-6 text-center">
            <InboxIcon className="size-6 text-muted-foreground" />
            <p className="font-medium">タスクがありません</p>
            <p className="text-sm text-muted-foreground">左のフォームから最初のタスクを追加しましょう</p>
          </div>
        )}

        <div className="grid gap-4 md:grid-cols-3">
          {taskStatuses.map((status) => {
            const columnTasks = optimisticTasks.filter((task) => task.status === status);
            const headingId = `${id}-${status}`;
            return (
              <section
                key={status}
                aria-labelledby={headingId}
                className="flex flex-col gap-3 rounded-2xl bg-muted/60 p-3 ring-1 ring-foreground/5"
              >
                <div className="flex items-center gap-2 px-1">
                  <span aria-hidden="true" className={cn("size-2 rounded-full", statusDotClass[status])} />
                  <h2 id={headingId} className="text-sm font-semibold">
                    {taskStatusLabels[status]}
                  </h2>
                  <Badge variant="secondary" className="ml-auto bg-background tabular-nums">
                    {columnTasks.length}件
                  </Badge>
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
                    onDelete={() => handleRequestDelete(task)}
                  />
                ))}
                {columnTasks.length === 0 && optimisticTasks.length > 0 && (
                  <p className="rounded-xl border border-dashed border-foreground/10 py-6 text-center text-xs text-muted-foreground">
                    まだありません
                  </p>
                )}
              </section>
            );
          })}
        </div>
      </div>

      <DeleteConfirmDialog
        task={deletingTask}
        open={isDeleteDialogOpen}
        onConfirm={handleConfirmDelete}
        onCancel={handleCancelDelete}
        onClosed={handleDeleteDialogClosed}
      />
    </div>
  );
}
