import { NextResponse } from 'next/server';
import { prisma } from '@/app/lib/prisma';

// 表示順（系統の似たものを近くに、不明・未分類を末尾に）
// 1:ルースパッシブ 2:コーリングステーション 3:タイトパッシブ
// 4:TAG/ABC 5:LAG 6:マニアック 8:初心者 7:不明・未分類
const DISPLAY_ORDER = [1, 2, 3, 4, 5, 6, 8, 7];

export async function GET() {
  const types = await prisma.playerType.findMany();
  const rank = (id: number) => {
    const i = DISPLAY_ORDER.indexOf(id);
    return i === -1 ? Number.MAX_SAFE_INTEGER : i;
  };
  types.sort((a, b) => rank(a.id) - rank(b.id));
  return NextResponse.json(types);
}
