import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function PUT(req: Request, { params }: { params: { id: string } }) {
  try {
    if (!params?.id || isNaN(Number(params.id))) {
      return NextResponse.json(
        { error: "ID inválido" },
        { status: 400 }
      );
    }

    const id = Number(params.id);
    const body = await req.json();

    const prestador = await prisma.prestador.findUnique({
      where: { id },
      include: { user: true },
    });

    if (!prestador) {
      return NextResponse.json(
        { error: "Freelancer não encontrado" },
        { status: 404 }
      );
    }

    const updated = await prisma.prestador.update({
      where: { id },
      data: body,
      include: { user: true },
    });

    return NextResponse.json(updated, { status: 200 });
  } catch (error) {
    console.error("Erro ao atualizar freelancer:", error);
    return NextResponse.json(
      { error: "Erro interno ao atualizar freelancer" },
      { status: 500 }
    );
  }
}
