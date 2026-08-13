'use client';

import { useEffect, useState } from 'react';
import type { Place, Player, PlayerType } from '@/app/lib/types';
import { colorFor } from '@/app/lib/typeStyle';
import Modal from '@/app/components/Modal';
import PlaceChips, { PlaceItem } from '@/app/components/PlaceChips';

type Props = {
  types: PlayerType[];
  excludeIds: string[]; // 既に着席中のプレイヤーは候補から除外
  onClose: () => void;
  onSeat: (player: Player) => void;
};

export default function EmptySeatModal({
  types,
  excludeIds,
  onClose,
  onSeat,
}: Props) {
  const [tab, setTab] = useState<'new' | 'existing'>('new');

  // --- 新規登録 ---
  const [nickname, setNickname] = useState('');
  const [typeId, setTypeId] = useState<number | null>(null);
  const [memo, setMemo] = useState('');
  const [placeItems, setPlaceItems] = useState<PlaceItem[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // 場所サジェスト（既存の場所名）
  const [allPlaces, setAllPlaces] = useState<Place[]>([]);
  useEffect(() => {
    fetch('/api/places')
      .then((r) => r.json())
      .then(setAllPlaces)
      .catch(() => {});
  }, []);

  // --- 呼び出し ---
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Player[]>([]);

  useEffect(() => {
    if (tab !== 'existing') return;
    const id = setTimeout(() => {
      fetch(`/api/players?q=${encodeURIComponent(query)}`)
        .then((r) => r.json())
        .then((all: Player[]) =>
          setResults(all.filter((p) => !excludeIds.includes(p.id))),
        )
        .catch(() => {});
    }, 150);
    return () => clearTimeout(id);
  }, [tab, query, excludeIds]);

  async function register() {
    setError('');
    if (!nickname.trim()) return setError('ニックネームを入力してください');
    if (!typeId) return setError('タイプを選択してください');
    setSaving(true);
    try {
      const res = await fetch('/api/players', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nickname,
          playerTypeId: typeId,
          memo,
          placeNames: placeItems.map((p) => p.name),
        }),
      });
      setSaving(false);
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        return setError(j.error ?? `登録に失敗しました (HTTP ${res.status})`);
      }
      onSeat(await res.json());
    } catch (e) {
      setSaving(false);
      setError('通信エラー: ' + (e instanceof Error ? e.message : String(e)));
    }
  }

  return (
    <Modal onClose={onClose} title="座席に配置">
      <div className="mb-4 flex rounded-lg bg-emerald-950/60 p-1 text-sm">
        <button
          onClick={() => setTab('new')}
          className={`flex-1 rounded-md py-2 ${
            tab === 'new'
              ? 'bg-emerald-500 text-emerald-950 font-semibold'
              : 'text-emerald-200/70'
          }`}
        >
          新規登録
        </button>
        <button
          onClick={() => setTab('existing')}
          className={`flex-1 rounded-md py-2 ${
            tab === 'existing'
              ? 'bg-emerald-500 text-emerald-950 font-semibold'
              : 'text-emerald-200/70'
          }`}
        >
          呼び出し
        </button>
      </div>

      {tab === 'new' ? (
        <div className="space-y-4">
          <input
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            placeholder="ニックネーム"
            autoFocus
            className="w-full rounded-lg border border-emerald-400/30 bg-emerald-950/40 px-3 py-3 text-base outline-none focus:border-emerald-400"
          />
          <div>
            <p className="mb-2 text-xs text-emerald-200/60">タイプを選択</p>
            <div className="grid grid-cols-2 gap-2">
              {types.map((t) => {
                const c = colorFor(t.id);
                const sel = typeId === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => setTypeId(t.id)}
                    className={`rounded-lg px-2 py-3 text-left text-xs transition ${
                      sel
                        ? `${c.bg} ${c.text} font-bold ring-2 ${c.ring}`
                        : 'bg-emerald-950/50 text-emerald-100/80 border border-emerald-400/20'
                    }`}
                  >
                    {t.name}
                  </button>
                );
              })}
            </div>
          </div>
          <textarea
            value={memo}
            onChange={(e) => setMemo(e.target.value)}
            placeholder="メモ（任意）"
            rows={2}
            className="w-full rounded-lg border border-emerald-400/30 bg-emerald-950/40 px-3 py-2 text-sm outline-none focus:border-emerald-400"
          />
          <div>
            <p className="mb-2 text-xs text-emerald-200/60">
              同席した場所（任意・複数可）
            </p>
            <PlaceChips
              value={placeItems}
              suggestions={allPlaces.map((p) => p.name)}
              onAdd={(name) => setPlaceItems((prev) => [...prev, { name }])}
              onRemove={(item) =>
                setPlaceItems((prev) =>
                  prev.filter((p) => p.name !== item.name),
                )
              }
            />
          </div>
          {error && <p className="text-sm text-rose-400">{error}</p>}
          <button
            onClick={register}
            disabled={saving}
            className="w-full rounded-lg bg-emerald-500 py-3 font-bold text-emerald-950 disabled:opacity-50 active:scale-[0.98]"
          >
            {saving ? '登録中…' : '登録して座らせる'}
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ニックネームで検索"
            autoFocus
            className="w-full rounded-lg border border-emerald-400/30 bg-emerald-950/40 px-3 py-3 text-base outline-none focus:border-emerald-400"
          />
          <div className="max-h-72 space-y-2 overflow-y-auto">
            {results.length === 0 && (
              <p className="py-6 text-center text-sm text-emerald-200/40">
                {query ? '該当なし' : '最近のプレイヤーがここに表示されます'}
              </p>
            )}
            {results.map((p) => {
              const c = colorFor(p.playerTypeId);
              return (
                <button
                  key={p.id}
                  onClick={() => onSeat(p)}
                  className="flex w-full items-center justify-between rounded-lg border border-emerald-400/20 bg-emerald-950/40 px-3 py-3 text-left active:bg-emerald-900/40"
                >
                  <span className="font-semibold">{p.nickname}</span>
                  <span
                    className={`rounded px-2 py-0.5 text-[10px] ${c.bg} ${c.text}`}
                  >
                    {p.playerType.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </Modal>
  );
}
