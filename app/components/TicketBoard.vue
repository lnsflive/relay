<script setup lang="ts">
import { assets, services } from '~/domain/catalog'
import { statuses, type Ticket, type Status } from '~/domain/tickets'

const props = defineProps<{ tickets: Ticket[]; busy: boolean }>()
const emit = defineEmits<{ open: [ticket: Ticket]; move: [ticket: Ticket, status: Status] }>()
const dragging = ref<string | null>(null)
const dropTarget = ref<Status | null>(null)
function move(ticket: Ticket, value: string) {
  const status = statuses.find((item) => item === value)
  if (status && status !== ticket.status && !props.busy) emit('move', ticket, status)
}
function startDrag(event: DragEvent, ticket: Ticket) {
  if (props.busy || !event.dataTransfer) return
  event.dataTransfer.setData('application/x-relay-ticket', ticket.id)
  event.dataTransfer.effectAllowed = 'move'
  dragging.value = ticket.id
}
function drop(event: DragEvent, status: Status) {
  const id = event.dataTransfer?.getData('application/x-relay-ticket')
  const ticket = props.tickets.find((item) => item.id === id)
  if (ticket) move(ticket, status)
  dragging.value = null
  dropTarget.value = null
}
function endDrag() {
  dragging.value = null
  dropTarget.value = null
}
</script>
<template>
  <section class="board-scroll" aria-label="Ticket Kanban board">
    <div class="ticket-board">
      <section
        v-for="status in statuses"
        :key="status"
        :aria-label="`${status} column`"
        class="board-column"
        :class="{ 'drop-target': dropTarget === status && dragging }"
        @dragover.prevent="dropTarget = status"
        @dragleave="dropTarget = null"
        @drop.prevent="drop($event, status)"
      >
        <header class="flex items-center justify-between gap-2 pb-4">
          <TicketStatus :status="status" /><UBadge color="neutral" variant="subtle">{{
            tickets.filter((ticket) => ticket.status === status).length
          }}</UBadge>
        </header>
        <UCard
          v-for="ticket in tickets.filter((item) => item.status === status)"
          :key="ticket.id"
          class="board-card"
          :data-ticket-number="ticket.number"
          :draggable="!busy"
          :ui="{ body: 'p-4 sm:p-4' }"
          @dragstart="startDrag($event, ticket)"
          @dragend="endDrag"
        >
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs text-muted">{{ ticket.number }}</span><UBadge
              :color="
                ticket.priority === 'Critical'
                  ? 'error'
                  : ticket.priority === 'High'
                    ? 'warning'
                    : 'neutral'
              "
              variant="soft"
              size="sm"
              >{{ ticket.priority }}</UBadge
            >
          </div>
          <UButton
            variant="link"
            color="neutral"
            class="ticket-summary my-3"
            @click="emit('open', ticket)"
            >{{ ticket.title }}</UButton
          >
          <p v-if="ticket.serviceId" class="text-xs text-muted mb-2">
            {{ services.find((service) => service.id === ticket.serviceId)?.name
            }}<span v-if="ticket.assetId">
              · {{ assets.find((asset) => asset.id === ticket.assetId)?.tag }}</span
            >
          </p>
          <div class="flex items-center gap-2 text-xs text-muted mb-3">
            <UAvatar :alt="ticket.assignee" size="2xs" />{{ ticket.assignee }}
          </div>
          <USelect
            :model-value="ticket.status"
            :items="[...statuses]"
            :aria-label="`Move ${ticket.number}`"
            :disabled="busy"
            size="sm"
            class="w-full"
            @update:model-value="(value) => move(ticket, value)"
          />
        </UCard>
        <p v-if="!tickets.some((ticket) => ticket.status === status)" class="board-empty">
          Drop a ticket here, or use its status menu.
        </p>
      </section>
    </div>
  </section>
</template>
