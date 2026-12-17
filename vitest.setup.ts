import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// 各テストのあとに描画した画面を片付ける
afterEach(() => {
  cleanup();
});
