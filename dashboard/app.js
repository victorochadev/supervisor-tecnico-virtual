const SUPABASE_URL = window.SUPABASE_CONFIG.url
const SUPABASE_ANON_KEY = window.SUPABASE_CONFIG.anonKey

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)

const state = {
  conversations: [],
  alerts: [],
  metrics: null,
  appointments: [],
  filters: {
    status: 'all',
    urgency: 'all',
    agent: 'all',
  },
}

// ─── Utilitários ────────────────────────────────────────────────────────────

function formatTimeAgo(date) {
  if (!date) return '—'
  const now = new Date()
  const past = new Date(date)
  const diffMs = now - past
  const diffMin = Math.floor(diffMs / 60000)
  const diffHr = Math.floor(diffMin / 60)
  const diffDay = Math.floor(diffHr / 24)

  if (diffMin < 1) return 'agora'
  if (diffMin < 60) return `há ${diffMin}min`
  if (diffHr < 24) {
    const remMin = diffMin % 60
    return remMin > 0 ? `há ${diffHr}h ${remMin}min` : `há ${diffHr}h`
  }
  return `há ${diffDay}d`
}

function formatTime(date) {
  if (!date) return '—'
  return new Date(date).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
}

function formatTimeOpen(date) {
  if (!date) return '—'
  const diffMin = Math.floor((Date.now() - new Date(date)) / 60000)
  if (diffMin < 60) return `${diffMin} minuto${diffMin !== 1 ? 's' : ''}`
  const h = Math.floor(diffMin / 60)
  if (h < 24) return `cerca de ${h} hora${h !== 1 ? 's' : ''}`
  return `cerca de ${Math.floor(h / 24)} dia${Math.floor(h / 24) !== 1 ? 's' : ''}`
}

function formatPhone(phone) {
  if (!phone) return '—'
  const digits = phone.replace(/\D/g, '')
  // Remove DDI 55 se presente
  const local = digits.startsWith('55') && digits.length >= 12 ? digits.slice(2) : digits
  if (local.length === 11) {
    return `(${local.slice(0, 2)}) ${local.slice(2, 7)}-${local.slice(7)}`
  }
  if (local.length === 10) {
    return `(${local.slice(0, 2)}) ${local.slice(2, 6)}-${local.slice(6)}`
  }
  return phone
}

function formatScheduledAt(dateStr) {
  if (!dateStr) return '—'
  const date = new Date(dateStr)
  const todayStart = new Date()
  todayStart.setHours(0, 0, 0, 0)
  const tomorrowStart = new Date(todayStart.getTime() + 86400000)
  const apptDay = new Date(date.getFullYear(), date.getMonth(), date.getDate())

  const timeStr = date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })

  if (apptDay.getTime() === todayStart.getTime()) return { label: `Hoje ${timeStr}`, isToday: true }
  if (apptDay.getTime() === tomorrowStart.getTime()) return { label: `Amanhã ${timeStr}`, isToday: false }

  const dayStr = date.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' })
  return { label: `${dayStr} ${timeStr}`, isToday: false }
}

function getUrgencyLabel(level) {
  const map = {
    red: '🔴 Crítico',
    yellow: '🟡 Atenção',
    green: '🟢 Normal',
  }
  return map[level] || level
}

function getAlertTypeLabel(type) {
  const map = {
    delay: 'Atraso',
    legal: 'Ameaça Jurídica',
    return: 'Devolução',
    complaint: 'Reclamação',
    not_closed: 'Não Encerrado',
  }
  return map[type] || type
}

function getStatusLabel(status) {
  const map = {
    open: 'Aberto',
    resolved: 'Resolvido',
    closed: 'Fechado',
  }
  return map[status] || status
}

function renderStars(avg) {
  const n = Math.round(avg)
  return '★'.repeat(Math.max(0, n)) + '☆'.repeat(Math.max(0, 5 - n))
}

function updateLastUpdateTime() {
  const el = document.getElementById('last-update-time')
  if (el) el.textContent = new Date().toLocaleTimeString('pt-BR')
}

// ─── Cards de resumo ────────────────────────────────────────────────────────

