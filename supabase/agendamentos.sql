-- Tabela de agendamentos sincronizados do Google Agenda
CREATE TABLE IF NOT EXISTS agendamentos (
  id             uuid        DEFAULT gen_random_uuid() PRIMARY KEY,
  gcal_event_id  text        UNIQUE NOT NULL,
  client_name    text        NOT NULL DEFAULT '',
  phone          text        DEFAULT '',
  agent_name     text        DEFAULT '',
  scheduled_at   timestamptz NOT NULL,
  calendar_id    text        DEFAULT '',
  status         text        DEFAULT 'agendado', -- agendado | concluido | cancelado
  created_at     timestamptz DEFAULT now(),
  updated_at     timestamptz DEFAULT now()
);

ALTER TABLE agendamentos ENABLE ROW LEVEL SECURITY;

-- Leitura pública para o dashboard (anon key)
CREATE POLICY "anon_select_agendamentos"
  ON agendamentos FOR SELECT TO anon USING (true);

-- Leitura para usuários autenticados
CREATE POLICY "authenticated_select_agendamentos"
  ON agendamentos FOR SELECT TO authenticated USING (true);

-- CRUD completo para o n8n (service_role key)
CREATE POLICY "service_role_all_agendamentos"
  ON agendamentos FOR ALL TO service_role USING (true);

-- Index para ordenação por data
CREATE INDEX IF NOT EXISTS idx_agendamentos_scheduled_at
  ON agendamentos (scheduled_at ASC);

-- Index para busca por técnico
CREATE INDEX IF NOT EXISTS idx_agendamentos_agent_name
  ON agendamentos (agent_name);
