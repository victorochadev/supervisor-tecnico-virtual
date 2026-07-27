-- =============================================================
-- Supervisor Técnico Virtual — Seed de dados mock
-- Rodar no SQL Editor do Supabase para popular o banco
-- =============================================================

-- Limpar dados anteriores (ordem inversa das FKs)
DELETE FROM notes_log;
DELETE FROM dashboard_metrics;
DELETE FROM alerts;
DELETE FROM urgency_status;
DELETE FROM messages;
DELETE FROM conversations;

-- =============================================================
-- CONVERSATIONS
-- =============================================================
INSERT INTO conversations (id, callbell_conversation_id, contact_name, contact_phone, agent_id, agent_name, status, urgency_level, created_at, updated_at, closed_at, customer_rating) VALUES
  ('a1b2c3d4-0001-4000-8000-000000000001', 'cb_conv_001', 'Marcos Antônio Ferreira', '+5511987654321', 'agent_42', 'Juliana Costa',  'open',     'red',    '2026-06-01T08:15:00-03:00', '2026-06-01T11:40:00-03:00', NULL,                       NULL),
  ('a1b2c3d4-0002-4000-8000-000000000002', 'cb_conv_002', 'Fernanda Lima Souza',    '+5521976543210', 'agent_17', 'Roberto Mendes', 'open',     'yellow', '2026-06-01T09:00:00-03:00', '2026-06-01T10:55:00-03:00', NULL,                       NULL),
  ('a1b2c3d4-0003-4000-8000-000000000003', 'cb_conv_003', 'Carlos Eduardo Pinto',   '+5531965432109', 'agent_08', 'Aline Rodrigues','open',     'yellow', '2026-05-31T16:30:00-03:00', '2026-06-01T08:00:00-03:00', NULL,                       NULL),
  ('a1b2c3d4-0004-4000-8000-000000000004', 'cb_conv_004', 'Ana Paula Nascimento',   '+5541954321098', 'agent_42', 'Juliana Costa',  'resolved', 'green',  '2026-06-01T07:45:00-03:00', '2026-06-01T09:30:00-03:00', NULL,                       5),
  ('a1b2c3d4-0005-4000-8000-000000000005', 'cb_conv_005', 'Ricardo Gomes Alves',    '+5561943210987', 'agent_17', 'Roberto Mendes', 'closed',   'green',  '2026-05-31T14:00:00-03:00', '2026-05-31T15:20:00-03:00', '2026-05-31T15:20:00-03:00', 4);

