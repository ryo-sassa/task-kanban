"use client";

import { useId } from "react";
import { Loader2Icon, PencilIcon, Trash2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
      <Card size="sm" className="ring-2 ring-ring/40 shadow-md">
        <CardContent>
          <TaskForm
            formLabel={`「${task.title}」を編集中`}
            initialValues={{ title: task.title, description: task.description, status: task.status }}
            submitLabel="保存"
            showStatus
            onSubmit={onSave}
            onCancel={onCancelEdit}
          />
        </CardContent>
      </Card>
    );
  }

  return (
    <article
      aria-labelledby={titleId}
      aria-busy={isSaving || undefined}
      className="group/task aria-busy:opacity-60"
    >
      <Card size="sm" className="shadow-xs transition-shadow group-hover/task:shadow-md">
        <CardContent className="flex items-start gap-2">
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <h3 id={titleId} className="font-medium leading-snug break-words">
              {task.title}
            </h3>
            {task.description && (
              <p className="text-sm whitespace-pre-wrap break-words text-muted-foreground">
                {task.description}
              </p>
            )}
            {isSaving && (
              <p className="flex items-center gap-1 text-xs text-muted-foreground">
                <Loader2Icon className="size-3 animate-spin" />
                保存中…
              </p>
            )}
          </div>
          {/* 操作ボタンは常に表示する（マウスを乗せたときだけ出す方式は、タッチ操作の機器で見えなくなるため使わない） */}
          <div className="-mt-1 -mr-1 flex shrink-0 gap-0.5">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={onEdit}
              disabled={isSaving}
              aria-label={`「${task.title}」を編集`}
              className="text-muted-foreground"
            >
              <PencilIcon />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={onDelete}
              disabled={isSaving}
              aria-label={`「${task.title}」を削除`}
              className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
            >
              <Trash2Icon />
            </Button>
          </div>
        </CardContent>
      </Card>
    </article>
  );
}
