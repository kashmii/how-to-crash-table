"use client";

import { useEffect, useState } from "react";
import type { Place, Player } from "@/app/lib/types";
import PlaceChips, { PlaceItem } from "./PlaceChips";

type Props = {
  player: Player;
  onUpdate: (p: Player) => void;
};

// プレイヤー詳細／着席者メニュー用の「同席場所」セクション（永続）。
// 追加・削除のみ（改名は /places 管理画面で行う）。
export default function PlayerPlaceSection({ player, onUpdate }: Props) {
  const [allPlaces, setAllPlaces] = useState<Place[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/places")
      .then((r) => r.json())
      .then(setAllPlaces)
      .catch(() => {});
  }, []);

  async function add(name: string) {
    setBusy(true);
    try {
      const res = await fetch(`/api/players/${player.id}/places`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      if (res.ok) {
        onUpdate(await res.json());
        // 新しい場所をサジェストにも反映
        if (!allPlaces.some((p) => p.name === name)) {
          fetch("/api/places")
            .then((r) => r.json())
            .then(setAllPlaces)
            .catch(() => {});
        }
      }
    } finally {
      setBusy(false);
    }
  }

  async function remove(item: PlaceItem) {
    if (!item.id) return;
    setBusy(true);
    try {
      const res = await fetch(
        `/api/players/${player.id}/places/${item.id}`,
        { method: "DELETE" }
      );
      if (res.ok) onUpdate(await res.json());
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <p className="mb-2 text-xs text-emerald-200/60">同席した場所</p>
      <PlaceChips
        value={player.places}
        suggestions={allPlaces.map((p) => p.name)}
        onAdd={add}
        onRemove={remove}
        disabled={busy}
        addCollapsed
      />
    </div>
  );
}
