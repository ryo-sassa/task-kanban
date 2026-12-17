import { afterEach, describe, expect, it, vi } from "vitest";
import { checkSupabaseConnection } from "./checkConnection";

const url = "https://example.supabase.co";
const key = "sb_publishable_test";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("checkSupabaseConnection", () => {
  it("Supabase が 200 を返したとき、接続成功を返す", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    const result = await checkSupabaseConnection(url, key);

    expect(result.ok).toBe(true);
    expect(result.message).toContain(url);
    const [requestUrl, init] = fetchMock.mock.calls[0];
    expect(String(requestUrl)).toBe(`${url}/auth/v1/health`);
    expect(init.headers).toEqual({ apikey: key });
  });

  it("キーが無効で 401 が返ったとき、ステータス付きで接続失敗を返す", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("", { status: 401 })));

    const result = await checkSupabaseConnection(url, key);

    expect(result).toEqual({
      ok: false,
      message: "Supabase への接続に失敗しました（ステータス 401）",
    });
  });

  it("ネットワークエラーが起きたとき、例外を投げずに接続失敗を返す", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("fetch failed")));

    const result = await checkSupabaseConnection(url, key);

    expect(result).toEqual({
      ok: false,
      message: "Supabase への接続に失敗しました（fetch failed）",
    });
  });

  it.each([
    ["URL が未設定", undefined, key],
    ["キーが未設定", url, undefined],
    ["URL が空文字", "", key],
    ["キーが空文字", url, ""],
  ])("%s のとき、通信せずに設定不足を返す", async (_label, u, k) => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const result = await checkSupabaseConnection(u, k);

    expect(result.ok).toBe(false);
    expect(result.message).toContain("設定されていません");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
