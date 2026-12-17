# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## プロジェクト概要

`task-kanban` はタスク管理用のカンバンボードアプリ。現時点では、タスクの追加・編集（状態＝列の変更を含む）・削除ができる。ドラッグ&ドロップとログイン機能はまだない。

ユーザーはプログラミング初心者。説明は日本語で、専門用語にはかみくだいた説明を添えること。

## コマンド

```bash
npm run dev        # 開発サーバー起動（http://localhost:3000）
npm run build      # 本番ビルド（型チェックも行う）
npm run lint       # ESLint
npm test           # Vitest をウォッチモードで実行
npm run test:run   # Vitest を1回だけ実行
npx tsc --noEmit   # 型チェックのみ

# 特定のテストだけ実行
npx vitest run src/app/page.test.tsx
npx vitest run -t "見出しが表示される"   # テスト名で絞り込み
```

## 技術スタックと注意点

- **Next.js 16（App Router）+ React 19 + TypeScript（strict）**。ソースは `src/app/` の下に置く。
  - Next.js 16 は学習データにある API と異なる場合がある。コードを書く前に `node_modules/next/dist/docs/` の該当ガイドを読むこと（詳しくは AGENTS.md）。
  - `next.config.ts` で `cacheComponents` と `partialPrefetching` が有効になっている。データ取得やキャッシュの書き方はこれに従う。
  - `layout.tsx` の props には、Next が生成するグローバル型 `LayoutProps<"/">` を使っている。
- **Tailwind CSS v4**：PostCSS ではなく、`next.config.ts` の Turbopack ルール（`@tailwindcss/turbopack`）で読み込んでいる。`tailwind.config.*` はなく、テーマは `src/app/globals.css` の `@theme` で定義する。
- **パスエイリアス**：`@/*` → `src/*`。`tsconfig.json` と `vitest.config.mts` の両方で設定しているので、変更するときは両方そろえる。
- **shadcn/ui**：`npx shadcn@latest init -d` で導入（設定は `components.json`、style は `base-nova`、色は `neutral`）。
  - 部品は `npx shadcn@latest add <名前>`（例：`card`）で1つずつ追加し、`src/components/ui/` に置かれる。生成されたファイルはプロジェクトのコードとして自由に直してよい。
  - 部品の土台は **Base UI**（`@base-ui/react`）。古い解説記事に多い Radix とは書き方が違うので、Context7 で最新のドキュメントを確認する。
  - クラス名の合成は `cn` パッケージ（`clsx` + `tailwind-merge` の後継）。`src/lib/utils.ts` は `export { cn } from "cn"` の1行で、これが正しい形。
  - テーマ（色・角の丸み・ダークモード）は `globals.css` の CSS 変数（`:root` / `.dark`）で定義している。
  - フォントは `layout.tsx` の `next/font` で `variable: "--font-sans"` を付けて読み込み、`globals.css` の `--font-sans` とつないでいる。`init` はこの `layout.tsx` を更新しなかったので手で直した。変数名を変えるときは両方そろえる。

## Supabase

- `@supabase/supabase-js` を使う。プロジェクト ref は `hahncrdzbdcdjjrhjvjt`。スキーマの確認・変更は Supabase MCP（`list_tables` / `apply_migration` / `get_advisors` / `generate_typescript_types`）で行う。
- **テーブル `public.tasks`**：`id`（uuid）/ `title`（前後の空白を除いて1〜100文字）/ `description`（1000文字まで、初期値 `''`）/ `status`（`'todo'`・`'in_progress'`・`'done'`）/ `created_at` / `updated_at`（トリガーで自動更新）。
  - 文字数の上限は DB の check 制約と `src/lib/tasks/validateTaskInput.ts` の両方にある。変えるときはそろえる。
  - **RLS は有効だが、ログイン機能ができるまでの暫定で anon（公開キー）にも全操作を許可している**。URL とキーを知っていれば誰でも書き換えられるので、公開前にユーザーごとの制限に変える。
