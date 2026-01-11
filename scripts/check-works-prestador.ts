/**
 * Script para verificar trabalhos atribuídos a um prestador específico
 * 
 * Execute com: npx tsx scripts/check-works-prestador.ts
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const email = 'jeferson@gmail.com'; // Email do usuário logado
  
  console.log(`🔍 Verificando trabalhos para o prestador: ${email}\n`);

  try {
    // 1. Buscar o prestador pelo email do usuário
    const prestador = await prisma.prestador.findFirst({
      where: {
        user: {
          email: email,
        },
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
          },
        },
      },
    });

    if (!prestador) {
      console.log('❌ Prestador não encontrado para o email:', email);
      return;
    }

    console.log('✅ Prestador encontrado:');
    console.log(`   ID: ${prestador.id}`);
    console.log(`   User ID: ${prestador.userId}`);
    console.log(`   Email: ${prestador.user.email}`);
    console.log(`   Nome: ${prestador.user.name}\n`);

    // 2. Buscar trabalhos atribuídos a este prestador
    const works = await prisma.work.findMany({
      where: {
        freelancerId: prestador.id,
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    console.log(`📋 Trabalhos encontrados: ${works.length}\n`);

    if (works.length === 0) {
      console.log('⚠️  Nenhum trabalho atribuído a este prestador.');
      console.log('   Verificando todos os trabalhos no banco...\n');

      // 3. Verificar todos os trabalhos para ver quais têm freelancerId
      const allWorks = await prisma.work.findMany({
        select: {
          id: true,
          title: true,
          freelancerId: true,
          client: true,
        },
        orderBy: { createdAt: 'desc' },
        take: 10, // Limitar a 10 para não sobrecarregar
      });

      console.log('📊 Últimos 10 trabalhos no banco:');
      allWorks.forEach((work) => {
        console.log(`   ID: ${work.id} | Título: ${work.title} | freelancerId: ${work.freelancerId || 'NULL'} | Cliente: ${work.client}`);
      });

      console.log('\n💡 Para atribuir trabalhos a este prestador, você precisa atualizar o campo `freelancerId` nos trabalhos.');
      console.log(`   Use o ID do prestador: ${prestador.id}`);
    } else {
      console.log('✅ Trabalhos atribuídos:');
      works.forEach((work) => {
        console.log(`   - ID: ${work.id} | Título: ${work.title} | Cliente: ${work.client || work.user?.name || 'N/A'}`);
      });
    }
  } catch (error) {
    console.error('❌ Erro ao executar script:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main()
  .catch((error) => {
    console.error('❌ Erro fatal:', error);
    process.exit(1);
  });
