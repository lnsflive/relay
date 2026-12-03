<script setup lang="ts">
import { X, Trash2, Send, MessageSquare, Clock3 } from '@lucide/vue'
import {
  agents,
  categories,
  priorities,
  statuses,
  ticketFieldsSchema,
  blankTicket,
  type Ticket,
  type TicketFields,
} from '~/domain/tickets'
import { demoRequesters } from '~/data/seed'

const props = defineProps<{
  ticket: Ticket | null
  busy: boolean
  error: string
  persona: string
}>()
const emit = defineEmits<{
  close: []
  save: [fields: TicketFields, note: string]
  remove: [ticket: Ticket]
}>()
const fields = reactive(props.ticket ? ticketFieldsSchema.parse(props.ticket) : blankTicket())
const note = ref('')
const validation = ref('')
const deleting = ref(false)
const date = (value: string) =>
  new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
function submit() {
  const result = ticketFieldsSchema.safeParse(fields)
  if (!result.success) {
    validation.value = result.error.issues.map((issue) => issue.message).join(' ')
    return
  }
  validation.value = ''
  emit('save', result.data, note.value)
}
</script>

<template>
  <USlideover
    :open="true"
    :title="ticket ? 'Ticket workspace' : 'Create a ticket'"
    description="Edit the ticket and its conversation in your browser demo."
    :dismissible="!busy"
    :transition="false"
    :ui="{ content: 'ticket-panel' }"
    @update:open="!$event && emit('close')"
    ><template #content>
      <header class="editor-header">
        <div>
          <p class="eyebrow">{{ ticket?.number ?? 'NEW REQUEST' }}</p>
          <h2 id="editor-title">{{ ticket ? 'Ticket workspace' : 'Create a ticket' }}</h2>
        </div>
        <button
          class="icon-button"
          aria-label="Close ticket"
          :disabled="busy"
          @click="emit('close')"
        >
          <X :size="21" />
        </button>
      </header>
      <form class="editor-form" @submit.prevent="submit">
        <div class="editor-scroll">
          <p v-if="validation || error" class="error-message" role="alert">
            {{ validation || error }}
          </p>
          <label class="field"
            >Summary<input
              v-model="fields.title"
              name="title"
              required
              minlength="3"
              maxlength="140"
              placeholder="What needs attention?"
              autofocus
          /></label>
          <label class="field"
            >Description<textarea
              v-model="fields.description"
              name="description"
              required
              minlength="10"
              maxlength="5000"
              rows="3"
              placeholder="Describe the issue and what you have tried."
            />
          </label>
          <div class="form-grid">
            <label class="field"
              >Requester<input
                v-model="fields.requester"
                name="requester"
                list="requesters"
                required
                minlength="2"
                maxlength="80"
                placeholder="Select or enter a fictional name" /><datalist id="requesters">
                <option
                  v-for="person in demoRequesters"
                  :key="person.name"
                  :value="person.name"
                /></datalist
            ></label>
            <label class="field"
              >Assigned to<select v-model="fields.assignee" name="assignee">
                <option v-for="agent in agents" :key="agent">{{ agent }}</option>
              </select></label
            >
            <label class="field"
              >Status<select v-model="fields.status" name="status">
                <option v-for="status in statuses" :key="status">{{ status }}</option>
              </select></label
            >
            <label class="field"
              >Priority<select v-model="fields.priority" name="priority">
                <option v-for="priority in priorities" :key="priority">{{ priority }}</option>
              </select></label
            >
            <label class="field"
              >Category<select v-model="fields.category" name="category">
                <option v-for="category in categories" :key="category">{{ category }}</option>
              </select></label
            >
          </div>
          <section v-if="ticket" class="conversation" aria-label="Ticket conversation">
            <h3>
              <MessageSquare :size="18" /> Conversation & activity
              <span>{{ ticket.activity.length }}</span>
            </h3>
            <ol class="timeline">
              <li
                v-for="event in ticket.activity"
                :key="event.id"
                :class="{ 'system-event': event.kind !== 'note' }"
              >
                <div class="avatar small">
                  {{
                    event.author
                      .split(' ')
                      .map((word) => word[0])
                      .join('')
                  }}
                </div>
                <div>
                  <div class="event-meta">
                    <strong>{{ event.author }}</strong><time :datetime="event.at">{{
                      date(event.at)
                    }}</time>
                  </div>
                  <p>{{ event.text }}</p>
                </div>
              </li>
            </ol>
            <label class="field"
              >Reply as {{ persona
              }}<textarea
                v-model="note"
                name="note"
                maxlength="5000"
                rows="3"
                placeholder="Add a reply to the conversation…"
              />
            </label>
            <p class="field-hint">Your reply and field changes are saved together.</p>
          </section>
          <p v-else class="field-hint">
            <Clock3 :size="15" /> Activity is recorded automatically after you create the ticket.
          </p>
          <div v-if="deleting && ticket" class="delete-confirm" role="alert">
            <strong>Delete {{ ticket.number }} and its conversation?</strong>
            <p>This only affects your browser demo.</p>
            <UButton color="error" :disabled="busy" @click="emit('remove', ticket)"
              >Delete ticket</UButton
            >
            <UButton color="neutral" variant="ghost" :disabled="busy" @click="deleting = false"
              >Keep ticket</UButton
            >
          </div>
        </div>
        <footer class="editor-footer">
          <button
            v-if="ticket && !deleting"
            type="button"
            class="text-button danger"
            :disabled="busy"
            @click="deleting = true"
          >
            <Trash2 :size="16" /> Delete
          </button>
          <div class="editor-actions">
            <UButton
              type="button"
              variant="ghost"
              color="neutral"
              :disabled="busy"
              @click="emit('close')"
              >Cancel</UButton
            ><UButton type="submit" :disabled="busy"
              ><Send :size="15" />{{
                busy ? 'Saving…' : ticket ? 'Save changes' : 'Create ticket'
              }}</UButton
            >
          </div>
        </footer>
      </form>
    </template></USlideover
  >
</template>
