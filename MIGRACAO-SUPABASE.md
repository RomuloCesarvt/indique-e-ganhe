# Migração para o Supabase (conta paga da empresa)

O projeto já está preparado. O banco atual (Neon) e o login atual continuam
valendo até você trocar as variáveis. Para voltar atrás, basta restaurar as
variáveis antigas e publicar de novo.

> Nunca cole senhas ou chaves em chats, e-mails ou no Git. Os arquivos `.env*`
> já são ignorados pelo Git e pela Vercel (só o `.env.example` é versionado).

## 1. Criar o projeto no Supabase

1. Na conta paga, crie um projeto na região **South America (São Paulo)**.
2. Guarde a senha do banco num cofre de senhas.
3. Confira no painel quanto o projeto novo acrescenta à fatura antes de criar.

## 2. Arquivo `.env.supabase` (na pasta do projeto)

Em **Connect**, copie os endereços:

```
# "Transaction pooler" (porta 6543) + ?pgbouncer=true no final
DATABASE_URL="postgresql://...:6543/postgres?pgbouncer=true"
# "Session pooler" (porta 5432)
DATABASE_URL_UNPOOLED="postgresql://...:5432/postgres"
```

## 3. Copiar o banco

O `.env.local` precisa continuar apontando para o banco atual (é a origem).

```bash
node scripts/migrar-supabase.mjs
```

Esse primeiro comando só confere e mostra as contagens. Se estiver certo:

```bash
node scripts/migrar-supabase.mjs --executar
```

Ele cria as tabelas, **fecha a API pública (RLS)** e copia os dados numa única
transação. O destino precisa estar vazio. Faça num horário sem uso: o que for
cadastrado no banco antigo depois da cópia não vai junto.

Depois de qualquer tabela nova no futuro, rode de novo
`prisma/supabase-rls.sql` no SQL Editor do Supabase.

## 4. Configurar o login (painel do Supabase > Authentication)

1. **Sign In / Providers > Email:** ligado, com **Confirm email LIGADO**.
   Obrigatório: é a confirmação que impede alguém de assumir o cadastro de outra
   pessoa.
2. **URL Configuration:** `Site URL` = endereço do site; em `Redirect URLs`,
   acrescente `https://SEU-SITE/auth/callback**`.
3. **Emails > SMTP:** configure o servidor de e-mail da empresa. O envio padrão
   do Supabase tem limite baixo e não serve para uso real.
4. **Emails > Templates:** troque o link, para funcionar mesmo se a pessoa abrir
   o e-mail em outro aparelho:
   - *Confirm signup*:
     `{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=email`
   - *Reset password*:
     `{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=recovery&next=/redefinir-senha`
5. **Azure (equipe interna), quando a TI liberar:** registrar o aplicativo no
   Azure como *single tenant*, com o endereço de retorno que o Supabase mostra
   em *Providers > Azure*; preencher lá o Client ID, o Secret e a *Tenant URL*
   da empresa.

## 5. Variáveis na Vercel (Settings > Environment Variables)

| Variável | Valor |
|---|---|
| `DATABASE_URL` | o mesmo do `.env.supabase` |
| `DATABASE_URL_UNPOOLED` | o mesmo do `.env.supabase` |
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key (nunca a *secret*) |
| `NEXT_PUBLIC_APP_URL` | endereço do site |
| `ADMIN_EMAILS` | e-mails dos administradores, separados por vírgula |
| `NEXT_PUBLIC_AZURE_LOGIN` | `true` só depois do passo 4.5 |

Depois publique de novo (as `NEXT_PUBLIC_*` só valem após um novo deploy).

**Antes de publicar:** em 30/11/2026 o site respondia `402 DEPLOYMENT_DISABLED`.
É preciso regularizar a conta da Vercel (ou definir outra hospedagem).

## 6. Primeiro administrador

- **Com Azure:** coloque o e-mail em `ADMIN_EMAILS` e entre pelo botão
  "Entrar com Microsoft".
- **Sem Azure ainda:** faça o cadastro em `/cadastro` com o seu e-mail,
  confirme, e rode no SQL Editor:

  ```sql
  update "User" set role = 'ADMIN', approved = true where email = 'voce@mouraleite.com.br';
  ```

## 7. Corretores que já existem

As senhas não são migradas. Cada corretor refaz o cadastro em `/cadastro` com o
**mesmo e-mail**; ao confirmar, o sistema reaproveita praças, rede, indicações e
aprovação.

## 8. Conferir depois de publicar

- [ ] Cadastro novo chega o e-mail e a conta fica "aguardando aprovação"
- [ ] Login do corretor aprovado abre o painel
- [ ] "Esqueci minha senha" funciona
- [ ] Admin entra e vê as indicações
- [ ] "Sair" encerra a sessão
- [ ] Indicação pela página pública aparece no admin
- [ ] No Supabase, *Advisors > Security* sem tabela exposta

Quando tudo estiver confirmado: remover o Firebase do código e das variáveis, e
só então desativar o banco antigo.
