# 📧 Guia de Configuração de Email - Recuperação de Senha

Este guia explica como obter todas as informações necessárias para configurar o envio de emails de recuperação de senha.

## 🎯 Opções Disponíveis

Você tem **3 opções** para configurar o envio de emails. Escolha a que melhor se adequa ao seu caso:

---

## ✅ **OPÇÃO 1: Gmail (Mais Fácil - Recomendado para começar)**

Esta é a opção mais simples se você já tem uma conta Gmail.

### Passo a Passo:

1. **Ative a verificação em duas etapas no Gmail:**
   - Acesse: https://myaccount.google.com/security
   - Procure por "Verificação em duas etapas"
   - Ative se ainda não estiver ativada

2. **Gere uma Senha de App:**
   - Acesse: https://myaccount.google.com/apppasswords
   - Se não aparecer, você precisa ativar a verificação em duas etapas primeiro
   - Clique em "Selecionar app" → escolha "Outro (Nome personalizado)"
   - Digite: "Momento Único"
   - Clique em "Gerar"
   - **Copie a senha gerada** (16 caracteres, sem espaços)

3. **Configure no arquivo `.env` ou `.env.local`:**

```env
# Configuração Gmail
GMAIL_USER=seu-email@gmail.com
GMAIL_APP_PASSWORD=abcd efgh ijkl mnop
EMAIL_FROM="Momento Único <seu-email@gmail.com>"
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

**Importante:** 
- `GMAIL_USER`: Seu email completo do Gmail
- `GMAIL_APP_PASSWORD`: A senha de 16 caracteres gerada (pode ter espaços, mas você pode remover)
- `EMAIL_FROM`: Nome que aparecerá como remetente
- `NEXT_PUBLIC_APP_URL`: URL base da sua aplicação (localhost para desenvolvimento, seu domínio para produção)

---

## ✅ **OPÇÃO 2: SMTP Customizado (Outlook, Yahoo, Outros)**

Use esta opção se você tem um email corporativo ou de outro provedor.

### Para Outlook/Hotmail:

```env
SMTP_HOST=smtp-mail.outlook.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=seu-email@outlook.com
SMTP_PASS=sua-senha-normal
EMAIL_FROM="Momento Único <seu-email@outlook.com>"
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### Para Yahoo:

```env
SMTP_HOST=smtp.mail.yahoo.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=seu-email@yahoo.com
SMTP_PASS=sua-senha-normal
EMAIL_FROM="Momento Único <seu-email@yahoo.com>"
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### Para Email Corporativo (Exchange/Office 365):

```env
SMTP_HOST=smtp.office365.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=seu-email@empresa.com
SMTP_PASS=sua-senha
EMAIL_FROM="Momento Único <seu-email@empresa.com>"
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### Como encontrar as configurações SMTP do seu provedor:

1. **Google "SMTP settings [nome do seu provedor]"**
   - Exemplo: "SMTP settings Outlook"
   - Exemplo: "SMTP settings Yahoo"

2. **Geralmente você encontrará:**
   - **SMTP_HOST**: Servidor SMTP (ex: smtp.gmail.com)
   - **SMTP_PORT**: Porta (geralmente 587 para TLS ou 465 para SSL)
   - **SMTP_SECURE**: 
     - `false` para porta 587 (TLS)
     - `true` para porta 465 (SSL)

---

## ✅ **OPÇÃO 3: Serviços de Email Transacional (Produção)**

Para produção, recomendo usar serviços especializados:

### Resend (Recomendado - Grátis até 3.000 emails/mês):
1. Acesse: https://resend.com
2. Crie uma conta gratuita
3. Obtenha sua API Key
4. Configure:

```env
RESEND_API_KEY=re_xxxxxxxxxxxxx
EMAIL_FROM="Momento Único <noreply@seudominio.com>"
NEXT_PUBLIC_APP_URL=https://seudominio.com
```

**Nota:** Você precisaria atualizar o código para usar Resend em vez de nodemailer.

### SendGrid:
1. Acesse: https://sendgrid.com
2. Crie uma conta (plano gratuito disponível)
3. Obtenha sua API Key
4. Configure:

```env
SENDGRID_API_KEY=SG.xxxxxxxxxxxxx
EMAIL_FROM="Momento Único <noreply@seudominio.com>"
NEXT_PUBLIC_APP_URL=https://seudominio.com
```

---

## 🔧 **Configuração Mínima para Testar**

Se você só quer testar sem configurar email real, deixe as variáveis vazias. O sistema irá:
- Logar o link de recuperação no console do servidor
- Você pode copiar o link e testar manualmente

```env
# Deixe vazio para modo de teste
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

---

## 📝 **Exemplo Completo de `.env.local`**

```env
# Database
DATABASE_URL="mysql://usuario:senha@host:porta/banco"

# JWT
JWT_SECRET=seu-jwt-secret-aqui
NEXTAUTH_SECRET=seu-nextauth-secret-aqui

# Email - Escolha UMA das opções abaixo:

# OPÇÃO 1: Gmail
GMAIL_USER=seu-email@gmail.com
GMAIL_APP_PASSWORD=abcd efgh ijkl mnop
EMAIL_FROM="Momento Único <seu-email@gmail.com>"

# OU OPÇÃO 2: SMTP Customizado
# SMTP_HOST=smtp-mail.outlook.com
# SMTP_PORT=587
# SMTP_SECURE=false
# SMTP_USER=seu-email@outlook.com
# SMTP_PASS=sua-senha

# URL da aplicação
NEXT_PUBLIC_APP_URL=http://localhost:3000
# Para produção: NEXT_PUBLIC_APP_URL=https://seudominio.com
```

---

## ✅ **Como Testar**

1. Configure as variáveis no `.env.local`
2. Reinicie o servidor Next.js
3. Acesse `/forgotPassword`
4. Digite um email cadastrado
5. Verifique:
   - **Se configurou email**: Verifique a caixa de entrada
   - **Se não configurou**: Veja o console do servidor para o link

---

## 🆘 **Problemas Comuns**

### "Erro ao enviar email"
- Verifique se todas as variáveis estão corretas
- Para Gmail: Certifique-se de usar App Password, não a senha normal
- Verifique se a verificação em duas etapas está ativada

### "Email não chega"
- Verifique a pasta de spam
- Confirme que o email está cadastrado no sistema
- Verifique os logs do servidor para erros

### "Token inválido"
- O token expira em 1 hora
- Certifique-se de que `NEXT_PUBLIC_APP_URL` está correto
- O link deve ser acessado na mesma URL configurada

---

## 📚 **Recursos Úteis**

- [Gmail App Passwords](https://myaccount.google.com/apppasswords)
- [Nodemailer Documentation](https://nodemailer.com/about/)
- [SMTP Settings por Provedor](https://www.arclab.com/en/kb/email/list-of-smtp-and-pop3-servers-mailserver-list.html)
