# Configuração do WPPConnect

## Pré-requisitos

Para que a integração com WhatsApp funcione, você precisa ter o servidor WPPConnect rodando.

## URLs de Produção

- **Frontend**: https://momento-unico-web.vercel.app/
- **WPPConnect Backend**: https://wppmomentounico.solidtech.digital

## Configuração Automática

O sistema detecta automaticamente o ambiente e usa a URL correta:

- **Produção (Vercel)**: Usa automaticamente `https://wppmomentounico.solidtech.digital`
- **Desenvolvimento Local**: Usa `http://localhost:3007`
- **Variável de Ambiente**: Se `WPPCONNECT_BASE_URL` estiver definida, ela tem prioridade

## Configuração no Next.js

### Desenvolvimento Local

No arquivo `.env.local` do projeto `momento-unico-web`:

```env
WPPCONNECT_BASE_URL=http://localhost:3007
WPPCONNECT_SESSION=default
```

### Produção (Vercel)

Configure a variável de ambiente no painel do Vercel:

```env
WPPCONNECT_BASE_URL=https://wppmomentounico.solidtech.digital
WPPCONNECT_SESSION=default
```

**Nota**: Se não definir `WPPCONNECT_BASE_URL`, o sistema detecta automaticamente que está em produção e usa `https://wppmomentounico.solidtech.digital`.

## Como iniciar o servidor WPPConnect (Desenvolvimento)

1. Navegue até a pasta do servidor:
```bash
cd wppconnect-momento-unico/examples/rest
```

2. Instale as dependências (se ainda não tiver feito):
```bash
npm install
```

3. Inicie o servidor:
```bash
node index.js
```

O servidor iniciará na porta **3007** por padrão.

## Solução de Problemas

### Erro: "ECONNREFUSED" ou "Servidor WPPConnect não está disponível"

**Em Desenvolvimento:**
- Verifique se o servidor WPPConnect está rodando na porta 3007
- Acesse `http://localhost:3007/default/status` para verificar

**Em Produção:**
- Verifique se o servidor está rodando em `https://wppmomentounico.solidtech.digital`
- Verifique se o CORS está configurado corretamente no backend
- Verifique se a variável `WPPCONNECT_BASE_URL` está configurada no Vercel

### Verificar se o servidor está rodando

**Desenvolvimento:**
```
http://localhost:3007/default/status
```

**Produção:**
```
https://wppmomentounico.solidtech.digital/default/status
```

Se retornar uma resposta JSON, o servidor está funcionando corretamente.

## Notas Importantes

- O servidor WPPConnect deve estar rodando **antes** de tentar conectar o WhatsApp
- Mantenha o servidor rodando enquanto estiver usando a funcionalidade de WhatsApp
- Cada sessão precisa ser configurada separadamente (uma por vez)
- Em produção, o sistema detecta automaticamente o ambiente e usa a URL correta