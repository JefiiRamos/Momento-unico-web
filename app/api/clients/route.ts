export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;
export const preferredRegion = "auto";

import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const clients = await prisma.user.findMany({
      where: {
        role: "CLIENTE",
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        createdAt: true,
      },
    });

    console.log("GET /api/clients → clientes encontrados:", clients.length);

    return Response.json(clients);

  } catch (error) {
    console.error("GET /api/clients error:", error);
    return Response.json({ error: "Erro ao buscar clientes" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const data = await req.json();

    if (!data.name || !data.email || !data.password) {
      return Response.json(
        { error: "Campos obrigatórios estão faltando." },
        { status: 400 }
      );
    }

    const newClient = await prisma.user.create({
      data: {
        name: data.name,
        email: data.email,
        password: data.password, // lembre-se de hashear!
        phone: data.phone ?? null,
        role: "CLIENTE",
      },
    });

    return Response.json(newClient);

  } catch (error) {
    console.error("POST /api/clients error:", error);
    return Response.json(
      { error: "Erro ao criar cliente" },
      { status: 500 }
    );
  }
}