function renderSummaryCards() {
  const active = state.conversations.filter(c => c.status !== 'closed')
  const red = active.filter(c => c.urgency_level === 'red').length
  const yellow = active.filter(c => c.urgency_level === 'yellow').length
  const green = active.filter(c => c.urgency_level === 'green').length
  const closed = state.metrics ? state.metrics.total_closed : state.conversations.filter(c => c.status === 'closed').length

  document.getElementById('summary-red').textContent = red
  document.getElementById('summary-yellow').textContent = yellow
  document.getElementById('summary-green').textContent = green
  document.getElementById('summary-closed').textContent = closed
}

// ─── Alertas ativos ─────────────────────────────────────────────────────────

function renderAlerts() {
  const list = document.getElementById('alerts-list')
  const emptyState = document.getElementById('alerts-empty')
  const badge = document.getElementById('alerts-count-badge')
  const tpl = document.getElementById('tpl-alert-card')

  const activeAlerts = state.alerts.filter(a => a.is_active)

  badge.textContent = `${activeAlerts.length} ${activeAlerts.length === 1 ? 'alerta' : 'alertas'}`

  // Remove cards existentes (mantém o empty state no DOM)
  list.querySelectorAll('.alert-card').forEach(el => el.remove())

  if (activeAlerts.length === 0) {
    if (emptyState) emptyState.style.display = ''
    return
  }

  if (emptyState) emptyState.style.display = 'none'

  activeAlerts.forEach(alert => {
    const conv = state.conversations.find(c => c.id === alert.conversation_id)
    const clone = tpl.content.cloneNode(true)
    const card = clone.querySelector('.alert-card')

    const urgency = conv ? conv.urgency_level : 'green'
    card.classList.add(`urgency-${urgency}`)

    const badgeEl = clone.querySelector('.alert-card__badge')
    const badgeMap = { red: 'CRÍTICO', yellow: 'ATENÇÃO', green: 'NORMAL' }
    badgeEl.classList.add(`badge--${urgency}`)
    badgeEl.textContent = badgeMap[urgency] || urgency.toUpperCase()

    clone.querySelector('.alert-card__client').textContent = conv ? conv.contact_name : '—'
    clone.querySelector('.alert-card__phone-number').textContent = conv ? formatPhone(conv.contact_phone) : '—'
    clone.querySelector('.alert-card__reason').textContent = alert.description
    clone.querySelector('.alert-card__type').textContent = getAlertTypeLabel(alert.alert_type)
    clone.querySelector('.alert-card__agent').textContent = conv ? conv.agent_name : '—'
    clone.querySelector('.alert-card__time').textContent = formatTimeAgo(alert.created_at)

    list.appendChild(clone)
  })
}

// ─── Satisfação por técnico ──────────────────────────────────────────────────

function renderSatisfaction() {
  const tbody = document.getElementById('satisfaction-tbody')
  if (!tbody) return

  const agentMap = {}
  state.conversations.forEach(c => {
    const name = c.agent_name || '—'
    if (!agentMap[name]) agentMap[name] = { high: 0, mid: 0, low: 0, rated: 0, sum: 0 }
    if (c.customer_rating != null) {
      agentMap[name].rated++
      agentMap[name].sum += c.customer_rating
      if (c.customer_rating >= 4)      agentMap[name].high++
      else if (c.customer_rating === 3) agentMap[name].mid++
      else                              agentMap[name].low++
    }
  })

  const agents = Object.entries(agentMap).sort((a, b) => {
    const avgA = a[1].rated ? a[1].sum / a[1].rated : -1
    const avgB = b[1].rated ? b[1].sum / b[1].rated : -1
    return avgB - avgA
  })

  tbody.innerHTML = ''
  if (agents.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" class="sat-empty">Nenhum agente encontrado</td></tr>'
    return
  }

  agents.forEach(([name, s]) => {
    const avg = s.rated ? s.sum / s.rated : null
    const tr = document.createElement('tr')
    tr.innerHTML = `
      <td class="sat-agent">${name}</td>
      <td class="sat-count">${s.rated > 0 ? s.rated : '<span class="sat-dash">—</span>'}</td>
      <td>${avg != null
        ? `<div class="sat-stars-cell"><span class="sat-stars">${renderStars(avg)}</span><span class="sat-avg">${avg.toFixed(1)}</span></div>`
        : '<span class="sat-na">Sem avaliação</span>'}</td>
      <td class="sat-high">${s.rated ? s.high : '<span class="sat-dash">—</span>'}</td>
      <td class="sat-mid">${s.rated ? s.mid : '<span class="sat-dash">—</span>'}</td>
      <td class="sat-low">${s.rated ? s.low : '<span class="sat-dash">—</span>'}</td>
    `
    tbody.appendChild(tr)
  })

  const ratedConvs = state.conversations.filter(c => c.customer_rating != null)
  const avgEl = document.getElementById('sat-avg-badge')
  if (avgEl) {
    if (ratedConvs.length > 0) {
      const globalAvg = ratedConvs.reduce((s, c) => s + c.customer_rating, 0) / ratedConvs.length
      avgEl.textContent = `${renderStars(globalAvg)} Média: ${globalAvg.toFixed(1)} · ${ratedConvs.length} avaliação${ratedConvs.length !== 1 ? 'ões' : ''}`
    } else {
      avgEl.textContent = 'Sem avaliações ainda'
    }
  }
}

