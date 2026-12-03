import { openDesk, type DeskStore } from '~/data/store'
import { demoAgents, seedChat, seedTickets } from '~/data/seed'
import { createMessage, type ChatMessage } from '~/domain/chat'
import { createTicket, reviseTicket, type Ticket, type TicketFields } from '~/domain/tickets'

export function useDesk() {
  const tickets = ref<Ticket[]>([])
  const messages = ref<ChatMessage[]>([])
  const ready = ref(false)
  const busy = ref(false)
  const mode = ref<'persistent' | 'session'>('persistent')
  const error = ref('')
  const persona = ref('Alex Morgan')
  let store: DeskStore | undefined
  let channel: BroadcastChannel | undefined

  async function refresh() {
    if (store) {
      const [nextTickets, nextMessages] = await Promise.all([store.load(), store.loadChat()])
      tickets.value = nextTickets
      messages.value = nextMessages
    }
  }
  async function sync() {
    try {
      await refresh()
    } catch {
      error.value = 'Could not refresh browser storage. Reload this page to try again.'
    }
  }
  onMounted(async () => {
    try {
      const savedPersona = localStorage.getItem('relay-demo-persona')
      if (demoAgents.some((agent) => agent.name === savedPersona) && savedPersona)
        persona.value = savedPersona
    } catch {
      /* Browser storage can be disabled. */
    }
    try {
      store = await openDesk()
      await refresh()
    } catch {
      store?.close()
      store = undefined
      mode.value = 'session'
      tickets.value = seedTickets()
      messages.value = seedChat()
    }
    ready.value = true
    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel('relay-demo-changes')
      channel.onmessage = sync
    }
    window.addEventListener('focus', sync)
  })
  watch(persona, (value) => {
    try {
      localStorage.setItem('relay-demo-persona', value)
    } catch {
      /* Persona switching still works for this session. */
    }
  })
  onBeforeUnmount(() => {
    store?.close()
    channel?.close()
    window.removeEventListener('focus', sync)
  })

  async function mutate(action: () => Promise<void>) {
    if (busy.value) return false
    busy.value = true
    error.value = ''
    try {
      await action()
      await refresh()
      channel?.postMessage('changed')
      return true
    } catch (cause) {
      error.value =
        cause instanceof Error ? cause.message : 'The change could not be saved. Please try again.'
      return false
    } finally {
      busy.value = false
    }
  }

  function save(fields: TicketFields, original: Ticket | null, note: string) {
    return mutate(async () => {
      const now = new Date().toISOString()
      const ticket = original
        ? reviseTicket(original, fields, note, now, persona.value)
        : createTicket(fields, now, persona.value)
      if (store) await store.save(ticket, original?.revision ?? null)
      else tickets.value = [...tickets.value.filter((item) => item.id !== ticket.id), ticket]
    })
  }
  function remove(ticket: Ticket) {
    return mutate(async () => {
      if (store) await store.remove(ticket)
      else tickets.value = tickets.value.filter((item) => item.id !== ticket.id)
    })
  }
  function reset() {
    return mutate(async () => {
      if (store) await store.reset()
      else {
        tickets.value = seedTickets()
        messages.value = seedChat()
      }
    })
  }
  function send(text: string) {
    return mutate(async () => {
      const message = createMessage(text, persona.value)
      if (store) await store.send(message)
      else messages.value = [...messages.value, message]
    })
  }
  return { tickets, messages, ready, busy, mode, error, persona, save, remove, reset, send }
}
