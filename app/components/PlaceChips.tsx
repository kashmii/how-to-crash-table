'use client';

import { useState } from 'react';

export type PlaceItem = { id?: string; name: string };

type Props = {
  value: PlaceItem[];
  suggestions: string[]; // 既存の場所名
  onAdd: (name: string) => void;
  onRemove: (item: PlaceItem) => void;
  disabled?: boolean;
  // true の場合、追加フォームは始めは畳んでおき「＋同席場所を追加」ボタンで開く（閲覧時向け）
  addCollapsed?: boolean;
};

// 同席場所をチップで表示し、追加（手入力 or 既存から選択）と削除（×）を行う。
// 名前の「変更」はしない（追加・削除のみ）。
export default function PlaceChips({
  value,
  suggestions,
  onAdd,
  onRemove,
  disabled,
  addCollapsed,
}: Props) {
  const [input, setInput] = useState('');
  const [picking, setPicking] = useState(false);
  const [pickQuery, setPickQuery] = useState('');
  // 追加フォームを開いているか（折りたたみ指定がなければ常時開）
  const [addOpen, setAddOpen] = useState(!addCollapsed);

  // 既存の場所のうち、まだ選択していないもの
  const selectedNames = new Set(value.map((v) => v.name));
  const unselected = suggestions.filter((s) => !selectedNames.has(s));
  const filtered = unselected.filter((s) =>
    s.toLowerCase().includes(pickQuery.trim().toLowerCase()),
  );

  function submit() {
    const name = input.trim();
    if (!name) return;
    if (!value.some((v) => v.name === name)) onAdd(name);
    setInput('');
  }

  return (
    <div>
      {/* 選択済みチップ */}
      <div className="mb-2 flex flex-wrap gap-1.5">
        {value.length === 0 && (
          <span className="text-xs text-emerald-200/30">場所の記録なし</span>
        )}
        {value.map((v) => (
          <span
            key={v.id ?? v.name}
            className="inline-flex items-center gap-1 rounded-full bg-teal-600/80 px-2.5 py-1 text-xs font-semibold text-teal-50"
          >
            {v.name}
            {!disabled && (
              <button
                onClick={() => onRemove(v)}
                aria-label={`${v.name} を外す`}
                className="text-teal-100/80 active:opacity-60"
              >
                ×
              </button>
            )}
          </span>
        ))}
      </div>

      {!disabled && addCollapsed && !addOpen && (
        <button
          onClick={() => setAddOpen(true)}
          className="rounded-lg border border-teal-400/40 bg-teal-900/30 px-3 py-2 text-sm font-semibold text-teal-100 active:scale-[0.98]"
        >
          ＋ 同席場所を追加
        </button>
      )}

      {!disabled && addOpen && (
        <>
          {/* 手入力＋「既存から選択」ボタン */}
          <div className="flex gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="新しい場所を入力"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  submit();
                }
              }}
              className="min-w-0 flex-1 rounded-lg border border-emerald-400/30 bg-emerald-950/40 px-3 py-2 text-sm outline-none focus:border-emerald-400"
            />
            <button
              onClick={submit}
              className="shrink-0 rounded-lg bg-teal-600 px-3 py-2 text-sm font-semibold text-teal-50 active:scale-[0.98]"
            >
              追加
            </button>
          </div>

          <button
            onClick={() => {
              setPicking((v) => !v);
              setPickQuery('');
            }}
            className="mt-2 text-xs text-teal-300/80 active:opacity-60"
          >
            {picking ? '▲ 閉じる' : '▼ 既存の場所から選択'}
          </button>

          {/* 既存の場所ピッカー（検索＋スクロール） */}
          {picking && (
            <div className="mt-2 rounded-lg border border-emerald-400/20 bg-emerald-950/40 p-2">
              <input
                value={pickQuery}
                onChange={(e) => setPickQuery(e.target.value)}
                placeholder="場所を検索"
                className="mb-2 w-full rounded-md border border-emerald-400/20 bg-emerald-950/60 px-2.5 py-1.5 text-sm outline-none focus:border-emerald-400"
              />
              <div className="max-h-44 space-y-1 overflow-y-auto">
                {unselected.length === 0 ? (
                  <p className="py-3 text-center text-xs text-emerald-200/40">
                    選択できる登録済みの場所がありません
                  </p>
                ) : filtered.length === 0 ? (
                  <p className="py-3 text-center text-xs text-emerald-200/40">
                    該当なし
                  </p>
                ) : (
                  filtered.map((name) => (
                    <button
                      key={name}
                      onClick={() => onAdd(name)}
                      className="flex w-full items-center justify-between rounded-md border border-teal-400/20 bg-teal-900/20 px-3 py-2 text-left text-sm text-teal-50 active:bg-teal-800/40"
                    >
                      <span>{name}</span>
                      <span className="text-teal-300/70 text-xs">＋追加</span>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}

          {addCollapsed && (
            <button
              onClick={() => {
                setAddOpen(false);
                setPicking(false);
              }}
              className="mt-2 text-xs text-emerald-300/60 active:opacity-60"
            >
              ▲ 追加を閉じる
            </button>
          )}
        </>
      )}
    </div>
  );
}
