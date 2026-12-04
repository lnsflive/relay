<script setup lang="ts">
import { Send, MessageSquare, Clock3 } from '@lucide/vue'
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
import type { FormSubmitEvent } from '@nuxt/ui'
import { assets, services } from '~/domain/catalog'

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
const deleting = ref(false)
const serviceItems = [
  { label: 'No linked service', value: 'none' },
  ...services.map((service) => ({ label: service.name, value: service.id })),
]
const assetItems = computed(() => [
  { label: 'No linked asset', value: 'none' },
  ...assets
    .filter((asset) => !fields.serviceId || asset.serviceId === fields.serviceId)
    .map((asset) => ({ label: `${asset.tag} · ${asset.name}`, value: asset.id })),
])
function changeService(value: string) {
  const service = services.find((item) => item.id === value)
  fields.serviceId = service?.id ?? null
  if (assets.find((asset) => asset.id === fields.assetId)?.serviceId !== fields.serviceId)
    fields.assetId = null
}
function changeAsset(value: string) {
  const asset = assets.find((item) => item.id === value)
  fields.assetId = asset?.id ?? null
  if (asset) fields.serviceId = asset.serviceId
}
const date = (value: string) =>
  new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
function submit(event: FormSubmitEvent<TicketFields>) {
  emit('save', event.data, note.value)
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
        <UButton
          color="neutral"
          variant="ghost"
          icon="i-lucide-x"
          aria-label="Close ticket"
          :disabled="busy"
          @click="emit('close')"
        />
      </header>
      <UForm class="editor-form" :schema="ticketFieldsSchema" :state="fields" @submit="submit">
        <div class="editor-scroll">
          <UAlert v-if="error" color="error" variant="subtle" :description="error" class="mb-5" />
          <UFormField label="Summary" name="title" required class="editor-field">
            <UInput
              v-model="fields.title"
              aria-label="Summary"
              maxlength="140"
              placeholder="What needs attention?"
              autofocus
              class="w-full"
            />
          </UFormField>
          <UFormField label="Description" name="description" required class="editor-field">
            <UTextarea
              v-model="fields.description"
              aria-label="Description"
              maxlength="5000"
              :rows="3"
              placeholder="Describe the issue and what you have tried."
              class="w-full"
            />
          </UFormField>
          <div class="form-grid">
            <UFormField label="Requester" name="requester" required class="editor-field">
              <USelectMenu
                v-model="fields.requester"
                :items="demoRequesters.map((person) => person.name)"
                :search-input="false"
                aria-label="Requester"
                placeholder="Select a requester"
                class="w-full"
              />
            </UFormField>
            <UFormField label="Assigned to" name="assignee" class="editor-field"
              ><USelect
                v-model="fields.assignee"
                :items="[...agents]"
                aria-label="Assigned to"
                class="w-full"
            /></UFormField>
            <UFormField label="Status" name="status" class="editor-field"
              ><USelect
                v-model="fields.status"
                :items="[...statuses]"
                aria-label="Status"
                class="w-full"
            /></UFormField>
            <UFormField label="Priority" name="priority" class="editor-field"
              ><USelect
                v-model="fields.priority"
                :items="[...priorities]"
                aria-label="Priority"
                class="w-full"
            /></UFormField>
            <UFormField label="Category" name="category" class="editor-field"
              ><USelect
                v-model="fields.category"
                :items="[...categories]"
                aria-label="Category"
                class="w-full"
            /></UFormField>
          </div>
          <section class="record-section mb-6" aria-label="Ticket relationships">
            <h3>Related records</h3>
            <div class="form-grid">
              <UFormField label="Service" name="serviceId" class="editor-field"
                ><USelect
                  :model-value="fields.serviceId ?? 'none'"
                  :items="serviceItems"
                  aria-label="Service"
                  class="w-full"
                  @update:model-value="changeService"
              /></UFormField>
              <UFormField label="Asset" name="assetId" class="editor-field"
                ><USelect
                  :model-value="fields.assetId ?? 'none'"
                  :items="assetItems"
                  aria-label="Asset"
                  class="w-full"
                  @update:model-value="changeAsset"
              /></UFormField>
            </div>
            <div v-if="ticket?.assetId || ticket?.serviceId" class="flex gap-3">
              <UButton
                v-if="ticket.assetId"
                :to="{
                  path: '/infrastructure',
                  query: { inventory: 'assets', record: ticket.assetId },
                }"
                variant="link"
                class="p-0"
                >View asset</UButton
              ><UButton
                v-if="ticket.serviceId"
                :to="{
                  path: '/infrastructure',
                  query: { inventory: 'services', record: ticket.serviceId },
                }"
                variant="link"
                class="p-0"
                >View service</UButton
              >
            </div>
          </section>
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
                <UAvatar :alt="event.author" size="xs" />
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
            <UFormField :label="`Reply as ${persona}`" name="note" class="editor-field">
              <UTextarea
                v-model="note"
                :aria-label="`Reply as ${persona}`"
                maxlength="5000"
                :rows="3"
                placeholder="Add a reply to the conversation…"
                class="w-full"
              />
            </UFormField>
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
          <UButton
            v-if="ticket && !deleting"
            type="button"
            color="error"
            variant="ghost"
            icon="i-lucide-trash-2"
            :disabled="busy"
            @click="deleting = true"
            >Delete</UButton
          >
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
      </UForm>
    </template></USlideover
  >
</template>
