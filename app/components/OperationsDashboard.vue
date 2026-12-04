<script setup lang="ts">
import type { Catalog } from '~/domain/catalog'
import { operationsSummary, latestActivity, serviceHealth } from '~/domain/operations'
import type { Ticket } from '~/domain/tickets'
const props = defineProps<{
  tickets: Ticket[]
  ready: boolean
  catalog: Catalog
  scope: 'mine' | 'team'
}>()
const emit = defineEmits<{ open: [ticket: Ticket] }>()
const summary = computed(() =>
  operationsSummary(props.tickets, props.catalog.services, props.catalog.people),
)
const activity = computed(() => latestActivity(props.tickets))
const healthColor = (health: string) =>
  health === 'Disrupted' ? 'error' : health === 'At risk' ? 'warning' : 'success'
</script>
<template>
  <div v-if="!ready" class="empty-state" role="status">Loading operations dashboard…</div>
  <div v-else class="operations-dashboard">
    <div class="dashboard-metrics">
      <UCard
        ><p class="text-sm text-muted">Open requests</p>
        <p class="dashboard-value" data-testid="dashboard-open">{{ summary.open }}</p>
        <UButton
          :to="{ path: '/tickets', query: { view: 'open', scope } }"
          variant="link"
          class="p-0"
          >Review queue</UButton
        ></UCard
      >
      <UCard
        ><p class="text-sm text-muted">High / critical</p>
        <p class="dashboard-value">{{ summary.urgent }}</p>
        <UButton
          :to="{ path: '/tickets', query: { view: 'open', priority: 'attention', scope } }"
          variant="link"
          class="p-0"
          >Prioritize work</UButton
        ></UCard
      >
      <UCard
        ><p class="text-sm text-muted">Affected assets</p>
        <p class="dashboard-value">{{ summary.affectedAssets }}</p>
        <UButton to="/infrastructure" variant="link" class="p-0">Explore inventory</UButton></UCard
      >
      <UCard
        ><p class="text-sm text-muted">Services at risk</p>
        <p class="dashboard-value" data-testid="dashboard-risk">{{ summary.atRiskServices }}</p>
        <UButton to="/infrastructure?inventory=services" variant="link" class="p-0"
          >Review services</UButton
        ></UCard
      >
    </div>
    <div class="dashboard-grid">
      <UCard
        ><template #header
          ><h2>Requests by category</h2>
          <p class="text-sm text-muted mt-1">Current open and resolved work.</p></template
        ><UChart
          type="bar"
          stacked
          :data="summary.categories"
          index="category"
          :categories="[
            { key: 'open', label: 'Open', color: 'primary' },
            { key: 'resolved', label: 'Resolved', color: 'info' },
          ]"
          :height="260"
          aria-label="Requests by category chart"
      /></UCard>
      <UCard
        ><template #header
          ><h2>Ticket status</h2>
          <p class="text-sm text-muted mt-1">Distribution across the workflow.</p></template
        ><UChart
          v-if="tickets.length"
          type="donut"
          :data="summary.status"
          index="status"
          :categories="['tickets']"
          :height="260"
          aria-label="Ticket status chart"
        />
        <p v-else class="empty-state">Create a ticket to start tracking work.</p></UCard
      >
      <UCard
        ><template #header
          ><h2>Agent workload</h2>
          <p class="text-sm text-muted mt-1">Unresolved requests by owner.</p></template
        ><UChart
          type="bar"
          :data="summary.workload"
          index="agent"
          :categories="[{ key: 'open', label: 'Open requests', color: 'primary' }]"
          :height="260"
          aria-label="Agent workload chart"
      /></UCard>
      <UCard
        ><template #header
          ><h2>Service health</h2>
          <p class="text-sm text-muted mt-1">
            Linked requests and upstream dependencies.
          </p></template
        >
        <ul class="space-y-4">
          <li
            v-for="service in catalog.services"
            :key="service.id"
            class="flex items-center justify-between gap-3"
          >
            <div>
              <UButton
                :to="{
                  path: '/infrastructure',
                  query: { inventory: 'services', record: service.id },
                }"
                variant="link"
                color="neutral"
                class="p-0"
                >{{ service.name }}</UButton
              >
              <p class="text-xs text-muted mt-1">{{ service.team }}</p>
            </div>
            <UBadge
              :color="healthColor(serviceHealth(service.id, tickets, catalog.services))"
              variant="subtle"
              >{{ serviceHealth(service.id, tickets, catalog.services) }}</UBadge
            >
          </li>
        </ul></UCard
      >
    </div>
    <UCard
      ><template #header
        ><h2>Latest activity</h2>
        <p class="text-sm text-muted mt-1">
          Changes and conversations across the workspace.
        </p></template
      >
      <ul class="dashboard-activity">
        <li v-for="event in activity" :key="`${event.ticket.id}-${event.id}`">
          <UAvatar :alt="event.author" size="sm" />
          <div>
            <p class="text-sm">
              <strong>{{ event.author }}</strong> ·
              <UButton variant="link" class="p-0" @click="emit('open', event.ticket)">{{
                event.ticket.number
              }}</UButton>
            </p>
            <p class="text-sm text-muted mt-1">{{ event.text }}</p>
          </div>
          <time :datetime="event.at" class="text-xs text-muted">{{
            new Date(event.at).toLocaleString(undefined, {
              month: 'short',
              day: 'numeric',
              hour: 'numeric',
              minute: '2-digit',
            })
          }}</time>
        </li>
      </ul></UCard
    >
  </div>
</template>
