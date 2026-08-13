import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/app/lib/prisma';
import { playerInclude, formatPlayer } from '@/app/lib/playerInclude';

// DELETE /api/players/[id]/places/[placeId]  — unlink a place from the player
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string; placeId: string }> },
) {
  const { id: playerId, placeId } = await params;

  await prisma.playerPlace.deleteMany({ where: { playerId, placeId } });

  const player = await prisma.player.findUnique({
    where: { id: playerId },
    include: playerInclude,
  });
  return NextResponse.json(player ? formatPlayer(player) : null);
}
