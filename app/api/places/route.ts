import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/app/lib/prisma';

// GET /api/places  — list all places (for filter dropdown / selection)
export async function GET() {
  const places = await prisma.place.findMany({ orderBy: { name: 'asc' } });
  return NextResponse.json(places);
}

// POST /api/places  — create a new place
export async function POST(req: NextRequest) {
  const body = await req.json();
  const name = (body.name ?? '').trim();
  if (!name) {
    return NextResponse.json(
      { error: '場所名を入力してください' },
      { status: 400 },
    );
  }

  const existing = await prisma.place.findUnique({ where: { name } });
  if (existing) {
    // 既存ならそれを返す（重複作成を避ける）
    return NextResponse.json(existing, { status: 200 });
  }

  const place = await prisma.place.create({ data: { name } });
  return NextResponse.json(place, { status: 201 });
}
