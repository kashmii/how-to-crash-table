import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/app/lib/prisma";
import { playerInclude, formatPlayer } from "@/app/lib/playerInclude";

// GET /api/players/[id]
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const player = await prisma.player.findUnique({
    where: { id },
    include: playerInclude,
  });
  if (!player) {
    return NextResponse.json({ error: "見つかりません" }, { status: 404 });
  }
  return NextResponse.json(formatPlayer(player));
}

// PATCH /api/players/[id]  — update type and/or memo
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json();
  const data: { playerTypeId?: number; memo?: string } = {};

  if (body.playerTypeId !== undefined) data.playerTypeId = Number(body.playerTypeId);
  if (body.memo !== undefined) data.memo = String(body.memo);

  const player = await prisma.player.update({
    where: { id },
    data,
    include: playerInclude,
  });
  return NextResponse.json(formatPlayer(player));
}
