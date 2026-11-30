-- Fecha a API pública do Supabase para as tabelas do sistema.
--
-- No Supabase, as tabelas do esquema "public" ficam acessíveis pela API REST com
-- a chave publicável (a que vai para o navegador). Aqui elas têm CPF, telefone e
-- chave PIX, então: liga a proteção por linha (RLS) SEM nenhuma política e tira
-- as permissões dos papéis públicos. O sistema não é afetado, porque o servidor
-- acessa o banco pelo Prisma com o usuário "postgres".
--
-- RODE DE NOVO sempre que uma tabela nova for criada (depois de um `db push`).

DO $$
DECLARE
  t record;
BEGIN
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t.tablename);
    EXECUTE format('REVOKE ALL ON TABLE public.%I FROM anon, authenticated', t.tablename);
  END LOOP;
END $$;
