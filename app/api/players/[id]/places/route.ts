import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/app/lib/prisma';
import { playerInclude, formatPlayer } from '@/app/lib/playerInclude';

// POST /api/players/[id]/places  — link a place to the player.
// body: { placeId } (既存場所) または { name } (無ければ作成して紐付け)
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id: playerId } = await params;
  const body = await req.json();

  let placeId: string | undefined = body.placeId
    ? String(body.placeId)
    : undefined;

  if (!placeId) {
    const name = (body.name ?? '').trim();
    if (!name) {
      return NextResponse.json(
        { error: '場所を選択するか名前を入力してください' },
        { status: 400 },
      );
    }
    const place = await prisma.place.upsert({
      where: { name },
      update: {},
      create: { name },
    });
    placeId = place.id;
  }

  const exists = await prisma.playerPlace.findUnique({
    where: { playerId_placeId: { playerId, placeId } },
  });
  if (exists) {
    return NextResponse.json(
      { error: 'この場所は既に紐付けられています' },
      { status: 409 },
    );
  }

  await prisma.playerPlace.create({ data: { playerId, placeId } });

  const player = await prisma.player.findUnique({
    where: { id: playerId },
    include: playerInclude,
  });
  return NextResponse.json(player ? formatPlayer(player) : null, {
    status: 201,
  });
}
