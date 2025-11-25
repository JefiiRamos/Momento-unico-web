import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function PUT(req: Request, { params }: any) {
  const data = await req.json();

  const work = await prisma.work.update({
    where: { id: params.id },
    data,
  });

  return NextResponse.json(work);
}

export async function DELETE(req: Request, { params }: any) {
  await prisma.work.delete({
    where: { id: params.id },
  });

  return NextResponse.json({ message: "Deleted" });
}
