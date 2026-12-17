# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## プロジェクト概要

`task-kanban` はタスク管理用のカンバンボードアプリ。現時点では `create-next-app` で生成した初期状態に、テスト環境と Supabase への接続設定を追加しただけで、カンバンの機能はまだ実装していない。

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

## Supabase

- `@supabase/supabase-js` を使う。データベース（テーブル）はまだ作っていない。
- **環境変数**：`NEXT_PUBLIC_SUPABASE_URL` と `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`。キー名は `.env.example`（コミット対象）、実際の値は `.env.local`（コミットしない）に書く。キーを増やすときは `.env.example` にも追加する。`.env.local` は読み取りが禁止されているので、中身を読もうとしないこと。
- **クライアント**：`src/lib/supabase/client.ts` の `supabase` を import して使い回す。環境変数がないと import した時点で例外を投げるので、テストではこのファイルを直接 import しないか、環境変数を用意する。
- **起動時の接続チェック**：`src/instrumentation.ts` の `register()` が、サーバー起動時に1回だけ `checkSupabaseConnection()`（`src/lib/supabase/checkConnection.ts`）を実行する。
  - 失敗したときだけ `console.error` で `❌` 付きのメッセージを出す。成功時は何も出さない（ユーザーの指示）。
  - `checkSupabaseConnection()` は `/auth/v1/health` にアクセスして URL とキーが正しいかを確かめる関数で、例外を投げずに `{ ok, message }` を返す。テーブルの読み書きまでは確認しない。
  - テスト（`checkConnection.test.ts`）では `vi.stubGlobal("fetch", ...)` で `fetch` だけをモックする。

## テスト

- Vitest 5 + React Testing Library + jsdom を使う。設定は `vitest.config.mts`、共通の準備は `vitest.setup.ts`（jest-dom のマッチャー登録と、各テスト後の `cleanup`）。
- テストファイルは `src/**/*.test.{ts,tsx}` にテスト対象と並べて置く。`globals` は無効なので、`describe` / `it` / `expect` は `vitest` から import する。
- jsdom では async の Server Component を描画できない。テストするのは同期コンポーネントか、ロジックを切り出した関数にする。
- `src/app/page.test.tsx` はテンプレートのトップページを検証するサンプル。トップページを書き換えたら、このテストも合わせて更新する。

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
