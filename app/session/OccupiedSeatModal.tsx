'use client';

import { useState } from 'react';
import type { Player, PlayerType } from '@/app/lib/types';
import { colorFor } from '@/app/lib/typeStyle';
import Modal from '@/app/components/Modal';
import PlayerPlaceSection from '@/app/components/PlayerPlaceSection';
import StrategyView from '@/app/components/StrategyView';

type Props = {
  player: Player;
  types: PlayerType[];
  onClose: () => void;
  onUpdate: (p: Player) => void;
  onRemove: () => void;
};

type View = 'menu' | 'type' | 'exploit' | 'memo' | 'places';

export default function OccupiedSeatModal({
  player,
  types,
  onClose,
  onUpdate,
  onRemove,
}: Props) {
  const [view, setView] = useState<View>('menu');
  const [memo, setMemo] = useState(player.memo);
  const [saving, setSaving] = useState(false);
  const c = colorFor(player.playerTypeId);

  async function patch(data: { playerTypeId?: number; memo?: string }) {
    setSaving(true);
    const res = await fetch(`/api/players/${player.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    setSaving(false);
    if (res.ok) onUpdate(await res.json());
  }

  return (
    <Modal onClose={onClose} title={player.nickname}>
      <div className="mb-4 flex items-center gap-2">
        <span
          className={`rounded-full px-3 py-1 text-xs font-bold ${c.bg} ${c.text}`}
        >
          {player.playerType.name}
        </span>
      </div>

      {view === 'menu' && (
        <div className="space-y-2">
          <MenuButton onClick={() => setView('exploit')} accent>
            ⚔ エクスプロイト戦略
          </MenuButton>
          <MenuButton onClick={() => setView('type')}>タイプを変更</MenuButton>
          <MenuButton onClick={() => setView('memo')}>
            メモ {player.memo ? '（あり）' : ''}
          </MenuButton>
          <MenuButton onClick={() => setView('places')}>
            同席した場所{' '}
            {player.places.length ? `（${player.places.length}）` : ''}
          </MenuButton>
          <MenuButton onClick={onRemove} danger>
            座席から外す
          </MenuButton>
        </div>
      )}

      {view === 'exploit' && (
        <div>
          <div className="rounded-xl border border-emerald-400/20 bg-emerald-950/50 p-4 text-sm text-emerald-50">
            <StrategyView
              text={player.exploitStrategy || player.playerType.exploitStrategy}
            />
          </div>
          {player.memo && (
            <div className="mt-3 rounded-xl border border-amber-400/20 bg-amber-950/20 p-3 text-xs text-amber-100/80">
              <span className="font-semibold">メモ: </span>
              {player.memo}
            </div>
          )}
          <BackButton onClick={() => setView('menu')} />
        </div>
      )}

      {view === 'type' && (
        <div>
          <div className="grid grid-cols-2 gap-2">
            {types.map((t) => {
              const tc = colorFor(t.id);
              const sel = t.id === player.playerTypeId;
              return (
                <button
                  key={t.id}
                  disabled={saving}
                  onClick={async () => {
                    await patch({ playerTypeId: t.id });
                    setView('menu');
                  }}
                  className={`rounded-lg px-2 py-3 text-left text-xs ${
                    sel
                      ? `${tc.bg} ${tc.text} font-bold ring-2 ${tc.ring}`
                      : 'bg-emerald-950/50 text-emerald-100/80 border border-emerald-400/20'
                  }`}
                >
                  {t.name}
                </button>
              );
            })}
          </div>
          <BackButton onClick={() => setView('menu')} />
        </div>
      )}

      {view === 'memo' && (
        <div>
          <textarea
            value={memo}
            onChange={(e) => setMemo(e.target.value)}
            rows={5}
            autoFocus
            placeholder="このプレイヤーについてのメモ"
            className="w-full rounded-lg border border-emerald-400/30 bg-emerald-950/40 px-3 py-2 text-sm outline-none focus:border-emerald-400"
          />
          <button
            disabled={saving}
            onClick={async () => {
              await patch({ memo });
              setView('menu');
            }}
            className="mt-3 w-full rounded-lg bg-emerald-500 py-3 font-bold text-emerald-950 disabled:opacity-50 active:scale-[0.98]"
          >
            {saving ? '保存中…' : 'メモを保存'}
          </button>
          <BackButton onClick={() => setView('menu')} />
        </div>
      )}

      {view === 'places' && (
        <div>
          <PlayerPlaceSection player={player} onUpdate={onUpdate} />
          <BackButton onClick={() => setView('menu')} />
        </div>
      )}
    </Modal>
  );
}

function MenuButton({
  children,
  onClick,
  accent,
  danger,
}: {
  children: React.ReactNode;
  onClick: () => void;
  accent?: boolean;
  danger?: boolean;
}) {
  const cls = accent
    ? 'bg-emerald-500 text-emerald-950 font-bold'
    : danger
      ? 'border border-rose-400/30 bg-rose-950/30 text-rose-200'
      : 'border border-emerald-400/20 bg-emerald-950/40 text-emerald-100';
  return (
    <button
      onClick={onClick}
      className={`w-full rounded-xl px-4 py-4 text-left active:scale-[0.98] transition ${cls}`}
    >
      {children}
    </button>
  );
}

function BackButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="mt-4 text-sm text-emerald-300/60 active:opacity-60"
    >
      ‹ 戻る
    </button>
  );
}
