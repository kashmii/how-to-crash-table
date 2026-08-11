import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/app/lib/prisma";
import { playerInclude, formatPlayer } from "@/app/lib/playerInclude";
import { generateExploitStrategy } from "@/app/lib/generateStrategy";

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

  const memoChanged = body.memo !== undefined;
  const typeChanged = body.playerTypeId !== undefined;

  if (typeChanged) data.playerTypeId = Number(body.playerTypeId);
  if (memoChanged) data.memo = String(body.memo);

  // まずメモ・タイプを保存
  let player = await prisma.player.update({
    where: { id },
    data,
    include: playerInclude,
  });

  // メモまたはタイプが変わったら、Claude で個別戦略を再生成して保存
  if (memoChanged || typeChanged) {
    try {
      const exploitStrategy = await generateExploitStrategy({
        nickname: player.nickname,
        memo: player.memo,
        playerType: player.playerType,
      });
      if (exploitStrategy) {
        player = await prisma.player.update({
          where: { id },
          data: { exploitStrategy },
          include: playerInclude,
        });
      }
    } catch (err) {
      // 生成に失敗してもメモ・タイプの保存は成立させる（戦略欄はフォールバック表示）
      console.error("戦略生成に失敗しました:", err);
    }
  }

  return NextResponse.json(formatPlayer(player));
}
