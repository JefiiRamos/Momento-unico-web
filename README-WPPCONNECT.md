# Configuração do WPPConnect

## Pré-requisitos

Para que a integração com WhatsApp funcione, você precisa ter o servidor WPPConnect rodando.

## Como iniciar o servidor WPPConnect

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

O servidor iniciará na porta **3001** por padrão. Você verá uma mensagem:
```
Servidor iniciado na porta 3001
```

## Configuração no Next.js

No arquivo `.env.local` do projeto `momento-unico-web`, certifique-se de ter:

```env
WPPCONNECT_BASE_URL=http://localhost:3001
WPPCONNECT_SESSION=default
```

## Solução de Problemas

### Erro: "ECONNREFUSED" ou "Servidor WPPConnect não está disponível"

Isso significa que o servidor WPPConnect não está rodando. Siga os passos acima para iniciar o servidor.

### Verificar se o servidor está rodando

Você pode verificar se o servidor está respondendo acessando:
```
http://localhost:3001/default/status
```

Se retornar uma resposta JSON, o servidor está funcionando corretamente.

## Notas Importantes

- O servidor WPPConnect deve estar rodando **antes** de tentar conectar o WhatsApp
- Mantenha o servidor rodando enquanto estiver usando a funcionalidade de WhatsApp
- Cada sessão precisa ser configurada separadamente (uma por vez)
