import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Tables } from "@/lib/supabase/database.types";

// テスト専用：本物の Supabase の代わりに、メモリ上の配列でタスクを保存する偽物。
// アプリが使う呼び出し方（from → select/insert/update/delete）だけを再現している。

type TaskRow = Tables<"tasks">;
type FakeError = { message: string; code: string };
type FakeResult<T> = { data: T | null; error: FakeError | null };

export function createTaskRow(overrides: Partial<TaskRow> = {}): TaskRow {
  const now = "2026-12-17T00:00:00.000Z";
  return {
    id: crypto.randomUUID(),
    title: "テストタスク",
    description: "",
    status: "todo",
    created_at: now,
    updated_at: now,
    ...overrides,
  };
}

export function createFakeSupabaseClient(initialRows: TaskRow[] = []) {
  const rows: TaskRow[] = initialRows.map((row) => ({ ...row }));
  let nextFailure: string | null = null;
  let clock = 0;

  // failNext を呼ぶと、次の1回の操作だけエラーを返す
  function takeFailure(): FakeError | null {
    if (nextFailure === null) return null;
    const error = { message: nextFailure, code: "FAKE" };
    nextFailure = null;
    return error;
  }

  function respond<T>(data: T): Promise<FakeResult<T>> {
    const error = takeFailure();
    return Promise.resolve(error ? { data: null, error } : { data, error: null });
  }

  function timestamp(): string {
    clock += 1;
    return new Date(Date.UTC(2026, 11, 17, 0, 0, clock)).toISOString();
  }

  const client = {
    from(table: string) {
      if (table !== "tasks") throw new Error(`未対応のテーブル: ${table}`);
      return {
        select() {
          return {
            order(column: keyof TaskRow, options: { ascending: boolean }) {
              const sorted = [...rows].sort((a, b) => {
                const result = String(a[column]).localeCompare(String(b[column]));
                return options.ascending ? result : -result;
              });
              return respond(sorted);
            },
          };
        },
        insert(values: Partial<TaskRow>) {
          return {
            select() {
              return {
                single() {
                  const now = timestamp();
                  const row = createTaskRow({ ...values, created_at: now, updated_at: now });
                  const error = takeFailure();
                  if (error) return Promise.resolve({ data: null, error });
                  rows.push(row);
                  return Promise.resolve({ data: row, error: null });
                },
              };
            },
          };
        },
        update(values: Partial<TaskRow>) {
          return {
            eq(_column: "id", id: string) {
              return {
                select() {
                  return {
                    single() {
                      const error = takeFailure();
                      if (error) return Promise.resolve({ data: null, error });
                      const row = rows.find((r) => r.id === id);
                      if (!row) {
                        return Promise.resolve({
                          data: null,
                          error: { message: "対象の行がありません", code: "PGRST116" },
                        });
                      }
                      Object.assign(row, values, { updated_at: timestamp() });
                      return Promise.resolve({ data: { ...row }, error: null });
                    },
                  };
                },
              };
            },
          };
        },
        delete() {
          return {
            eq(_column: "id", id: string) {
              const error = takeFailure();
              if (error) return Promise.resolve({ data: null, error });
              const index = rows.findIndex((r) => r.id === id);
              if (index >= 0) rows.splice(index, 1);
              return Promise.resolve({ data: null, error: null });
            },
          };
        },
      };
    },
  };

  return {
    client: client as unknown as SupabaseClient<Database>,
    rows,
    failNext(message: string) {
      nextFailure = message;
    },
  };
}