- **スキーマを変えるとき**：MCP の `apply_migration` で適用し、同じ SQL を `supabase/migrations/<version>_<name>.sql` に写しとして保存する（version は `list_migrations` で確認）。適用後は `get_advisors` で警告を確認し、`generate_typescript_types` の結果で `src/lib/supabase/database.types.ts` を置き換える（手で編集しない）。
  - 本番のプロジェクトに直接反映される（ローカルの Supabase は使っていない）。マイグレーション名は snake_case。
  - 新しいテーブルは同じマイグレーションの中で、`grant`（anon / authenticated へのアクセス権）・`enable row level security`・ポリシーをまとめて書く。新しいテーブルが自動で API に公開されるとは限らないため、`grant` は明示する。
  - ポリシーは `to anon, authenticated` のように `TO` 句で対象を指定する（`auth.role()` は非推奨）。UPDATE には SELECT ポリシーも必要（ないと0件更新になり、エラーも出ない）。
  - 関数は `security invoker` と `set search_path = ''` を付ける。トリガー専用の関数は `revoke execute ... from public, anon, authenticated` しておく（`set_updated_at()` が例）。
  - 適用後の動作確認は `execute_sql` で `begin; set local role anon; ...; rollback;` とすると、公開キーと同じ権限で試せて、データも残らない。確認用にデータを入れたら必ず消す。
- **Supabase MCP が使えないとき**：プラグイン（`.claude/settings.local.json` の `supabase@supabase-community-supabase-plugin`）は Claude Code の起動時にしか読み込まれない。ツール（`mcp__plugin_supabase_supabase__*`）が見つからなければ、`claude --continue` で開き直し、`/mcp` で認証する。
- Supabase のドキュメントは MCP の `search_docs` でも引ける。
- **環境変数**：`NEXT_PUBLIC_SUPABASE_URL` と `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`。キー名は `.env.example`（コミット対象）、実際の値は `.env.local`（コミットしない）に書く。キーを増やすときは `.env.example` にも追加する。`.env.local` は読み取りが禁止されているので、中身を読もうとしないこと。
- **クライアント**：`src/lib/supabase/client.ts` の `supabase` を import して使い回す。環境変数がないと import した時点で例外を投げるので、テストではこのファイルを直接 import しないか、環境変数を用意する。
- **起動時の接続チェック**：`src/instrumentation.ts` の `register()` が、サーバー起動時に1回だけ `checkSupabaseConnection()`（`src/lib/supabase/checkConnection.ts`）を実行する。
  - 失敗したときだけ `console.error` で `❌` 付きのメッセージを出す。成功時は何も出さない（ユーザーの指示）。
  - `checkSupabaseConnection()` は `/auth/v1/health` にアクセスして URL とキーが正しいかを確かめる関数で、例外を投げずに `{ ok, message }` を返す。テーブルの読み書きまでは確認しない。
  - テスト（`checkConnection.test.ts`）では `vi.stubGlobal("fetch", ...)` で `fetch` だけをモックする。

## タスク機能の構成

- `src/lib/tasks/types.ts`：`Task` などの型と、状態の一覧・表示名（`taskStatuses` / `taskStatusLabels`）。
- `src/lib/tasks/validateTaskInput.ts`：入力チェック。画面（送信前）と Server Action（保存前）の両方で使う。
- `src/lib/tasks/taskRepository.ts`：tasks テーブルの読み書き。Supabase クライアントを引数で受け取る。
- `src/app/actions.ts`：Server Action（`'use server'`）。チェック → 保存 → `refresh()`（`next/cache`）でページを描き直す。失敗しても例外は投げず `{ ok: false, message }` を返す。
- `src/app/_components/TaskBoardSection.tsx`：`connection()` のあと DB から一覧を読む async の Server Component。`page.tsx` で `<Suspense>` に包んでいる（`cacheComponents` が有効なため）。
- `src/app/_components/TaskBoard.tsx`：画面本体（Client Component）。`useOptimistic` でサーバーの応答を待たずに一覧へ反映し、失敗したら自動で元に戻してエラー（`role="alert"`）を出す。Server Action は props で受け取る。
  - `await` のあとの state 更新は `startTransition` で包む（包まないとトランジションの外の更新になる）。
