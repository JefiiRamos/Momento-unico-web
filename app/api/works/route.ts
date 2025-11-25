import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET() {
  const works = await prisma.work.findMany();
  return NextResponse.json(works);
}

export async function POST(req: Request) {
  const data = await req.json();
  const work = await prisma.work.create({ data });
  return NextResponse.json(work);
}