// ─── Agendamentos ────────────────────────────────────────────────────────────

function renderAppointments() {
  const tbody = document.getElementById('appointments-tbody')
  const badge = document.getElementById('appointments-count-badge')
  if (!tbody || !badge) return

  const agentFilter = state.filters.agent
  const filtered = state.appointments.filter(a =>
    agentFilter === 'all' || a.agent_name === agentFilter
  )

  badge.textContent = `${filtered.length} agendamento${filtered.length !== 1 ? 's' : ''}`

  tbody.innerHTML = ''

  if (filtered.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" class="sched-empty">Nenhum agendamento encontrado</td></tr>'
    return
  }

  const statusChipClass = { agendado: 'chip--blue', concluido: 'chip--green', cancelado: 'chip--red' }
  const statusLabel = { agendado: 'Agendado', concluido: 'Concluído', cancelado: 'Cancelado' }

  filtered.forEach(appt => {
    const tr = document.createElement('tr')
    const { label, isToday } = formatScheduledAt(appt.scheduled_at)
    if (isToday) tr.classList.add('appt-row--today')

    const chipClass = statusChipClass[appt.status] || 'chip--blue'
    const chipLabel = statusLabel[appt.status] || appt.status

    tr.innerHTML = `
      <td class="appt-col-datetime${isToday ? ' appt-datetime--today' : ''}">${label}</td>
      <td class="appt-col-client">${appt.client_name || '—'}</td>
      <td class="appt-col-phone">${formatPhone(appt.phone)}</td>
      <td class="appt-col-agent">${appt.agent_name || '—'}</td>
      <td class="appt-col-status"><span class="appt-status-chip ${chipClass}">${chipLabel}</span></td>
    `
    tbody.appendChild(tr)
  })

  updateAgentFilterOptions()
}

function updateAgentFilterOptions() {
  const select = document.getElementById('filter-agent')
  if (!select) return
  const currentValue = select.value
  const agents = [...new Set(state.appointments.map(a => a.agent_name).filter(Boolean))].sort()

  select.innerHTML = '<option value="all">Todos os técnicos</option>'
  agents.forEach(name => {
    const opt = document.createElement('option')
    opt.value = name
    opt.textContent = name
    select.appendChild(opt)
  })

  if (agents.includes(currentValue)) select.value = currentValue
  else select.value = state.filters.agent
}

// ─── Tabela de conversas ─────────────────────────────────────────────────────

function getFilteredConversations() {
  return state.conversations.filter(c => {
    const statusOk = state.filters.status === 'all' || c.status === state.filters.status
    const urgencyOk = state.filters.urgency === 'all' || c.urgency_level === state.filters.urgency
    return statusOk && urgencyOk
  })
}

