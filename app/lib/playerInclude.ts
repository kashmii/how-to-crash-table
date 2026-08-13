import type { Prisma } from '@prisma/client';

// プレイヤー取得時の共通 include（タイプ＋場所）
export const playerInclude = {
  playerType: true,
  places: { include: { place: true }, orderBy: { place: { name: 'asc' } } },
} satisfies Prisma.PlayerInclude;

type PlayerWithRelations = Prisma.PlayerGetPayload<{
  include: typeof playerInclude;
}>;

// 中間テーブル(PlayerPlace)を平らにして places: {id,name}[] にして返す
export function formatPlayer(p: PlayerWithRelations) {
  return {
    id: p.id,
    nickname: p.nickname,
    playerTypeId: p.playerTypeId,
    memo: p.memo,
    exploitStrategy: p.exploitStrategy,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
    playerType: p.playerType,
    places: p.places.map((pp) => ({ id: pp.place.id, name: pp.place.name })),
  };
}
