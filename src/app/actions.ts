"use server";

import { refresh } from "next/cache";
import { supabase } from "@/lib/supabase/client";
import { createTask, deleteTask, updateTask } from "@/lib/tasks/taskRepository";
import type { ActionResult, TaskFormValues } from "@/lib/tasks/types";
import { validateTaskInput } from "@/lib/tasks/validateTaskInput";

// 画面から呼ばれ、サーバー上で実行される関数（Server Action）。
// 成功したら refresh() でページを描き直し、一覧に最新の内容を反映する。

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

export async function createTaskAction(values: TaskFormValues): Promise<ActionResult> {
  const result = validateTaskInput(values);
  if (!result.ok) {
    return { ok: false, message: "入力内容を確認してください", fieldErrors: result.errors };
  }

  try {
    await createTask(supabase, result.value);
  } catch (error) {
    return { ok: false, message: errorMessage(error, "タスクの追加に失敗しました") };
  }

  refresh();
  return { ok: true };
}

export async function updateTaskAction(id: string, values: TaskFormValues): Promise<ActionResult> {
  const result = validateTaskInput(values);
  if (!result.ok) {
    return { ok: false, message: "入力内容を確認してください", fieldErrors: result.errors };
  }

  try {
    await updateTask(supabase, id, result.value);
  } catch (error) {
    return { ok: false, message: errorMessage(error, "タスクの更新に失敗しました") };
  }

  refresh();
  return { ok: true };
}

export async function deleteTaskAction(id: string): Promise<ActionResult> {
  try {
    await deleteTask(supabase, id);
  } catch (error) {
    return { ok: false, message: errorMessage(error, "タスクの削除に失敗しました") };
  }

  refresh();
  return { ok: true };
}
