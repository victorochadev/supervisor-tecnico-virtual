-- =============================================================
-- Fix: permite anon fazer UPDATE em conversations e alerts
-- Necessário para o botão "Resolver" do dashboard funcionar
-- =============================================================

CREATE POLICY "conversations_update_anon"
    ON conversations
    FOR UPDATE
    TO anon
    USING (true)
    WITH CHECK (true);

CREATE POLICY "alerts_update_anon"
    ON alerts
    FOR UPDATE
    TO anon
    USING (true)
    WITH CHECK (true);

GRANT UPDATE ON conversations TO anon;
GRANT UPDATE ON alerts        TO anon;
