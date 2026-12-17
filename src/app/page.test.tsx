import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Home from "./page";

describe("トップページ", () => {
  it("見出しが表示される", () => {
    // 1. 画面を描画する
    render(<Home />);

    // 2. 見出し（h1）を探す
    const heading = screen.getByRole("heading", { level: 1 });

    // 3. 期待どおりか確認する
    expect(heading).toBeInTheDocument();
    expect(heading).toHaveTextContent("To get started");
  });
});
