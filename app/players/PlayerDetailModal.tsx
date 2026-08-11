"use client";

import { useEffect, useState } from "react";
import type { Player, PlayerType } from "@/app/lib/types";
import { colorFor } from "@/app/lib/typeStyle";
import Modal from "@/app/components/Modal";
import PlayerPlaceSection from "@/app/components/PlayerPlaceSection";
import StrategyView from "@/app/components/StrategyView";

type Props = {
  player: Player;
  onClose: () => void;
  onUpdate: (p: Player) => void;
};

export default function PlayerDetailModal({ player, onClose, onUpdate }: Props) {
  const [types, setTypes] = useState<PlayerType[]>([]);
  const [memo, setMemo] = useState(player.memo);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/player-types")
      .then((r) => r.json())
      .then(setTypes)
      .catch(() => {});
  }, []);

  async function patch(data: { playerTypeId?: number; memo?: string }) {
    setSaving(true);
    const res = await fetch(`/api/players/${player.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    setSaving(false);
    if (res.ok) onUpdate(await res.json());
  }

  return (
    <Modal onClose={onClose} title={player.nickname}>
      <div className="space-y-4">
        <div>
          <p className="mb-2 text-xs text-emerald-200/60">タイプ</p>
          <div className="grid grid-cols-2 gap-2">
            {types.map((t) => {
              const tc = colorFor(t.id);
              const sel = t.id === player.playerTypeId;
              return (
                <button
                  key={t.id}
                  disabled={saving}
                  onClick={() => patch({ playerTypeId: t.id })}
                  className={`rounded-lg px-2 py-2.5 text-left text-xs ${
                    sel
                      ? `${tc.bg} ${tc.text} font-bold ring-2 ${tc.ring}`
                      : "bg-emerald-950/50 text-emerald-100/80 border border-emerald-400/20"
                  }`}
                >
                  {t.name}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between">
            <p className="text-xs text-emerald-200/60">エクスプロイト戦略</p>
            {player.exploitStrategy ? (
              <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] text-emerald-300/80">
                AI生成
              </span>
            ) : (
              <span className="rounded-full bg-emerald-950/60 px-2 py-0.5 text-[10px] text-emerald-200/40">
                タイプ既定
              </span>
            )}
          </div>
          <div className="rounded-xl border border-emerald-400/20 bg-emerald-950/50 p-3 text-sm">
            {saving ? (
              <span className="flex items-center gap-2 text-emerald-200/60">
                <span className="h-3 w-3 animate-spin rounded-full border-2 border-emerald-400/30 border-t-emerald-400" />
                AI が戦略を生成中…
              </span>
            ) : (
              <StrategyView
                text={player.exploitStrategy || player.playerType.exploitStrategy}
              />
            )}
          </div>
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between">
            <p className="text-xs text-emerald-200/60">メモ</p>
            {!editing && (
              <button
                onClick={() => setEditing(true)}
                className="text-xs text-emerald-300/70"
              >
                編集
              </button>
            )}
          </div>
          {editing ? (
            <div>
              <textarea
                value={memo}
                onChange={(e) => setMemo(e.target.value)}
                rows={4}
                className="w-full rounded-lg border border-emerald-400/30 bg-emerald-950/40 px-3 py-2 text-sm outline-none focus:border-emerald-400"
              />
              <button
                disabled={saving}
                onClick={async () => {
                  await patch({ memo });
                  setEditing(false);
                }}
                className="mt-2 w-full rounded-lg bg-emerald-500 py-2.5 font-bold text-emerald-950 disabled:opacity-50"
              >
                保存
              </button>
            </div>
          ) : (
            <p className="rounded-xl border border-emerald-400/20 bg-emerald-950/40 p-3 text-sm text-emerald-100/90 min-h-[3rem]">
              {player.memo || (
                <span className="text-emerald-200/30">メモなし</span>
              )}
            </p>
          )}
        </div>

        <PlayerPlaceSection player={player} onUpdate={onUpdate} />

        <p className="text-center text-[11px] text-emerald-200/30">
          最終更新: {new Date(player.updatedAt).toLocaleString("ja-JP")}
        </p>
      </div>
    </Modal>
  );
}
