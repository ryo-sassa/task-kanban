import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Tables } from "@/lib/supabase/database.types";
import { isTaskStatus, type Task, type TaskInput } from "./types";

// tasks テーブルの読み書きをまとめたもの。
// Supabase クライアントを引数で受け取るので、テストでは偽物を渡せる。

type Client = SupabaseClient<Database>;

function toTask(row: Tables<"tasks">): Task {
  if (!isTaskStatus(row.status)) {
    throw new Error(`タスクの状態が不正です: ${row.status}`);
  }
  return { ...row, status: row.status };
}

export async function listTasks(client: Client): Promise<Task[]> {
  const { data, error } = await client
    .from("tasks")
    .select("*")
    .order("created_at", { ascending: true });

  if (error || !data) throw new Error("タスクの取得に失敗しました");
  return data.map(toTask);
}

export async function createTask(client: Client, input: TaskInput): Promise<Task> {
  const { data, error } = await client.from("tasks").insert(input).select().single();

  if (error || !data) throw new Error("タスクの追加に失敗しました");
  return toTask(data);
}

export async function updateTask(client: Client, id: string, input: TaskInput): Promise<Task> {
  const { data, error } = await client
    .from("tasks")
    .update(input)
    .eq("id", id)
    .select()
    .single();

  if (error || !data) throw new Error("タスクの更新に失敗しました");
  return toTask(data);
}

export async function deleteTask(client: Client, id: string): Promise<void> {
  const { error } = await client.from("tasks").delete().eq("id", id);

  if (error) throw new Error("タスクの削除に失敗しました");
}
