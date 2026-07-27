-- =============================================================
-- Supervisor Técnico Virtual — Schema Supabase
-- Criado em: 2026-06-01
-- =============================================================

-- Habilitar extensão para geração de UUIDs
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =============================================================
-- TABELA: conversations
-- Representa cada atendimento registrado no Callbell
-- =============================================================
CREATE TABLE IF NOT EXISTS conversations (
    id                        UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    callbell_conversation_id  TEXT          NOT NULL UNIQUE,
    contact_name              TEXT          NOT NULL,
    contact_phone             TEXT          NOT NULL,
    agent_id                  TEXT,
    agent_name                TEXT,
    status                    TEXT          NOT NULL DEFAULT 'open'
                                            CHECK (status IN ('open', 'resolved', 'closed')),
    urgency_level             TEXT          NOT NULL DEFAULT 'green'
                                            CHECK (urgency_level IN ('green', 'yellow', 'red')),
    created_at                TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at                TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    closed_at                 TIMESTAMPTZ
);

-- Índices: conversations
CREATE INDEX IF NOT EXISTS idx_conversations_callbell_id  ON conversations (callbell_conversation_id);
CREATE INDEX IF NOT EXISTS idx_conversations_status        ON conversations (status);
CREATE INDEX IF NOT EXISTS idx_conversations_urgency       ON conversations (urgency_level);
CREATE INDEX IF NOT EXISTS idx_conversations_agent_id      ON conversations (agent_id);
CREATE INDEX IF NOT EXISTS idx_conversations_created_at    ON conversations (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_conversations_updated_at    ON conversations (updated_at DESC);

-- Trigger: atualiza updated_at automaticamente
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_conversations_updated_at
    BEFORE UPDATE ON conversations
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();


-- =============================================================
-- TABELA: messages
-- Mensagens individuais de cada conversa
-- =============================================================
CREATE TABLE IF NOT EXISTS messages (
    id               UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    conversation_id  UUID        NOT NULL REFERENCES conversations (id) ON DELETE CASCADE,
    sender_type      TEXT        NOT NULL CHECK (sender_type IN ('agent', 'contact')),
    content          TEXT        NOT NULL,
    sent_at          TIMESTAMPTZ NOT NULL,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Índices: messages
CREATE INDEX IF NOT EXISTS idx_messages_conversation_id ON messages (conversation_id);
CREATE INDEX IF NOT EXISTS idx_messages_sent_at         ON messages (sent_at DESC);
CREATE INDEX IF NOT EXISTS idx_messages_sender_type     ON messages (sender_type);


-- =============================================================
-- TABELA: urgency_status
-- Histórico de status de urgência por conversa, gerado pelo Claude
-- =============================================================
CREATE TABLE IF NOT EXISTS urgency_status (
    id               UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    conversation_id  UUID        NOT NULL REFERENCES conversations (id) ON DELETE CASCADE,
    level            TEXT        NOT NULL CHECK (level IN ('green', 'yellow', 'red')),
    reason           TEXT        NOT NULL,
    detected_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Índices: urgency_status
CREATE INDEX IF NOT EXISTS idx_urgency_conversation_id ON urgency_status (conversation_id);
CREATE INDEX IF NOT EXISTS idx_urgency_level            ON urgency_status (level);
CREATE INDEX IF NOT EXISTS idx_urgency_detected_at      ON urgency_status (detected_at DESC);


-- =============================================================
-- TABELA: alerts
-- Alertas gerados pelo supervisor com base na análise do Claude
-- =============================================================
CREATE TABLE IF NOT EXISTS alerts (
    id               UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    conversation_id  UUID        NOT NULL REFERENCES conversations (id) ON DELETE CASCADE,
    alert_type       TEXT        NOT NULL
                                 CHECK (alert_type IN ('delay', 'legal', 'return', 'complaint', 'not_closed')),
    description      TEXT        NOT NULL,
    is_active        BOOLEAN     NOT NULL DEFAULT TRUE,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Índices: alerts
CREATE INDEX IF NOT EXISTS idx_alerts_conversation_id ON alerts (conversation_id);
CREATE INDEX IF NOT EXISTS idx_alerts_alert_type       ON alerts (alert_type);
CREATE INDEX IF NOT EXISTS idx_alerts_is_active        ON alerts (is_active);
CREATE INDEX IF NOT EXISTS idx_alerts_created_at       ON alerts (created_at DESC);


-- =============================================================
-- TABELA: notes_log
-- Notas criadas no Callbell pelo supervisor
-- =============================================================
CREATE TABLE IF NOT EXISTS notes_log (
    id               UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    conversation_id  UUID        NOT NULL REFERENCES conversations (id) ON DELETE CASCADE,
    content          TEXT        NOT NULL,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Índices: notes_log
CREATE INDEX IF NOT EXISTS idx_notes_conversation_id ON notes_log (conversation_id);
CREATE INDEX IF NOT EXISTS idx_notes_created_at       ON notes_log (created_at DESC);


-- =============================================================
-- TABELA: dashboard_metrics
-- Contadores agregados por dia para o dashboard
-- =============================================================
CREATE TABLE IF NOT EXISTS dashboard_metrics (
    id             UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    date           DATE        NOT NULL UNIQUE,
    total_closed   INTEGER     NOT NULL DEFAULT 0,
    total_open     INTEGER     NOT NULL DEFAULT 0,
    total_red      INTEGER     NOT NULL DEFAULT 0,
    total_yellow   INTEGER     NOT NULL DEFAULT 0,
    total_green    INTEGER     NOT NULL DEFAULT 0,
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Índices: dashboard_metrics
CREATE INDEX IF NOT EXISTS idx_metrics_date       ON dashboard_metrics (date DESC);
CREATE INDEX IF NOT EXISTS idx_metrics_updated_at ON dashboard_metrics (updated_at DESC);

-- Trigger: atualiza updated_at automaticamente
CREATE TRIGGER trg_metrics_updated_at
    BEFORE UPDATE ON dashboard_metrics
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();


-- =============================================================
-- REALTIME — Publicação das tabelas críticas
-- Necessário para o dashboard receber atualizações em tempo real
-- =============================================================
ALTER PUBLICATION supabase_realtime ADD TABLE conversations;
ALTER PUBLICATION supabase_realtime ADD TABLE urgency_status;
ALTER PUBLICATION supabase_realtime ADD TABLE alerts;


-- =============================================================
-- COMENTÁRIOS nas tabelas
-- =============================================================
COMMENT ON TABLE conversations      IS 'Atendimentos registrados via Callbell';
COMMENT ON TABLE messages           IS 'Mensagens individuais de cada conversa';
COMMENT ON TABLE urgency_status     IS 'Histórico de níveis de urgência detectados pelo Claude AI';
COMMENT ON TABLE alerts             IS 'Alertas gerados pelo Supervisor Técnico Virtual';
COMMENT ON TABLE notes_log          IS 'Notas inseridas pelo supervisor no Callbell';
COMMENT ON TABLE dashboard_metrics  IS 'Métricas diárias agregadas para o dashboard';

COMMENT ON COLUMN conversations.urgency_level IS 'green = normal | yellow = atenção | red = crítico';
COMMENT ON COLUMN conversations.status        IS 'open = em aberto | resolved = resolvido | closed = encerrado';
COMMENT ON COLUMN alerts.alert_type           IS 'delay=atraso | legal=ameaça jurídica | return=devolução | complaint=reclamação | not_closed=não encerrado';
COMMENT ON COLUMN urgency_status.reason       IS 'Explicação gerada pelo Claude para o nível de urgência detectado';
