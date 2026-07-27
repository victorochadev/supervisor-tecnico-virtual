-- =============================================================
-- Adiciona coluna customer_rating à tabela conversations
-- Rodar no SQL Editor do Supabase antes de usar o dashboard
-- =============================================================

ALTER TABLE conversations
  ADD COLUMN IF NOT EXISTS customer_rating INTEGER
  CHECK (customer_rating BETWEEN 1 AND 5);

-- Dados de demo — avaliações para as conversas resolvidas/fechadas
UPDATE conversations SET customer_rating = 5
  WHERE id = 'a1b2c3d4-0004-4000-8000-000000000004'; -- Ana Paula (resolved)

UPDATE conversations SET customer_rating = 4
  WHERE id = 'a1b2c3d4-0005-4000-8000-000000000005'; -- Ricardo (closed)
