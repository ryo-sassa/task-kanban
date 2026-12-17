import { beforeEach, describe, expect, it, vi } from "vitest";
import { createFakeSupabaseClient, createTaskRow } from "@/test/fakeSupabaseClient";

// 外部依存（Supabase と Next.js の画面更新）だけを偽物にする
const fake = vi.hoisted(() => ({ current: null as ReturnType<typeof createFakeSupabaseClient> | null }));
const refreshMock = vi.hoisted(() => vi.fn());

vi.mock("@/lib/supabase/client", () => ({
  get supabase() {
    return fake.current?.client;
  },
}));
vi.mock("next/cache", () => ({ refresh: refreshMock }));

const { createTaskAction, updateTaskAction, deleteTaskAction } = await import("./actions");

beforeEach(() => {
  fake.current = createFakeSupabaseClient();
  refreshMock.mockReset();
});

function db() {
  if (!fake.current) throw new Error("fake client が未設定です");
  return fake.current;
}

describe("createTaskAction", () => {
  it("正しい入力のとき、タスクを保存して画面を更新する", async () => {
    const result = await createTaskAction({ title: "買い物", description: "", status: "todo" });

    expect(result).toEqual({ ok: true });
    expect(db().rows.map((row) => row.title)).toEqual(["買い物"]);
    expect(refreshMock).toHaveBeenCalledTimes(1);
  });

  it("タイトルが空のとき、保存せずに項目ごとのエラーを返す", async () => {
    const result = await createTaskAction({ title: " ", description: "", status: "todo" });

    expect(result).toEqual({
      ok: false,
      message: "入力内容を確認してください",
      fieldErrors: { title: "タイトルを入力してください" },
    });
    expect(db().rows).toHaveLength(0);
    expect(refreshMock).not.toHaveBeenCalled();
  });

  it("DB への保存に失敗したとき、エラーメッセージを返して画面は更新しない", async () => {
    db().failNext("insert error");

    const result = await createTaskAction({ title: "買い物", description: "", status: "todo" });

    expect(result).toEqual({ ok: false, message: "タスクの追加に失敗しました" });
    expect(refreshMock).not.toHaveBeenCalled();
  });
});

describe("updateTaskAction", () => {
  it("正しい入力のとき、タスクを更新して画面を更新する", async () => {
    const row = createTaskRow({ title: "古い" });
    fake.current = createFakeSupabaseClient([row]);

    const result = await updateTaskAction(row.id, {
      title: "新しい",
      description: "",
      status: "done",
    });

    expect(result).toEqual({ ok: true });
    expect(db().rows[0]).toMatchObject({ title: "新しい", status: "done" });
    expect(refreshMock).toHaveBeenCalledTimes(1);
  });

  it("状態が正しくないとき、更新せずにエラーを返す", async () => {
    const row = createTaskRow({ title: "古い" });
    fake.current = createFakeSupabaseClient([row]);

    const result = await updateTaskAction(row.id, {
      title: "新しい",
      description: "",
      status: "unknown",
    });

    expect(result.ok).toBe(false);
    expect(db().rows[0].title).toBe("古い");
  });

  it("対象のタスクがすでに消えているとき、エラーメッセージを返す", async () => {
    const result = await updateTaskAction("missing-id", {
      title: "新しい",
      description: "",
      status: "todo",
    });

    expect(result).toEqual({ ok: false, message: "タスクの更新に失敗しました" });
    expect(refreshMock).not.toHaveBeenCalled();
  });
});

describe("deleteTaskAction", () => {
  it("タスクを削除したとき、DB から消して画面を更新する", async () => {
    const row = createTaskRow();
    fake.current = createFakeSupabaseClient([row]);

    const result = await deleteTaskAction(row.id);

    expect(result).toEqual({ ok: true });
    expect(db().rows).toHaveLength(0);
    expect(refreshMock).toHaveBeenCalledTimes(1);
  });

  it("削除に失敗したとき、エラーメッセージを返して画面は更新しない", async () => {
    const row = createTaskRow();
    fake.current = createFakeSupabaseClient([row]);
    db().failNext("delete error");

    const result = await deleteTaskAction(row.id);

    expect(result).toEqual({ ok: false, message: "タスクの削除に失敗しました" });
    expect(db().rows).toHaveLength(1);
    expect(refreshMock).not.toHaveBeenCalled();
  });
});
