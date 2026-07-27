// =============================================================
// Supervisor Técnico Virtual — Nós JavaScript para n8n
// Cada função é um nó "Code" independente.
// Contexto de execução: n8n Code node (JavaScript)
// =============================================================


// =============================================================
// FLUXO 1 — Normalizar payload Callbell
// Nó: "Normalizar Webhook Callbell"
// Trigger: Webhook node com payload do Callbell
// Extrai e normaliza os dados do webhook Callbell
// Input: $input.first().json (payload raw do Callbell)
// Output: objeto normalizado com todos os campos necessários
// =============================================================

function normalizarPayloadCallbell() {
  const raw = $input.first().json
  const conv = raw.payload?.conversation
  const msg = raw.payload?.message

  if (!conv || !msg) {
    throw new Error('Payload Callbell inválido: campos conversation ou message ausentes')
  }

  const normalized = {
    event_type: raw.event,
    conversation_id: conv.uuid,
    conversation_status: conv.status,
    conversation_href: conv.href,
    conversation_created_at: conv.created_at,
    conversation_updated_at: conv.updated_at,
    open_since: conv.open_since,

    contact_name: conv.contact?.name ?? null,
    contact_phone: conv.contact?.phone_number ?? null,
    contact_uuid: conv.contact?.uuid ?? null,
    contact_channel: conv.contact?.channel ?? null,
    contact_tags: conv.contact?.tags ?? [],

    agent_id: conv.assigned_agent?.uuid ?? null,
    agent_name: conv.assigned_agent?.name ?? null,
    agent_email: conv.assigned_agent?.email ?? null,

    team_id: conv.assigned_team?.uuid ?? null,
    team_name: conv.assigned_team?.name ?? null,

    channel_uuid: conv.channel_uuid ?? null,
    channel_type: conv.channel_type ?? null,
    unread_count: conv.unread_messages_count ?? 0,

    last_message_uuid: msg.uuid,
    last_message_body: msg.body ?? '',
    last_message_type: msg.type ?? 'text',
    last_message_status: msg.status ?? null,
    last_message_sender_type: msg.sender?.type ?? null,
    last_message_sender_name: msg.sender?.name ?? null,
    last_message_at: msg.sent_at ?? msg.created_at,
  }

  return [{ json: normalized }]
}


// =============================================================
// FLUXO 2 — Preparar prompt para Claude
// Nó: "Preparar Prompt Claude"
// Monta o prompt com o histórico da conversa
// Input: $input.first().json = { normalized (do Fluxo 1), messages: [] }
// Output: objeto com messages[] no formato da API Claude (Anthropic)
// =============================================================

