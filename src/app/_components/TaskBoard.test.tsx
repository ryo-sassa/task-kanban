import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { startTransition, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import type { ActionResult, Task, TaskFormValues, TaskStatus } from "@/lib/tasks/types";
import { TaskBoard } from "./TaskBoard";

function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: crypto.randomUUID(),
    title: "テストタスク",
    description: "",
    status: "todo",
    created_at: "2026-12-17T00:00:00.000Z",
    updated_at: "2026-12-17T00:00:00.000Z",
    ...overrides,
  };
}

type Options = {
  initialTasks?: Task[];
  // 指定した操作は、サーバー側で失敗したことにする
  failures?: Partial<Record<"create" | "update" | "delete", string>>;
  // 指定すると、サーバーの応答をこの Promise が解決するまで待たせる
  serverDelay?: Promise<void>;
};

// サーバー（DB と refresh）の代わり：保存後に新しい一覧を TaskBoard に渡し直す。
// Next.js の refresh() と同じように、新しい一覧はトランジションの中で届ける
function renderBoard({ initialTasks = [], failures = {}, serverDelay }: Options = {}) {
  const user = userEvent.setup();
  const calls = { create: vi.fn(), update: vi.fn(), delete: vi.fn() };

  function FakeServer() {
    const [tasks, setTasks] = useState<Task[]>(initialTasks);

    async function createTaskAction(values: TaskFormValues): Promise<ActionResult> {
      calls.create(values);
      await serverDelay;
      if (failures.create) return { ok: false, message: failures.create };
      startTransition(() => setTasks((prev) => [
        ...prev,
        makeTask({ ...values, title: values.title.trim(), status: values.status as TaskStatus }),
      ]));
      return { ok: true };
    }

    async function updateTaskAction(id: string, values: TaskFormValues): Promise<ActionResult> {
      calls.update(id, values);
      await serverDelay;
      if (failures.update) return { ok: false, message: failures.update };
      startTransition(() => setTasks((prev) =>
        prev.map((task) =>
          task.id === id
            ? { ...task, ...values, title: values.title.trim(), status: values.status as TaskStatus }
            : task,
        ),
      ));
      return { ok: true };
    }

    async function deleteTaskAction(id: string): Promise<ActionResult> {
      calls.delete(id);
      await serverDelay;
      if (failures.delete) return { ok: false, message: failures.delete };
      startTransition(() => setTasks((prev) => prev.filter((task) => task.id !== id)));
      return { ok: true };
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

  render(<FakeServer />);
  return { user, calls };
}

function column(name: string) {
  return screen.getByRole("region", { name });
}

function addForm() {
  return screen.getByRole("form", { name: "タスクを追加" });
}

describe("TaskBoard 一覧表示", () => {
  it("タスクが0件のとき、「タスクがありません」と表示される", () => {
    renderBoard();

    expect(screen.getByText("タスクがありません")).toBeInTheDocument();
  });

  it("タスクがあるとき、状態ごとの列に分かれて表示される", () => {
    renderBoard({
      initialTasks: [
        makeTask({ title: "企画書を書く", status: "todo" }),
        makeTask({ title: "デザインする", status: "in_progress" }),
        makeTask({ title: "環境構築", status: "done", description: "Next.js と Supabase" }),
      ],
    });

    expect(within(column("未着手")).getByText("企画書を書く")).toBeInTheDocument();
    expect(within(column("進行中")).getByText("デザインする")).toBeInTheDocument();
    expect(within(column("完了")).getByText("環境構築")).toBeInTheDocument();
    expect(within(column("完了")).getByText("Next.js と Supabase")).toBeInTheDocument();
    expect(screen.queryByText("タスクがありません")).not.toBeInTheDocument();
  });
});

describe("TaskBoard 追加", () => {
  it("タイトルと説明を入力して追加したとき、未着手の列に表示され、入力欄が空に戻る", async () => {
    const { user } = renderBoard();
    const form = addForm();

    await user.type(within(form).getByLabelText("タイトル"), "買い物に行く");
    await user.type(within(form).getByLabelText("説明"), "牛乳を買う");
    await user.click(within(form).getByRole("button", { name: "追加" }));

    expect(await within(column("未着手")).findByText("買い物に行く")).toBeInTheDocument();
    expect(within(column("未着手")).getByText("牛乳を買う")).toBeInTheDocument();
    expect(within(form).getByLabelText("タイトル")).toHaveValue("");
    expect(within(form).getByLabelText("説明")).toHaveValue("");
    expect(screen.queryByText("タスクがありません")).not.toBeInTheDocument();
  });

  it("サーバーの応答を待っている間も、追加したタスクがすぐ一覧に表示される", async () => {
    let releaseServer = () => {};
    const serverDelay = new Promise<void>((resolve) => {
      releaseServer = resolve;
    });
    const { user } = renderBoard({ serverDelay });

    await user.type(within(addForm()).getByLabelText("タイトル"), "すぐ出るタスク");
    await user.click(within(addForm()).getByRole("button", { name: "追加" }));

    expect(within(column("未着手")).getByText("すぐ出るタスク")).toBeInTheDocument();

    // 応答が届いたあとも、タスクは1つだけ表示される（他のテストに処理を残さないよう最後まで終わらせる）
    releaseServer();
    await waitFor(() => {
      expect(
        within(column("未着手")).getByRole("button", { name: "「すぐ出るタスク」を編集" }),
      ).toBeEnabled();
    });
    expect(within(column("未着手")).getAllByText("すぐ出るタスク")).toHaveLength(1);
  });

  it("タイトルが空白だけのとき、エラーが表示され、サーバーに送られず一覧も変わらない", async () => {
    const { user, calls } = renderBoard();

    await user.type(within(addForm()).getByLabelText("タイトル"), "   ");
    await user.click(within(addForm()).getByRole("button", { name: "追加" }));

    expect(within(addForm()).getByText("タイトルを入力してください")).toBeInTheDocument();
    expect(calls.create).not.toHaveBeenCalled();
    expect(screen.getByText("タスクがありません")).toBeInTheDocument();
  });

  it("エラーが出たあとに正しく入力し直したとき、エラーが消えて追加される", async () => {
    const { user } = renderBoard();
    const titleInput = within(addForm()).getByLabelText("タイトル");

    await user.click(within(addForm()).getByRole("button", { name: "追加" }));
    expect(within(addForm()).getByText("タイトルを入力してください")).toBeInTheDocument();

    await user.type(titleInput, "やり直したタスク");
    await user.click(within(addForm()).getByRole("button", { name: "追加" }));

    expect(await within(column("未着手")).findByText("やり直したタスク")).toBeInTheDocument();
    expect(within(addForm()).queryByText("タイトルを入力してください")).not.toBeInTheDocument();
  });

  it("サーバーで追加に失敗したとき、エラーが表示され、タスクは一覧から消える", async () => {
    const { user } = renderBoard({ failures: { create: "タスクの追加に失敗しました" } });

    await user.type(within(addForm()).getByLabelText("タイトル"), "失敗するタスク");
    await user.click(within(addForm()).getByRole("button", { name: "追加" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("タスクの追加に失敗しました");
    expect(screen.queryByText("失敗するタスク")).not.toBeInTheDocument();
  });
});

describe("TaskBoard 編集", () => {
  it("編集ボタンを押したとき、現在の内容が入った編集フォームが開く", async () => {
    const { user } = renderBoard({
      initialTasks: [makeTask({ title: "元のタイトル", description: "元の説明", status: "in_progress" })],
    });

    await user.click(screen.getByRole("button", { name: "「元のタイトル」を編集" }));

    const form = screen.getByRole("form", { name: "「元のタイトル」を編集中" });
    expect(within(form).getByLabelText("タイトル")).toHaveValue("元のタイトル");
    expect(within(form).getByLabelText("説明")).toHaveValue("元の説明");
    expect(within(form).getByLabelText("状態")).toHaveValue("in_progress");
  });

  it("内容と状態を変えて保存したとき、編集フォームが閉じ、新しい内容が移動先の列に表示される", async () => {
    const { user } = renderBoard({ initialTasks: [makeTask({ title: "元のタイトル" })] });

    await user.click(screen.getByRole("button", { name: "「元のタイトル」を編集" }));
    const form = screen.getByRole("form", { name: "「元のタイトル」を編集中" });
    await user.clear(within(form).getByLabelText("タイトル"));
    await user.type(within(form).getByLabelText("タイトル"), "新しいタイトル");
    await user.selectOptions(within(form).getByLabelText("状態"), "完了");
    await user.click(within(form).getByRole("button", { name: "保存" }));

    expect(await within(column("完了")).findByText("新しいタイトル")).toBeInTheDocument();
    expect(screen.queryByRole("form", { name: /編集中/ })).not.toBeInTheDocument();
    expect(screen.queryByText("元のタイトル")).not.toBeInTheDocument();
  });

  it("編集をキャンセルしたとき、変更は捨てられて元の表示に戻る", async () => {
    const { user, calls } = renderBoard({ initialTasks: [makeTask({ title: "元のタイトル" })] });

    await user.click(screen.getByRole("button", { name: "「元のタイトル」を編集" }));
    const form = screen.getByRole("form", { name: "「元のタイトル」を編集中" });
    await user.clear(within(form).getByLabelText("タイトル"));
    await user.type(within(form).getByLabelText("タイトル"), "途中まで書いた");
    await user.click(within(form).getByRole("button", { name: "キャンセル" }));

    expect(screen.queryByRole("form", { name: /編集中/ })).not.toBeInTheDocument();
    expect(within(column("未着手")).getByText("元のタイトル")).toBeInTheDocument();
    expect(calls.update).not.toHaveBeenCalled();

    // もう一度開いたとき、捨てた変更は残っていない
    await user.click(screen.getByRole("button", { name: "「元のタイトル」を編集" }));
    expect(
      within(screen.getByRole("form", { name: "「元のタイトル」を編集中" })).getByLabelText("タイトル"),
    ).toHaveValue("元のタイトル");
  });

  it("タイトルを空にして保存したとき、エラーが表示され、編集フォームは開いたままになる", async () => {
    const { user, calls } = renderBoard({ initialTasks: [makeTask({ title: "元のタイトル" })] });

    await user.click(screen.getByRole("button", { name: "「元のタイトル」を編集" }));
    const form = screen.getByRole("form", { name: "「元のタイトル」を編集中" });
    await user.clear(within(form).getByLabelText("タイトル"));
    await user.click(within(form).getByRole("button", { name: "保存" }));

    expect(within(form).getByText("タイトルを入力してください")).toBeInTheDocument();
    expect(form).toBeInTheDocument();
    expect(calls.update).not.toHaveBeenCalled();
  });

  it("サーバーで更新に失敗したとき、エラーが表示され、元の内容に戻る", async () => {
    const { user } = renderBoard({
      initialTasks: [makeTask({ title: "元のタイトル" })],
      failures: { update: "タスクの更新に失敗しました" },
    });

    await user.click(screen.getByRole("button", { name: "「元のタイトル」を編集" }));
    const form = screen.getByRole("form", { name: "「元のタイトル」を編集中" });
    await user.clear(within(form).getByLabelText("タイトル"));
    await user.type(within(form).getByLabelText("タイトル"), "保存されない");
    await user.click(within(form).getByRole("button", { name: "保存" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("タスクの更新に失敗しました");
    await waitFor(() => {
      expect(within(column("未着手")).getByText("元のタイトル")).toBeInTheDocument();
    });
    expect(screen.queryByText("保存されない")).not.toBeInTheDocument();
  });
});

describe("TaskBoard 削除", () => {
  it("削除ボタンを押したとき、確認ダイアログが開き、タスクはまだ一覧に残っている", async () => {
    const { user, calls } = renderBoard({ initialTasks: [makeTask({ title: "消すタスク" })] });

    await user.click(screen.getByRole("button", { name: "「消すタスク」を削除" }));

    const dialog = screen.getByRole("alertdialog", { name: "タスクを削除しますか？" });
    expect(within(dialog).getByText(/「消すタスク」を削除します/)).toBeInTheDocument();
    // ダイアログが開いている間、背後の画面は支援技術から隠される（aria-hidden）ので hidden: true で探す
    const todoColumn = screen.getByRole("region", { name: "未着手", hidden: true });
    expect(within(todoColumn).getByText("消すタスク")).toBeInTheDocument();
    expect(calls.delete).not.toHaveBeenCalled();
  });

  it("確認ダイアログで「削除する」を押したとき、ダイアログが閉じ、タスクが一覧から消える", async () => {
    const { user } = renderBoard({
      initialTasks: [makeTask({ title: "消すタスク" }), makeTask({ title: "残すタスク" })],
    });

    await user.click(screen.getByRole("button", { name: "「消すタスク」を削除" }));
    await user.click(
      within(screen.getByRole("alertdialog")).getByRole("button", { name: "削除する" }),
    );

    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    await waitFor(() => {
      expect(screen.queryByText("消すタスク")).not.toBeInTheDocument();
    });
    expect(screen.getByText("残すタスク")).toBeInTheDocument();
  });

  it("確認ダイアログで「キャンセル」を押したとき、ダイアログが閉じ、タスクは残る", async () => {
    const { user, calls } = renderBoard({ initialTasks: [makeTask({ title: "消すタスク" })] });

    await user.click(screen.getByRole("button", { name: "「消すタスク」を削除" }));
    await user.click(
      within(screen.getByRole("alertdialog")).getByRole("button", { name: "キャンセル" }),
    );

    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(screen.getByText("消すタスク")).toBeInTheDocument();
    expect(calls.delete).not.toHaveBeenCalled();
  });

  it("確認ダイアログで Escape キーを押したとき、ダイアログが閉じ、タスクは残る", async () => {
    const { user, calls } = renderBoard({ initialTasks: [makeTask({ title: "消すタスク" })] });

    await user.click(screen.getByRole("button", { name: "「消すタスク」を削除" }));
    await user.keyboard("{Escape}");

    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(screen.getByText("消すタスク")).toBeInTheDocument();
    expect(calls.delete).not.toHaveBeenCalled();
  });

  it("サーバーで削除に失敗したとき、エラーが表示され、タスクが一覧に戻る", async () => {
    const { user } = renderBoard({
      initialTasks: [makeTask({ title: "消せないタスク" })],
      failures: { delete: "タスクの削除に失敗しました" },
    });

    await user.click(screen.getByRole("button", { name: "「消せないタスク」を削除" }));
    await user.click(
      within(screen.getByRole("alertdialog")).getByRole("button", { name: "削除する" }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent("タスクの削除に失敗しました");
    await waitFor(() => {
      expect(screen.getByText("消せないタスク")).toBeInTheDocument();
    });
  });
});
