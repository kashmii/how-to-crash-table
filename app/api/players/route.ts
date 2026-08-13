import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/app/lib/prisma';
import { playerInclude, formatPlayer } from '@/app/lib/playerInclude';
import { generateExploitStrategy } from '@/app/lib/generateStrategy';

// GET /api/players?q=nickname&placeId=xxx  — list players (filter by nickname and/or place)
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get('q')?.trim();
  const placeId = req.nextUrl.searchParams.get('placeId')?.trim();

  const players = await prisma.player.findMany({
    where: {
      ...(q ? { nickname: { contains: q, mode: 'insensitive' } } : {}),
      ...(placeId ? { places: { some: { placeId } } } : {}),
    },
    include: playerInclude,
    orderBy: { updatedAt: 'desc' },
  });
  return NextResponse.json(players.map(formatPlayer));
}

// POST /api/players  — create a new player (optionally with initial place names)
export async function POST(req: NextRequest) {
  const body = await req.json();
  const nickname = (body.nickname ?? '').trim();
  const playerTypeId = Number(body.playerTypeId);
  const memo = (body.memo ?? '').trim();
  const placeNames: string[] = Array.isArray(body.placeNames)
    ? body.placeNames.map((n: unknown) => String(n).trim()).filter(Boolean)
    : [];

  if (!nickname) {
    return NextResponse.json(
      { error: 'ニックネームは必須です' },
      { status: 400 },
    );
  }
  if (!playerTypeId) {
    return NextResponse.json(
      { error: 'タイプを選択してください' },
      { status: 400 },
    );
  }

  const existing = await prisma.player.findUnique({ where: { nickname } });
  if (existing) {
    return NextResponse.json(
      { error: 'そのニックネームは既に登録されています' },
      { status: 409 },
    );
  }

  // 場所名 → Place を upsert して紐付け（既存はそのまま、無ければ作成）
  const uniqueNames = [...new Set(placeNames)];
  const places = await Promise.all(
    uniqueNames.map((name) =>
      prisma.place.upsert({ where: { name }, update: {}, create: { name } }),
    ),
  );

  let player = await prisma.player.create({
    data: {
      nickname,
      playerTypeId,
      memo,
      places: { create: places.map((pl) => ({ placeId: pl.id })) },
    },
    include: playerInclude,
  });

  // 登録時にメモがあれば、その場で個別戦略を生成して保存
  // （メモが無ければ空のまま → 詳細画面ではタイプ既定戦略にフォールバック）
  if (memo) {
    try {
      const exploitStrategy = await generateExploitStrategy({
        nickname: player.nickname,
        memo: player.memo,
        playerType: player.playerType,
      });
      if (exploitStrategy) {
        player = await prisma.player.update({
          where: { id: player.id },
          data: { exploitStrategy },
          include: playerInclude,
        });
      }
    } catch (err) {
      // 生成に失敗しても登録は成立させる（戦略欄はフォールバック表示）
      console.error('戦略生成に失敗しました:', err);
    }
  }

  return NextResponse.json(formatPlayer(player), { status: 201 });
}