- 削除の確認ダイアログは `DeleteConfirmDialog.tsx`（shadcn の `alert-dialog`。役割（role）は `alertdialog`。Escape・キャンセルで閉じる処理は Base UI がやる）。
  - 開閉（`isDeleteDialogOpen`）と対象のタスク（`deletingTask`）は別の state。閉じるアニメーション中も文言を残すため、タスクは `onOpenChangeComplete`（アニメーション完了後）で消す。
- `_components` のように `_` で始まるフォルダは URL（ページ）にならない。ページ専用の部品はここに置く。
- **保存中のタスク**：追加直後でまだサーバーの応答がないタスクは id が `optimistic-` で始まる仮の値なので、編集・削除ボタンを無効にしている（`TaskCard` の `isSaving`）。
- **Server Action は外から直接呼べる窓口**なので、画面でチェック済みでも、サーバー側で必ず `validateTaskInput` をもう一度通す。
- **`refresh()` について**：Server Action の中でしか呼べない。`"use cache"` でキャッシュしたデータは更新しないので、将来キャッシュを使ったら `updateTag` / `revalidatePath` に切り替える。
- **項目（列）を増やす手順**：マイグレーション → 型の再生成 → `types.ts` の `TaskInput` / `TaskFormValues` → `validateTaskInput`（とテスト）→ `TaskForm` の入力欄 → `fakeSupabaseClient.ts` の `createTaskRow` の初期値、の順にそろえる。
- **まだないもの**：ドラッグ&ドロップ、列の中での並び替え（並び順の列がなく、作成日時の古い順に固定）、ログインとユーザーごとの RLS。ログインを入れるときは `tasks` に `user_id` を足し、ポリシーを `(select auth.uid()) = user_id` に変える（UPDATE は `using` と `with check` の両方）。

## デザインルール

画面を作る・直すときは、次の決まりに合わせて見た目をそろえる。

### 部品
- 画面の部品は shadcn/ui を使う。今使っているもの：`Card` / `Input` / `Textarea` / `Label` / `NativeSelect` / `Button` / `Badge` / `Alert` / `AlertDialog` / `Skeleton`。
  - `<button>` や `<input>` などに自分でクラスを付けて作らない。必要な部品がなければ `npx shadcn@latest add <名前>` で追加する。
  - 状態の選択は、ブラウザ標準の `<select>` のまま見た目を整える `NativeSelect` を使う（Base UI の `Select` は標準の `<select>` ではないので、テストの `selectOptions` が使えなくなる）。
  - 確認が必要な操作（削除など）は `AlertDialog` で確かめる。エラーの表示は `Alert`（`variant="destructive"`）。
- アイコンは `lucide-react` の `〇〇Icon`（例：`PencilIcon`）。アイコンだけのボタンには必ず `aria-label` を付ける（テストもこの名前でボタンを探す）。

### 色
- 色はテーマの CSS 変数（`globals.css`）から取る：文字は `text-foreground` / `text-muted-foreground`、背景は `bg-card` / `bg-muted`、危険な操作やエラーは `destructive`。
  - `zinc-*` `red-*` などの色を直接書かない。そうしておけば、ダークモード（`.dark`）でも色が自動で切り替わる。
  - 例外は列の見出しの色の点（`TaskBoard.tsx` の `statusDotClass`）だけ：未着手 `slate-400`、進行中 `amber-500`、完了 `emerald-500`。状態を増やすときはここにも色を足す。
- 削除を実行するボタンだけは塗りつぶしの赤（`bg-destructive text-white`）にして目立たせる。カード上の削除アイコンは普段は灰色で、マウスを乗せたときだけ赤くする。

