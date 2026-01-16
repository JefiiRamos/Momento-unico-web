import nodemailer from 'nodemailer';
// Configurar transporter do nodemailer
const createTransporter = () => {
  // Verificar se há configuração SMTP customizada
  if (
    process.env.SMTP_HOST &&
    process.env.SMTP_PORT &&
    process.env.SMTP_USER &&
    process.env.SMTP_PASS
  ) {
    console.log('📮 Configuração SMTP encontrada');
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: process.env.SMTP_SECURE === 'true', // true para 465, false para outras portas
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }

  // Se não houver configuração SMTP, usar Gmail (requer app password)
  if (process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD) {
    console.log('📮 Configuração Gmail encontrada');
    return nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.GMAIL_USER,
        pass: process.env.GMAIL_APP_PASSWORD,
      },
    });
  }

  // Fallback: usar modo de teste (sem email real)
  console.log('⚠️  Nenhuma configuração de email encontrada. Usando modo de teste.');
  return null;
};

// Função para enviar email de recuperação de senha
export async function sendPasswordResetEmail(
  to: string,
  resetUrl: string,
  userName?: string
) {
  try {
    console.log('🔍 Verificando configuração de email...');
    const transporter = createTransporter();

    if (!transporter) {
      // Em desenvolvimento, apenas logar
      console.log('');
      console.log('════════════════════════════════════════════════════════');
      console.log('📧 EMAIL DE RECUPERAÇÃO DE SENHA (MODO TESTE)');
      console.log('════════════════════════════════════════════════════════');
      console.log('Para:', to);
      console.log('Nome:', userName || 'N/A');
      console.log('');
      console.log('🔗 LINK DE RECUPERAÇÃO:');
      console.log(resetUrl);
      console.log('');
      console.log('════════════════════════════════════════════════════════');
      console.log('💡 Copie o link acima e cole no navegador para testar');
      console.log('════════════════════════════════════════════════════════');
      console.log('');
      return { success: true, messageId: 'test-mode' };
    }
    
    console.log('📨 Enviando email via SMTP/Gmail...');
    console.log('📬 Email de destino:', to);
    console.log('👤 Nome do destinatário:', userName || 'N/A');

    const emailHtml = `
      <!DOCTYPE html>
      <html lang="pt-BR">
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <meta http-equiv="X-UA-Compatible" content="IE=edge">
          <title>Recuperação de Senha - Momento Único</title>
        </head>
        <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #f5f5f5;">
          <table role="presentation" style="width: 100%; border-collapse: collapse; background-color: #f5f5f5;">
            <tr>
              <td style="padding: 40px 20px; text-align: center;">
                <table role="presentation" style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 12px; box-shadow: 0 4px 6px rgba(0,0,0,0.1); overflow: hidden;">
                  <!-- Header -->
                  <tr>
                    <td style="padding: 50px 30px; text-align: center; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);">
                      <h1 style="margin: 0; color: #ffffff; font-size: 28px; font-weight: 700; letter-spacing: -0.5px;">Momento Único</h1>
                    </td>
                  </tr>
                  
                  <!-- Conteúdo Principal -->
                  <tr>
                    <td style="padding: 50px 40px;">
                      <h2 style="margin: 0 0 24px 0; color: #1a1a1a; font-size: 24px; font-weight: 600; text-align: center;">
                        🔐 Recuperação de Senha
                      </h2>
                      
                      <p style="margin: 0 0 20px 0; color: #4a4a4a; font-size: 16px; line-height: 1.6;">
                        Olá${userName ? ` <strong>${userName}</strong>` : ''}!
                      </p>
                      
                      <p style="margin: 0 0 30px 0; color: #4a4a4a; font-size: 16px; line-height: 1.6;">
                        Recebemos uma solicitação para redefinir a senha da sua conta no <strong>Momento Único</strong>. 
                        Para criar uma nova senha, clique no botão abaixo:
                      </p>
                      
                      <!-- Botão de Redefinição -->
                      <table role="presentation" style="width: 100%; margin: 40px 0;">
                        <tr>
                          <td style="text-align: center; padding: 10px 0;">
                            <a href="${resetUrl}" style="display: inline-block; padding: 18px 50px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: #ffffff !important; text-decoration: none; border-radius: 10px; font-weight: 700; font-size: 17px; letter-spacing: 0.3px; box-shadow: 0 6px 20px rgba(102, 126, 234, 0.4); border: none; min-width: 250px;">
                              🔑 Redefinir Minha Senha
                            </a>
                          </td>
                        </tr>
                      </table>
                      
                      <p style="margin: 35px 0 20px 0; color: #666666; font-size: 14px; line-height: 1.6; text-align: center;">
                        <strong>Ou copie e cole este link no seu navegador:</strong>
                      </p>
                      <div style="background-color: #f8f9fa; border-radius: 6px; padding: 15px; margin: 20px 0; word-break: break-all;">
                        <p style="margin: 0; color: #667eea; font-size: 13px; font-family: 'Courier New', monospace;">
                          ${resetUrl}
                        </p>
                      </div>
                      
                      <!-- Avisos Importantes -->
                      <div style="background-color: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 30px 0; border-radius: 4px;">
                        <p style="margin: 0 0 10px 0; color: #856404; font-size: 14px; font-weight: 600;">
                          ⏰ Importante:
                        </p>
                        <ul style="margin: 0; padding-left: 20px; color: #856404; font-size: 13px; line-height: 1.6;">
                          <li>Este link expira em <strong>1 hora</strong></li>
                          <li>Use o link apenas uma vez para redefinir sua senha</li>
                          <li>Se você não solicitou esta recuperação, ignore este email</li>
                        </ul>
                      </div>
                      
                      <p style="margin: 30px 0 0 0; color: #666666; font-size: 14px; line-height: 1.6; text-align: center;">
                        Precisa de ajuda? Entre em contato conosco através do nosso suporte.
                      </p>
                    </td>
                  </tr>
                  
                  <!-- Footer -->
                  <tr>
                    <td style="padding: 30px 40px; background-color: #f8f9fa; text-align: center; border-top: 1px solid #e9ecef;">
                      <p style="margin: 0 0 10px 0; color: #6c757d; font-size: 12px; line-height: 1.6;">
                        Este é um email automático, por favor não responda.
                      </p>
                      <p style="margin: 0; color: #6c757d; font-size: 12px;">
                        © ${new Date().getFullYear()} <strong>Momento Único</strong>. Todos os direitos reservados.
                      </p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </body>
      </html>
    `;

    const emailText = `
      Recuperação de Senha - Momento Único
      
      Olá${userName ? ` ${userName}` : ''}!
      
      Recebemos uma solicitação para redefinir a senha da sua conta no Momento Único.
      
      Para criar uma nova senha, clique no link abaixo ou copie e cole no seu navegador:
      
      ${resetUrl}
      
      IMPORTANTE:
      - Este link expira em 1 hora
      - Use o link apenas uma vez para redefinir sua senha
      - Se você não solicitou esta recuperação, ignore este email
      
      Precisa de ajuda? Entre em contato conosco através do nosso suporte.
      
      Este é um email automático, por favor não responda.
      
      © ${new Date().getFullYear()} Momento Único. Todos os direitos reservados.
    `;

    const fromEmail = process.env.EMAIL_FROM || `"Momento Único" <${process.env.SMTP_USER || process.env.GMAIL_USER}>`;
    console.log('📤 Email de origem:', fromEmail);
    console.log('📧 Assunto: Recuperação de Senha - Momento Único');

    // Validação básica do formato do email antes de enviar
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(to)) {
      console.error('❌ Formato de email inválido:', to);
      throw new Error('Formato de email inválido');
    }

    const info = await transporter.sendMail({
      from: fromEmail,
      to, // Email do usuário (o que foi digitado no input)
      subject: 'Recuperação de Senha - Momento Único',
      text: emailText,
      html: emailHtml,
    });

    console.log('✅ Email enviado com sucesso!');
    console.log('   ID da mensagem:', info.messageId);
    console.log('   Para:', to);
    console.log('   Resposta do servidor:', info.response || 'N/A');
    return { success: true, messageId: info.messageId };
  } catch (error: any) {
    console.error('❌ Erro ao enviar email:', error);
    
    // Tratamento específico de erros do Gmail/SMTP
    const errorMessage = error?.message || String(error);
    const errorCode = error?.code || '';
    const errorResponse = error?.response || '';
    
    // Verifica se é erro de email inexistente (Gmail retorna 550-5.1.1)
    if (
      errorMessage.includes('550') ||
      errorMessage.includes('5.1.1') ||
      errorMessage.includes('does not exist') ||
      errorMessage.includes('não existe') ||
      errorResponse.includes('550') ||
      errorResponse.includes('5.1.1')
    ) {
      console.error('⚠️ Email não existe ou endereço inválido:', to);
      throw new Error('EMAIL_NOT_EXISTS');
    }
    
    // Verifica se é erro de autenticação
    if (
      errorMessage.includes('Invalid login') ||
      errorMessage.includes('authentication failed') ||
      errorCode === 'EAUTH'
    ) {
      console.error('⚠️ Erro de autenticação do email remetente');
      throw new Error('EMAIL_AUTH_ERROR');
    }
    
    // Verifica se é erro de configuração
    if (
      errorMessage.includes('ECONNECTION') ||
      errorMessage.includes('ETIMEDOUT') ||
      errorCode === 'ECONNECTION' ||
      errorCode === 'ETIMEDOUT'
    ) {
      console.error('⚠️ Erro de conexão com servidor de email');
      throw new Error('EMAIL_CONNECTION_ERROR');
    }
    
    // Outros erros
    throw new Error('EMAIL_SEND_ERROR');
  }
}
