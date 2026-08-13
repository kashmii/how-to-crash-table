'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Player, PlayerType } from '@/app/lib/types';
import { colorFor } from '@/app/lib/typeStyle';
import Modal from '@/app/components/Modal';
import EmptySeatModal from './EmptySeatModal';
import OccupiedSeatModal from './OccupiedSeatModal';

const SEAT_COUNT = 9;
const STORAGE_KEY = 'pst.currentSeats';
const HERO_KEY = 'pst.heroSeat';

// ディーラー位置（テーブル下部中央・固定。プレイヤーは座れない）
const DEALER_POS = { top: '86%', left: '50%' };

// 座席位置（％）。横長スタジアム型テーブル。
// ディーラー下部中央 → 両脇2人 / 左右の半円2人ずつ / 対面の直線に3人 ＝最大9人。
// 慣例に従い、配列の先頭=シート1=ディーラーの左隣（下部左）から時計回りに
// シート9=ディーラーの右隣（下部右）まで並べる。
const SEAT_POS: { top: string; left: string }[] = [
  { top: '87%', left: '34%' }, // 1: ディーラーの左隣（下部左）
  { top: '65%', left: '9%' }, // 2: 左の半円・下
  { top: '35%', left: '9%' }, // 3: 左の半円・上
  { top: '12%', left: '32%' }, // 4: 対面（上）の直線・左
  { top: '12%', left: '50%' }, // 5: 対面（上）の直線・中央
  { top: '12%', left: '68%' }, // 6: 対面（上）の直線・右
  { top: '35%', left: '91%' }, // 7: 右の半円・上
  { top: '65%', left: '91%' }, // 8: 右の半円・下
  { top: '87%', left: '66%' }, // 9: ディーラーの右隣（下部右）
];