### レイアウト
- ページ全体は `max-w-7xl` で中央寄せ。PC（`lg` 以上）は左に追加フォーム（幅 `18rem`、スクロールしても追従する `sticky`）、右に3列のボード。`md` 未満（スマホ）は全部縦1列。
- 余白は大きなまとまりの間を `gap-6`〜`gap-8`、列やフォームの中を `gap-2`〜`gap-4` にする。
- 角の丸みは、列が `rounded-2xl`、カードとダイアログは shadcn の初期値（`rounded-xl`）。
- 影は控えめにする：カードは `shadow-xs` で、マウスを乗せたら `shadow-md`。枠線より `ring-1 ring-foreground/5〜10` のような薄い輪郭を優先する。

### 文字
- ページ見出し（h1）：`text-2xl font-semibold tracking-tight`。その下に `text-sm text-muted-foreground` で一言説明を添える。
- 列の見出し（h2）：`text-sm font-semibold`。タスクのタイトル（h3）：`font-medium`。補足や説明文は `text-sm text-muted-foreground`。
- 画面の文言は日本語の丁寧語（「〜しましょう」「〜してください」）。入力欄には「例：企画書を書く」のような例を `placeholder` に入れる。

### 状態ごとの表示
- **空のとき**：点線の枠（`border border-dashed`）に短い案内を出す。ボード全体が空なら「タスクがありません」＋次にやること、列だけが空なら「まだありません」。
- **読み込み中**：完成した画面と同じ形の `Skeleton` を出す（文字だけの「読み込み中…」にしない）。`role="status"` を付ける。
- **保存中**：`aria-busy` を付けて薄く表示し、回るアイコン（`Loader2Icon`）と「保存中…」を出す。操作ボタンは無効にする。
- **編集中**：カードをフォームに切り替え、`ring-2 ring-ring/40` で囲んで目立たせる。

### 操作とアクセシビリティ（使いやすさ）
- カードの編集・削除ボタンは常に表示する（灰色の控えめなアイコン）。**マウスを乗せたときだけ表示する方式は使わない**。
  - Tailwind v4 の `hover:` / `group-hover:` は「マウスを乗せられる機器」（`@media (hover: hover)`）でしか効かない。画面幅で隠して `group-hover` で出す作りにすると、タッチ操作の PC やタブレットではボタンが一度も見えなくなる（実際に起きた不具合）。
  - 色や影の変化など「なくても操作できる飾り」になら `hover:` を使ってよい。
- 透明（`opacity-0`）なボタンも Playwright やテストからはクリックできてしまうので、「見えているか」はスクリーンショットで確かめる。
- 色だけで意味を伝えない。色の点には必ず文字の見出しを並べ、飾りの要素には `aria-hidden="true"` を付ける。

### 確認方法
- 見た目を変えたら、Playwright MCP で PC（幅 1440）とスマホ（幅 390）のスクリーンショットを撮って確かめる。保存先は `.playwright-mcp/`（git には含めない）。
- 本番の DB につながっているので、確認用のタスクはタイトルに `【確認用】` を付けて作り、終わったら必ず削除する。もともとあるタスクは触らない。

## テスト

- Vitest 5 + React Testing Library + jsdom を使う。設定は `vitest.config.mts`、共通の準備は `vitest.setup.ts`（jest-dom のマッチャー登録と、各テスト後の `cleanup`）。
- テストファイルは `src/**/*.test.{ts,tsx}` にテスト対象と並べて置く。`globals` は無効なので、`describe` / `it` / `expect` は `vitest` から import する。
- jsdom では async の Server Component を描画できない。テストするのは同期コンポーネントか、ロジックを切り出した関数にする。
- `src/app/page.test.tsx` はトップページの見出しを検証する。async の `TaskBoardSection` は jsdom で描画できないため、このテストでだけ `vi.mock` で置き換えている。
- **Supabase の偽物**：`src/test/fakeSupabaseClient.ts`（メモリ上の配列で動く）。`failNext(message)` で次の1回だけ失敗させられる。リポジトリや Server Action のテストで使う。アプリが新しいクエリの書き方（例：`.eq` 以外の絞り込み）を使ったら、偽物にも追加する。
- **画面のテスト**（`TaskBoard.test.tsx`）は、テスト内の `FakeServer` が Server Action の代わりになり、保存後の一覧を `startTransition` の中で渡し直す（`refresh()` の再現）。
  - 応答を止める `serverDelay` を使うテストでは、最後に必ず解決させる。終わらないトランジションが残ると、React が後続のテストのトランジションまで待たせてしまい、無関係なテストが失敗する。
  - 1件だけで実行すると通るのに全体で失敗するときは、まずこの「前のテストの処理が残っている」ことを疑う。
