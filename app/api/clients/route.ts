export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;
export const preferredRegion = "auto";

import { prisma } from "@/lib/prisma";

export async function GET() {
  const clients = await prisma.client.findMany();
  return Response.json(clients);
}

export async function POST(req: Request) {
  const data = await req.json();

  const client = await prisma.client.create({
    data,
  });

  return Response.json(client);
}