export default function SessionPage() {
  const router = useRouter();
  const [seats, setSeats] = useState<(string | null)[]>(
    Array(SEAT_COUNT).fill(null),
  );
  const [players, setPlayers] = useState<Record<string, Player>>({});
  const [types, setTypes] = useState<PlayerType[]>([]);
  const [activeSeat, setActiveSeat] = useState<number | null>(null);
  const [heroSeat, setHeroSeat] = useState<number | null>(null);
  const [heroMenuOpen, setHeroMenuOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);

  // 初期ロード：座席（localStorage）とタイプマスター
  useEffect(() => {
    let saved: (string | null)[] = Array(SEAT_COUNT).fill(null);
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) saved = parsed;
      }
    } catch {
      // localStorage が使えない / 壊れている場合は空席で続行
    }
    setSeats(saved);

    try {
      const rawHero = localStorage.getItem(HERO_KEY);
      if (rawHero !== null) {
        const h = Number(rawHero);
        if (Number.isInteger(h) && h >= 0 && h < SEAT_COUNT) setHeroSeat(h);
      }
    } catch {
      // 無視して未選択のまま
    }

    fetch('/api/player-types')
      .then((r) => r.json())
      .then(setTypes)
      .catch(() => {});

    const ids = saved.filter((x): x is string => !!x);
    if (ids.length) {
      fetch('/api/players')
        .then((r) => r.json())
        .then((all: Player[]) => {
          const map: Record<string, Player> = {};
          for (const p of all) map[p.id] = p;
          setPlayers(map);

          // 一覧から削除済みのプレイヤーIDが座席に残っていたら空席に戻す
          // （着席人数の表示ズレと、EmptySeatModal の除外リスト汚染を防ぐ）
          const cleaned = saved.map((pid) => (pid && map[pid] ? pid : null));
          if (cleaned.some((pid, i) => pid !== saved[i])) {
            setSeats(cleaned);
            try {
              localStorage.setItem(STORAGE_KEY, JSON.stringify(cleaned));
            } catch {
              // 書き込めなくても画面上の配置は維持する
            }
          }
        })
        .catch(() => {});
    }
    setLoaded(true);
  }, []);

  const persist = useCallback((next: (string | null)[]) => {
    setSeats(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // 書き込めなくても画面上の配置は維持する
    }
  }, []);

  const persistHero = useCallback((idx: number | null) => {
    setHeroSeat(idx);
    try {
      if (idx === null) localStorage.removeItem(HERO_KEY);
      else localStorage.setItem(HERO_KEY, String(idx));
    } catch {
      // 書き込めなくても画面上の状態は維持する
    }
  }, []);

  // 座席タップの分岐：自分の席が未選択ならまず自分の席を決める
  const onSeatTap = useCallback(
    (i: number) => {
      if (heroSeat === null) {
        // 自分の席に既に対戦相手が居たら外してから自分の席にする
        if (seats[i]) {
          const next = [...seats];
          next[i] = null;
          persist(next);
        }
        persistHero(i);
        return;
      }
      if (i === heroSeat) {
        setHeroMenuOpen(true);
        return;
      }
      setActiveSeat(i);
    },
    [heroSeat, seats, persist, persistHero],
  );

  const seatPlayer = useCallback(
    (seatIdx: number, player: Player) => {
      setPlayers((prev) => ({ ...prev, [player.id]: player }));
      const next = [...seats];
      next[seatIdx] = player.id;
      persist(next);
      setActiveSeat(null);
    },
    [seats, persist],
  );

  const removeFromSeat = useCallback(
    (seatIdx: number) => {
      const next = [...seats];
      next[seatIdx] = null;
      persist(next);
      setActiveSeat(null);
    },
    [seats, persist],
  );

  const updatePlayer = useCallback((p: Player) => {
    setPlayers((prev) => ({ ...prev, [p.id]: p }));
  }, []);

  const resetTable = useCallback(() => {
    if (
      confirm(
        'テーブルを全てクリアして自分の席選択からやり直しますか？（プレイヤーデータは残ります）',
      )
    ) {
      persist(Array(SEAT_COUNT).fill(null));
      persistHero(null);
    }
  }, [persist, persistHero]);

  const seatedIds = seats.filter((x): x is string => !!x);
  const activePlayer =
    activeSeat !== null && seats[activeSeat]
      ? players[seats[activeSeat]!]
      : null;

  return (
    <main className="flex flex-1 flex-col px-4 pt-3 pb-6">
      <header className="flex items-center justify-between">
        <button
          onClick={() => {
            if (confirm('ホームに戻りますか？')) router.push('/');
          }}
          className="text-emerald-300/70 text-sm active:opacity-60"
        >
          ‹ ホーム
        </button>
        <span className="text-sm text-emerald-200/60">
          着席 {seatedIds.length} 人
        </span>
        <button
          onClick={resetTable}
          className="text-rose-300/70 text-sm active:opacity-60"
        >
          クリア
        </button>
      </header>

      {loaded && heroSeat === null && (
        <div className="mt-3 rounded-xl border border-amber-400/40 bg-amber-500/15 px-4 py-3 text-center text-sm font-semibold text-amber-100">
          まず自分の座席をタップしてください
        </div>
      )}

      {/* テーブル（横長スタジアム型） */}
      <div className="relative mx-auto mt-6 aspect-[3/2] w-full max-w-xl">
        {/* フェルト（ピル型） */}
        <div className="absolute inset-x-[6%] inset-y-[16%] rounded-full border-[6px] border-emerald-950 bg-emerald-800/70 shadow-inner" />
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-emerald-300/30 text-xs tracking-widest">
            TABLE
          </span>
        </div>

        {/* ディーラー（固定・着席不可） */}
        <div
          style={{ top: DEALER_POS.top, left: DEALER_POS.left }}
          className="absolute z-10 -translate-x-1/2 -translate-y-1/2 flex h-14 w-14 flex-col items-center justify-center rounded-full border-2 border-slate-300/60 bg-slate-700 text-slate-100 text-[9px] font-bold shadow"
        >
          <span className="text-base leading-none">D</span>
          <span className="opacity-80">ディーラー</span>
        </div>

        {seats.map((pid, i) => {
          const p = pid ? players[pid] : null;
          const pos = SEAT_POS[i];
          const isHero = i === heroSeat;
          const selecting = heroSeat === null;
          return (
            <button
              key={i}
              onClick={() => onSeatTap(i)}
              style={{ top: pos.top, left: pos.left }}
              className="absolute -translate-x-1/2 -translate-y-1/2 flex h-16 w-16 flex-col items-center justify-center rounded-full text-[10px] leading-tight"
            >
              {isHero ? (
                <span className="flex h-16 w-16 flex-col items-center justify-center rounded-full bg-amber-400 text-amber-950 font-bold shadow ring-2 ring-amber-200">
                  <span className="text-lg leading-none">★</span>
                  <span>自分</span>
                </span>
              ) : p ? (
                <span
                  className={`flex h-16 w-16 flex-col items-center justify-center rounded-full ring-2 ${
                    colorFor(p.playerTypeId).bg
                  } ${colorFor(p.playerTypeId).ring} ${
                    colorFor(p.playerTypeId).text
                  } font-semibold shadow`}
                >
                  <span className="px-1 truncate max-w-[58px] text-center font-bold">
                    {p.nickname}
                  </span>
                  <span className="opacity-80">
                    {colorFor(p.playerTypeId).label}
                  </span>
                </span>
              ) : (
                <span
                  className={`flex h-16 w-16 items-center justify-center rounded-full border-2 border-dashed text-2xl ${
                    selecting
                      ? 'border-amber-300/70 text-amber-200/80'
                      : 'border-emerald-400/40 text-emerald-300/50'
                  }`}
                >
                  +
                </span>
              )}
              <span className="absolute -bottom-4 text-emerald-200/40 text-[9px]">
                #{i + 1}
              </span>
            </button>
          );
        })}
      </div>

      <p className="mt-8 text-center text-xs text-emerald-200/40">
        {heroSeat === null
          ? '自分が座っている席をタップ'
          : '空席をタップで対戦相手を登録・呼び出し / ★自分の席で席変更'}
      </p>

      {/* モーダル */}
      {activeSeat !== null && !activePlayer && loaded && (
        <EmptySeatModal
          types={types}
          excludeIds={seatedIds}
          onClose={() => setActiveSeat(null)}
          onSeat={(player) => seatPlayer(activeSeat, player)}
        />
      )}

      {activeSeat !== null && activePlayer && (
        <OccupiedSeatModal
          player={activePlayer}
          types={types}
          onClose={() => setActiveSeat(null)}
          onUpdate={updatePlayer}
          onRemove={() => removeFromSeat(activeSeat)}
        />
      )}

      {heroMenuOpen && (
        <Modal title="自分の座席" onClose={() => setHeroMenuOpen(false)}>
          <div className="space-y-2">
            <button
              onClick={() => {
                persistHero(null);
                setHeroMenuOpen(false);
              }}
              className="w-full rounded-xl border border-amber-400/30 bg-amber-500/15 px-4 py-4 text-left font-semibold text-amber-100 active:scale-[0.98]"
            >
              自分の座席を選び直す
            </button>
            <button
              onClick={() => setHeroMenuOpen(false)}
              className="w-full rounded-xl border border-emerald-400/20 bg-emerald-950/40 px-4 py-4 text-left text-emerald-100 active:scale-[0.98]"
            >
              閉じる
            </button>
          </div>
        </Modal>
      )}
    </main>
  );
}