- 画面のテストは、ラベルやボタン名などの見える名前（アクセシブルな名前）で要素を探している。主なもの：フォーム「タスクを追加」、ボタン「「〇〇」を編集」「「〇〇」を削除」、編集フォーム「「〇〇」を編集中」、列（`region`）「未着手」「進行中」「完了」、ダイアログ（`alertdialog`）「タスクを削除しますか？」。文言を変えるとテストも直す必要がある。
- ダイアログが開いている間は背後の画面が `aria-hidden` になるため、背後の要素を `getByRole` で探すときは `{ hidden: true }` を付ける。
- 同じ文言が追加フォームと編集フォームの両方にある（「タイトル」など）ので、`within(フォーム)` で範囲を絞ってから探す。

## 開発の進め方

- 機能ごとに `feature/<名前>` のブランチを作る。計画 → テストを先に書いて失敗を確認 → 実装 → 確認 → 関心事ごとにコミット（テーブル／データ操作／画面／ドキュメント）、の順で進める。
- 確認は `npm run test:run`・`npx tsc --noEmit`・`npm run lint`・`npm run build` のすべて。ビルド結果でトップページ `/` が `◐ (Partial Prerender)` になるのは正常（DB の読み込みだけが表示時に行われる）。
- ブラウザを操作するツールは使っていない。実際の画面は `npm run dev` のあと `curl http://localhost:3000` で HTML を確かめ、操作の確認はユーザーに頼む。
- `.claude/`（個人の設定）はコミットしない。

- **スマホなど localhost 以外から開発サーバーを開くとき**：そのアドレスを `next.config.ts` の `allowedDevOrigins` に入れ、開発サーバーを再起動する。入れないと開発用の通信（`/_next/hmr`）が止められ、画面は出るのにボタンが反応しない（ログに `Blocked cross-origin request` と出る）。今は `192.168.11.9`（この PC の家庭内アドレス。ルーターの都合で変わることがある）。本番（`npm run build` / Vercel）には関係しない設定。

## 依存関係

- `@types/node` は Vitest の peer 依存に合わせて `^24` にしている（`^20` に戻すと npm install が ERESOLVE で失敗する）。
- `npm install` で出る eslint-config-next 関連の ERESOLVE 警告（eslint 10 と各プラグインの peer の不一致）は既知のもので、動作には影響しない。

## コーディングルール
- 変更後は必ず`npm run test:run`でテストが通ることを確認してください．
- 変更は１つの関心事に絞り，小さい単位で行ってください
- 指示された範囲以外のコードを変更しないでください

## コーディング規約
- コンポーネントは関数コンポーネントで記述してください
- 変数名・関数名はキャメルケースで書いてください
- コミットメッセージは日本語で書いてください

## テストルール
- 網羅性：正常系・異常系・境界値を検討してください．
- 可読性：テスト名に条件と期待する結果を明示してください．
- 保守性：実装の内部構造ではなくユーザーから見た振る舞いをテストしてください．
- 独立性：テスト間で状態を共有しないでください．
- 状態遷移：画面遷移の順方向・逆方向を検証してください．
- モック方針：外部依存のみモック化してください

## 禁止事項
- `console.log`を本番コードに残さないでください
- 既存のテストを削除しないでください
- any型を使用しないでください

## MCP活用ルール
- ライブラリの使い方は、学習データではなく最新の公式ドキュメントで確認してください。
  - Next.js：まず `node_modules/next/dist/docs/` を読み、足りないときだけ Context7 を使う
  - Vitest・Supabase など：Context7 で、package.json に書かれたバージョンのドキュメントを確認する
