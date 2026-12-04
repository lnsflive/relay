<script setup lang="ts">
import type { TableColumn, DropdownMenuItem } from '@nuxt/ui'
import type { Ticket } from '~/domain/tickets'
const props = defineProps<{
  tickets: Ticket[]
  sort: string
  direction: 'asc' | 'desc'
  persona: string
  busy: boolean
}>()
const emit = defineEmits<{
  open: [ticket: Ticket]
  sort: [key: string]
  assign: [ticket: Ticket]
  resolve: [ticket: Ticket]
  remove: [ticket: Ticket]
}>()
const sortable = [
  { key: 'title', label: 'Ticket / summary', sort: 'title' },
  { key: 'status', label: 'Status', sort: 'status' },
  { key: 'priority', label: 'Priority', sort: 'priority' },
  { key: 'assignee', label: 'Assigned to', sort: 'assignee' },
  { key: 'updatedAt', label: 'Updated', sort: 'updated' },
]
const columns = computed<TableColumn<Ticket>[]>(() =>
  sortable.map((column) => ({
    accessorKey: column.key,
    enableSorting: true,
    header: column.label,
    meta: { class: { th: props.sort === column.sort ? 'text-primary' : '' } },
  })),
)
function actions(ticket: Ticket): DropdownMenuItem[][] {
  return [
    [
      {
        label: 'Assign to me',
        disabled: props.busy || ticket.assignee === props.persona,
        onSelect: () => emit('assign', ticket),
      },
      {
        label: ticket.status === 'Resolved' ? 'Reopen' : 'Resolve',
        disabled: props.busy,
        onSelect: () => emit('resolve', ticket),
      },
    ],
    [
      {
        label: 'Delete ticket',
        color: 'error',
        disabled: props.busy,
        onSelect: () => emit('remove', ticket),
      },
    ],
  ]
}
</script>
<template>
  <UTable
    :data="tickets"
    :columns="columns"
    :sorting="[{ id: sort === 'updated' ? 'updatedAt' : sort, desc: direction === 'desc' }]"
    :sorting-options="{ manualSorting: true }"
    class="ticket-table"
    @select="(_event, row) => emit('open', row.original)"
  >
    <template v-for="column in sortable" :key="column.key" #[`${column.key}-header`]>
      <UButton
        color="neutral"
        variant="ghost"
        class="-mx-2"
        :aria-label="`Sort by ${column.label}`"
        :icon="
          sort === column.sort
            ? direction === 'asc'
              ? 'i-lucide-arrow-up'
              : 'i-lucide-arrow-down'
            : 'i-lucide-arrow-up-down'
        "
        @click="emit('sort', column.sort)"
        >{{ column.label }}</UButton
      >
    </template>
    <template #title-cell="{ row }">
      <div class="flex items-center gap-3 min-w-64">
        <div class="ticket-summary flex-1">
          <span class="text-xs text-muted"
            >{{ row.original.number }} · {{ row.original.category }}</span
          ><span class="font-medium text-default">{{ row.original.title }}</span>
        </div>
        <UDropdownMenu :items="actions(row.original)" :content="{ align: 'end' }"
          ><UButton
            color="neutral"
            variant="ghost"
            icon="i-lucide-ellipsis"
            :aria-label="`Actions for ${row.original.number}`"
        /></UDropdownMenu>
      </div>
    </template>
    <template #status-cell="{ row }"><TicketStatus :status="row.original.status" /></template>
    <template #priority-cell="{ row }"
      ><UBadge
        :color="
          row.original.priority === 'Critical'
            ? 'error'
            : row.original.priority === 'High'
              ? 'warning'
              : 'neutral'
        "
        variant="soft"
        >{{ row.original.priority }}</UBadge
      ></template
    >
    <template #assignee-cell="{ row }"
      ><div class="flex items-center gap-2 text-sm">
        <UAvatar :alt="row.original.assignee" size="xs" />{{ row.original.assignee }}
      </div></template
    >
    <template #updatedAt-cell="{ row }"
      ><span class="text-muted">{{
        new Date(row.original.updatedAt).toLocaleDateString(undefined, {
          month: 'short',
          day: 'numeric',
        })
      }}</span></template
    >
  </UTable>
</template>
