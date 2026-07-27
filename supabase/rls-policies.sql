-- =============================================================
-- Supervisor Técnico Virtual — Row Level Security (RLS)
-- Criado em: 2026-06-01
-- =============================================================
-- Estratégia:
--   • Leitura (SELECT): usuários autenticados podem ler todos os dados
--   • Escrita (INSERT/UPDATE/DELETE): apenas service_role (backend/n8n)
--   • Usuários anônimos (anon): sem acesso a nenhuma tabela
-- =============================================================

-- =============================================================
-- Habilitar RLS em todas as tabelas
-- =============================================================
ALTER TABLE conversations     ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages          ENABLE ROW LEVEL SECURITY;
ALTER TABLE urgency_status    ENABLE ROW LEVEL SECURITY;
ALTER TABLE alerts            ENABLE ROW LEVEL SECURITY;
ALTER TABLE notes_log         ENABLE ROW LEVEL SECURITY;
ALTER TABLE dashboard_metrics ENABLE ROW LEVEL SECURITY;


-- =============================================================
-- TABELA: conversations
-- =============================================================

-- Leitura: qualquer usuário autenticado pode visualizar conversas
CREATE POLICY "conversations_select_authenticated"
    ON conversations
    FOR SELECT
    TO authenticated
    USING (true);

-- Inserção: somente service_role (n8n, backend)
CREATE POLICY "conversations_insert_service"
    ON conversations
    FOR INSERT
    TO service_role
    WITH CHECK (true);

-- Atualização: somente service_role
CREATE POLICY "conversations_update_service"
    ON conversations
    FOR UPDATE
    TO service_role
    USING (true)
    WITH CHECK (true);

-- Exclusão: somente service_role
CREATE POLICY "conversations_delete_service"
    ON conversations
    FOR DELETE
    TO service_role
    USING (true);


-- =============================================================
-- TABELA: messages
-- =============================================================

CREATE POLICY "messages_select_authenticated"
    ON messages
    FOR SELECT
    TO authenticated
    USING (true);

CREATE POLICY "messages_insert_service"
    ON messages
    FOR INSERT
    TO service_role
    WITH CHECK (true);

CREATE POLICY "messages_update_service"
    ON messages
    FOR UPDATE
    TO service_role
    USING (true)
    WITH CHECK (true);

CREATE POLICY "messages_delete_service"
    ON messages
    FOR DELETE
    TO service_role
    USING (true);


-- =============================================================
-- TABELA: urgency_status
-- =============================================================

CREATE POLICY "urgency_status_select_authenticated"
    ON urgency_status
    FOR SELECT
    TO authenticated
    USING (true);

CREATE POLICY "urgency_status_insert_service"
    ON urgency_status
    FOR INSERT
    TO service_role
    WITH CHECK (true);

CREATE POLICY "urgency_status_update_service"
    ON urgency_status
    FOR UPDATE
    TO service_role
    USING (true)
    WITH CHECK (true);

CREATE POLICY "urgency_status_delete_service"
    ON urgency_status
    FOR DELETE
    TO service_role
    USING (true);


-- =============================================================
-- TABELA: alerts
-- =============================================================

CREATE POLICY "alerts_select_authenticated"
    ON alerts
    FOR SELECT
    TO authenticated
    USING (true);

CREATE POLICY "alerts_insert_service"
    ON alerts
    FOR INSERT
    TO service_role
    WITH CHECK (true);

CREATE POLICY "alerts_update_service"
    ON alerts
    FOR UPDATE
    TO service_role
    USING (true)
    WITH CHECK (true);

CREATE POLICY "alerts_delete_service"
    ON alerts
    FOR DELETE
    TO service_role
    USING (true);


-- =============================================================
-- TABELA: notes_log
-- =============================================================

CREATE POLICY "notes_log_select_authenticated"
    ON notes_log
    FOR SELECT
    TO authenticated
    USING (true);

CREATE POLICY "notes_log_insert_service"
    ON notes_log
    FOR INSERT
    TO service_role
    WITH CHECK (true);

CREATE POLICY "notes_log_update_service"
    ON notes_log
    FOR UPDATE
    TO service_role
    USING (true)
    WITH CHECK (true);

CREATE POLICY "notes_log_delete_service"
    ON notes_log
    FOR DELETE
    TO service_role
    USING (true);


-- =============================================================
-- TABELA: dashboard_metrics
-- =============================================================

CREATE POLICY "dashboard_metrics_select_authenticated"
    ON dashboard_metrics
    FOR SELECT
    TO authenticated
    USING (true);

CREATE POLICY "dashboard_metrics_insert_service"
    ON dashboard_metrics
    FOR INSERT
    TO service_role
    WITH CHECK (true);

CREATE POLICY "dashboard_metrics_update_service"
    ON dashboard_metrics
    FOR UPDATE
    TO service_role
    USING (true)
    WITH CHECK (true);

CREATE POLICY "dashboard_metrics_delete_service"
    ON dashboard_metrics
    FOR DELETE
    TO service_role
    USING (true);


-- =============================================================
-- Políticas SELECT para anon (dashboard público sem login)
-- O dashboard usa a anon key — concede leitura nas tabelas do dashboard
-- =============================================================
CREATE POLICY "conversations_select_anon"
    ON conversations FOR SELECT TO anon USING (true);

CREATE POLICY "urgency_status_select_anon"
    ON urgency_status FOR SELECT TO anon USING (true);

CREATE POLICY "alerts_select_anon"
    ON alerts FOR SELECT TO anon USING (true);

CREATE POLICY "dashboard_metrics_select_anon"
    ON dashboard_metrics FOR SELECT TO anon USING (true);

-- Tabelas internas — anon sem acesso
REVOKE ALL ON messages  FROM anon;
REVOKE ALL ON notes_log FROM anon;

-- GRANT SELECT para anon nas tabelas expostas ao dashboard
GRANT SELECT ON conversations     TO anon;
GRANT SELECT ON urgency_status    TO anon;
GRANT SELECT ON alerts            TO anon;
GRANT SELECT ON dashboard_metrics TO anon;


-- =============================================================
-- GRANT para authenticated (apenas leitura via políticas acima)
-- =============================================================
GRANT SELECT ON conversations     TO authenticated;
GRANT SELECT ON messages          TO authenticated;
GRANT SELECT ON urgency_status    TO authenticated;
GRANT SELECT ON alerts            TO authenticated;
GRANT SELECT ON notes_log         TO authenticated;
GRANT SELECT ON dashboard_metrics TO authenticated;


-- =============================================================
-- GRANT total para service_role (backend, n8n, Claude pipeline)
-- =============================================================
GRANT ALL ON conversations     TO service_role;
GRANT ALL ON messages          TO service_role;
GRANT ALL ON urgency_status    TO service_role;
GRANT ALL ON alerts            TO service_role;
GRANT ALL ON notes_log         TO service_role;
GRANT ALL ON dashboard_metrics TO service_role;
