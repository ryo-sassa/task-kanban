"use client";

import { useEffect, useId } from "react";
import type { Task } from "@/lib/tasks/types";

type Props = {
  task: Task;
  onConfirm: () => void;
  onCancel: () => void;
};

// 削除の前に確認するダイアログ。Escape キーかキャンセルで閉じる
export function DeleteConfirmDialog({ task, onConfirm, onCancel }: Props) {
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onCancel();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onCancel]);

  return (
    <div className="fixed inset-0 z-10 flex items-center justify-center bg-black/40 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        className="flex w-full max-w-sm flex-col gap-4 rounded-lg bg-white p-6 shadow-lg dark:bg-zinc-900"
      >
        <h2 id={titleId} className="text-lg font-semibold">
          タスクを削除しますか？
        </h2>
        <p id={descriptionId} className="break-words text-sm text-zinc-600 dark:text-zinc-400">
          「{task.title}」を削除します。この操作は取り消せません。
        </p>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            autoFocus
            className="rounded-md border border-zinc-300 px-4 py-2 text-sm hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
          >
            キャンセル
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
          >
            削除する
          </button>
        </div>
      </div>
    </div>
  );
}
