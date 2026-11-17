# Indique e Ganhe — Moura Leite

Programa de indicação dos loteamentos da Moura Leite. Corretores e afiliados
divulgam um link próprio; quem recebe o link indica um amigo; quando a venda é
concluída, quem indicou recebe um benefício em dinheiro.

---

## Como o sistema pensa

Toda a estrutura desce em cascata a partir da cidade:

```
Praça (cidade)  →  Produto (loteamento)  →  Campanha  →  link público
   Tatuí            Reserva dos Ramos       R$ 1.500      /indique/reserva-dos-ramos
```

E os papéis se encaixam assim:

| Quem | O que faz | Onde |
|---|---|---|
| **Administrador** | Cria praças, produtos e campanhas; aprova corretores; move as indicações pelo funil | `/admin` |
| **Corretor** | Copia o link da campanha, divulga, acompanha as indicações e os benefícios | `/corretor` |
| **Cliente promotor / Afiliado** | Rede do corretor (sem login). Recebe link próprio, QR code, textos prontos e uma área para acompanhar | cadastrado pelo corretor |
| **Indicador avulso** | Indicou sem link próprio. Acompanha pela área de indicador | pela página ou pelo corretor |
| **Indicado** | Preenche nome e WhatsApp na página pública | `/indique/[slug]` |

### O link é o coração do sistema

```
/indique/reserva-dos-ramos?ref=<corretor>&aff=<afiliado>
```

Cada link leva **um** dono, e é ele quem recebe o benefício:

| Parâmetro | Dono | Recebe o PIX |
|---|---|---|
| `ref=<corretor>` | Link direto do corretor | O corretor |
| `aff=<afiliado>` | Cliente promotor ou afiliado | O afiliado |
| `ind=<código>` | Indicador avulso indicando de novo | O indicador |
| *(nenhum)* | Visitante informa nome e WhatsApp | Vira indicador avulso |

Em todos os casos o corretor continua responsável pelo atendimento: a
indicação de um afiliado entra na conta do corretor dele.

### A rede de indicação

Pela especificação, cliente e afiliado "são, na prática, a mesma coisa", mas
pedem comunicação segmentada. O sistema trata assim:

| Quem | Quem é | Abordagem | Área (sem login) |
|---|---|---|---|
| **Cliente promotor** | Já comprou e conhece o produto | Tom de família, mensagens pessoais | `/rede/<token>` |
| **Afiliado** | Comércio, influenciador ou imobiliária | Apresentação da empresa, público ideal, textos por segmento | `/rede/<token>` |
| **Indicador avulso** | Indicou uma vez, pela página ou por conversa | Acompanhamento até o PIX | `/indicador/<token>` |

O `token` da área é secreto e nunca vai nos links de indicação; o que circula é
o **código** público (ex: `CL-7K2QX`), que também serve para buscar no admin.
Os textos de cada abordagem ficam em [`src/lib/network.ts`](src/lib/network.ts).

### As duas situações de cada indicação

Cada lead carrega dois estados independentes, definidos em
[`src/lib/domain.ts`](src/lib/domain.ts):

**Situação do lead** (onde ele está no funil)
`Novo → Válido → Em atendimento → Reserva → Venda concluída` — ou `Cancelado/Distrato`.

**Situação do benefício** (o dinheiro)
`A liberar → Liberado → Pago` — ou `Cancelado`.

Marcar uma venda como concluída já libera o benefício automaticamente; registrar
um distrato cancela o benefício que ainda não foi pago.

---

## Rodando o projeto

Requisitos: **Node 24** (veja `.nvmrc`) e um banco **PostgreSQL**: um local, ou uma
*branch* do Neon só para desenvolvimento. Nunca aponte o ambiente local para o
banco de produção.

```bash
npm install
cp .env.example .env.local   # preencha DATABASE_URL e DATABASE_URL_UNPOOLED
npm run setup                # cria as tabelas e carrega a demonstração
npm run dev
```

> `npm run setup` e `npm run db:seed` **apagam todos os dados**. O seed recusa
> rodar se o `DATABASE_URL` não for local; para liberar de propósito num banco de
> demonstração remoto, use `ALLOW_SEED_REMOTE=true`.

Abra <http://localhost:3100> (a porta é fixa para não disputar com outros
projetos na 3000).

Em desenvolvimento, dá para navegar sem Firebase:

| Atalho | O que faz |
|---|---|
| <http://localhost:3100/demo/admin> | Entra como administrador |
| <http://localhost:3100/demo/corretor> | Entra como corretor (Carlos Mendes) |

Os atalhos funcionam mesmo já logado, e o menu lateral tem o botão
**Ver como corretor / Ver como admin**. Tudo isso é **sempre desligado na produção
da Vercel**, mesmo com `DEMO_MODE=true`: o atalho dá acesso de administrador a
quem enviar o cookie, então não existe em produção (há testes que travam essa regra).

### A demonstração

