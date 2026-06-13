# Poker Session Tracker

ライブポーカーの同卓プレイヤーを分類・記録し、タイプ別エクスプロイト戦略をリアルタイム参照する個人用モバイルアプリ。

## 技術スタック

- Next.js 16 (App Router) + React 19
- Tailwind CSS v4
- Prisma 6 + PostgreSQL (Neon)
- 座席配置はブラウザの localStorage に保存（プレイヤーデータのみ DB 永続化）

## 画面

- `/` ホーム
- `/session` セッション画面（座席UI・登録・呼び出し・メニュー）
- `/players` プレイヤーデータ（一覧・検索・詳細）

## セットアップ

1. 依存インストール

   ```bash
   npm install
   ```

2. `.env` に PostgreSQL 接続文字列を設定（`.env.example` 参照）

   ```
   DATABASE_URL="postgresql://USER:PASSWORD@HOST/DB?sslmode=require"
   ```

3. スキーマ反映とシード（タイプマスター7種を投入）

   ```bash
   npm run db:push
   npm run db:seed
   ```

4. 開発サーバー起動

   ```bash
   npm run dev
   ```

   http://localhost:3000 を開く（スマホで使う場合は同一LAN内から `http://<MacのIP>:3000`）。

## デプロイ（Vercel）

1. GitHub にリポジトリを push
2. Vercel でインポート
3. 環境変数 `DATABASE_URL` に Neon の接続文字列を設定
4. デプロイ（`npm run build` で `prisma generate` が走る）

初回のみ、ローカルから本番DBに対して `npm run db:push && npm run db:seed` を実行してテーブルを用意する。

## 今後の拡張（Nice to have）

- Anthropic API 連携による個別化エクスプロイト戦略生成
- セッション履歴の保存・振り返り
- プレイヤータイプのカスタム追加・編集
