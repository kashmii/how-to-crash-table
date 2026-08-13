import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/app/lib/prisma';

// PATCH /api/places/[id]  — rename a place (反映は紐づく全プレイヤーに及ぶ)
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const body = await req.json();
  const name = (body.name ?? '').trim();
  if (!name) {
    return NextResponse.json(
      { error: '場所名を入力してください' },
      { status: 400 },
    );
  }

  const dup = await prisma.place.findUnique({ where: { name } });
  if (dup && dup.id !== id) {
    return NextResponse.json(
      { error: '同じ名前の場所が既に存在します' },
      { status: 409 },
    );
  }

  const place = await prisma.place.update({ where: { id }, data: { name } });
  return NextResponse.json(place);
}

// DELETE /api/places/[id]  — delete a place (紐づく PlayerPlace は Cascade で消える)
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  await prisma.place.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