function renderTable() {
  const tbody = document.getElementById('conversations-table-body')
  const emptyRow = document.getElementById('table-empty-row')
  const tpl = document.getElementById('tpl-table-row')

  tbody.querySelectorAll('tr:not(#table-empty-row)').forEach(el => el.remove())

  const filtered = getFilteredConversations()

  if (filtered.length === 0) {
    if (emptyRow) {
      emptyRow.style.display = ''
      emptyRow.querySelector('span').textContent = 'Nenhum atendimento encontrado'
      emptyRow.querySelector('.spinner') && (emptyRow.querySelector('.spinner').style.display = 'none')
    }
    return
  }

  if (emptyRow) emptyRow.style.display = 'none'

  filtered.forEach(conv => {
    const clone = tpl.content.cloneNode(true)
    const tr = clone.querySelector('tr')

    const isResolved = conv.status === 'resolved'

    // Conversas resolvidas ficam azuis
    tr.classList.add(isResolved ? 'urgency-resolved' : `urgency-${conv.urgency_level}`)

    const dot = clone.querySelector('.row-status-dot')
    dot.classList.add(isResolved ? 'dot--blue' : `dot--${conv.urgency_level}`)

    clone.querySelector('.row-status-label').textContent = getStatusLabel(conv.status)
    clone.querySelector('.row-client-name').textContent = conv.contact_name
    clone.querySelector('.row-client-phone-number').textContent = formatPhone(conv.contact_phone)
    clone.querySelector('.row-agent').textContent = conv.agent_name || '—'

    const latestUrgency = state.alerts
      .filter(a => a.conversation_id === conv.id && a.is_active)
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))[0]

    const chip = clone.querySelector('.row-alert-chip')
    if (latestUrgency) {
      chip.textContent = getAlertTypeLabel(latestUrgency.alert_type)
      chip.style.display = ''
    } else {
      chip.style.display = 'none'
    }

    const urgencyRecord = [...state.alerts]
      .filter(a => a.conversation_id === conv.id)
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))[0]

    clone.querySelector('.row-problem').textContent = urgencyRecord ? urgencyRecord.description : '—'

    // Última mensagem: horário HH:MM:SS
    clone.querySelector('.row-lastmsg').textContent = formatTime(conv.updated_at)

    // Tempo aberto: "30 minutos", "cerca de 3 horas", etc.
    clone.querySelector('.row-time-open').textContent = formatTimeOpen(conv.created_at)

    clone.querySelector('[data-action="view"]').dataset.id = conv.id

    // Esconder botão Resolver para conversas já resolvidas ou fechadas
    const resolveBtn = clone.querySelector('[data-action="resolve"]')
    if (conv.status === 'resolved' || conv.status === 'closed') {
      resolveBtn.style.display = 'none'
    }
    resolveBtn.dataset.id = conv.id

    tbody.appendChild(clone)
  })
}

// ─── Toast notifications ─────────────────────────────────────────────────────

function showToast(message, type = 'info', title = null) {
  const container = document.getElementById('toast-container')
  const tpl = document.getElementById('tpl-toast')
  const clone = tpl.content.cloneNode(true)
  const toast = clone.querySelector('.toast')

  toast.classList.add(`toast--${type}`)

  const titleMap = {
    red: 'Alerta Crítico',
    yellow: 'Atenção',
    green: 'Normal',
    info: 'Informação',
  }

  clone.querySelector('.toast__title').textContent = title || titleMap[type] || 'Notificação'
  clone.querySelector('.toast__body').textContent = message

  const closeBtn = clone.querySelector('.toast__close')
  closeBtn.addEventListener('click', () => {
    toast.classList.remove('toast--show')
    setTimeout(() => toast.remove(), 400)
  })

  container.appendChild(clone)

  // Força reflow antes de adicionar a classe de animação
  const inserted = container.lastElementChild
  requestAnimationFrame(() => {
    requestAnimationFrame(() => inserted.classList.add('toast--show'))
  })

  setTimeout(() => {
    inserted.classList.remove('toast--show')
    setTimeout(() => inserted.remove(), 400)
  }, 5000)
}

// ─── Carregamento inicial ────────────────────────────────────────────────────

async function loadInitialData() {
  const today = new Date().toISOString().split('T')[0]

  const [
    { data: conversations, error: convErr },
    { data: alerts, error: alertsErr },
    { data: metrics, error: metricsErr },
    { data: appointments, error: apptsErr },
  ] =
    await Promise.all([
      db
        .from('conversations')
        .select('*')
        .order('updated_at', { ascending: false }),
      db
        .from('alerts')
        .select('*')
        .order('created_at', { ascending: false }),
      db
        .from('dashboard_metrics')
        .select('*')
        .eq('date', today)
        .maybeSingle(),
      db
        .from('agendamentos')
        .select('*')
        .gte('scheduled_at', new Date().toISOString())
        .order('scheduled_at', { ascending: true }),
    ])

  if (convErr) console.error('Erro ao buscar conversas:', convErr)
  if (alertsErr) console.error('Erro ao buscar alertas:', alertsErr)
  if (metricsErr) console.error('Erro ao buscar métricas:', metricsErr)
  if (apptsErr) console.error('Erro ao buscar agendamentos:', apptsErr)

  state.conversations = conversations || []
  state.alerts = alerts || []
  state.metrics = metrics || null
  state.appointments = appointments || []

  renderAll()
  updateLastUpdateTime()
}

