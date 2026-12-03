<script setup lang="ts">
import { Hash, Send, ShieldCheck, Users } from '@lucide/vue'
import { messageTextSchema, type ChatMessage } from '~/domain/chat'
import { demoAgents } from '~/data/seed'

const props = defineProps<{
  messages: ChatMessage[]
  persona: string
  ready: boolean
  busy: boolean
  send: (text: string) => Promise<boolean>
}>()
const draft = useState('relay-chat-draft', () => '')
const validation = ref('')
const history = useTemplateRef('history')
function scrollToLatest() {
  if (history.value) history.value.scrollTop = history.value.scrollHeight
}
onMounted(() => {
  try {
    draft.value = sessionStorage.getItem('relay-chat-draft')?.slice(0, 2000) ?? draft.value
  } catch {
    /* Chat remains usable when browser storage is disabled. */
  }
  scrollToLatest()
})
watch(draft, (value) => {
  try {
    sessionStorage.setItem('relay-chat-draft', value)
  } catch {
    /* Keep the draft in memory if storage is unavailable. */
  }
})
watch(
  () => [props.ready, props.messages.length],
  async () => {
    const element = history.value
    const following =
      !element || element.scrollHeight - element.scrollTop - element.clientHeight < 80
    await nextTick()
    if (following) scrollToLatest()
  },
)
const initials = (name: string) =>
  name
    .split(' ')
    .map((word) => word[0])
    .join('')
const timestamp = (value: string) =>
  new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
async function submit() {
  if (!props.ready || props.busy) return
  const result = messageTextSchema.safeParse(draft.value)
  if (!result.success) {
    validation.value = result.error.issues[0]?.message ?? 'Check your message.'
    return
  }
  const text = draft.value
  validation.value = ''
  if (await props.send(result.data)) {
    if (draft.value === text) draft.value = ''
    await nextTick()
    scrollToLatest()
  }
}
</script>

<template>
  <section class="queue team-chat" aria-labelledby="chat-title">
    <header class="queue-heading">
      <div>
        <h2 id="chat-title"><Hash :size="19" />team-support</h2>
        <p>Quick questions, team updates, and handoffs.</p>
      </div>
      <span class="chat-members"><Users :size="16" />{{ demoAgents.length }} demo agents</span>
    </header>
    <div class="chat-intro">
      <ShieldCheck :size="17" />
      <p>Fictional agents. Browser-only messages. Switch personas above to try both sides.</p>
    </div>
    <p v-if="!ready" class="empty-state" role="status">Loading team chat…</p>
    <ol
      v-else
      ref="history"
      class="chat-messages"
      aria-label="Team messages"
      tabindex="0"
      aria-live="polite"
      aria-relevant="additions"
    >
      <li
        v-for="message in messages"
        :key="message.id"
        class="chat-message"
        :class="{ 'own-message': message.author === persona }"
      >
        <span class="avatar">{{ initials(message.author) }}</span>
        <div>
          <div class="event-meta">
            <strong>{{ message.author }}</strong><span
              v-if="message.author === persona"
              class="chat-you"
              >You</span
            ><time :datetime="message.sentAt">{{ timestamp(message.sentAt) }}</time>
          </div>
          <p>{{ message.text }}</p>
        </div>
      </li>
    </ol>
    <div class="chat-composer">
      <form @submit.prevent="submit">
        <label class="field"
          >Message as {{ persona
          }}<textarea
            v-model="draft"
            aria-label="Team message"
            maxlength="2000"
            rows="3"
            placeholder="Message #team-support…"
            :disabled="!ready || busy"
            @keydown.ctrl.enter.prevent="submit"
            @keydown.meta.enter.prevent="submit"
          />
        </label>
        <p v-if="validation" class="error-message" role="alert">{{ validation }}</p>
        <div class="chat-compose-footer">
          <span>Demo chat · {{ draft.length }}/2000</span
          ><UButton type="submit" :disabled="!ready || busy || !draft.trim()"
            ><Send :size="15" />{{ busy ? 'Sending…' : 'Send message' }}</UButton
          >
        </div>
      </form>
    </div>
  </section>
</template>
