import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";

export async function POST(req: Request) {
  try {
    console.log("📥 [LOGIN] Requisição recebida");

    const body = await req.json();
    console.log("📩 [LOGIN] Body recebido:", body);

    const { email, password } = body;

    if (!email || !password) {
      console.warn("⚠️ [LOGIN] Campos faltando:", { email, password });
      return NextResponse.json(
        { success: false, message: "Email e senha são obrigatórios." },
        { status: 400 }
      );
    }

    console.log("🔎 [LOGIN] Buscando usuário com email:", email);

    const user = await prisma.user.findUnique({
      where: { email },
      include: { prestador: true },
    });

    console.log("📘 [LOGIN] Resultado da busca do usuário:", user);

    if (!user) {
      console.warn("❌ [LOGIN] Usuário não encontrado:", email);
      return NextResponse.json(
        { success: false, message: "Usuário não encontrado." },
        { status: 400 }
      );
    }

    console.log("🔐 [LOGIN] Validando senha...");

    const isValid = await bcrypt.compare(password, user.password);

    console.log("🔍 [LOGIN] Resultado da validação da senha:", isValid);

    if (!isValid) {
      console.warn("❌ [LOGIN] Senha incorreta para usuário:", email);
      return NextResponse.json(
        { success: false, message: "Senha incorreta." },
        { status: 400 }
      );
    }

    console.log("✅ [LOGIN] Login realizado com sucesso! Usuário:", {
      id: user.id,
      role: user.role,
      email: user.email,
    });

    return NextResponse.json({
      success: true,
      message: "Login realizado com sucesso!",
      role: user.role,
      userId: user.id,
    });

  } catch (error) {
    console.error("🔥 [LOGIN] Erro inesperado no login:", error);
    return NextResponse.json(
      { success: false, message: "Erro interno no servidor." },
      { status: 500 }
    );
  }
}