-- =============================================================
-- MESSAGES
-- =============================================================
INSERT INTO messages (id, conversation_id, sender_type, content, sent_at) VALUES
  -- Conversa 1 — Marcos (RED: ameaça jurídica)
  ('aa000001-0001-4000-8000-000000000001', 'a1b2c3d4-0001-4000-8000-000000000001', 'contact', 'Olá, comprei um produto há 3 semanas e ele veio com defeito. Já tentei resolver isso várias vezes e ninguém me ajuda.', '2026-06-01T08:15:00-03:00'),
  ('aa000001-0002-4000-8000-000000000002', 'a1b2c3d4-0001-4000-8000-000000000001', 'agent',   'Olá Marcos, tudo bem? Pode me passar o número do pedido para eu verificar?', '2026-06-01T08:30:00-03:00'),
  ('aa000001-0003-4000-8000-000000000003', 'a1b2c3d4-0001-4000-8000-000000000001', 'contact', 'Pedido #78432. Isso é um absurdo! Já liguei 4 vezes. Vou acionar o Procon e entrar com processo judicial se não resolverem hoje.', '2026-06-01T09:10:00-03:00'),
  ('aa000001-0004-4000-8000-000000000004', 'a1b2c3d4-0001-4000-8000-000000000001', 'contact', 'Meu advogado já está ciente do caso. Estou gravando tudo.', '2026-06-01T11:40:00-03:00'),

  -- Conversa 2 — Fernanda (YELLOW: devolução)
  ('aa000002-0001-4000-8000-000000000001', 'a1b2c3d4-0002-4000-8000-000000000002', 'contact', 'Boa tarde! Preciso fazer a devolução do meu pedido #65210. O produto não era o que eu esperava.', '2026-06-01T09:00:00-03:00'),
  ('aa000002-0002-4000-8000-000000000002', 'a1b2c3d4-0002-4000-8000-000000000002', 'agent',   'Olá Fernanda! Claro, vou verificar o pedido e ver as opções de devolução disponíveis para você.', '2026-06-01T09:15:00-03:00'),
  ('aa000002-0003-4000-8000-000000000003', 'a1b2c3d4-0002-4000-8000-000000000002', 'contact', 'Quero o reembolso completo no cartão. Se não conseguirem, vou cancelar minha conta e registrar reclamação no Reclame Aqui.', '2026-06-01T10:55:00-03:00'),

  -- Conversa 3 — Carlos (YELLOW: atraso)
  ('aa000003-0001-4000-8000-000000000001', 'a1b2c3d4-0003-4000-8000-000000000003', 'contact', 'Boa tarde, quero saber o status do meu pedido #54321 que deveria ter chegado ontem.', '2026-05-31T16:30:00-03:00'),
  ('aa000003-0002-4000-8000-000000000002', 'a1b2c3d4-0003-4000-8000-000000000003', 'agent',   'Olá Carlos, vou verificar o rastreamento do seu pedido agora.', '2026-05-31T16:45:00-03:00'),
  ('aa000003-0003-4000-8000-000000000003', 'a1b2c3d4-0003-4000-8000-000000000003', 'contact', 'Continua aguardando? Já faz 15 horas que não me respondem. Isso é um desrespeito.', '2026-06-01T08:00:00-03:00'),

  -- Conversa 4 — Ana Paula (GREEN: resolvida)
  ('aa000004-0001-4000-8000-000000000001', 'a1b2c3d4-0004-4000-8000-000000000004', 'contact', 'Bom dia! Gostaria de saber o prazo estimado de entrega para o CEP 80010-000.', '2026-06-01T07:45:00-03:00'),
  ('aa000004-0002-4000-8000-000000000002', 'a1b2c3d4-0004-4000-8000-000000000004', 'agent',   'Bom dia Ana Paula! Para seu CEP o prazo é de 3 a 5 dias úteis após a confirmação do pagamento.', '2026-06-01T08:00:00-03:00'),
  ('aa000004-0003-4000-8000-000000000003', 'a1b2c3d4-0004-4000-8000-000000000004', 'contact', 'Perfeito, muito obrigada pela informação!', '2026-06-01T09:30:00-03:00'),

  -- Conversa 5 — Ricardo (GREEN: fechada)
  ('aa000005-0001-4000-8000-000000000001', 'a1b2c3d4-0005-4000-8000-000000000005', 'contact', 'Quero trocar o produto que comprei pelo modelo maior. É possível?', '2026-05-31T14:00:00-03:00'),
  ('aa000005-0002-4000-8000-000000000002', 'a1b2c3d4-0005-4000-8000-000000000005', 'agent',   'Olá Ricardo! Sim, dentro do prazo de troca. Vou iniciar o processo agora mesmo.', '2026-05-31T14:10:00-03:00'),
  ('aa000005-0003-4000-8000-000000000003', 'a1b2c3d4-0005-4000-8000-000000000005', 'contact', 'Ótimo! Muito obrigado, foi tudo muito rápido.', '2026-05-31T15:15:00-03:00');

-- =============================================================
-- URGENCY_STATUS
-- =============================================================
INSERT INTO urgency_status (id, conversation_id, level, reason, detected_at) VALUES
  ('bb000001-0001-4000-8000-000000000001', 'a1b2c3d4-0001-4000-8000-000000000001', 'red',    'Cliente mencionou explicitamente Procon, processo judicial e advogado. Produto com defeito sem resolução há 3 semanas. Tom altamente agressivo.', '2026-06-01T11:41:00-03:00'),
  ('bb000002-0001-4000-8000-000000000002', 'a1b2c3d4-0002-4000-8000-000000000002', 'yellow', 'Solicitação de devolução e reembolso com ameaça de registro no Reclame Aqui e cancelamento de conta.', '2026-06-01T10:56:00-03:00'),
  ('bb000003-0001-4000-8000-000000000003', 'a1b2c3d4-0003-4000-8000-000000000003', 'yellow', 'Atendimento sem resposta do agente há mais de 15 horas. Cliente expressando insatisfação com o tempo de espera.', '2026-06-01T08:01:00-03:00'),
  ('bb000004-0001-4000-8000-000000000004', 'a1b2c3d4-0004-4000-8000-000000000004', 'green',  'Dúvida simples sobre prazo de entrega respondida com clareza. Cliente satisfeito e sem reclamações.', '2026-06-01T09:31:00-03:00'),
  ('bb000005-0001-4000-8000-000000000005', 'a1b2c3d4-0005-4000-8000-000000000005', 'green',  'Troca de produto realizada com sucesso dentro do prazo. Cliente satisfeito. Conversa encerrada adequadamente.', '2026-05-31T15:16:00-03:00');

