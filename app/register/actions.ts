'use server';

import bcrypt from 'bcryptjs';
import { prisma } from '../../lib/prisma';
import { toast } from "react-toastify";

type RegistrationData = {
    name: string;
    email: string;
    password: string;
    userType: 'prestador' | 'cliente';
    cpf?: string;
    cnpj?: string;
    equipamento?: string;
    especialidade?: string;
};

export async function registerUser(data: RegistrationData) {
    const { name, email, password, userType, cpf, cnpj, equipamento, especialidade } = data;

    try {
        // 🔍 Verifica se já existe usuário com esse email
        const existingUser = await prisma.user.findUnique({ where: { email } });
        if (existingUser) {
            return { error: 'Este email já está em uso.' };
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        if (userType === 'prestador') {
            if (!cpf) {
                return { error: 'CPF é obrigatório para prestadores.' };
            }

            // remove máscara de CPF/CNPJ antes de salvar
            const cleanCpf = cpf.replace(/\D/g, '');
            const cleanCnpj = cnpj ? cnpj.replace(/\D/g, '') : null;

            // ✅ Cria User + Prestador em um único create (sem $transaction)
            const user = await prisma.user.create({
                data: {
                    name,
                    email,
                    password: hashedPassword,
                    role: 'PRESTADOR', // enum UserRole

                    prestador: {
                        create: {
                            cpf: cleanCpf,
                            cnpj: cleanCnpj,
                            equipamento: equipamento || null,
                            especialidade: especialidade || null,
                        },
                    },
                },
            });

            return { success: true, userId: user.id };
        } else {
            // 👤 Criação de CLIENTE (se um dia liberar no front de novo)
            const user = await prisma.user.create({
                data: {
                    name,
                    email,
                    password: hashedPassword,
                    role: 'CLIENTE',
                },
            });

            return { success: true, userId: user.id };
        }
    } catch (error: any) {
        console.error('Erro no registro:', error);

        // Tratativa opcional de erro de unique do Prisma
        if (error.code === 'P2002') {
            return { error: 'Já existe um usuário com esse e-mail.' };
        }

        return {
            error: 'Ocorreu um erro ao tentar criar a conta. Tente novamente em alguns instantes.',
        };
    }
}
