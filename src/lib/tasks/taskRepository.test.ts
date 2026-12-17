import { describe, expect, it } from "vitest";
import { createFakeSupabaseClient, createTaskRow } from "@/test/fakeSupabaseClient";
import { createTask, deleteTask, listTasks, updateTask } from "./taskRepository";

describe("listTasks", () => {
  it("タスクが0件のとき、空の配列を返す", async () => {
    const { client } = createFakeSupabaseClient();

    expect(await listTasks(client)).toEqual([]);
  });

  it("タスクが複数あるとき、作成日時の古い順に返す", async () => {
    const { client } = createFakeSupabaseClient([
      createTaskRow({ title: "新しい", created_at: "2026-12-17T10:00:00.000Z" }),
      createTaskRow({ title: "古い", created_at: "2026-12-17T09:00:00.000Z" }),
    ]);

    const tasks = await listTasks(client);

    expect(tasks.map((task) => task.title)).toEqual(["古い", "新しい"]);
  });

  it("取得に失敗したとき、分かりやすいメッセージで例外を投げる", async () => {
    const fake = createFakeSupabaseClient();
    fake.failNext("network error");

    await expect(listTasks(fake.client)).rejects.toThrow("タスクの取得に失敗しました");
  });
});

describe("createTask", () => {
  it("入力を渡したとき、保存して作成したタスクを返す", async () => {
    const fake = createFakeSupabaseClient();

    const task = await createTask(fake.client, {
      title: "買い物",
      description: "牛乳",
      status: "todo",
    });

    expect(task).toMatchObject({ title: "買い物", description: "牛乳", status: "todo" });
    expect(fake.rows).toHaveLength(1);
  });

  it("保存に失敗したとき、例外を投げて何も保存しない", async () => {
    const fake = createFakeSupabaseClient();
    fake.failNext("insert error");

    await expect(
      createTask(fake.client, { title: "買い物", description: "", status: "todo" }),
    ).rejects.toThrow("タスクの追加に失敗しました");
    expect(fake.rows).toHaveLength(0);
  });
});

describe("updateTask", () => {
  it("存在するタスクを更新したとき、更新後のタスクを返す", async () => {
    const row = createTaskRow({ title: "古いタイトル" });
    const fake = createFakeSupabaseClient([row]);

    const task = await updateTask(fake.client, row.id, {
      title: "新しいタイトル",
      description: "説明",
      status: "in_progress",
    });

    expect(task).toMatchObject({
      id: row.id,
      title: "新しいタイトル",
      description: "説明",
      status: "in_progress",
    });
  });

  it("存在しないタスクを更新しようとしたとき、例外を投げる", async () => {
    const { client } = createFakeSupabaseClient();

    await expect(
      updateTask(client, "missing-id", { title: "a", description: "", status: "todo" }),
    ).rejects.toThrow("タスクの更新に失敗しました");
  });

  it("更新に失敗したとき、元のタスクは変わらない", async () => {
    const row = createTaskRow({ title: "元のタイトル" });
    const fake = createFakeSupabaseClient([row]);
    fake.failNext("update error");

    await expect(
      updateTask(fake.client, row.id, { title: "変更", description: "", status: "done" }),
    ).rejects.toThrow("タスクの更新に失敗しました");
    expect(fake.rows[0].title).toBe("元のタイトル");
  });
});

describe("deleteTask", () => {
  it("存在するタスクを削除したとき、そのタスクだけが消える", async () => {
    const target = createTaskRow({ title: "消す" });
    const other = createTaskRow({ title: "残す" });
    const fake = createFakeSupabaseClient([target, other]);

    await deleteTask(fake.client, target.id);

    expect(fake.rows.map((row) => row.title)).toEqual(["残す"]);
  });

  it("削除に失敗したとき、例外を投げてタスクは残る", async () => {
    const row = createTaskRow();
    const fake = createFakeSupabaseClient([row]);
    fake.failNext("delete error");

    await expect(deleteTask(fake.client, row.id)).rejects.toThrow("タスクの削除に失敗しました");
    expect(fake.rows).toHaveLength(1);
  });
});
