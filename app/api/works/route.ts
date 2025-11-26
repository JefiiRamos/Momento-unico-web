import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const data = await req.json();

    const work = await prisma.work.create({
      data: {
        title: data.title,
        client: data.client,
        date: data.date,
        status: "aberta",
        urgency: data.urgency,
        difficulty: data.difficulty,
        details: data.details,
        observation: data.observation,
        technicalDescription: data.technicalDescription,
        freelancerId: data.freelancerId || null,
      },
    });

    return NextResponse.json(work, { status: 201 });
  } catch (error) {
    console.error("WORK POST ERROR:", error);
    return NextResponse.json({ error: "Erro ao criar trabalho." }, { status: 500 });
  }
}