`npm run db:seed` carrega os empreendimentos da Moura Leite com estoque e
campanha: Reserva Central Parque 2 e Central Parque 2 (Avaré), Jardim dos Ipês
III (Taguaí), Reserva dos Ramos (Tatuí), Novo Horizonte Linda Fanton (Itatinga)
e Altavista Itu (Itu), todos com R$ 1.000 no PIX para quem indica e R$ 1.000 de
desconto para quem compra. Fotos de capa ficam em `public/empreendimentos/`.

## Recursos de destaque

- **Duplo benefício.** Cada campanha define quanto quem indica recebe no PIX e
  quanto o indicado ganha de desconto; os dois aparecem em toda a vitrine.
- **Cliente que indica.** Sem link de corretor, a página pede nome e WhatsApp de
  quem indica: é para essa pessoa que o PIX vai (aparece como "Cliente" nas
  indicações e no CSV).
- **Landing pages premium.** Três aberturas por campanha: foto do empreendimento
  (v1), creme com folhas no estilo das campanhas (v2) e prêmio em destaque (v3).
- **Painel do corretor.** Saldo a receber em estilo carteira, QR code do link
  para impressão, compartilhamento no WhatsApp e a jornada
  Semente → Muda → Árvore → Floresta conforme as vendas validadas.
- **Vitrine editável.** Em Empreendimentos o admin define fase, metragem, frase,
  foto e diferenciais, que alimentam a página inicial e as landing pages.
- **Como indicar.** Central do corretor com os três caminhos (link, clientes e
  afiliados), vídeos de treinamento, convites prontos e prévia das áreas.
  Para publicar um vídeo, preencha `youtubeId` ou `videoSrc` em
  [`src/lib/tutorials.ts`](src/lib/tutorials.ts); enquanto isso aparece o
  roteiro escrito.

### Áreas de demonstração

| Perfil | Endereço |
|---|---|
| Cliente promotor | <http://localhost:3100/rede/demo-cliente> |
| Afiliado | <http://localhost:3100/rede/demo-afiliado> |
| Indicador avulso | <http://localhost:3100/indicador/demo-indicador> |

### Marca "Indique e Ganhe"

A logo do programa é um redesenho em SVG (`public/logo-indique-e-ganhe.svg`).
Para usar o arquivo oficial, salve-o como `public/logo-indique-e-ganhe.png`,
que passa a ter prioridade.

### Scripts

| Comando | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` / `npm start` | Build e execução em produção |
| `npm run lint` | ESLint |
| `npm run typecheck` | Confere os tipos (TypeScript) sem gerar arquivos |
| `npm test` | Roda os testes (Vitest); `npm run test:watch` fica observando |
| `npm run db:push` | Aplica o `schema.prisma` no banco |
| `npm run db:seed` | Repovoa com o cenário de demonstração (apaga os dados atuais) |
| `npm run db:studio` | Abre o Prisma Studio para inspecionar o banco |
| `npm run setup` | `db:push` + `db:seed` |

---

## Configuração

Todas as variáveis estão documentadas, uma a uma, em [`.env.example`](.env.example).
Copie para `.env.local` (ignorado pelo Git) e preencha. **Nunca** coloque valores
reais no `.env.example`: ele vai para o repositório.

| Grupo | Variáveis | Sem elas |
|---|---|---|
| Banco | `DATABASE_URL`, `DATABASE_URL_UNPOOLED` | O sistema não sobe |
| Login | `NEXT_PUBLIC_FIREBASE_*` (6) e `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` | Ninguém consegue se cadastrar nem entrar (em desenvolvimento, só o atalho de demonstração) |
| Régua | `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `RESEND_API_KEY`, `EMAIL_FROM` | As mensagens ficam **simuladas** |
| Agendador | `CRON_SECRET` | `/api/cron/dispatch` recusa chamadas em produção |
| Links | `NEXT_PUBLIC_APP_URL` | O endereço é deduzido do próprio pedido |

As variáveis `NEXT_PUBLIC_*` entram na compilação e aparecem no navegador: mudar
uma delas exige um **novo deploy**. As outras são lidas só no servidor.

### Antes de ir para produção (Vercel)

1. **Banco:** `DATABASE_URL` e `DATABASE_URL_UNPOOLED` do Neon, e `npm run db:push`
   com as duas apontando para o banco certo. O Prisma só lê `.env`; para usar
   o `.env.local`, carregue-o antes (`set -a && . ./.env.local && set +a`).
2. **Firebase:** crie um projeto exclusivo, ative **E-mail/senha** em Authentication
   e registre um app Web. Para gravar as 8 variáveis na Vercel sem copiar à mão:
   `node scripts/firebase-env.mjs <chave-de-servico.json> <config-web.txt>`
   (use `--dry` para só conferir). Depois, faça um deploy e **apague o arquivo da chave**.
3. **Agendador:** defina `CRON_SECRET`. O `vercel.json` chama `/api/cron/dispatch`
   uma vez por dia (o plano Hobby só aceita isso; em plano Pro dá para encurtar).
