import { connection } from "next/server";
import { createTaskAction, deleteTaskAction, updateTaskAction } from "@/app/actions";
import { supabase } from "@/lib/supabase/client";
import { listTasks } from "@/lib/tasks/taskRepository";
import type { Task } from "@/lib/tasks/types";
import { TaskBoard } from "./TaskBoard";

// DB からタスクを読み込んでボードに渡す Server Component。
// 毎回最新のデータを表示するため、リクエストが来てから読み込む
export async function TaskBoardSection() {
  await connection();

  let tasks: Task[];
  try {
    tasks = await listTasks(supabase);
  } catch {
    return (
      <p role="alert" className="text-red-600">
        タスクを読み込めませんでした。時間をおいて再読み込みしてください。
      </p>
    );
  }

  return (
    <TaskBoard
      tasks={tasks}
      createTaskAction={createTaskAction}
      updateTaskAction={updateTaskAction}
      deleteTaskAction={deleteTaskAction}
    />
  );
}
