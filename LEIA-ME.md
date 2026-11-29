# Astra Ads: como colocar no ar

O site é estático (HTML + JavaScript), sem build. O banco, o login e as funções já estão no Supabase (projeto **cantinho-seguro**).

| Arquivo | O que é |
|---|---|
| `index.html` | Entrar, criar conta e recuperar senha |
| `app.html` | Painel (só abre com login) |
| `redefinir.html` | Página do link "criar senha nova" |
| `r.js` | Script de rastreamento que seus clientes colocam nas páginas de venda |
| `config.js` | Endereço do Supabase e chave pública (anon). Pode ficar público: quem protege os dados é o RLS do banco |
| `vercel.json` | Endereços limpos (`/app`, `/redefinir`) e cabeçalhos de segurança |

## 1. Publicar na Vercel (grátis)

**Caminho mais fácil (pelo GitHub, sem instalar nada):**
1. Crie uma conta em github.com e um repositório novo chamado `astraads` (privado).
2. No repositório, clique em **Add file › Upload files** e arraste **todos os arquivos desta pasta**. Clique em **Commit changes**.
3. Crie uma conta em vercel.com entrando com o GitHub.
4. Clique em **Add New… › Project**, escolha o repositório `astraads` e clique em **Deploy**. Não mude nenhuma configuração.
5. Em 1 minuto o site fica no ar num endereço `astraads-xxxx.vercel.app`.

**Alternativa pelo terminal:** dentro desta pasta, rode `npx vercel` e siga as perguntas.

## 2. Liberar o endereço no login do Supabase

No painel do Supabase, abra o projeto **cantinho-seguro › Authentication › URL Configuration** e, em **Redirect URLs**, adicione:

```
https://astraads.SEU-FINAL/**
https://www.astraads.SEU-FINAL/**
https://*.vercel.app/**
```

Troque `SEU-FINAL` pelo final do domínio (`com`, `com.br`…).

**Não mude o "Site URL"**: ele é do curso Cantinho Seguro.

## 3. Ligar o domínio da Hostinger

1. Na Vercel: **Project › Settings › Domains › Add** e digite `astraads.SEU-FINAL`. Aceite também o `www`.
2. A Vercel mostra os registros DNS que você precisa criar. Normalmente são estes:

| Tipo | Nome | Valor |
|---|---|---|
| A | @ | `76.76.21.21` |
| CNAME | www | `cname.vercel-dns.com` |

   Se a Vercel mostrar valores diferentes, use os dela.
3. Na Hostinger: **hPanel › Domínios › astraads › DNS / Nameservers › Gerenciar registros DNS**.
   - Apague o registro **A** com nome `@` e o **CNAME** `www` que a Hostinger cria por padrão (página de estacionamento).
   - Crie os dois registros da tabela acima.
4. Espere de alguns minutos a algumas horas. A Vercel instala o certificado HTTPS sozinha.

## 4. E-mail de confirmação com a cara do Astra Ads (opcional)

Os e-mails de login são do projeto inteiro, então hoje saem com o texto do curso. Para mandar um texto diferente só para quem criou conta no Astra Ads:

1. Abra **Authentication › Email Templates › Confirm signup**.
2. Envolva o texto atual assim:

```html
{{ if eq .Data.app "astraads" }}
  <h2>Bem-vindo ao Astra Ads</h2>
  <p>Clique para confirmar seu e-mail e acessar o painel:</p>
  <p><a href="{{ .ConfirmationURL }}">Confirmar meu e-mail</a></p>
{{ else }}
  ...texto atual do curso, sem mudar nada...
{{ end }}
```

3. Faça o mesmo em **Reset password**, se quiser.

## O que já funciona de verdade

- Criar conta, confirmar e-mail, entrar, sair e recuperar senha.
- Cada conta ganha um workspace próprio, isolado dos outros pelo RLS (testado).
- Kiwify, Hotmart e Webhook genérico: URL exclusiva por conta, token de assinatura obrigatório e teste que espera a venda chegar.
- Script `r.js` mandando visitas para a função `astraads-collect`.
- Vendas gravadas com e-mail, telefone e nome cifrados (AES-256-GCM, chave no Vault do Supabase).

## O que ainda é demonstração

- Os números do painel (gráficos, campanhas, vendas) são de exemplo até ligarmos as telas aos dados reais.
- A conexão com o Facebook (login da Meta, gasto e pixels) é a próxima etapa.