4. **Régua:** preencha as credenciais de WhatsApp e e-mail; sem elas nada sai.
5. **Modo demonstração:** não defina `DEMO_MODE` em produção. Ele é ignorado lá, mas
   não deve existir.
6. **Primeiro administrador:** veja a seção abaixo.

---

## Como cadastrar um corretor

Há dois caminhos, e eles se encontram:

1. **O corretor se cadastra** em `/cadastro` (nome, CPF, WhatsApp, e-mail e
   senha). A conta nasce **pendente**; ele vê a tela "aguardando aprovação" até
   um administrador liberar em `/admin/brokers`.

2. **O administrador cadastra** pelo botão *Cadastrar corretor*, em
   `/admin/brokers`. Isso cria um **pré-cadastro já aprovado**, com as praças
   definidas. Quando a pessoa criar a senha em `/cadastro` com o mesmo e-mail, ela
   assume esse registro e entra direto, sem passar pela fila de aprovação.

> **Não esqueça das praças.** Um corretor só enxerga campanhas dos produtos das
> praças dele. Sem nenhuma praça marcada, o painel dele fica vazio — por isso a
> tabela mostra o aviso "Nenhuma praça" em amarelo.

### Como criar o primeiro administrador

Não há tela para isso: o primeiro admin nasce de um **pré-cadastro** no banco, com
id `pending:<e-mail>`, `role = ADMIN` e `approved = true`. Depois, a pessoa:

1. abre `/cadastro` e preenche com **o mesmo e-mail** do pré-cadastro e uma senha;
2. **confirma o e-mail** pelo link que o Firebase envia (sem isso o pré-cadastro
   não é assumido: é a trava que impede alguém de tomar o acesso de outra pessoa);
3. volta ao `/cadastro` e toca em **Já confirmei, continuar**; vê "Cadastro concluído!";
4. entra em `/login` e cai em `/admin`.

Quem faz login com um e-mail válido mas **sem cadastro concluído** vê um aviso no
login pedindo para finalizar em `/cadastro`; o sistema não fica em laço.

---

## Verificações automáticas

`.github/workflows/ci.yml` roda a cada envio para a branch principal e em todo pull
request: `npm ci`, `npm run lint`, `npm run typecheck`, `npm test` e `npm run build`.
Não usa credenciais reais (o banco do CI é um endereço de mentira, porque nada
consulta o banco nessas etapas). Os testes cobrem as regras em `src/lib/` que, se
quebrarem, custam dinheiro ou segurança: validação de CPF, funil e valor do benefício,
mensagens da régua, links e a trava do modo demonstração em produção.

---

## Organização do código

```
src/
├── app/
│   ├── (dashboard)/          # área autenticada (compartilha o menu lateral)
│   │   ├── admin/            # painel administrativo — layout exige ADMIN
│   │   └── corretor/         # painel do corretor — layout exige BROKER aprovado
│   ├── indique/[slug]/       # landing page pública da campanha
│   ├── cadastro/             # auto-cadastro do corretor
│   ├── login/  entrar/       # login e roteamento pós-login por papel
│   └── api/auth/session/     # troca o token do Firebase por um cookie de sessão
├── components/
│   ├── AppShell.tsx          # menu lateral responsivo, por papel
│   └── ui/                   # design system (Card, Badge, tabela, gráficos...)
├── lib/
│   ├── auth.ts               # getCurrentUser, requireAdmin, requireBroker
│   ├── domain.ts             # status, funil, templates de LP — fonte única de verdade
│   ├── stats.ts              # agregações do painel
│   ├── format.ts             # moeda, datas, telefone, CPF, slug
│   ├── validation.ts         # CPF/telefone/e-mail e o formato de resposta das ações
│   └── links.ts              # montagem dos links de indicação
└── proxy.ts                  # checa o cookie antes de renderizar rotas protegidas
```

### Onde a segurança acontece

Em três camadas, de fora para dentro:

1. **`src/proxy.ts`** — roda na borda e só verifica se existe cookie. Barato e rápido; não consulta o banco.
2. **Layouts** (`admin/layout.tsx`, `corretor/layout.tsx`) — `requireAdmin()` / `requireBroker()` releem o papel **do banco** a cada navegação. Revogar um corretor tem efeito imediato.
3. **Server Actions** — cada ação repete a verificação. Uma Server Action é um endpoint HTTP: não basta a página estar protegida.

O papel nunca vem do cookie ou do formulário — sempre da tabela `User`.

---

## Convenções

- **Textos em português**, incluindo comentários. O sistema é operado em pt-BR.
- **Rótulos de status** vêm sempre de `src/lib/domain.ts`. Nunca escreva "Venda concluída" à mão numa tela.
- **Formulários** usam Server Actions com `useActionState` e devolvem
  `ActionResult` (`{ ok, message, errors }`) em vez de lançar erro — assim a tela
  mostra o que houve em vez de falhar em silêncio.
- **Gráficos** são HTML/CSS, sem biblioteca, em `src/components/ui/charts.tsx`.
