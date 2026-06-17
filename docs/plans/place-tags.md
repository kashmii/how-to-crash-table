# 実装プラン: 場所タグ（同席場所の記録・絞り込み）

## 目的

プレイヤーごとに「どこで同席したか」を**場所**として記録し、プレイヤーデータ画面の検索でその場所で絞り込めるようにする。

## 要件（確定事項）

- 1人のプレイヤーは**複数の場所**を持てる（例: 韓国でも渋谷でも同席）
- 1つの場所には**複数のプレイヤー**がぶら下がる
- 検索時に**場所で絞り込める**
- 場所の**改名は可能**。ただし共有マスター方式なので、改名すると**その場所に紐づく全員へ一斉反映される**（＝「特定の1人だけ別名になる」事故は構造的に起きない）
  - 例: 韓国のカジノが改名 → 1回直せばそこで会った全員の表示が更新される
- 「この人とは“別の場所”でも会った」は **新しい場所を作って紐付ける**（改名ではない）

## 採用する設計: 共有マスター ＋ 多対多（正規化）

場所名は **Place マスターに 1場所1行** で持ち、「誰がどこで会ったか」は **中間テーブル PlayerPlace** に線として持つ。

```
Player ──< PlayerPlace >── Place
 (多)                       (多)
```

- 場所名の重複・表記ゆれが起きにくい（選ぶのは常にマスターの同じ行）
- 検索が確実・高速（placeId 一致で絞れる）
- 改名は Place を1行直すだけで全員に整合的に反映

## データモデル（Prisma）

`prisma/schema.prisma` に追加:

```prisma
model Place {
  id        String        @id @default(cuid())
  name      String        @unique          // 同名の場所を二重に作らない
  createdAt DateTime      @default(now()) @map("created_at")
  players   PlayerPlace[]
}

model PlayerPlace {
  playerId String @map("player_id")
  placeId  String @map("place_id")
  player   Player @relation(fields: [playerId], references: [id], onDelete: Cascade)
  place    Place  @relation(fields: [placeId], references: [id], onDelete: Cascade)

  @@id([playerId, placeId]) // 同じ組み合わせの重複を防ぐ
  @@index([placeId])        // 場所での絞り込みを高速化
}
```

`Player` に追加:

```prisma
model Player {
  // ...既存フィールド
  places PlayerPlace[]
}
```

- `onDelete: Cascade` … プレイヤー／場所が消えたら対応する線も消える
- マイグレーション: `npm run db:push`（既存データは places 0件で問題なし）

## 型定義

`app/lib/types.ts`:

```ts
export type Place = {
  id: string;
  name: string;
};

export type Player = {
  // ...既存
  places: Place[]; // API側で PlayerPlace → place を平らにして返す
};
```

> API のレスポンスでは中間テーブルを意識させず、`player.places = [{id, name}, ...]` の形に整形して返す。

## API 変更

### 1. プレイヤー取得に places を含める ＋ 場所フィルタ

`app/api/players/route.ts` GET:

- `include: { playerType: true, places: { include: { place: true } } }`
- レスポンス整形: `places: row.places.map(pp => pp.place)`
- クエリ `?placeId=xxx` を追加 → `where.places = { some: { placeId } }`
- 既存 `?q=`（ニックネーム）と **AND** で併用

### 2. 場所マスターの CRUD（改名あり）

新規 `app/api/places/route.ts`:

- `GET` … 全場所を name 昇順で返す（フィルタのドロップダウン・選択候補用）
- `POST` … body `{ name }` → トリム。既存同名があれば 409（または既存を返す）。新規作成

新規 `app/api/places/[id]/route.ts`:

- `PATCH` … body `{ name }` → **改名**（共有なので全プレイヤーに一斉反映）。同名衝突は 409
- `DELETE` … 場所削除（紐づく PlayerPlace は Cascade で消える）

### 3. プレイヤーへの場所の紐付け／解除

新規 `app/api/players/[id]/places/route.ts`:

- `POST` … body `{ placeId }`（既存場所を紐付け）または `{ name }`（無ければ作成して紐付け）→ PlayerPlace を作成。重複は 409
- 解除: `app/api/players/[id]/places/[placeId]/route.ts` の `DELETE` → PlayerPlace を削除

### 4. プレイヤー新規作成時に初期の場所を受け取る（任意）

`app/api/players/route.ts` POST:

- body に `placeNames?: string[]` または `placeIds?: string[]` を追加で受け取り、作成と同時に紐付け（任意・空でも可）

## UI 変更

### A. 新規登録モーダル `app/session/EmptySeatModal.tsx`

- **場所セクション**を追加:
  - 既存場所（`/api/places`）から選んで紐付け（複数可・チップ表示）
  - 一覧に無ければ入力して**新規作成＋紐付け**（datalist などでサジェスト）
  - チップは×で外す
- 登録時に選んだ場所も一緒に送る

### B. 着席者メニュー `app/session/OccupiedSeatModal.tsx` / プレイヤー詳細 `app/players/PlayerDetailModal.tsx`

- **場所セクション**:
  - 紐づく場所をチップ表示。各チップに**解除（×）**
  - 「＋場所を追加」… 既存選択 or 新規作成して紐付け
- プレイヤー詳細には任意で「場所の改名」導線を置いてもよいが、**改名は全員に影響する**旨の注意を表示（または改名は専用の管理画面に分離）

### C. プレイヤーデータ画面 `app/players/page.tsx`

- 検索欄の近くに**場所フィルタ**（`/api/places` のドロップダウン、「すべて」＋各場所）
- 選択時 `?placeId=` を付けて再取得。`?q=` と併用
- 各プレイヤー行に場所チップを小さく表示（任意）

### D. 場所マスター管理画面 `/places`（採用＝確定）

- 改名・削除は**専用画面 `/places` に分離**（プレイヤー詳細には改名/削除を置かない＝誤操作防止）
- 機能: 場所一覧、新規作成、改名、削除
- 改名・削除時は「この場所に紐づく全員に反映/影響します」と**確認ダイアログ**
- ホームから導線を1つ追加（または プレイヤーデータ画面内のリンク）

> プレイヤー詳細・着席者メニュー側は「紐付け / 解除 / （無ければ）新規作成」のみ。改名はしない。

## 想定エッジケース

- **改名で同名衝突**（既に「渋谷」があるのに別場所を「渋谷」に改名）→ `@unique` 違反 → 409 で弾く
- **重複紐付け** → `@@id([playerId, placeId])` で防止、API は 409
- **空文字・空白のみの場所名** → トリムして 400
- **場所削除** → Cascade で線が消えるだけ。プレイヤー自体は残る
- **表記ゆれ** → 新規作成前に既存候補をサジェストして抑制

## 作業ステップ（実装順）

1. `schema.prisma` に `Place` / `PlayerPlace` 追加 ＋ `Player.places` → `npm run db:push`
2. `app/lib/types.ts` に型追加（`Place`、`Player.places`）
3. API: players GET（include＋整形＋placeId フィルタ）、places GET/POST、places/[id] PATCH/DELETE、players/[id]/places POST・DELETE、players POST（初期場所）
4. UI: 登録モーダル → 詳細/着席者メニュー → 一覧の場所フィルタ →（任意）場所管理画面
5. `npx tsc --noEmit` ＋ `npm run build` で検証
6. `npm run mobile` でスマホ実機確認
7. 問題なければ commit → push（Vercel 自動デプロイ）

## 非対象（今回やらない）

- 場所ごとの統計・集計
- 場所の階層（国 > 店舗 など）の構造化
- 場所と既存メモ機能の統合
