import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const prestadores = await prisma.prestador.findMany({
      include: { user: true },
    });

    return NextResponse.json(prestadores);
  } catch (error) {
    console.error("GET ERROR:", error);
    return NextResponse.json({ error: "Erro ao carregar freelancers." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const data = await req.json();
    const { name, email, password, cpf, cnpj, equipamento } = data;

    // cria o usuário
    const user = await prisma.user.create({
      data: {
        name,
        email,
        password,
        role: "PRESTADOR",
      },
    });

    // cria o prestador
    const prestador = await prisma.prestador.create({
      data: {
        cpf,
        cnpj,
        equipamento,
        userId: user.id,
      },
      include: { user: true },
    });

    return NextResponse.json(prestador, { status: 201 });
  } catch (error) {
    console.error("POST ERROR:", error);
    return NextResponse.json({ error: "Erro ao criar freelancer." }, { status: 500 });
  }
}
