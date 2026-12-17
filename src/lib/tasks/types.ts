import type { Tables } from "@/lib/supabase/database.types";

// カンバンの列（タスクの状態）。並び順は画面の列の並びと同じ
export const taskStatuses = ["todo", "in_progress", "done"] as const;

export type TaskStatus = (typeof taskStatuses)[number];

export const taskStatusLabels: Record<TaskStatus, string> = {
  todo: "未着手",
  in_progress: "進行中",
  done: "完了",
};

export function isTaskStatus(value: string): value is TaskStatus {
  return (taskStatuses as readonly string[]).includes(value);
}

// DB の1行。status だけは決まった3つの値に絞った型にする
export type Task = Omit<Tables<"tasks">, "status"> & { status: TaskStatus };

// フォームから受け取る、まだチェックしていない入力
export type TaskFormValues = {
  title: string;
  description: string;
  status: string;
};

// チェック済みで、DB に保存できる入力
export type TaskInput = {
  title: string;
  description: string;
  status: TaskStatus;
};

export type TaskFieldErrors = Partial<Record<keyof TaskInput, string>>;

// Server Action の結果
export type ActionResult =
  | { ok: true }
  | { ok: false; message: string; fieldErrors?: TaskFieldErrors };