function renderAll() {
  renderSummaryCards()
  renderAlerts()
  renderSatisfaction()
  renderAppointments()
  renderTable()
}

// ─── Supabase Realtime ───────────────────────────────────────────────────────

function setupRealtimeSubscriptions() {
  db
    .channel('conversations-channel')
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'conversations' }, payload => {
      state.conversations.unshift(payload.new)
      renderSummaryCards()
      renderSatisfaction()
      renderTable()
      updateLastUpdateTime()
    })
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'conversations' }, payload => {
      const idx = state.conversations.findIndex(c => c.id === payload.new.id)
      if (idx !== -1) {
        state.conversations[idx] = payload.new
      } else {
        state.conversations.unshift(payload.new)
      }
      renderSummaryCards()
      renderSatisfaction()
      renderTable()
      updateLastUpdateTime()
    })
    .subscribe()

  db
    .channel('urgency-channel')
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'urgency_status' }, payload => {
      const conv = state.conversations.find(c => c.id === payload.new.conversation_id)
      if (conv) {
        conv.urgency_level = payload.new.level
        renderSummaryCards()
        renderTable()
        updateLastUpdateTime()
      }
    })
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'urgency_status' }, payload => {
      const conv = state.conversations.find(c => c.id === payload.new.conversation_id)
      if (conv) {
        conv.urgency_level = payload.new.level
        renderSummaryCards()
        renderTable()
        updateLastUpdateTime()
      }
    })
    .subscribe()

  db
    .channel('alerts-channel')
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'alerts' }, payload => {
      state.alerts.unshift(payload.new)
      renderAlerts()
      renderTable()
      updateLastUpdateTime()

      const conv = state.conversations.find(c => c.id === payload.new.conversation_id)
      const contactName = conv ? conv.contact_name : 'cliente'
      const isCritical = conv && conv.urgency_level === 'red'

      if (isCritical || payload.new.alert_type === 'legal') {
        showToast(
          `${getAlertTypeLabel(payload.new.alert_type)}: ${contactName} — ${payload.new.description}`,
          'red'
        )
      } else if (payload.new.alert_type === 'delay' || payload.new.alert_type === 'return') {
        showToast(
          `${getAlertTypeLabel(payload.new.alert_type)}: ${contactName}`,
          'yellow'
        )
      } else {
        showToast(
          `Novo alerta: ${contactName}`,
          'info'
        )
      }
    })
    .subscribe()

  db
    .channel('agendamentos-channel')
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'agendamentos' }, payload => {
      state.appointments.push(payload.new)
      state.appointments.sort((a, b) => new Date(a.scheduled_at) - new Date(b.scheduled_at))
      renderAppointments()
      updateLastUpdateTime()
    })
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'agendamentos' }, payload => {
      const idx = state.appointments.findIndex(a => a.id === payload.new.id)
      if (idx !== -1) state.appointments[idx] = payload.new
      else state.appointments.push(payload.new)
      state.appointments.sort((a, b) => new Date(a.scheduled_at) - new Date(b.scheduled_at))
      renderAppointments()
      updateLastUpdateTime()
    })
    .subscribe()
}

// ─── Filtros ─────────────────────────────────────────────────────────────────

function setupFilters() {
  document.getElementById('filter-status').addEventListener('change', e => {
    state.filters.status = e.target.value
    renderTable()
  })

  document.getElementById('filter-urgency').addEventListener('change', e => {
    state.filters.urgency = e.target.value
    renderTable()
  })

  document.getElementById('filter-agent').addEventListener('change', e => {
    state.filters.agent = e.target.value
    renderAppointments()
  })
}

// ─── Ações da tabela ─────────────────────────────────────────────────────────

