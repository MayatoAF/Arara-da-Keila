# Arara da Keila — site profissional (custo zero)

Brechó de desapego da Keila: vitrine para clientes + dashboard para ela publicar
e gerenciar as peças. Compra direto no WhatsApp da loja **(51) 98343-9093**.

Arquitetura gratuita, sem hospedagem paga e sem cartão:

- **GitHub** — guarda o código (este repositório).
- **Cloudflare Pages** — publica o site a partir do GitHub, com endereço
  `arara-da-keila.pages.dev` e HTTPS. Cada `push` atualiza o site sozinho.
- **Supabase (plano gratuito)** — login da Keila, banco das peças e fotos.
  A Keila publica no dashboard e a peça aparece na vitrine na hora,
  sem precisar mexer no Git.

> Sem as variáveis do Supabase, o site abre em **modo demonstração local**:
> peças de exemplo e dashboard funcionando só neste aparelho. É para testar
> antes de criar as contas. Nada da demonstração vai para a loja real.

---

## Passo 1 — Criar o repositório no GitHub

1. Entre em [github.com](https://github.com) e clique em **New repository**.
2. Nome sugerido: `arara-da-keila-site`. Pode ser **público** (o código não
   tem segredos) — repositório público também libera o build automático.
3. Suba os arquivos deste projeto (pela interface do GitHub ou com Git):
   ```bash
   git init
   git add .
   git commit -m "Arara da Keila: site profissional"
   git branch -M main
   git remote add origin https://github.com/SEU-USUARIO/arara-da-keila-site.git
   git push -u origin main
   ```
4. O arquivo `.github/workflows/build.yml` faz o GitHub conferir o build a
   cada envio. Se o envio por alguma ferramenta recusar arquivos de workflow,
   crie o arquivo pela interface do GitHub (**Add file → Create new file**,
   caminho `.github/workflows/build.yml`) e cole o conteúdo dele. Ele é
   opcional: o site funciona sem ele.

## Passo 2 — Criar o projeto no Supabase (grátis)

1. Crie conta em [supabase.com](https://supabase.com) e clique em **New project**.
   Escolha a região mais perto (ex.: São Paulo, se aparecer) e guarde a senha
   do banco que você definir (ela não vai para o site).
2. No menu lateral, abra **SQL Editor → New query**.
3. Abra o arquivo [`supabase/schema.sql`](supabase/schema.sql) deste projeto,
   **troque `keila@exemplo.com` pelo e-mail real da Keila** na última linha,
   copie tudo, cole no SQL Editor e clique em **Run**.
   Isso cria as tabelas, as travas de segurança e a pasta de fotos.
4. Crie o login da Keila: **Authentication → Users → Add user → Create new user**,
   com o mesmo e-mail do passo anterior e uma senha forte. Marque
   **Auto Confirm User**.
5. Feche o cadastro público: **Authentication → Sign In / Providers → Email**
   e desative **Allow new users to sign up**. Só a Keila entra no dashboard —
   e mesmo logado, só gerencia quem estiver na lista `admin_users`.
6. Pegue as chaves do site: **Settings → API**. Você vai usar:
   - **Project URL** (algo como `https://abcd.supabase.co`)
   - **anon / publishable key** (a chave pública)
   - ⚠️ **Nunca** use a chave `service_role` no site. Ela é secreta e não
     entra no GitHub nem no Cloudflare.

## Passo 3 — Publicar no Cloudflare Pages (grátis)

1. Crie conta em [cloudflare.com](https://cloudflare.com).
2. **Workers & Pages → Create → Pages → Connect to Git** e autorize o GitHub.
3. Escolha o repositório `arara-da-keila-site`.
4. Configuração do build:
   - **Framework preset:** Vite (ou None)
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
5. Em **Environment variables**, adicione as duas variáveis (Production e Preview):
   - `VITE_SUPABASE_URL` = a Project URL do Supabase
   - `VITE_SUPABASE_ANON_KEY` = a chave anon/pública
6. **Save and Deploy**. Em 1–2 minutos o site abre em
   `https://arara-da-keila.pages.dev` (o nome depende do projeto).

Pronto: vitrine no ar, dashboard em **Área da Keila** com login dela.

## Como usar no dia a dia

- **Publicar peça:** Área da Keila → Nova peça → fotos (até 8, a primeira é a
  capa) → **Salvar e publicar**. Aparece na vitrine na hora.
- **Rascunho** nunca aparece para clientes. **Reservada** e **vendida**
  aparecem marcadas.
- **Configurações:** nome da loja, WhatsApp, Instagram, Pix, retirada/entrega
  e o aviso do topo — tudo reflete na vitrine na hora.
- **Interesses:** cliques no botão de WhatsApp, para saber o que está chamando
  atenção. Não é pedido pago.
- **Atualizar o site (código):** altere, `git push`, o Cloudflare republica
  sozinho. Peças e fotos **não** passam pelo Git.

## Testar no seu computador (opcional)

```bash
npm install
npm run dev        # abre em http://localhost:5173, em modo demonstração
```

Para testar já conectado ao Supabase, copie `.env.example` para `.env` e
preencha as duas variáveis. O `.env` nunca vai para o GitHub (está no
`.gitignore`).

## Limites do plano gratuito (e o que fazer)

- **Supabase grátis:** 500 MB de banco (sobra para milhares de peças) e
  **1 GB de fotos**. O site comprime cada foto antes de subir (~1600 px),
  então 1 GB rende alguns milhares de imagens. Apague fotos de peças muito
  antigas se um dia apertar.
- **Pausa por inatividade:** projeto gratuito pausa após ~1 semana sem uso.
  Com a loja divulgada e a Keila entrando no dashboard, o uso normal evita a
  pausa. Se pausar, entre no Supabase e clique em **Resume project** — os
  dados voltam.
- **Sem backup automático no grátis:** de vez em quando, exporte as tabelas
  em **Table Editor → (tabela) → Export** (CSV) e guarde as fotos originais
  no celular/computador da Keila.
- **Cloudflare Pages grátis:** mais do que suficiente para a loja
  (500 builds/mês; peça nova não gera build, só mudança de código).

## Domínio próprio (futuro, opcional)

Quando quiserem algo como `araradakeila.com.br`, é só registrar o domínio
(custo anual do registro) e conectar em **Cloudflare Pages → Custom domains**.
O site, o banco e as fotos continuam os mesmos — nada precisa ser refeito.

## Estrutura do projeto

```
index.html            entrada + SEO/Open Graph
src/main.js           rotas e ações
src/ui/               vitrine, dashboard e componentes
src/store/            demonstração local × Supabase ao vivo
src/lib/              utilidades, compressão de fotos, peças de exemplo
supabase/schema.sql   banco, segurança (RLS) e fotos — rode uma vez
supabase/functions/   função admin-users (gerenciar usuários do dashboard)
public/               favicon, _redirects e _headers do Cloudflare
```

## Usuários do dashboard (aba Usuários)

No dashboard, a aba **Usuários** cadastra, edita e remove quem pode entrar
(e-mail, senha e se a pessoa é admin da loja) — sem mexer em SQL.

Para funcionar, a função `admin-users` precisa estar publicada no Supabase
(**Edge Functions → admin-users**). É ela que guarda a chave secreta no
servidor e confere, a cada pedido, se quem chamou está logado e é admin.
A chave secreta nunca vai para o site nem para o GitHub. Quem é admin pode
publicar peças e gerenciar usuários, então compartilhe senhas só por canal
seguro. A loja sempre mantém pelo menos um admin, e ninguém remove o
próprio acesso por essa tela.
