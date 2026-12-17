import { describe, expect, it } from "vitest";
import { validateTaskInput } from "./validateTaskInput";

const validInput = { title: "買い物に行く", description: "牛乳を買う", status: "todo" };

describe("validateTaskInput", () => {
  describe("正常系", () => {
    it("正しい入力のとき、そのまま受け付ける", () => {
      expect(validateTaskInput(validInput)).toEqual({
        ok: true,
        value: { title: "買い物に行く", description: "牛乳を買う", status: "todo" },
      });
    });

    it("タイトルと説明の前後に空白があるとき、空白を取り除いて受け付ける", () => {
      const result = validateTaskInput({ ...validInput, title: "  買い物  ", description: " メモ \n" });

      expect(result).toEqual({
        ok: true,
        value: { title: "買い物", description: "メモ", status: "todo" },
      });
    });

    it("説明が空のとき、受け付ける", () => {
      expect(validateTaskInput({ ...validInput, description: "" }).ok).toBe(true);
    });

    it.each(["todo", "in_progress", "done"])("状態が %s のとき、受け付ける", (status) => {
      expect(validateTaskInput({ ...validInput, status }).ok).toBe(true);
    });
  });

  describe("異常系", () => {
    it.each([
      ["空文字", ""],
      ["空白だけ", "   "],
      ["改行だけ", "\n\n"],
    ])("タイトルが%sのとき、入力を求めるエラーになる", (_label, title) => {
      expect(validateTaskInput({ ...validInput, title })).toEqual({
        ok: false,
        errors: { title: "タイトルを入力してください" },
      });
    });

    it("状態が決められた値以外のとき、エラーになる", () => {
      expect(validateTaskInput({ ...validInput, status: "archived" })).toEqual({
        ok: false,
        errors: { status: "状態の値が正しくありません" },
      });
    });

    it("複数の項目が間違っているとき、すべての項目のエラーを返す", () => {
      const result = validateTaskInput({ title: "", description: "あ".repeat(1001), status: "x" });

      expect(result).toEqual({
        ok: false,
        errors: {
          title: "タイトルを入力してください",
          description: "説明は1000文字以内で入力してください",
          status: "状態の値が正しくありません",
        },
      });
    });
  });

  describe("境界値", () => {
    it("タイトルが1文字のとき、受け付ける", () => {
      expect(validateTaskInput({ ...validInput, title: "a" }).ok).toBe(true);
    });

    it("タイトルが100文字のとき、受け付ける", () => {
      expect(validateTaskInput({ ...validInput, title: "あ".repeat(100) }).ok).toBe(true);
    });

    it("タイトルが101文字のとき、文字数のエラーになる", () => {
      expect(validateTaskInput({ ...validInput, title: "あ".repeat(101) })).toEqual({
        ok: false,
        errors: { title: "タイトルは100文字以内で入力してください" },
      });
    });

    it("前後の空白を除くと100文字になるとき、受け付ける", () => {
      expect(validateTaskInput({ ...validInput, title: ` ${"あ".repeat(100)} ` }).ok).toBe(true);
    });

    it("説明が1000文字のとき、受け付ける", () => {
      expect(validateTaskInput({ ...validInput, description: "あ".repeat(1000) }).ok).toBe(true);
    });

    it("説明が1001文字のとき、文字数のエラーになる", () => {
      expect(validateTaskInput({ ...validInput, description: "あ".repeat(1001) })).toEqual({
        ok: false,
        errors: { description: "説明は1000文字以内で入力してください" },
      });
    });
  });
});