function setupTableActions() {
  document.getElementById('conversations-table-body').addEventListener('click', async e => {
    const btn = e.target.closest('[data-action]')
    if (!btn) return

    const action = btn.dataset.action
    const id = btn.dataset.id

    if (action === 'view') {
      openDetailsDrawer(id)
    }

    if (action === 'resolve') {
      const { error } = await db
        .from('conversations')
        .update({ status: 'resolved' })
        .eq('id', id)

      if (!error) {
        // Fechar alertas ativos da conversa
        await db
          .from('alerts')
          .update({ is_active: false })
          .eq('conversation_id', id)
          .eq('is_active', true)

        const conv = state.conversations.find(c => c.id === id)
        if (conv) conv.status = 'resolved'

        // Atualizar alertas no state
        state.alerts.forEach(a => {
          if (a.conversation_id === id) a.is_active = false
        })

        renderAll()
        showToast('Atendimento marcado como resolvido.', 'green', 'Sucesso')
      } else {
        showToast('Erro ao atualizar status.', 'red', 'Erro')
      }
    }
  })
}

// ─── Drawer de detalhes ──────────────────────────────────────────────────────

async function openDetailsDrawer(convId) {
  const conv = state.conversations.find(c => c.id === convId)
  if (!conv) return

  // Preencher header do drawer
  document.getElementById('drawer-client-name').textContent = conv.contact_name || '—'
  document.getElementById('drawer-phone').textContent = formatPhone(conv.contact_phone)
  document.getElementById('drawer-agent-name').textContent = conv.agent_name || '—'

  const urgencyBadge = document.getElementById('drawer-urgency-badge')
  const urgencyMap = {
    red: ['CRÍTICO', 'badge--red'],
    yellow: ['ATENÇÃO', 'badge--yellow'],
    green: ['NORMAL', 'badge--green'],
  }
  const resolvedState = conv.status === 'resolved' || conv.status === 'closed'
  const [badgeText, badgeClass] = resolvedState
    ? ['RESOLVIDO', 'badge--blue']
    : (urgencyMap[conv.urgency_level] || ['NORMAL', 'badge--green'])

  urgencyBadge.textContent = badgeText
  urgencyBadge.className = `drawer-urgency-badge ${badgeClass}`

  // Abrir drawer
  document.getElementById('details-drawer').classList.add('drawer--open')
  document.getElementById('drawer-overlay').classList.add('drawer-overlay--visible')
  document.body.style.overflow = 'hidden'

  // Mostrar loading
  const body = document.getElementById('drawer-body')
  body.innerHTML = '<div class="drawer-loading"><div class="spinner"></div><span>Carregando mensagens...</span></div>'

  // Buscar dados
  const [{ data: messages }, { data: urgencyRecords }] = await Promise.all([
    db.from('messages').select('*').eq('conversation_id', convId).order('sent_at', { ascending: true }),
    db.from('urgency_status').select('*').eq('conversation_id', convId).order('detected_at', { ascending: true }),
  ])

  const convAlerts = state.alerts.filter(a => a.conversation_id === convId)

  renderDrawerContent(conv, messages || [], urgencyRecords || [], convAlerts)
}

function closeDetailsDrawer() {
  document.getElementById('details-drawer').classList.remove('drawer--open')
  document.getElementById('drawer-overlay').classList.remove('drawer-overlay--visible')
  document.body.style.overflow = ''
}

function findTriggerMessageId(messages, urgencyRecords) {
  const nonGreen = urgencyRecords.filter(u => u.level !== 'green')
  if (!nonGreen.length) return null

  nonGreen.sort((a, b) => new Date(a.detected_at) - new Date(b.detected_at))
  const triggerTime = new Date(nonGreen[0].detected_at)

  const contactMessages = messages
    .filter(m => m.sender_type === 'contact' && new Date(m.sent_at) <= triggerTime)
    .sort((a, b) => new Date(b.sent_at) - new Date(a.sent_at))

  return contactMessages.length ? contactMessages[0].id : null
}

