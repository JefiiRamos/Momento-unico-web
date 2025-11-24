'use server'

import { prisma } from '../../lib/prisma'
import bcrypt from 'bcryptjs'

type RegistrationData = {
  name: string
  email: string
  password: string
  userType: 'prestador' | 'cliente'
  cpf?: string
  cnpj?: string
  equipamento?: string
}

export async function registerUser(data: RegistrationData) {
  const { name, email, password, userType, cpf, cnpj, equipamento } = data

  try {
    const existingUser = await prisma.user.findUnique({ where: { email } })
    if (existingUser) {
      return { error: 'Este email já está em uso.' }
    }

    const hashedPassword = await bcrypt.hash(password, 10)

    if (userType === 'prestador') {
      if (!cpf) {
        return { error: 'CPF é obrigatório para prestadores.' }
      }

      // Usamos uma transação para garantir que ambos os registros sejam criados com sucesso.
      const newUser = await prisma.$transaction(async (tx) => {
        const user = await tx.user.create({
          data: {
            name,
            email,
            password: hashedPassword,
          },
        })

        await tx.prestador.create({
          data: {
            userId: user.id,
            cpf,
            cnpj: cnpj || null, // Garante que seja null se estiver vazio
            equipamento: equipamento || null,
          },
        })
        return user
      })
      return { success: true, userId: newUser.id }
    } else {
      // Lógica para criar um usuário 'cliente'
      const newUser = await prisma.user.create({
        data: {
          name,
          email,
          password: hashedPassword,
        },
      })
      return { success: true, userId: newUser.id }
    }
  } catch (error) {
    console.error('Erro no registro:', error)
    return { error: 'Ocorreu um erro ao tentar criar a conta. Tente novamente.' }
  }
}