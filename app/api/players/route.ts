import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/app/lib/prisma";

// GET /api/players?q=searchTerm  — list players (optionally filtered by nickname)
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim();
  const players = await prisma.player.findMany({
    where: q
      ? { nickname: { contains: q, mode: "insensitive" } }
      : undefined,
    include: { playerType: true },
    orderBy: { updatedAt: "desc" },
  });
  return NextResponse.json(players);
}

// POST /api/players  — create a new player
export async function POST(req: NextRequest) {
  const body = await req.json();
  const nickname = (body.nickname ?? "").trim();
  const playerTypeId = Number(body.playerTypeId);
  const memo = (body.memo ?? "").trim();

  if (!nickname) {
    return NextResponse.json({ error: "ニックネームは必須です" }, { status: 400 });
  }
  if (!playerTypeId) {
    return NextResponse.json({ error: "タイプを選択してください" }, { status: 400 });
  }

  const existing = await prisma.player.findUnique({ where: { nickname } });
  if (existing) {
    return NextResponse.json(
      { error: "そのニックネームは既に登録されています" },
      { status: 409 }
    );
  }

  const player = await prisma.player.create({
    data: { nickname, playerTypeId, memo },
    include: { playerType: true },
  });
  return NextResponse.json(player, { status: 201 });
}