-- =============================================================
-- ALERTS
-- =============================================================
INSERT INTO alerts (id, conversation_id, alert_type, description, is_active, created_at) VALUES
  ('cc000001-0001-4000-8000-000000000001', 'a1b2c3d4-0001-4000-8000-000000000001', 'legal',     'Cliente Marcos Antônio Ferreira (+5511987654321) ameaçou acionar o Procon e entrar com processo judicial. Mencionou ter advogado acompanhando o caso. Escalada imediata necessária.', true,  '2026-06-01T11:41:10-03:00'),
  ('cc000001-0002-4000-8000-000000000002', 'a1b2c3d4-0001-4000-8000-000000000001', 'complaint', 'Produto com defeito relatado há 3 semanas sem resolução. 4 tentativas de contato anteriores registradas pelo cliente.',                                                              true,  '2026-06-01T11:41:12-03:00'),
  ('cc000002-0001-4000-8000-000000000003', 'a1b2c3d4-0002-4000-8000-000000000002', 'return',    'Cliente Fernanda Lima Souza (+5521976543210) solicitou devolução e reembolso integral no cartão. Pedido #65210 em análise pelo agente Roberto Mendes.',                               true,  '2026-06-01T10:56:15-03:00'),
  ('cc000003-0001-4000-8000-000000000004', 'a1b2c3d4-0003-4000-8000-000000000003', 'delay',     'Atendimento de Carlos Eduardo Pinto (+5531965432109) aberto há mais de 15 horas sem resposta do agente Aline Rodrigues. SLA crítico ultrapassado.',                                  true,  '2026-06-01T08:01:20-03:00'),
  ('cc000004-0001-4000-8000-000000000005', 'a1b2c3d4-0004-4000-8000-000000000004', 'not_closed','Conversa com Ana Paula Nascimento resolvida mas ainda não foi encerrada formalmente. Agente: Juliana Costa.',                                                                        false, '2026-06-01T09:32:00-03:00');

-- =============================================================
-- DASHBOARD_METRICS
-- =============================================================
INSERT INTO dashboard_metrics (id, date, total_closed, total_open, total_red, total_yellow, total_green) VALUES
  ('dd000001-0001-4000-8000-000000000001', '2026-06-01', 1, 3, 1, 2, 2),
  ('dd000002-0001-4000-8000-000000000002', '2026-05-31', 1, 1, 0, 1, 1);

-- =============================================================
-- NOTES_LOG
-- =============================================================
INSERT INTO notes_log (id, conversation_id, content, created_at) VALUES
  ('ee000001-0001-4000-8000-000000000001', 'a1b2c3d4-0001-4000-8000-000000000001', '[SUPERVISOR AUTO] URGÊNCIA VERMELHA — Cliente com ameaça jurídica ativa. Notificado supervisor às 11:41. Escalar para gerência imediatamente.', '2026-06-01T11:41:30-03:00'),
  ('ee000002-0001-4000-8000-000000000002', 'a1b2c3d4-0002-4000-8000-000000000002', '[SUPERVISOR AUTO] Solicitação de devolução identificada. Verificar política de reembolso e autorizar devolução conforme CDC.', '2026-06-01T10:56:35-03:00'),
  ('ee000003-0001-4000-8000-000000000003', 'a1b2c3d4-0003-4000-8000-000000000003', '[SUPERVISOR AUTO] ALERTA DE ATRASO — Atendimento sem resposta há +15h. Agente Aline Rodrigues notificada.', '2026-06-01T08:01:40-03:00');
