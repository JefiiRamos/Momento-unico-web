/**
 * Script para verificar e corrigir usuários PRESTADOR que não têm registro Prestador associado
 * 
 * Execute com: npx tsx scripts/fix-prestadores.ts
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🔍 Iniciando verificação de prestadores...\n');

  try {
    // 1. Buscar todos os usuários com role PRESTADOR
    const usersPRESTADOR = await prisma.user.findMany({
      where: {
        role: 'PRESTADOR',
      },
      include: {
        prestador: true,
      },
    });

    console.log(`📊 Total de usuários com role PRESTADOR: ${usersPRESTADOR.length}\n`);

    // 2. Verificar quais não têm registro Prestador associado
    const usersWithoutPrestador = usersPRESTADOR.filter((user) => !user.prestador);

    console.log(`⚠️  Usuários sem registro Prestador: ${usersWithoutPrestador.length}\n`);

    if (usersWithoutPrestador.length === 0) {
      console.log('✅ Todos os usuários PRESTADOR já têm registro Prestador associado!\n');
      return;
    }

    // 3. Listar usuários sem Prestador
    console.log('👥 Usuários que precisam de registro Prestador:');
    usersWithoutPrestador.forEach((user) => {
      console.log(`   - ID: ${user.id} | Email: ${user.email} | Nome: ${user.name}`);
    });
    console.log('');

    // 4. Criar registro Prestador para cada usuário
    console.log('🔧 Criando registros Prestador...\n');

    let created = 0;
    let errors = 0;

    for (const user of usersWithoutPrestador) {
      try {
        // CPF temporário gerado (11 dígitos aleatórios)
        // IMPORTANTE: Em produção, você deve solicitar o CPF real do usuário
        const tempCpf = `000000000${user.id}`.slice(-11);

        const prestador = await prisma.prestador.create({
          data: {
            cpf: tempCpf, // CPF temporário - DEVE SER ATUALIZADO COM O CPF REAL
            userId: user.id,
            active: true,
          },
          include: {
            user: true,
          },
        });

        console.log(`   ✅ Criado Prestador para ${user.email} (ID: ${prestador.id})`);
        console.log(`      ⚠️  ATENÇÃO: CPF temporário ${tempCpf} - DEVE SER ATUALIZADO!\n`);
        created++;
      } catch (error: any) {
        console.error(`   ❌ Erro ao criar Prestador para ${user.email}:`, error.message);
        errors++;
      }
    }

    console.log('\n📈 Resumo:');
    console.log(`   ✅ Registros criados: ${created}`);
    console.log(`   ❌ Erros: ${errors}\n`);

    if (created > 0) {
      console.log('⚠️  IMPORTANTE: Os CPFs foram gerados temporariamente.');
      console.log('   Você deve atualizar os CPFs com os valores reais dos usuários.\n');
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
