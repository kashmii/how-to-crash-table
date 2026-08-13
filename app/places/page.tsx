'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import type { Place } from '@/app/lib/types';

export default function PlacesPage() {
  const [places, setPlaces] = useState<Place[]>([]);
  const [newName, setNewName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  function load() {
    fetch('/api/places')
      .then((r) => r.json())
      .then(setPlaces)
      .catch(() => {});
  }
  useEffect(load, []);

  async function create() {
    const name = newName.trim();
    if (!name) return;
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/places', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        setError(j.error ?? '作成に失敗しました');
        return;
      }
      setNewName('');
      load();
    } finally {
      setBusy(false);
    }
  }

  async function rename(place: Place) {
    const name = prompt(
      `「${place.name}」の新しい名前\n※この場所に紐づく全プレイヤーに反映されます`,
      place.name,
    );
    if (name === null) return;
    const trimmed = name.trim();
    if (!trimmed || trimmed === place.name) return;
    setBusy(true);
    setError('');
    try {
      const res = await fetch(`/api/places/${place.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: trimmed }),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        setError(j.error ?? '改名に失敗しました');
        return;
      }
      load();
    } finally {
      setBusy(false);
    }
  }

  async function remove(place: Place) {
    if (
      !confirm(
        `「${place.name}」を削除しますか？\n※この場所の紐付け（全プレイヤー分）も解除されます`,
      )
    )
      return;
    setBusy(true);
    setError('');
    try {
      const res = await fetch(`/api/places/${place.id}`, { method: 'DELETE' });
      if (res.ok) load();
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex flex-1 flex-col px-4 pt-3 pb-6">
      <header className="mb-4 flex items-center justify-between">
        <Link href="/players" className="text-emerald-300/70 text-sm">
          ‹ プレイヤーデータ
        </Link>
        <h1 className="font-bold">場所の管理</h1>
        <span className="text-xs text-emerald-200/50">{places.length}件</span>
      </header>

      <div className="mb-4 flex gap-2">
        <input
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="新しい場所を追加"
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              create();
            }
          }}
          className="min-w-0 flex-1 rounded-lg border border-emerald-400/30 bg-emerald-950/40 px-3 py-3 text-base outline-none focus:border-emerald-400"
        />
        <button
          onClick={create}
          disabled={busy}
          className="shrink-0 rounded-lg bg-teal-600 px-4 py-3 font-semibold text-teal-50 disabled:opacity-50 active:scale-[0.98]"
        >
          追加
        </button>
      </div>

      {error && (
        <p className="mb-3 rounded-lg border border-rose-400/40 bg-rose-950/40 px-3 py-2 text-sm text-rose-200">
          {error}
        </p>
      )}

      <p className="mb-2 text-[11px] text-emerald-200/40">
        改名すると、その場所に紐づく全プレイヤーの表示が一斉に変わります。
      </p>

      {places.length === 0 ? (
        <p className="py-10 text-center text-sm text-emerald-200/40">
          まだ場所がありません
        </p>
      ) : (
        <ul className="space-y-2">
          {places.map((pl) => (
            <li
              key={pl.id}
              className="flex items-center justify-between rounded-xl border border-emerald-400/20 bg-emerald-950/40 px-4 py-3"
            >
              <span className="font-semibold">{pl.name}</span>
              <div className="flex gap-3 text-sm">
                <button
                  onClick={() => rename(pl)}
                  disabled={busy}
                  className="text-emerald-300/80 active:opacity-60"
                >
                  改名
                </button>
                <button
                  onClick={() => remove(pl)}
                  disabled={busy}
                  className="text-rose-300/80 active:opacity-60"
                >
                  削除
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
