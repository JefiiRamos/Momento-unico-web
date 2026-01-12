# 🧪 Guia de Teste - Recuperação de Senha

Este guia explica como testar se a funcionalidade de "Esqueci a Senha" está funcionando corretamente.

## 📋 Pré-requisitos

1. Ter um usuário cadastrado no sistema (com email válido)
2. Servidor Next.js rodando (`npm run dev`)
3. Banco de dados conectado e funcionando

---

## 🚀 Método 1: Teste Rápido (Sem Configurar Email)

Esta é a forma mais rápida de testar, especialmente em desenvolvimento.

### Passo a Passo:

1. **Certifique-se de que o servidor está rodando**
   ```bash
   npm run dev
   ```

2. **Abra o console do terminal onde o servidor está rodando**
   - Você precisa ver os logs do servidor Next.js

3. **Acesse a página de recuperação de senha**
   - Navegue para: `http://localhost:3000/forgotPassword`

4. **Digite o email de um usuário cadastrado**
   - Use um email que você sabe que existe no banco de dados

5. **Clique em "Enviar link de recuperação"**

6. **Verifique o console do servidor**
   - Você verá uma mensagem como esta:
   ```
   ⚠️ Nenhuma configuração de email encontrada. Usando modo de teste.
   === EMAIL DE RECUPERAÇÃO DE SENHA (MODO TESTE) ===
   Para: usuario@email.com
   Link: http://localhost:3000/reset-password?token=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
   ================================================
   ```

7. **Copie o link completo do console**
   - É o link que começa com `http://localhost:3000/reset-password?token=...`

8. **Cole o link no navegador e acesse**

9. **Preencha a nova senha**
   - Digite uma nova senha (mínimo 6 caracteres)
   - Confirme a senha

10. **Clique em "Redefinir senha"**

11. **Verifique se funcionou**
    - Você deve ver a mensagem "Senha redefinida com sucesso!"
    - Deve ser redirecionado para a página de login
    - Tente fazer login com a nova senha

---

## 📧 Método 2: Teste Completo (Com Email Configurado)

Para testar como um usuário real faria, configurando o envio de email.

### Passo 1: Configurar Email (Opcional - Gmail)

1. **Siga o guia em `EMAIL-SETUP.md`** para configurar o email
2. **Ou configure rapidamente no `.env.local`**:
   ```env
   GMAIL_USER=seu-email@gmail.com
   GMAIL_APP_PASSWORD=sua-senha-de-app
   NEXT_PUBLIC_APP_URL=http://localhost:3000
   JWT_SECRET=seu-jwt-secret
   ```

3. **Reinicie o servidor Next.js**

### Passo 2: Testar o Fluxo Completo

1. **Acesse:** `http://localhost:3000/forgotPassword`

2. **Digite o email de um usuário cadastrado**

3. **Clique em "Enviar link de recuperação"**

4. **Verifique sua caixa de entrada de email**
   - Procure por "Recuperação de Senha - Momento Único"
   - Verifique também a pasta de spam/lixo eletrônico

5. **Abra o email e clique no botão "Redefinir Senha"**
   - Ou copie o link do email

6. **Preencha a nova senha na página que abrir**

7. **Confirme a senha**

8. **Clique em "Redefinir senha"**

9. **Teste fazendo login com a nova senha**
   - Vá para `http://localhost:3000/sigin`
   - Use o email e a nova senha

---

## ✅ Checklist de Validação

Use este checklist para garantir que tudo está funcionando:

### Teste de Solicitação de Recuperação
- [ ] Página `/forgotPassword` carrega corretamente
- [ ] Validação de email funciona (erro se campo vazio)
- [ ] Mensagem de sucesso aparece após enviar
- [ ] Email é enviado OU link aparece no console (modo teste)
- [ ] Token JWT é gerado corretamente

### Teste de Redefinição de Senha
- [ ] Página `/reset-password` carrega com o token
- [ ] Erro aparece se o token estiver ausente/inválido
- [ ] Validação de senha mínima (6 caracteres) funciona
- [ ] Validação de confirmação de senha funciona
- [ ] Senha é alterada no banco de dados
- [ ] Mensagem de sucesso aparece
- [ ] Redirecionamento para login funciona

### Teste de Segurança
- [ ] Token expira após 1 hora
- [ ] Token inválido/expirado mostra erro apropriado
- [ ] Senha antiga não funciona após redefinição
- [ ] Nova senha funciona no login

---

## 🐛 Troubleshooting (Solução de Problemas)

### "Token inválido ou expirado"
- **Causa:** Token expirou (válido por 1 hora) ou JWT_SECRET incorreto
- **Solução:** Solicite um novo link de recuperação

### "Erro ao enviar email de recuperação"
- **Causa:** Configuração de email incorreta
- **Solução:** Verifique as variáveis de ambiente no `.env.local`
- **Alternativa:** Use o modo de teste (sem configurar email) e pegue o link do console

### "Email não chega"
- **Causa:** Email está na pasta de spam ou configuração incorreta
- **Solução:** 
  - Verifique a pasta de spam
  - Use o modo de teste (sem email) para ver o link no console
  - Verifique os logs do servidor para erros

### Link não funciona quando copiado
- **Causa:** URL base (`NEXT_PUBLIC_APP_URL`) não está configurada corretamente
- **Solução:** Configure `NEXT_PUBLIC_APP_URL=http://localhost:3000` no `.env.local`

### "Usuário não encontrado"
- **Causa:** Email digitado não existe no banco de dados
- **Solução:** Use um email de um usuário que realmente existe no sistema
- **Nota:** Por segurança, o sistema sempre retorna sucesso mesmo se o email não existir

---

## 📝 Exemplo de Teste Completo

```bash
# 1. Inicie o servidor
npm run dev

# 2. Acesse no navegador
http://localhost:3000/forgotPassword

# 3. Digite um email válido (ex: teste@email.com)
# 4. Observe o console do servidor para o link (modo teste)
# 5. Copie o link do console
# 6. Cole no navegador
# 7. Digite nova senha: "novasenha123"
# 8. Confirme senha: "novasenha123"
# 9. Clique em redefinir
# 10. Faça login em /sigin com a nova senha
```

---

## 🔍 Verificação no Banco de Dados (Opcional)

Se quiser verificar diretamente no banco de dados:

```sql
-- Ver usuários
SELECT id, email, name FROM User WHERE email = 'seu-email@exemplo.com';

-- A senha será um hash bcrypt, então você não conseguirá vê-la diretamente
-- Mas pode verificar se foi atualizada comparando o hash antes e depois
```

---

## 💡 Dicas

1. **Para testes rápidos:** Use o modo de teste (sem configurar email) - é mais rápido
2. **Para testes realistas:** Configure o email e teste o fluxo completo
3. **Salve o token do console** se quiser testar múltiplas vezes (mas lembre-se: expira em 1 hora)
4. **Crie um usuário de teste** apenas para este propósito
5. **Teste com email inexistente** para verificar que o sistema não expõe informações

---

## ✨ Resultado Esperado

Ao final do teste bem-sucedido, você deve:
1. ✅ Receber um link de recuperação (no email ou no console)
2. ✅ Conseguir acessar a página de redefinição
3. ✅ Redefinir a senha com sucesso
4. ✅ Fazer login com a nova senha
5. ✅ NÃO conseguir fazer login com a senha antiga
