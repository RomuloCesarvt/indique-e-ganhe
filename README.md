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

```bash
npm install
npm run setup   # cria o banco SQLite e popula com dados de demonstração
npm run dev
```

Abra <http://localhost:3100> (a porta é fixa para não disputar com outros
projetos na 3000).

Em desenvolvimento, dá para navegar sem Firebase:

| Atalho | O que faz |
|---|---|
| <http://localhost:3100/demo/admin> | Entra como administrador |
| <http://localhost:3100/demo/corretor> | Entra como corretor (Carlos Mendes) |

Os atalhos funcionam mesmo já logado, e o menu lateral tem o botão
**Ver como corretor / Ver como admin**. Tudo isso some em produção.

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
| `npm run db:push` | Aplica o `schema.prisma` no banco |
| `npm run db:seed` | Repovoa com o cenário de demonstração (apaga os dados atuais) |
| `npm run db:studio` | Abre o Prisma Studio para inspecionar o banco |
| `npm run setup` | `db:push` + `db:seed` |

---

## Configuração

O arquivo `.env` guarda tudo. Para desenvolvimento, só o `DATABASE_URL` é
necessário.

```env
DATABASE_URL="file:./dev.db"

# Login real (Firebase Authentication) — opcional em desenvolvimento
NEXT_PUBLIC_FIREBASE_API_KEY=""
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=""
NEXT_PUBLIC_FIREBASE_PROJECT_ID=""
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=""
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=""
NEXT_PUBLIC_FIREBASE_APP_ID=""

# Firebase Admin (servidor) — necessário para o login real
FIREBASE_CLIENT_EMAIL=""
FIREBASE_PRIVATE_KEY=""

# Domínio usado ao montar os links copiáveis.
# Sem isso, o sistema deduz do próprio pedido (funciona bem em localhost).
NEXT_PUBLIC_APP_URL="https://app.mouraleite.com.br"
```

### Antes de ir para produção

1. Preencha as credenciais do Firebase (o acesso de demonstração se desativa sozinho fora de desenvolvimento).
2. Troque o SQLite por PostgreSQL em `prisma/schema.prisma` e rode `prisma migrate deploy`.
3. Defina `NEXT_PUBLIC_APP_URL` com o domínio real.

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
