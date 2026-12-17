export type ConnectionResult =
  | { ok: true; message: string }
  | { ok: false; message: string };

/**
 * Supabase に接続できるかを確かめる。
 * URL と公開キーを使ってヘルスチェック用の窓口にアクセスし、結果を返す（例外は投げない）。
 */
export async function checkSupabaseConnection(
  url: string | undefined,
  publishableKey: string | undefined,
): Promise<ConnectionResult> {
  if (!url || !publishableKey) {
    return {
      ok: false,
      message:
        "環境変数 NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY が設定されていません",
    };
  }

  try {
    const response = await fetch(new URL("/auth/v1/health", url), {
      headers: { apikey: publishableKey },
    });

    if (!response.ok) {
      return {
        ok: false,
        message: `Supabase への接続に失敗しました（ステータス ${response.status}）`,
      };
    }

    return { ok: true, message: `Supabase に接続しました（${url}）` };
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    return {
      ok: false,
      message: `Supabase への接続に失敗しました（${reason}）`,
    };
  }
}
