<script setup lang="ts">
import {
  ArrowUpRight,
  ArrowRight,
  Check,
  ChevronRight,
  CircleDot,
  Inbox,
  LifeBuoy,
  Plus,
  RotateCcw,
  ShieldCheck,
  TicketCheck,
  Users,
  X,
} from '@lucide/vue'
import {
  filterTickets,
  priorities,
  statuses,
  type Ticket,
  type TicketFields,
  type Status,
} from '~/domain/tickets'
import { assets, services } from '~/domain/catalog'
import { demoAgents, demoRequesters } from '~/data/seed'
import {
  viewPath,
  workspaceRoutes,
  workspaceQuerySchema,
  type WorkspaceView,
} from '~/domain/navigation'
import type { LocationQueryRaw } from 'vue-router'
import type { TableColumn, NavigationMenuItem } from '@nuxt/ui'

const router = useRouter()
// All routes share one workspace instance, so follow the router’s live location.
const route = router.currentRoute

const { tickets, messages, ready, busy, mode, error, persona, save, remove, reset, send } =
  useDesk()
const view = computed(
  () =>
    workspaceRoutes.find((item) => item.path === route.value.path.replace(/\/$/, ''))?.view ??
    'Tickets',
)
const urlState = computed(() => workspaceQuerySchema.parse(route.value.query))
const pageCopy = {
  Tickets: {
    title: 'Keep work moving.',
    description: 'Capture requests, coordinate ownership, and restore service.',
  },
  Dashboard: {
    title: 'Your operations, connected.',
    description: 'Live workload, service health, and activity from the demo workspace.',
  },
  Infrastructure: {
    title: 'See what depends on what.',
    description: 'Follow relationships between people, assets, services, and requests.',
  },
  'Team chat': { title: 'Team chat', description: 'Keep the team in the conversation.' },
  People: {
    title: 'Good people. Great support.',
    description: 'Meet the fictional team behind this workspace.',
  },
} satisfies Record<WorkspaceView, { title: string; description: string }>
function updateQuery(patch: LocationQueryRaw) {
  return router.replace({ path: route.value.path, query: { ...route.value.query, ...patch } })
}
const query = computed({
  get: () => urlState.value.q,
  set: (value) => {
    void updateQuery({ q: value || undefined, page: undefined })
  },
})
const status = computed({
  get: () => urlState.value.status,
  set: (value) => {
    void updateQuery({ status: value || undefined, page: undefined })
  },
})
const priority = computed({
  get: () => urlState.value.priority,
  set: (value) => {
    void updateQuery({ priority: value || undefined, page: undefined })
  },
})
const sort = computed({
  get: () => urlState.value.sort,
  set: (value) => {
    void updateQuery({ sort: value === 'updated' ? undefined : value, page: undefined })
  },
})
const page = computed({
  get: () => Math.min(urlState.value.page, pages.value),
  set: (value) => {
    void updateQuery({ page: value > 1 ? value : undefined })
  },
})
const editing = ref(false)
const selected = ref<Ticket | null>(null)
const resetOpen = ref(false)
const aboutOpen = ref(false)
const toast = useToast()
const navigation = computed<NavigationMenuItem[]>(() => [
  { label: 'Dashboard', to: '/dashboard', icon: 'i-lucide-chart-no-axes-combined', exact: true },
  {
    label: 'Tickets',
    to: '/tickets',
    icon: 'i-lucide-layout-grid',
    badge: tickets.value.length,
    exact: true,
  },
  { label: 'Infrastructure', to: '/infrastructure', icon: 'i-lucide-network', exact: true },
  { label: 'Team chat', to: '/chat', icon: 'i-lucide-message-square', exact: true },
  {
    label: 'People',
    to: '/people',
    icon: 'i-lucide-users',
    badge: demoAgents.length + demoRequesters.length,
    exact: true,
  },
])
const columns: TableColumn<Ticket>[] = [
  { accessorKey: 'title', header: 'Ticket / summary' },
  { accessorKey: 'status', header: 'Status' },
  { accessorKey: 'priority', header: 'Priority' },
  { accessorKey: 'assignee', header: 'Assigned to' },
  { accessorKey: 'updatedAt', header: 'Updated' },
  { id: 'actions', header: '' },
]
const priorityColors = {
  Critical: 'error',
  High: 'warning',
  Medium: 'neutral',
  Low: 'neutral',
} as const
const statusItems = [
  { label: 'All statuses', value: 'all' },
  ...statuses.map((value) => ({ label: value, value })),
]
const priorityItems = [
  { label: 'All priorities', value: 'all' },
  { label: 'High & critical', value: 'attention' },
  ...priorities.map((value) => ({ label: value, value })),
]
const sortItems = [
  { label: 'Last updated', value: 'updated' },
  { label: 'Priority', value: 'priority' },
]
const openTickets = computed(() => tickets.value.filter((ticket) => ticket.status !== 'Resolved'))
const unassigned = computed(() =>
  openTickets.value.filter((ticket) => ticket.assignee === 'Unassigned'),
)
const urgent = computed(() =>
  openTickets.value.filter((ticket) => ['Critical', 'High'].includes(ticket.priority)),
)
const resolved = computed(() => tickets.value.filter((ticket) => ticket.status === 'Resolved'))
const queue = computed(() => urlState.value.view)
const quickFilters = computed(() => [
  { label: 'All', value: 'all', badge: tickets.value.length },
  { label: 'Open', value: 'open', badge: openTickets.value.length },
  { label: 'Unassigned', value: 'unassigned', badge: unassigned.value.length },
  { label: 'Resolved', value: 'resolved', badge: resolved.value.length },
])
function setQueue(value: string | number) {
  const selected = workspaceQuerySchema.shape.view.parse(value)
  return router.push({
    path: '/tickets',
    query: {
      ...route.value.query,
      view: selected === 'all' ? undefined : selected,
      page: undefined,
    },
  })
}
const filtered = computed(() =>
  filterTickets(tickets.value, query.value, status.value, priority.value, queue.value, {
    asset: urlState.value.asset,
    service: urlState.value.service,
  }).sort((a, b) => {
    if (sort.value === 'priority')
      return (
        priorities.indexOf(a.priority) - priorities.indexOf(b.priority) ||
        b.updatedAt.localeCompare(a.updatedAt)
      )
    return b.updatedAt.localeCompare(a.updatedAt) || a.number.localeCompare(b.number)
  }),
)
const pages = computed(() => Math.max(1, Math.ceil(filtered.value.length / 8)))
const visible = computed(() => filtered.value.slice((page.value - 1) * 8, page.value * 8))
const people = computed(() =>
  [
    ...demoAgents.map((person) => ({ ...person, type: 'Agent' })),
    ...demoRequesters.map((person) => ({ ...person, type: 'Requester' })),
  ].filter((person) =>
    `${person.name} ${person.team} ${person.role}`
      .toLowerCase()
      .includes(query.value.toLowerCase()),
  ),
)
watch(
  [() => route.value.query.ticket, ready],
  ([key, loaded]) => {
    editing.value = false
    if (!loaded || typeof key !== 'string') return
    if (key === 'new') selected.value = null
    else {
      const ticket = tickets.value.find((item) => item.number === key)
      if (!ticket) {
        error.value =
          'This ticket is not in this browser’s demo workspace. Tickets created by other visitors are kept in their browsers.'
        return
      }
      selected.value = structuredClone(toRaw(ticket))
    }
    editing.value = true
  },
  { immediate: true },
)
watch(
  () => route.value.path,
  () => {
    error.value = ''
    document.querySelector('#main')?.scrollTo({ top: 0 })
  },
)
useHead({ title: computed(() => `${view.value} | Relay`) })
function navigate(name: WorkspaceView) {
  return router.push(viewPath(name))
}
function showAttention() {
  return router.push({ path: '/tickets', query: { priority: 'attention' } })
}
function clearFilters() {
  return updateQuery({
    view: undefined,
    q: undefined,
    status: undefined,
    priority: undefined,
    page: undefined,
    asset: undefined,
    service: undefined,
  })
}
function edit(ticket: Ticket | null = null) {
  error.value = ''
  return router.push({
    path: route.value.path,
    query: { ...route.value.query, ticket: ticket?.number ?? 'new' },
  })
}
function closeEditor() {
  editing.value = false
  return updateQuery({ ticket: undefined })
}
async function submit(fields: TicketFields, note: string) {
  if (await save(fields, selected.value, note)) {
    await closeEditor()
    toast.add({
      title: selected.value ? 'Ticket updated' : 'Ticket created',
      description:
        mode.value === 'persistent' ? 'Saved in your browser.' : 'Saved for this session.',
    })
  }
}
async function deleteTicket(ticket: Ticket) {
  if (await remove(ticket)) {
    await closeEditor()
    toast.add({ title: 'Ticket deleted' })
  }
}
async function moveTicket(ticket: Ticket, status: Status) {
  if (await save({ ...ticket, status }, ticket, ''))
    toast.add({ title: `${ticket.number} moved to ${status}` })
}
function selectRecord(inventory: 'assets' | 'services', id: string) {
  return router.push({ path: '/infrastructure', query: { inventory, record: id } })
}
const recordId = computed(() =>
  typeof route.value.query.record === 'string' ? route.value.query.record : null,
)
async function resetDemo() {
  if (await reset()) {
    resetOpen.value = false
    navigate('Tickets')
    toast.add({
      title: 'Demo reset',
      description: 'The sample tickets and conversations are back.',
    })
  }
}
const shortDate = (value: string) =>
  new Date(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
</script>

<template>
  <div>
    <a href="#main" class="skip-link">Skip to workspace</a>
    <div class="desk-shell">
      <aside class="sidebar">
        <NuxtLink class="brand" to="/dashboard"
          ><span class="brand-mark"><LifeBuoy :size="25" /></span>relay<span class="brand-period"
            >.</span
          ></NuxtLink
        >
        <div class="workspace-label">
          <span class="workspace-icon">D</span>
          <div>Demo workspace<small>Service management</small></div>
          <span class="live-dot" />
        </div>
        <p class="nav-label">WORKSPACE</p>
        <UNavigationMenu
          :items="navigation"
          orientation="vertical"
          aria-label="Workspace"
          class="desktop-navigation"
        />
        <UNavigationMenu
          :items="navigation"
          orientation="horizontal"
          aria-label="Workspace"
          class="mobile-navigation"
          :ui="{ list: 'min-w-max', item: 'shrink-0', linkLabel: 'overflow-visible' }"
        />
        <div class="sandbox-card">
          <ShieldCheck :size="21" />
          <h3>A workspace of your own.</h3>
          <p>
            Explore, edit, break things. All data is fictional and changes stay in your browser.
          </p>
          <UButton
            color="neutral"
            variant="ghost"
            icon="i-lucide-rotate-ccw"
            @click="resetOpen = true"
            >Reset demo</UButton
          >
        </div>
        <UButton
          color="neutral"
          variant="ghost"
          icon="i-lucide-circle-help"
          class="about-link"
          @click="aboutOpen = true"
          >About this project</UButton
        >
        <div class="sidebar-footer">Built by Jaime Gonzalez<span>PORTFOLIO / 2026</span></div>
      </aside>

      <div class="main-shell">
        <header class="topbar">
          <div class="breadcrumb">
            Workspace <ChevronRight :size="13" />
            <strong>{{ view === 'Tickets' ? 'Service desk' : view }}</strong>
          </div>
          <div class="topbar-right">
            <UButton
              color="neutral"
              variant="ghost"
              icon="i-lucide-rotate-ccw"
              aria-label="Reset demo"
              :disabled="!ready || busy"
              @click="resetOpen = true"
            /><span class="demo-pill"><span class="live-dot" /> Interactive demo</span>
            <div class="persona-picker">
              <UAvatar :alt="persona" size="sm" /><USelect
                v-model="persona"
                :items="demoAgents.map((agent) => agent.name)"
                aria-label="Demo persona"
                variant="ghost"
                class="w-36"
              />
            </div>
          </div>
        </header>
        <main
          id="main"
          class="workspace"
          :class="{ 'chat-workspace': view === 'Team chat' }"
          tabindex="-1"
        >
          <div class="workspace-content">
            <div class="page-heading">
              <div>
                <p class="eyebrow">SERVICE DESK</p>
                <h1>{{ pageCopy[view].title }}</h1>
                <p>{{ pageCopy[view].description }}</p>
              </div>
              <UButton v-if="view === 'Tickets'" size="lg" :disabled="!ready" @click="edit()"
                ><Plus :size="17" />New ticket</UButton
              >
            </div>
            <div v-if="mode === 'session'" class="session-banner" role="status">
              Browser storage is unavailable. You can still try everything, but changes will
              disappear on reload.
            </div>
            <p v-if="error && !editing" class="error-message" role="alert">{{ error }}</p>

            <OperationsDashboard
              v-if="view === 'Dashboard'"
              :tickets="tickets"
              :ready="ready"
              @open="edit"
            />
            <InfrastructureWorkspace
              v-else-if="view === 'Infrastructure'"
              :tickets="tickets"
              :inventory="urlState.inventory"
              :record="recordId"
              @select="selectRecord"
              @open="edit"
            />
            <TeamChat
              v-else-if="view === 'Team chat'"
              :messages="messages"
              :persona="persona"
              :ready="ready"
              :busy="busy"
              :send="send"
            />
            <template v-else-if="view === 'Tickets'">
              <section class="metrics" aria-label="Ticket overview">
                <button class="metric" @click="setQueue('open')">
                  <div><span>Open tickets</span><Inbox :size="18" /></div>
                  <strong>{{ openTickets.length.toString().padStart(2, '0') }}</strong><small
                    ><span class="metric-dot green" />Ready for the next step</small
                  >
                </button>
                <button class="metric" @click="showAttention">
                  <div><span>Needs attention</span><CircleDot :size="18" /></div>
                  <strong
                    >{{ urgent.length.toString().padStart(2, '0')
                    }}<span class="metric-caption">high / critical</span></strong
                  ><small><span class="metric-dot orange" />High and critical priority</small>
                </button>
                <button class="metric" @click="setQueue('unassigned')">
                  <div><span>Unassigned</span><Users :size="18" /></div>
                  <strong>{{ unassigned.length.toString().padStart(2, '0') }}</strong><small
                    >Find the right person</small
                  >
                </button>
                <button class="metric" @click="setQueue('resolved')">
                  <div><span>Resolved</span><TicketCheck :size="18" /></div>
                  <strong>{{ resolved.length.toString().padStart(2, '0') }}</strong><small
                    ><Check :size="13" />One less thing to worry about</small
                  >
                </button>
              </section>

              <section class="queue" aria-labelledby="queue-title">
                <div class="queue-heading">
                  <div>
                    <h2 id="queue-title">
                      {{ view }}
                      <UBadge color="neutral" variant="subtle">{{ filtered.length }}</UBadge>
                    </h2>
                    <p>The right information, all in one place.</p>
                  </div>
                  <div class="ticket-view-controls">
                    <UFieldGroup
                      ><UButton
                        :variant="urlState.layout === 'table' ? 'solid' : 'ghost'"
                        :color="urlState.layout === 'table' ? 'primary' : 'neutral'"
                        icon="i-lucide-list"
                        aria-label="Table view"
                        @click="updateQuery({ layout: undefined, page: undefined })"
                        >Table</UButton
                      ><UButton
                        :variant="urlState.layout === 'board' ? 'solid' : 'ghost'"
                        :color="urlState.layout === 'board' ? 'primary' : 'neutral'"
                        icon="i-lucide-columns-3"
                        aria-label="Kanban view"
                        @click="updateQuery({ layout: 'board', page: undefined })"
                        >Kanban</UButton
                      ></UFieldGroup
                    >
                    <USelect
                      v-model="sort"
                      :items="sortItems"
                      aria-label="Sort tickets"
                      variant="ghost"
                      class="w-40"
                    />
                  </div>
                </div>
                <div class="quick-filters">
                  <UTabs
                    :model-value="queue"
                    :items="quickFilters"
                    :content="false"
                    variant="link"
                    :ui="{ list: 'min-w-max', trigger: 'shrink-0' }"
                    aria-label="Ticket quick filters"
                    @update:model-value="setQueue"
                  />
                </div>
                <div class="toolbar">
                  <UInput
                    v-model="query"
                    type="search"
                    aria-label="Search tickets"
                    maxlength="200"
                    icon="i-lucide-search"
                    placeholder="Search tickets, people, or keywords…"
                    class="ticket-search"
                  />
                  <div class="filters">
                    <USelect
                      :model-value="status || 'all'"
                      :items="statusItems"
                      aria-label="Filter by status"
                      class="w-36"
                      @update:model-value="
                        (value) =>
                          updateQuery({
                            status: value === 'all' ? undefined : value,
                            page: undefined,
                          })
                      "
                    />
                    <USelect
                      :model-value="priority || 'all'"
                      :items="priorityItems"
                      aria-label="Filter by priority"
                      class="w-40"
                      @update:model-value="
                        (value) =>
                          updateQuery({
                            priority: value === 'all' ? undefined : value,
                            page: undefined,
                          })
                      "
                    />
                    <UButton
                      v-if="
                        queue !== 'all' ||
                        query ||
                        status ||
                        priority ||
                        urlState.asset ||
                        urlState.service
                      "
                      variant="ghost"
                      color="neutral"
                      @click="clearFilters"
                      >Clear</UButton
                    >
                  </div>
                </div>
                <div v-if="urlState.asset || urlState.service" class="relationship-filter">
                  <UBadge color="neutral" variant="soft"
                    >Related to
                    {{
                      assets.find((asset) => asset.id === urlState.asset)?.name ??
                      services.find((service) => service.id === urlState.service)?.name
                    }}</UBadge
                  ><UButton
                    variant="ghost"
                    color="neutral"
                    size="xs"
                    @click="updateQuery({ asset: undefined, service: undefined, page: undefined })"
                    >Clear relationship</UButton
                  >
                </div>
                <div v-if="!ready" class="empty-state" role="status">Preparing your workspace…</div>
                <div v-else-if="!filtered.length" class="empty-state">
                  <Inbox :size="32" />
                  <h3>
                    {{
                      tickets.length
                        ? 'No tickets match this view.'
                        : 'A clear desk. A fresh start.'
                    }}
                  </h3>
                  <p>
                    {{
                      tickets.length
                        ? 'Try another search or filter.'
                        : 'Create a ticket or reset the demo to bring back the examples.'
                    }}
                  </p>
                  <UButton variant="soft" @click="edit()"
                    >Create a ticket<ArrowRight :size="15"
                  /></UButton>
                </div>
                <TicketBoard
                  v-else-if="urlState.layout === 'board'"
                  :tickets="filtered"
                  :busy="busy"
                  @open="edit"
                  @move="moveTicket"
                />
                <UTable v-else :data="visible" :columns="columns" class="table-scroll">
                  <template #title-cell="{ row }">
                    <UButton
                      variant="link"
                      color="neutral"
                      class="ticket-summary"
                      @click="edit(row.original)"
                      ><span class="text-xs text-muted"
                        >{{ row.original.number }} · {{ row.original.category }}</span
                      ><span class="font-medium text-default">{{
                        row.original.title
                      }}</span></UButton
                    >
                  </template>
                  <template #status-cell="{ row }"
                    ><TicketStatus :status="row.original.status"
                  /></template>
                  <template #priority-cell="{ row }"
                    ><UBadge :color="priorityColors[row.original.priority]" variant="soft">{{
                      row.original.priority
                    }}</UBadge></template
                  >
                  <template #assignee-cell="{ row }"
                    ><div class="flex items-center gap-2 text-sm">
                      <UAvatar :alt="row.original.assignee" size="xs" />{{ row.original.assignee }}
                    </div></template
                  >
                  <template #updatedAt-cell="{ row }"
                    ><span class="text-muted">{{
                      shortDate(row.original.updatedAt)
                    }}</span></template
                  >
                  <template #actions-cell="{ row }"
                    ><UButton
                      color="neutral"
                      variant="ghost"
                      icon="i-lucide-arrow-up-right"
                      :aria-label="`Open ${row.original.number}`"
                      @click="edit(row.original)"
                  /></template>
                </UTable>
                <div
                  v-if="ready && filtered.length && urlState.layout === 'table'"
                  class="mobile-tickets"
                >
                  <article v-for="ticket in visible" :key="ticket.id" class="mobile-ticket">
                    <UButton
                      variant="link"
                      color="neutral"
                      class="ticket-summary"
                      @click="edit(ticket)"
                      ><span class="text-xs text-muted"
                        >{{ ticket.number }} · {{ ticket.category }}</span
                      ><span class="font-medium text-default">{{ ticket.title }}</span></UButton
                    >
                    <div class="mobile-ticket-meta">
                      <TicketStatus :status="ticket.status" /><UBadge
                        :color="priorityColors[ticket.priority]"
                        variant="soft"
                        >{{ ticket.priority }}</UBadge
                      ><span>{{ ticket.assignee }}</span>
                    </div>
                  </article>
                </div>
                <footer v-if="urlState.layout === 'table'" class="queue-footer">
                  <span
                    >{{ filtered.length ? (page - 1) * 8 + 1 : 0 }}–{{
                      Math.min(page * 8, filtered.length)
                    }}
                    of {{ filtered.length }} tickets</span
                  >
                  <UPagination
                    v-model:page="page"
                    :total="filtered.length"
                    :items-per-page="8"
                    :sibling-count="0"
                    size="sm"
                  />
                </footer>
              </section>
              <div class="workspace-note">
                <ShieldCheck :size="15" /><span
                  >{{ mode === 'persistent' ? 'Saved on this browser' : 'Session only'
                  }}<span class="note-divider">·</span>No real accounts, emails, or database
                  connections.</span
                ><button class="text-button" @click="aboutOpen = true">
                  How this works<ArrowUpRight :size="13" />
                </button>
              </div>
            </template>

            <section v-else class="queue people-section" aria-label="Demo people">
              <div class="queue-heading">
                <div>
                  <h2>
                    People <UBadge color="neutral" variant="subtle">{{ people.length }}</UBadge>
                  </h2>
                  <p>Fictional personas. Switch agents using the menu above.</p>
                </div>
              </div>
              <div class="toolbar">
                <UInput
                  v-model="query"
                  type="search"
                  aria-label="Search people"
                  maxlength="200"
                  icon="i-lucide-search"
                  placeholder="Find a person or team…"
                  class="ticket-search"
                />
              </div>
              <div class="people-grid">
                <UCard v-for="person in people" :key="person.name" class="person-card">
                  <UAvatar :alt="person.name" size="lg" /><span class="person-type">{{
                    person.type
                  }}</span>
                  <h3>{{ person.name }}</h3>
                  <p>{{ person.role }}</p>
                  <small>{{ person.team }}</small>
                  <div class="person-ticket-count">
                    {{
                      tickets.filter(
                        (ticket) =>
                          (ticket.assignee === person.name || ticket.requester === person.name) &&
                          ticket.status !== 'Resolved',
                      ).length
                    }}
                    open tickets
                  </div>
                  <div v-if="assets.some((asset) => asset.owner === person.name)" class="mt-4">
                    <p class="text-xs text-muted mb-2">Assets in their care</p>
                    <div class="flex flex-wrap gap-2">
                      <UButton
                        v-for="asset in assets.filter((item) => item.owner === person.name)"
                        :key="asset.id"
                        :to="{
                          path: '/infrastructure',
                          query: { inventory: 'assets', record: asset.id },
                        }"
                        variant="soft"
                        color="neutral"
                        size="xs"
                        >{{ asset.tag }}</UButton
                      >
                    </div>
                  </div>
                </UCard>
                <p v-if="!people.length" class="empty-state">No people match your search.</p>
              </div>
            </section>
          </div>
        </main>
      </div>
    </div>
    <TicketEditor
      v-if="editing"
      :ticket="selected"
      :busy="busy"
      :error="error"
      :persona="persona"
      @close="closeEditor"
      @save="submit"
      @remove="deleteTicket"
    />
    <UModal
      v-model:open="resetOpen"
      title="Start fresh?"
      description="Reset the fictional workspace."
      :dismissible="!busy"
      :transition="false"
      :ui="{ content: 'small-modal' }"
      ><template #content
        ><div class="dialog-icon"><RotateCcw :size="25" /></div>
        <h2 id="reset-title">Start fresh?</h2>
        <p>
          This replaces your demo tickets, conversations, and team chat with the original examples.
          Other visitors are unaffected.
        </p>
        <p v-if="error" class="error-message" role="alert">{{ error }}</p>
        <div class="dialog-actions">
          <UButton color="neutral" variant="ghost" :disabled="busy" @click="resetOpen = false"
            >Keep exploring</UButton
          ><UButton :disabled="busy" @click="resetDemo">{{
            busy ? 'Resetting…' : 'Reset demo'
          }}</UButton>
        </div></template
      ></UModal
    >
    <UModal
      v-model:open="aboutOpen"
      title="About Relay"
      description="A service desk portfolio project by Jaime Gonzalez."
      :transition="false"
      :ui="{ content: 'small-modal about-modal' }"
      ><template #content
        ><button
          class="icon-button dialog-close"
          aria-label="Close about"
          @click="aboutOpen = false"
        >
          <X :size="20" />
        </button>
        <p class="eyebrow">A PROJECT BY JAIME GONZALEZ</p>
        <h2 id="about-title">From data entry<br />to service delivery.</h2>
        <p>
          Relay revisits a PHP CRUD demo I built while working as a lab technician. This version
          explores the same practical idea: make it easy to capture a request, follow its progress,
          and get work done.
        </p>
        <div class="about-facts">
          <span>Vue & Nuxt</span><span>TypeScript</span><span>IndexedDB</span>
        </div>
        <p>
          Every person, ticket, and conversation here is fictional. Changes are stored on your
          browser, shared between its tabs, and never sent to a backend. Clearing browser data
          removes them. This is a portfolio simulation with no real authentication, email delivery,
          or multi-user collaboration.
        </p>
        <UButton class="about-done" @click="aboutOpen = false"
          >Back to the workspace<ArrowRight :size="15" /></UButton></template
    ></UModal>
  </div>
</template>