function renderDrawerContent(conv, messages, urgencyRecords, convAlerts) {
  const body = document.getElementById('drawer-body')
  const triggerId = findTriggerMessageId(messages, urgencyRecords)

  const statusLabelMap = { open: 'Aberto', resolved: 'Resolvido', closed: 'Fechado' }
  const openedAt = conv.created_at ? new Date(conv.created_at).toLocaleString('pt-BR') : '—'

  const ratingHtml = conv.customer_rating != null
    ? `<div class="drawer-rating"><span class="sat-stars">${renderStars(conv.customer_rating)}</span><span class="sat-avg">${conv.customer_rating}/5</span></div>`
    : `<span style="color:var(--text-muted);font-style:italic;font-size:0.82rem">Sem avaliação</span>`

  // Seção: Dados
  const dataSection = `
    <div class="drawer-section">
      <div class="drawer-section-title">Dados do Atendimento</div>
      <div class="drawer-info-grid">
        <div class="drawer-info-item">
          <span class="drawer-info-label">Status</span>
          <span class="drawer-info-value">${statusLabelMap[conv.status] || conv.status}</span>
        </div>
        <div class="drawer-info-item">
          <span class="drawer-info-label">Urgência</span>
          <span class="drawer-info-value">${getUrgencyLabel(conv.urgency_level)}</span>
        </div>
        <div class="drawer-info-item">
          <span class="drawer-info-label">Aberto em</span>
          <span class="drawer-info-value">${openedAt}</span>
        </div>
        <div class="drawer-info-item">
          <span class="drawer-info-label">Mensagens</span>
          <span class="drawer-info-value">${messages.length}</span>
        </div>
        <div class="drawer-info-item">
          <span class="drawer-info-label">Satisfação do Cliente</span>
          <span class="drawer-info-value">${ratingHtml}</span>
        </div>
      </div>
    </div>`

  // Seção: Alertas
  let alertsHtml = ''
  if (convAlerts.length > 0) {
    const alertItems = convAlerts.map(a => `
      <div class="drawer-alert-item ${a.is_active ? (conv.urgency_level === 'red' ? 'alert--red' : 'alert--yellow') : ''}">
        <span class="drawer-alert-chip">${getAlertTypeLabel(a.alert_type)}</span>
        <span class="drawer-alert-desc">${a.description}</span>
      </div>`).join('')

    alertsHtml = `
      <div class="drawer-section">
        <div class="drawer-section-title">Alertas (${convAlerts.length})</div>
        <div class="drawer-alerts-list">${alertItems}</div>
      </div>`
  }

  // Seção: Mensagens
  let messagesHtml = ''
  if (messages.length === 0) {
    messagesHtml = `
      <div class="drawer-section">
        <div class="drawer-section-title">Histórico de Mensagens</div>
        <div class="messages-empty">Nenhuma mensagem registrada.</div>
      </div>`
  } else {
    const bubbles = messages.map(m => {
      const isContact = m.sender_type === 'contact'
      const isTrigger = m.id === triggerId
      const senderName = isContact ? (conv.contact_name || 'Cliente') : (conv.agent_name || 'Agente')
      const time = formatTime(m.sent_at)
      const content = (m.content || m.body || '').replace(/</g, '&lt;').replace(/>/g, '&gt;')

      const triggerLabel = isTrigger
        ? `<span class="message-trigger-label">⚠ Mensagem que gerou o alerta</span>`
        : ''

      return `
        <div class="message-bubble message-bubble--${isContact ? 'contact' : 'agent'}${isTrigger ? ' message-bubble--trigger' : ''}">
          ${triggerLabel}
          <div class="message-header">
            <span class="message-sender">${senderName}</span>
            <span class="message-time">${time}</span>
          </div>
          <div class="message-body">${content}</div>
        </div>`
    }).join('')

    messagesHtml = `
      <div class="drawer-section">
        <div class="drawer-section-title">Histórico de Mensagens (${messages.length})</div>
        <div class="messages-list">${bubbles}</div>
      </div>`
  }

  body.innerHTML = dataSection + alertsHtml + messagesHtml

  // Scroll até a mensagem de trigger se existir
  if (triggerId) {
    requestAnimationFrame(() => {
      const triggerEl = body.querySelector('.message-bubble--trigger')
      if (triggerEl) triggerEl.scrollIntoView({ behavior: 'smooth', block: 'center' })
    })
  }
}

function setupDrawer() {
  document.getElementById('drawer-close').addEventListener('click', closeDetailsDrawer)
  document.getElementById('drawer-overlay').addEventListener('click', closeDetailsDrawer)
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeDetailsDrawer()
  })
}

// ─── Init ────────────────────────────────────────────────────────────────────

async function init() {
  setupDrawer()
  setupFilters()
  setupTableActions()
  await loadInitialData()
  setupRealtimeSubscriptions()
}

document.addEventListener('DOMContentLoaded', init)
