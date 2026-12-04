<script setup lang="ts">
import type { TableColumn } from '@nuxt/ui'
import { assets, services, type Asset, type Service } from '~/domain/catalog'
import { assetTickets, serviceTickets, serviceAssets, serviceHealth } from '~/domain/operations'
import type { Ticket } from '~/domain/tickets'
const props = defineProps<{
  tickets: Ticket[]
  inventory: 'assets' | 'services'
  record: string | null
}>()
const emit = defineEmits<{
  select: [inventory: 'assets' | 'services', id: string]
  open: [ticket: Ticket]
}>()
const selectedAsset = computed(() =>
  props.inventory === 'assets'
    ? (assets.find((asset) => asset.id === props.record) ?? assets[0])
    : null,
)
const selectedService = computed(
  () =>
    services.find((service) => service.id === (selectedAsset.value?.serviceId ?? props.record)) ??
    services[0],
)
const related = computed(() =>
  selectedAsset.value
    ? assetTickets(selectedAsset.value.id, props.tickets)
    : serviceTickets(selectedService.value.id, props.tickets),
)
const assetColumns: TableColumn<Asset>[] = [
  { accessorKey: 'name', header: 'Asset' },
  { accessorKey: 'type', header: 'Type' },
  { accessorKey: 'owner', header: 'Custodian' },
]
const serviceColumns: TableColumn<Service>[] = [
  { accessorKey: 'name', header: 'Service' },
  { accessorKey: 'team', header: 'Owning team' },
  { id: 'health', header: 'Health' },
]
const healthColor = (health: string) =>
  health === 'Disrupted' ? 'error' : health === 'At risk' ? 'warning' : 'success'
function changeInventory(value: string | number) {
  if (value === 'assets') emit('select', 'assets', assets[0].id)
  if (value === 'services') emit('select', 'services', services[0].id)
}
</script>
<template>
  <div class="infrastructure-workspace">
    <UAlert
      icon="i-lucide-network"
      color="neutral"
      variant="subtle"
      title="Explore the service model"
      description="Select a record to follow its owner, dependencies, supporting assets, and related tickets. The inventory is fictional reference data; ticket links and status changes are editable."
    />
    <UTabs
      :model-value="inventory"
      :items="[
        { label: 'Assets', value: 'assets', badge: assets.length },
        { label: 'Services', value: 'services', badge: services.length },
      ]"
      :content="false"
      class="inventory-tabs"
      @update:model-value="changeInventory"
    />
    <div class="inventory-layout">
      <UCard :ui="{ body: 'p-0 sm:p-0' }">
        <UTable v-if="inventory === 'assets'" :data="[...assets]" :columns="assetColumns">
          <template #name-cell="{ row }"
            ><UButton
              variant="link"
              color="neutral"
              class="ticket-summary"
              @click="emit('select', 'assets', row.original.id)"
              ><span class="text-xs text-muted">{{ row.original.tag }}</span
              >{{ row.original.name }}</UButton
            ></template
          >
          <template #owner-cell="{ row }"
            ><UButton
              :to="{ path: '/people', query: { q: row.original.owner } }"
              variant="link"
              color="neutral"
              >{{ row.original.owner }}</UButton
            ></template
          >
        </UTable>
        <UTable v-else :data="[...services]" :columns="serviceColumns">
          <template #name-cell="{ row }"
            ><UButton
              variant="link"
              color="neutral"
              @click="emit('select', 'services', row.original.id)"
              >{{ row.original.name }}</UButton
            ></template
          >
          <template #health-cell="{ row }"
            ><UBadge
              :color="healthColor(serviceHealth(row.original.id, tickets))"
              variant="subtle"
              >{{ serviceHealth(row.original.id, tickets) }}</UBadge
            ></template
          >
        </UTable>
      </UCard>
      <UCard class="record-detail">
        <template #header
          ><div class="flex items-center justify-between gap-3">
            <h2>{{ selectedAsset?.name ?? selectedService.name }}</h2>
            <UBadge color="neutral" variant="subtle">{{ selectedAsset?.tag ?? 'Service' }}</UBadge>
          </div></template
        >
        <dl v-if="selectedAsset" class="record-facts">
          <div>
            <dt>Type</dt>
            <dd>{{ selectedAsset.type }}</dd>
          </div>
          <div>
            <dt>Location</dt>
            <dd>{{ selectedAsset.location }}</dd>
          </div>
          <div>
            <dt>Lifecycle</dt>
            <dd>{{ selectedAsset.lifecycle }}</dd>
          </div>
          <div>
            <dt>Custodian</dt>
            <dd>
              <UButton
                :to="{ path: '/people', query: { q: selectedAsset.owner } }"
                variant="link"
                class="p-0"
                >{{ selectedAsset.owner }}</UButton
              >
            </dd>
          </div>
        </dl>
        <p v-else class="text-sm text-muted leading-6 mb-4">{{ selectedService.description }}</p>
        <section class="record-section">
          <h3>Supported service</h3>
          <UButton
            variant="link"
            class="p-0"
            @click="emit('select', 'services', selectedService.id)"
            >{{ selectedService.name }}</UButton
          >
          <div class="flex items-center gap-2 mt-3">
            <UAvatar :alt="selectedService.owner" size="xs" /><UButton
              :to="{ path: '/people', query: { q: selectedService.owner } }"
              variant="link"
              color="neutral"
              class="p-0"
              >{{ selectedService.owner }}</UButton
            >
          </div>
          <p class="text-xs text-muted mt-1">{{ selectedService.team }}</p>
        </section>
        <section class="record-section">
          <h3>Depends on</h3>
          <div class="flex flex-wrap gap-2">
            <UButton
              v-for="dependency in selectedService.dependsOn"
              :key="dependency"
              color="neutral"
              variant="soft"
              size="sm"
              @click="emit('select', 'services', dependency)"
              >{{ services.find((service) => service.id === dependency)?.name }}</UButton
            >
            <p v-if="!selectedService.dependsOn.length" class="text-sm text-muted">
              No upstream service dependencies.
            </p>
          </div>
        </section>
        <section v-if="!selectedAsset" class="record-section">
          <h3>Supporting assets</h3>
          <ul class="space-y-2">
            <li v-for="asset in serviceAssets(selectedService.id)" :key="asset.id">
              <UButton
                color="neutral"
                variant="link"
                class="p-0"
                @click="emit('select', 'assets', asset.id)"
                >{{ asset.tag }} · {{ asset.name }}</UButton
              >
            </li>
          </ul>
        </section>
        <section class="record-section">
          <h3>
            Related tickets <UBadge color="neutral" variant="subtle">{{ related.length }}</UBadge>
          </h3>
          <ul class="space-y-3">
            <li v-for="ticket in related" :key="ticket.id">
              <UButton
                variant="link"
                color="neutral"
                class="ticket-summary"
                @click="emit('open', ticket)"
                ><span class="text-xs text-muted">{{ ticket.number }}</span
                >{{ ticket.title }}</UButton
              >
              <div class="mt-1"><TicketStatus :status="ticket.status" /></div>
            </li>
            <li v-if="!related.length" class="text-sm text-muted">
              No linked tickets. Add a relationship from a ticket’s workspace.
            </li>
          </ul>
        </section>
        <template #footer
          ><UButton
            :to="{
              path: '/tickets',
              query: selectedAsset ? { asset: selectedAsset.id } : { service: selectedService.id },
            }"
            variant="soft"
            trailing-icon="i-lucide-arrow-up-right"
            >Open related queue</UButton
          ></template
        >
      </UCard>
    </div>
  </div>
</template>
