"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { Player } from "@/app/lib/types";
import { colorFor } from "@/app/lib/typeStyle";
import PlayerDetailModal from "./PlayerDetailModal";

export default function PlayersPage() {
  const [players, setPlayers] = useState<Player[]>([]);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Player | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const id = setTimeout(() => {
      setLoading(true);
      setError("");
      const ctrl = new AbortController();
      const to = setTimeout(() => ctrl.abort(), 8000);
      fetch(`/api/players?q=${encodeURIComponent(query)}`, {
        signal: ctrl.signal,
      })
        .then((r) => {
          if (!r.ok) throw new Error(`HTTP ${r.status}`);
          return r.json();
        })
        .then((all: Player[]) => setPlayers(all))
        .catch((e: unknown) => {
          setError(
            e instanceof Error && e.name === "AbortError"
              ? "タイムアウト: サーバーから応答がありません"
              : "通信エラー: " + (e instanceof Error ? e.message : String(e))
          );
        })
        .finally(() => {
          clearTimeout(to);
          setLoading(false);
        });
    }, 150);
    return () => clearTimeout(id);
  }, [query]);

  function onUpdated(p: Player) {
    setPlayers((prev) => prev.map((x) => (x.id === p.id ? p : x)));
    setSelected(p);
  }

  return (
    <main className="flex flex-1 flex-col px-4 pt-3 pb-6">
      <header className="mb-3 flex items-center justify-between">
        <Link href="/" className="text-emerald-300/70 text-sm">
          ‹ ホーム
        </Link>
        <h1 className="font-bold">プレイヤーデータ</h1>
        <span className="text-xs text-emerald-200/50">{players.length}人</span>
      </header>

      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="ニックネームで検索"
        className="mb-4 w-full rounded-lg border border-emerald-400/30 bg-emerald-950/40 px-3 py-3 text-base outline-none focus:border-emerald-400"
      />

      {error ? (
        <p className="rounded-lg border border-rose-400/40 bg-rose-950/40 px-3 py-4 text-center text-sm text-rose-200">
          {error}
        </p>
      ) : loading && players.length === 0 ? (
        <p className="py-10 text-center text-sm text-emerald-200/40">読み込み中…</p>
      ) : players.length === 0 ? (
        <p className="py-10 text-center text-sm text-emerald-200/40">
          {query ? "該当するプレイヤーがいません" : "まだプレイヤーがいません"}
        </p>
      ) : (
        <ul className="space-y-2">
          {players.map((p) => {
            const c = colorFor(p.playerTypeId);
            return (
              <li key={p.id}>
                <button
                  onClick={() => setSelected(p)}
                  className="flex w-full items-center justify-between rounded-xl border border-emerald-400/20 bg-emerald-950/40 px-4 py-3 text-left active:bg-emerald-900/40"
                >
                  <div>
                    <p className="font-semibold">{p.nickname}</p>
                    {p.memo && (
                      <p className="mt-0.5 max-w-[200px] truncate text-xs text-emerald-200/40">
                        {p.memo}
                      </p>
                    )}
                  </div>
                  <span className={`shrink-0 rounded px-2 py-0.5 text-[10px] font-bold ${c.bg} ${c.text}`}>
                    {p.playerType.name}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {selected && (
        <PlayerDetailModal
          player={selected}
          onClose={() => setSelected(null)}
          onUpdate={onUpdated}
        />
      )}
    </main>
  );
}
