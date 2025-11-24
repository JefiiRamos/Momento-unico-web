import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const prestadores = await prisma.prestador.findMany({
      include: { user: true },
    });

    return NextResponse.json(prestadores, { status: 200 });
  } catch (error) {
    console.error("Erro ao carregar freelancers:", error);
    return NextResponse.json(
      { error: "Erro ao carregar freelancers." },
      { status: 500 }
    );
  }
}