function prepararPromptClaude() {
  const item = $input.first().json

  // Histórico buscado pelo nó HTTP anterior via GET /conversations/{uuid}/messages
  const messages = item.messages ?? []

  const transcript = messages
    .sort((a, b) => new Date(a.sent_at) - new Date(b.sent_at))
    .map(m => {
      const role = m.sender_type === 'agent' ? 'Agente' : 'Cliente'
      const time = new Date(m.sent_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
      return `[${time}] ${role}: ${m.body ?? m.content ?? ''}`
    })
    .join('\n')

  // Template do prompt (espelha /prompts/analise-conversa.txt)
  const systemPrompt = `Você é o Supervisor Técnico Virtual, um assistente especializado em monitorar e analisar atendimentos ao cliente de e-commerce.

Sua tarefa é analisar a conversa entre agente e cliente fornecida abaixo e retornar uma avaliação estruturada em JSON.

## REGRAS DE ANÁLISE

### Nível de Urgência (urgency_level)
**RED:** Cliente menciona Procon, processo judicial, advogado, órgão regulador, BO; tom hostil grave; +3 reclamações sem resolução.
**YELLOW:** Solicitação de devolução/reembolso/cancelamento; insatisfação sem ameaças legais; +8h sem resposta do agente; menção ao Reclame Aqui.
**GREEN:** Dúvida simples; cliente satisfeito; solicitação padrão.

### Detecção
- has_legal_threat: TRUE se mencionar Procon, processo, advogado, delegacia, órgão regulador, juizado especial.
- has_return_request: TRUE se mencionar devolução, reembolso, cancelamento, estorno, arrependimento.
- is_problem_resolved: TRUE somente com evidência clara de solução aceita pelo cliente.
- should_close_conversation: TRUE somente se resolvido, cliente satisfeito e sem urgência RED.

## FORMATO DE RESPOSTA
Responda EXCLUSIVAMENTE com JSON válido, sem texto adicional:
{"urgency_level":"green"|"yellow"|"red","urgency_reason":"string","has_legal_threat":true|false,"has_return_request":true|false,"is_problem_resolved":true|false,"should_close_conversation":true|false,"summary":"string"}`

  const userMessage = `## CONVERSA PARA ANÁLISE\n\n${transcript || '(sem histórico de mensagens)'}`

  const claudePayload = {
    model: 'claude-sonnet-4-6',
    max_tokens: 512,
    system: systemPrompt,
    messages: [
      {
        role: 'user',
        content: userMessage,
      },
    ],
    // Contexto extra passado adiante para os próximos nós
    _meta: {
      conversation_id: item.conversation_id,
      contact_name: item.contact_name,
      contact_phone: item.contact_phone,
      agent_id: item.agent_id,
      agent_name: item.agent_name,
      conversation_status: item.conversation_status,
      last_message_at: item.last_message_at,
      open_since: item.open_since,
    },
  }

  return [{ json: claudePayload }]
}


// =============================================================
// FLUXO 2 — Parsear resposta do Claude
// Nó: "Parsear Resposta Claude"
// Extrai e valida o JSON da resposta do Claude
// Input: $input.first().json = resposta bruta da API Anthropic
// Output: campos do Claude + _meta do nó anterior
// =============================================================

function parsearRespostaClaude() {
  const item = $input.first().json

  // Estrutura da API Anthropic: content[0].text
  const rawText = item.content?.[0]?.text ?? item._raw_text ?? null

  if (!rawText) {
    throw new Error('Resposta do Claude inválida: campo content[0].text ausente')
  }

  let parsed
  try {
    parsed = JSON.parse(rawText)
  } catch (e) {
    // Tenta extrair JSON mesmo com texto extra (fallback)
    const match = rawText.match(/\{[\s\S]*\}/)
    if (match) {
      try {
        parsed = JSON.parse(match[0])
      } catch {
        throw new Error(`Falha ao parsear JSON do Claude: ${e.message} | texto: ${rawText.slice(0, 200)}`)
      }
    } else {
      throw new Error(`Nenhum JSON encontrado na resposta do Claude: ${rawText.slice(0, 200)}`)
    }
  }

  const allowedLevels = ['green', 'yellow', 'red']
  if (!allowedLevels.includes(parsed.urgency_level)) {
    throw new Error(`urgency_level inválido recebido do Claude: ${parsed.urgency_level}`)
  }

  const result = {
    urgency_level: parsed.urgency_level,
    urgency_reason: parsed.urgency_reason ?? '',
    has_legal_threat: Boolean(parsed.has_legal_threat),
    has_return_request: Boolean(parsed.has_return_request),
    is_problem_resolved: Boolean(parsed.is_problem_resolved),
    should_close_conversation: Boolean(parsed.should_close_conversation),
    summary: parsed.summary ?? '',

    // Tokens de uso para logging
    input_tokens: item.usage?.input_tokens ?? null,
    output_tokens: item.usage?.output_tokens ?? null,

    // Repassa meta do nó anterior (injetado pelo HTTP Request node via body._meta)
    ...(item._meta ?? {}),
  }

  return [{ json: result }]
}


// =============================================================
// FLUXO 3 — Calcular atraso do agente
// Nó: "Calcular Atraso do Agente"
// Verifica se agente está em atraso de resposta (SLA)
// Input: $input.first().json com campos da conversa
// Output: { is_delayed, delay_minutes, urgency_level, note_content }
// =============================================================

function calcularAtrasoAgente() {
  const item = $input.first().json

  // last_agent_message_at deve ser injetado pelo nó anterior
  // (buscado via GET /conversations/{uuid}/messages, filtrado sender_type=agent)
  const lastAgentAt = item.last_agent_message_at ?? null
  const lastContactAt = item.last_contact_message_at ?? item.last_message_at ?? null
  const agentName = item.agent_name ?? 'Agente'
  const contactName = item.contact_name ?? 'Cliente'
  const conversationId = item.conversation_id

  const SLA_YELLOW_MINUTES = 60      // 1 hora → atenção
  const SLA_RED_MINUTES = 480        // 8 horas → crítico

  const now = new Date()
  const referenceDate = lastAgentAt ? new Date(lastAgentAt) : (lastContactAt ? new Date(lastContactAt) : null)

  if (!referenceDate) {
    return [{
      json: {
        is_delayed: false,
        delay_minutes: 0,
        urgency_level: 'green',
        note_content: null,
        conversation_id: conversationId,
      },
    }]
  }

  const delayMs = now - referenceDate
  const delayMinutes = Math.floor(delayMs / 60000)
  const delayHours = Math.floor(delayMinutes / 60)
  const remMin = delayMinutes % 60

  const isDelayed = delayMinutes >= SLA_YELLOW_MINUTES
  let urgencyLevel = 'green'
  if (delayMinutes >= SLA_RED_MINUTES) {
    urgencyLevel = 'red'
  } else if (delayMinutes >= SLA_YELLOW_MINUTES) {
    urgencyLevel = 'yellow'
  }

  const timeStr = delayHours > 0
    ? `${delayHours}h${remMin > 0 ? ` ${remMin}min` : ''}`
    : `${delayMinutes}min`

  const noteContent = isDelayed
    ? `[SUPERVISOR AUTO] ATRASO DE RESPOSTA — ${agentName} não respondeu ao cliente ${contactName} há ${timeStr}. SLA ${urgencyLevel === 'red' ? 'CRÍTICO' : 'de atenção'} ultrapassado. Responder com urgência.`
    : null

  return [{
    json: {
      is_delayed: isDelayed,
      delay_minutes: delayMinutes,
      urgency_level: urgencyLevel,
      note_content: noteContent,
      conversation_id: conversationId,
      agent_name: agentName,
      contact_name: contactName,
    },
  }]
}


// =============================================================
// FLUXO 4 — Gerar nota de cobrança
// Nó: "Gerar Nota de Cobrança"
// Gera o texto da nota a criar no Callbell cobrando o agente
// Cobre dois cenários: atraso E conversa resolvida não encerrada
// Input: $input.first().json com tipo de cobrança + dados
// Output: { note_text, conversation_id }
// =============================================================

function gerarNotaCobranca() {
  const item = $input.first().json

  // charge_type: 'delay' | 'not_closed'
  const chargeType = item.charge_type
  const agentName = item.agent_name ?? 'Agente'
  const contactName = item.contact_name ?? 'Cliente'
  const contactPhone = item.contact_phone ?? ''
  const conversationId = item.conversation_id
  const delayMinutes = item.delay_minutes ?? 0
  const delayHours = Math.floor(delayMinutes / 60)
  const remMin = delayMinutes % 60
  const timeStr = delayHours > 0
    ? `${delayHours}h${remMin > 0 ? ` e ${remMin}min` : ''}`
    : `${delayMinutes}min`

  let noteText = ''

  if (chargeType === 'delay') {
    noteText = [
      `[SUPERVISOR AUTO] ⚠️ COBRANÇA DE ATRASO`,
      ``,
      `Agente: ${agentName}`,
      `Cliente: ${contactName}${contactPhone ? ` (${contactPhone})` : ''}`,
      `Tempo sem resposta: ${timeStr}`,
      ``,
      `O SLA de atendimento foi ultrapassado. Responda ao cliente imediatamente.`,
      `Em caso de impossibilidade, informe o supervisor para redistribuição do atendimento.`,
    ].join('\n')
  } else if (chargeType === 'not_closed') {
    noteText = [
      `[SUPERVISOR AUTO] 🔔 CONVERSA RESOLVIDA — PENDENTE DE ENCERRAMENTO`,
      ``,
      `Agente: ${agentName}`,
      `Cliente: ${contactName}${contactPhone ? ` (${contactPhone})` : ''}`,
      ``,
      `Esta conversa foi marcada como resolvida mas ainda não foi encerrada formalmente no Callbell.`,
      `Por favor, encerre o atendimento para manter os indicadores de produtividade atualizados.`,
    ].join('\n')
  } else {
    throw new Error(`charge_type inválido: "${chargeType}". Use "delay" ou "not_closed".`)
  }

  return [{ json: { note_text: noteText, conversation_id: conversationId } }]
}


// =============================================================
// FLUXO 5 — Calcular métricas do dia
// Nó: "Calcular Métricas Diárias"
// Prepara o upsert das métricas do dia no Supabase
// Input: $input.first().json = evento de finalização/atualização de conversa
// Output: objeto para upsert em dashboard_metrics
// =============================================================

function calcularMetricasDia() {
  const item = $input.first().json

  // Este nó é acionado após qualquer INSERT/UPDATE em conversations.
  // O nó anterior (HTTP Request ao Supabase) deve trazer todas as conversas do dia atual.
  // item.conversations = array de conversations do Supabase para o dia
  const conversations = item.conversations ?? []
  const today = new Date().toISOString().split('T')[0]

  const todayConvs = conversations.filter(c => {
    const createdDate = c.created_at ? c.created_at.split('T')[0] : null
    return createdDate === today
  })

  const totalClosed = todayConvs.filter(c => c.status === 'closed').length
  const totalOpen = todayConvs.filter(c => c.status === 'open').length
  const totalRed = todayConvs.filter(c => c.urgency_level === 'red').length
  const totalYellow = todayConvs.filter(c => c.urgency_level === 'yellow').length
  const totalGreen = todayConvs.filter(c => c.urgency_level === 'green').length

  const metricsUpsert = {
    date: today,
    total_closed: totalClosed,
    total_open: totalOpen,
    total_red: totalRed,
    total_yellow: totalYellow,
    total_green: totalGreen,
  }

  return [{ json: metricsUpsert }]
}
