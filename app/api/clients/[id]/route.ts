export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;
export const preferredRegion = "auto";

import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    if (!id || isNaN(Number(id))) {
      return NextResponse.json({ error: "ID inválido" }, { status: 400 });
    }

    const numericId = Number(id);
    const body = await req.json();

    // Verificar se o cliente existe
    const client = await prisma.user.findUnique({
      where: { id: numericId },
    });

    if (!client) {
      return NextResponse.json(
        { error: "Cliente não encontrado" },
        { status: 404 }
      );
    }

    // Verificar se o cliente tem role CLIENTE
    if (client.role !== "CLIENTE") {
      return NextResponse.json(
        { error: "Usuário não é um cliente" },
        { status: 400 }
      );
    }

    // Preparar dados para atualização
    const userData: any = {};
    if (body.name !== undefined) userData.name = body.name;
    if (body.email !== undefined) userData.email = body.email;
    if (body.phone !== undefined) userData.phone = body.phone;
    
    // Se houver senha, validar e fazer hash
    if (body.password !== undefined && body.password !== null && body.password !== '') {
      // Validar senha forte
      if (body.password.length < 8) {
        return NextResponse.json(
          { error: 'A senha deve ter no mínimo 8 caracteres' },
          { status: 400 }
        );
      }

      // Verifica se tem pelo menos uma letra maiúscula
      if (!/[A-Z]/.test(body.password)) {
        return NextResponse.json(
          { error: 'A senha deve conter pelo menos uma letra maiúscula' },
          { status: 400 }
        );
      }

      // Verifica se tem pelo menos um número
      if (!/[0-9]/.test(body.password)) {
        return NextResponse.json(
          { error: 'A senha deve conter pelo menos um número' },
          { status: 400 }
        );
      }

      // Verifica se tem pelo menos um caractere especial
      if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(body.password)) {
        return NextResponse.json(
          { error: 'A senha deve conter pelo menos um caractere especial (!@#$%^&* etc.)' },
          { status: 400 }
        );
      }

      // Hash da senha
      userData.password = await bcrypt.hash(body.password, 10);
    }

    // Atualizar o cliente
    const updatedClient = await prisma.user.update({
      where: { id: numericId },
      data: userData,
    });

    return NextResponse.json(updatedClient, { status: 200 });
  } catch (error: any) {
    console.error("PUT /api/clients/[id] error:", error);

    if (error.code === "P2002") {
      return NextResponse.json(
        { error: "Email já está em uso por outro usuário" },
        { status: 400 }
      );
    }

    if (error.code === "P2025") {
      return NextResponse.json(
        { error: "Cliente não encontrado" },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { error: "Erro interno ao atualizar cliente" },
      { status: 500 }
    );
  }
}
