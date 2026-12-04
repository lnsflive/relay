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
import type { Person, Asset, Service } from '~/domain/catalog'
import type { CatalogChange } from '~/domain/catalogChanges'
import type { RecordDraft } from '~/components/RecordEditor.vue'
import { workspaceRoutes, workspaceQuerySchema, type WorkspaceView } from '~/domain/navigation'
import type { LocationQueryRaw } from 'vue-router'
import type { NavigationMenuItem } from '@nuxt/ui'

const router = useRouter()
// All routes share one workspace instance, so follow the router’s live location.
const route = router.currentRoute

const {
  catalog,
  agents,
  changeCatalog,
  tickets,
  messages,
  ready,
  busy,
  mode,
  error,
  persona,
  save,
  remove,
  reset,
  send,
} = useDesk()
const assets = computed(() => catalog.value.assets)
const services = computed(() => catalog.value.services)
const scopedTickets = computed(() =>
  urlState.value.scope === 'team'
    ? tickets.value
    : tickets.value.filter((ticket) => ticket.assignee === persona.value),
)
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
  Board: {
    title: 'Your work, in motion.',
    description: 'Drag tickets between columns as work progresses.',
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
function sortBy(key: string) {
  const sort = workspaceQuerySchema.shape.sort.parse(key)
  return updateQuery({
    sort,
    direction: urlState.value.sort === sort && urlState.value.direction === 'asc' ? 'desc' : 'asc',
    page: undefined,
  })
}
function setScope(value: string | number) {
  return updateQuery({ scope: value === 'team' ? 'team' : undefined, page: undefined })
}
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
  {
    label: 'Dashboard',
    to: {
      path: '/dashboard',
      query: { scope: urlState.value.scope === 'team' ? 'team' : undefined },
    },
    icon: 'i-lucide-chart-no-axes-combined',
    exact: true,
  },
  {
    label: 'Tickets',
    to: {
      path: '/tickets',
      query: { scope: urlState.value.scope === 'team' ? 'team' : undefined },
    },
    icon: 'i-lucide-layout-grid',
    badge: scopedTickets.value.length,
    exact: true,
  },
  {
    label: 'Board',
    to: { path: '/board', query: { scope: urlState.value.scope === 'team' ? 'team' : undefined } },
    icon: 'i-lucide-columns-3',
    exact: true,
  },
  {
    label: 'Infrastructure',
    to: {
      path: '/infrastructure',
      query: { scope: urlState.value.scope === 'team' ? 'team' : undefined },
    },
    icon: 'i-lucide-network',
    exact: true,
  },
  {
    label: 'Team chat',
    to: { path: '/chat', query: { scope: urlState.value.scope === 'team' ? 'team' : undefined } },
    icon: 'i-lucide-message-square',
    exact: true,
  },
  {
    label: 'People',
    to: { path: '/people', query: { scope: urlState.value.scope === 'team' ? 'team' : undefined } },
    icon: 'i-lucide-users',
    badge: catalog.value.people.length,
    exact: true,
  },
])
const statusItems = [
  { label: 'All statuses', value: 'all' },
  ...statuses.map((value) => ({ label: value, value })),
]
const priorityItems = [
  { label: 'All priorities', value: 'all' },
  { label: 'High & critical', value: 'attention' },
  ...priorities.map((value) => ({ label: value, value })),
]
const openTickets = computed(() =>
  scopedTickets.value.filter((ticket) => ticket.status !== 'Resolved'),
)
const unassigned = computed(() =>
  openTickets.value.filter((ticket) => ticket.assignee === 'Unassigned'),
)
const urgent = computed(() =>
  openTickets.value.filter((ticket) => ['Critical', 'High'].includes(ticket.priority)),
)
const resolved = computed(() =>
  scopedTickets.value.filter((ticket) => ticket.status === 'Resolved'),
)
const queue = computed(() => urlState.value.view)
const quickFilters = computed(() => [
  { label: 'All', value: 'all', badge: scopedTickets.value.length },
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
  filterTickets(scopedTickets.value, query.value, status.value, priority.value, queue.value, {
    asset: urlState.value.asset,
    service: urlState.value.service,
  }).sort((a, b) => {
    const key = urlState.value.sort
    const comparison =
      key === 'priority'
        ? priorities.indexOf(a.priority) - priorities.indexOf(b.priority)
        : key === 'status'
          ? statuses.indexOf(a.status) - statuses.indexOf(b.status)
          : key === 'updated'
            ? a.updatedAt.localeCompare(b.updatedAt)
            : a[key].localeCompare(b[key])
    return (
      (urlState.value.direction === 'desc' ? -comparison : comparison) ||
      a.number.localeCompare(b.number)
    )
  }),
)
const pages = computed(() => Math.max(1, Math.ceil(filtered.value.length / 8)))
const visible = computed(() => filtered.value.slice((page.value - 1) * 8, page.value * 8))
const people = computed(() =>
  catalog.value.people.filter((person) =>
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
function showAttention() {
  return router.push({
    path: '/tickets',
    query: { priority: 'attention', scope: urlState.value.scope },
  })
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
async function moveTicket(ticket: Ticket, status: Status) {
  const restoreFocus =
    document.activeElement?.getAttribute('aria-label') === `Move ${ticket.number}`
  if (await save({ ...ticket, status }, ticket, '')) {
    toast.add({ title: `${ticket.number} moved to ${status}` })
    if (restoreFocus) {
      await nextTick()
      document
        .querySelector<HTMLElement>(`[data-ticket-number="${ticket.number}"] .board-drag-handle`)
        ?.focus({ preventScroll: true })
    }
  }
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
    editing.value = false
    recordDraft.value = null
    pendingDelete.value = null
    await updateQuery({ ticket: undefined, record: undefined })
    toast.add({
      title: 'Demo reset',
      description: 'The sample people, inventory, tickets, and conversations are back.',
    })
  }
}
const recordDraft = ref<RecordDraft | null>(null)
function newRecord(kind: 'person' | 'asset' | 'service') {
  error.value = ''
  const common = { id: crypto.randomUUID(), name: '' }
  const meta = { isNew: true, revision: catalog.value.revision }
  if (kind === 'person')
    recordDraft.value = {
      ...meta,
      kind,
      record: { ...common, role: '', team: '', type: 'Requester' },
    }
  else if (kind === 'asset')
    recordDraft.value = {
      ...meta,
      kind,
      record: {
        ...common,
        tag: '',
        type: '',
        owner: persona.value,
        location: '',
        serviceId: services.value[0]?.id ?? '',
        lifecycle: 'In service',
      },
    }
  else
    recordDraft.value = {
      ...meta,
      kind,
      record: { ...common, description: '', owner: persona.value, team: '', dependsOn: [] },
    }
}
function editPerson(record: Person) {
  error.value = ''
  recordDraft.value = { kind: 'person', record, isNew: false, revision: catalog.value.revision }
}
function editAsset(record: Asset) {
  error.value = ''
  recordDraft.value = { kind: 'asset', record, isNew: false, revision: catalog.value.revision }
}
function editService(record: Service) {
  error.value = ''
  recordDraft.value = { kind: 'service', record, isNew: false, revision: catalog.value.revision }
}
async function saveRecord(change: CatalogChange, revision: string) {
  const wasCurrentPerson =
    recordDraft.value?.kind === 'person' && recordDraft.value.record.name === persona.value
  if (await changeCatalog(change, revision)) {
    if (change.kind === 'save-person' && wasCurrentPerson) persona.value = change.record.name
    recordDraft.value = null
    if (change.kind === 'save-asset') await selectRecord('assets', change.record.id)
    if (change.kind === 'save-service') await selectRecord('services', change.record.id)
    toast.add({ title: 'Record saved' })
  }
}
type PendingDelete = { kind: 'ticket'; record: Ticket } | { kind: 'catalog'; draft: RecordDraft }
const pendingDelete = ref<PendingDelete | null>(null)
const deleteTitle = computed(() =>
  pendingDelete.value?.kind === 'ticket'
    ? `Delete ${pendingDelete.value.record.number}?`
    : `Delete ${pendingDelete.value?.draft.record.name ?? 'record'}?`,
)
const deleteDescription = computed(() => {
  if (pendingDelete.value?.kind === 'ticket')
    return 'This deletes the ticket and its conversation from your browser workspace.'
  if (pendingDelete.value?.draft.kind === 'asset')
    return 'Ticket links to this asset will be cleared. Tickets and their conversations will remain.'
  if (pendingDelete.value?.draft.kind === 'service')
    return 'Move supporting assets and dependent services first. Ticket links to this service will be cleared.'
  return 'Reassign this person’s tickets, assets, and services before deleting them. Conversation history will remain.'
})
function requestDelete(ticket: Ticket) {
  error.value = ''
  pendingDelete.value = { kind: 'ticket', record: ticket }
}
function requestRecordDelete(draft: RecordDraft) {
  error.value = ''
  pendingDelete.value = { kind: 'catalog', draft }
}
async function confirmDelete() {
  const pending = pendingDelete.value
  if (!pending) return
  if (pending.kind === 'ticket') {
    if (await remove(pending.record)) {
      pendingDelete.value = null
      if (selected.value?.id === pending.record.id) await closeEditor()
      toast.add({ title: 'Ticket deleted' })
    }
  } else {
    const { draft } = pending
    const change: CatalogChange =
      draft.kind === 'person'
        ? { kind: 'delete-person', id: draft.record.id }
        : draft.kind === 'asset'
          ? { kind: 'delete-asset', id: draft.record.id }
          : { kind: 'delete-service', id: draft.record.id }
    if (await changeCatalog(change, draft.revision)) {
      pendingDelete.value = null
      recordDraft.value = null
      toast.add({ title: 'Record deleted' })
    }
  }
}
async function assignToMe(ticket: Ticket) {
  if (await save({ ...ticket, assignee: persona.value }, ticket, ''))
    toast.add({ title: 'Assigned to you' })
}
async function toggleResolved(ticket: Ticket) {
  await moveTicket(ticket, ticket.status === 'Resolved' ? 'New' : 'Resolved')
}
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
                :items="agents.map((agent) => agent.name)"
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
              <UButton
                v-if="view === 'Tickets' || view === 'Board'"
                size="lg"
                :disabled="!ready"
                @click="edit()"
                ><Plus :size="17" />New ticket</UButton
              >
              <UButton
                v-if="view === 'People'"
                icon="i-lucide-plus"
                :disabled="!ready"
                @click="newRecord('person')"
                >New person</UButton
              >
            </div>
            <div v-if="mode === 'session'" class="session-banner" role="status">
              Browser storage is unavailable. You can still try everything, but changes will
              disappear on reload.
            </div>
            <p v-if="error && !editing" class="error-message" role="alert">{{ error }}</p>

            <UTabs
              v-if="['Dashboard', 'Tickets', 'Board'].includes(view)"
              :model-value="urlState.scope"
              :items="[
                { label: 'My work', value: 'mine' },
                { label: 'Team · All', value: 'team' },
              ]"
              :content="false"
              class="work-scope"
              aria-label="Work scope"
              @update:model-value="setScope"
            />
            <OperationsDashboard
              v-if="view === 'Dashboard'"
              :tickets="scopedTickets"
              :catalog="catalog"
              :scope="urlState.scope"
              :ready="ready"
              @open="edit"
            />
            <section v-else-if="view === 'Board'" class="board-workspace">
              <p class="text-sm text-muted mb-4">
                {{
                  urlState.scope === 'mine'
                    ? `Assigned to ${persona}`
                    : 'All team tickets, including unassigned work'
                }}. Drag a card to move it. Keyboard: focus its grip and use Left or Right.
              </p>
              <TicketBoard
                v-if="ready"
                :tickets="scopedTickets"
                :catalog="catalog"
                :busy="busy"
                @open="edit"
                @move="moveTicket"
              />
              <p v-else class="empty-state" role="status">Loading board…</p>
            </section>
            <InfrastructureWorkspace
              v-else-if="view === 'Infrastructure'"
              :tickets="tickets"
              :catalog="catalog"
              :inventory="urlState.inventory"
              :record="recordId"
              @create="newRecord"
              @edit-asset="editAsset"
              @edit-service="editService"
              @select="selectRecord"
              @open="edit"
            />
            <TeamChat
              v-else-if="view === 'Team chat'"
              :messages="messages"
              :persona="persona"
              :ready="ready"
              :busy="busy"
              :agent-count="agents.length"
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
                <TicketTable
                  v-else
                  :tickets="visible"
                  :sort="urlState.sort"
                  :direction="urlState.direction"
                  :persona="persona"
                  :busy="busy"
                  @sort="sortBy"
                  @open="edit"
                  @assign="assignToMe"
                  @resolve="toggleResolved"
                  @remove="requestDelete"
                />
                <footer class="queue-footer">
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
                  <div class="flex items-center justify-between gap-2">
                    <h3>{{ person.name }}</h3>
                    <UButton size="xs" variant="ghost" @click="editPerson(person)">Edit</UButton>
                  </div>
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
      :catalog="catalog"
      :default-assignee="urlState.scope === 'mine' ? persona : 'Unassigned'"
      :ticket="selected"
      :busy="busy"
      :error="error"
      :persona="persona"
      @close="closeEditor"
      @save="submit"
      @remove="requestDelete"
    />
    <RecordEditor
      v-if="recordDraft"
      :draft="recordDraft"
      :catalog="catalog"
      :busy="busy"
      :error="error"
      @close="recordDraft = null"
      @save="saveRecord"
      @remove="requestRecordDelete"
    />
    <UModal
      :open="!!pendingDelete"
      :title="deleteTitle"
      :description="deleteDescription"
      :dismissible="!busy"
      :transition="false"
      @update:open="!$event && (pendingDelete = null)"
    >
      <template #body><UAlert v-if="error" color="error" :description="error" /></template>
      <template #footer
        ><div class="flex justify-end gap-3 w-full">
          <UButton color="neutral" variant="ghost" :disabled="busy" @click="pendingDelete = null"
            >Cancel</UButton
          ><UButton color="error" :loading="busy" @click="confirmDelete">Confirm delete</UButton>
        </div></template
      >
    </UModal>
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
          This replaces your demo people, assets, services, tickets, conversations, and team chat
          with the original examples. Other visitors are unaffected.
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
