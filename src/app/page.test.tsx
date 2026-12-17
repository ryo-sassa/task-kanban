import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import Home from "./page";

// TaskBoardSection は DB を読む async の Server Component で、jsdom では描画できない。
// トップページの骨組みだけを確かめるため、代わりの表示に置き換える。
vi.mock("./_components/TaskBoardSection", () => ({
  TaskBoardSection: () => <p>ボード</p>,
}));

describe("トップページ", () => {
  it("トップページを表示したとき、見出し「タスクボード」が表示される", () => {
    // 1. 画面を描画する
    render(<Home />);

    // 2. 見出し（h1）を探す
    const heading = screen.getByRole("heading", { level: 1 });

    // 3. 期待どおりか確認する
    expect(heading).toBeInTheDocument();
    expect(heading).toHaveTextContent("タスクボード");
  });
});
