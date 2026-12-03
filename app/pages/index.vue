<script setup lang="ts">
import {
  ArrowUpRight,
  ArrowDownUp,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  CircleDot,
  Inbox,
  LayoutGrid,
  LifeBuoy,
  ListFilter,
  MessageSquare,
  Plus,
  RotateCcw,
  Search,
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
} from '~/domain/tickets'
import { demoAgents, demoRequesters } from '~/data/seed'
import {
  viewPath,
  workspaceRoutes,
  workspaceQuerySchema,
  type WorkspaceView,
} from '~/domain/navigation'
import type { LocationQueryRaw } from 'vue-router'

const router = useRouter()
// All routes share one workspace instance, so follow the router’s live location.
const route = router.currentRoute

const { tickets, messages, ready, busy, mode, error, persona, save, remove, reset, send } =
  useDesk()
const view = computed(
  () =>
    workspaceRoutes.find((item) => item.path === route.value.path.replace(/\/$/, ''))?.view ??
    'All tickets',
)
const urlState = computed(() => workspaceQuerySchema.parse(route.value.query))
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
const nav = [
  { name: 'All tickets', icon: LayoutGrid },
  { name: 'Open tickets', icon: Inbox },
  { name: 'Unassigned', icon: CircleDot },
  { name: 'Resolved', icon: TicketCheck },
] as const
const openTickets = computed(() => tickets.value.filter((ticket) => ticket.status !== 'Resolved'))
const unassigned = computed(() =>
  openTickets.value.filter((ticket) => ticket.assignee === 'Unassigned'),
)
const urgent = computed(() =>
  openTickets.value.filter((ticket) => ['Critical', 'High'].includes(ticket.priority)),
)
const resolved = computed(() => tickets.value.filter((ticket) => ticket.status === 'Resolved'))
const filtered = computed(() =>
  filterTickets(tickets.value, query.value, status.value, priority.value, view.value).sort(
    (a, b) => {
      if (sort.value === 'priority')
        return (
          priorities.indexOf(a.priority) - priorities.indexOf(b.priority) ||
          b.updatedAt.localeCompare(a.updatedAt)
        )
      return b.updatedAt.localeCompare(a.updatedAt) || a.number.localeCompare(b.number)
    },
  ),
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
  return updateQuery({ q: undefined, status: undefined, priority: undefined, page: undefined })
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
async function resetDemo() {
  if (await reset()) {
    resetOpen.value = false
    navigate('All tickets')
    toast.add({
      title: 'Demo reset',
      description: 'The sample tickets and conversations are back.',
    })
  }
}
const initials = (name: string) =>
  name
    .split(' ')
    .map((word) => word[0])
    .join('')
const shortDate = (value: string) =>
  new Date(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
const badgeClass = (value: string) => value.toLowerCase().replaceAll(' ', '-')
</script>

<template>
  <div>
    <a href="#main" class="skip-link">Skip to workspace</a>
    <div class="desk-shell">
      <aside class="sidebar">
        <NuxtLink class="brand" to="/tickets"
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
        <nav aria-label="Workspace">
          <NuxtLink
            v-for="item in nav"
            :key="item.name"
            :class="['nav-item', { active: view === item.name }]"
            :aria-current="view === item.name ? 'page' : undefined"
            :to="viewPath(item.name)"
          >
            <component :is="item.icon" :size="18" />{{ item.name
            }}<span v-if="item.name === 'All tickets'">{{ tickets.length }}</span
            ><span v-if="item.name === 'Unassigned' && unassigned.length">{{
              unassigned.length
            }}</span>
          </NuxtLink>
          <div class="nav-divider" />
          <NuxtLink
            :class="['nav-item', { active: view === 'Team chat' }]"
            :aria-current="view === 'Team chat' ? 'page' : undefined"
            to="/chat"
          >
            <MessageSquare :size="18" />Team chat
          </NuxtLink>
          <NuxtLink :class="['nav-item', { active: view === 'People' }]" to="/people">
            <Users :size="18" />People<span>{{ demoAgents.length + demoRequesters.length }}</span>
          </NuxtLink>
        </nav>
        <div class="sandbox-card">
          <ShieldCheck :size="21" />
          <h3>A workspace of your own.</h3>
          <p>
            Explore, edit, break things. All data is fictional and changes stay in your browser.
          </p>
          <button @click="resetOpen = true"><RotateCcw :size="14" /> Reset demo</button>
        </div>
        <button class="nav-item about-link" @click="aboutOpen = true">
          <CircleHelp :size="18" />About this project<ArrowUpRight :size="15" />
        </button>
        <div class="sidebar-footer">Built by Jaime Gonzalez<span>PORTFOLIO / 2026</span></div>
      </aside>

      <div class="main-shell">
        <header class="topbar">
          <div class="breadcrumb">
            Workspace <ChevronRight :size="13" />
            <strong>{{ view === 'People' || view === 'Team chat' ? view : 'Service desk' }}</strong>
          </div>
          <div class="topbar-right">
            <button
              class="icon-button"
              aria-label="Reset demo"
              :disabled="!ready || busy"
              @click="resetOpen = true"
            >
              <RotateCcw :size="16" /></button
            ><span class="demo-pill"><span class="live-dot" /> Interactive demo</span
            ><label class="persona-picker"
              ><span class="avatar">{{ initials(persona) }}</span
              ><span class="sr-only">Demo persona</span
              ><select v-model="persona" aria-label="Demo persona">
                <option v-for="agent in demoAgents" :key="agent.name">{{ agent.name }}</option>
              </select></label
            >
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
                <h1>
                  {{
                    view === 'Team chat'
                      ? 'Team chat'
                      : view === 'People'
                        ? 'Good people. Great support.'
                        : 'Keep work moving.'
                  }}
                </h1>
                <p>
                  {{
                    view === 'Team chat'
                      ? 'Keep the team in the conversation.'
                      : view === 'People'
                        ? 'Meet the fictional team behind this workspace.'
                        : 'A little less friction. A little more resolution.'
                  }}
                </p>
              </div>
              <UButton
                v-if="view !== 'People' && view !== 'Team chat'"
                size="lg"
                :disabled="!ready"
                @click="edit()"
                ><Plus :size="17" />New ticket</UButton
              >
            </div>
            <div v-if="mode === 'session'" class="session-banner" role="status">
              Browser storage is unavailable. You can still try everything, but changes will
              disappear on reload.
            </div>
            <p v-if="error && !editing" class="error-message" role="alert">{{ error }}</p>

            <TeamChat
              v-if="view === 'Team chat'"
              :messages="messages"
              :persona="persona"
              :ready="ready"
              :busy="busy"
              :send="send"
            />
            <template v-else-if="view !== 'People'">
              <section class="metrics" aria-label="Ticket overview">
                <button class="metric" @click="navigate('Open tickets')">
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
                <button class="metric" @click="navigate('Unassigned')">
                  <div><span>Unassigned</span><Users :size="18" /></div>
                  <strong>{{ unassigned.length.toString().padStart(2, '0') }}</strong><small
                    >Find the right person</small
                  >
                </button>
                <button class="metric" @click="navigate('Resolved')">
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
                      {{ view }} <span class="count-pill">{{ filtered.length }}</span>
                    </h2>
                    <p>The right information, all in one place.</p>
                  </div>
                  <label class="sort-control"
                    ><ArrowDownUp :size="14" /><span class="sr-only">Sort tickets</span
                    ><select v-model="sort" aria-label="Sort tickets">
                      <option value="updated">Last updated</option>
                      <option value="priority">Priority</option>
                    </select></label
                  >
                </div>
                <div class="toolbar">
                  <label class="search"
                    ><Search :size="17" /><input
                      v-model="query"
                      type="search"
                      aria-label="Search tickets"
                      placeholder="Search tickets, people, or keywords…"
                  /></label>
                  <div class="filters">
                    <ListFilter :size="16" /><select v-model="status" aria-label="Filter by status">
                      <option value="">All statuses</option>
                      <option v-for="item in statuses" :key="item">{{ item }}</option></select
                    ><select v-model="priority" aria-label="Filter by priority">
                      <option value="">All priorities</option>
                      <option value="attention">High & critical</option>
                      <option v-for="item in priorities" :key="item">{{ item }}</option></select
                    ><button
                      v-if="query || status || priority"
                      class="text-button"
                      @click="clearFilters"
                    >
                      Clear
                    </button>
                  </div>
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
                <div v-else class="table-scroll">
                  <table class="ticket-table">
                    <thead>
                      <tr>
                        <th scope="col">Ticket / summary</th>
                        <th scope="col">Status</th>
                        <th scope="col">Priority</th>
                        <th scope="col">Assigned to</th>
                        <th scope="col">Updated</th>
                        <th scope="col"><span class="sr-only">Open ticket</span></th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr v-for="ticket in visible" :key="ticket.id">
                        <td>
                          <button class="ticket-title" @click="edit(ticket)">
                            <span class="ticket-number"
                              >{{ ticket.number }}<span>{{ ticket.category }}</span></span
                            ><strong>{{ ticket.title }}</strong>
                          </button>
                        </td>
                        <td>
                          <span :class="['status-badge', badgeClass(ticket.status)]"
                            ><span />{{ ticket.status }}</span
                          >
                        </td>
                        <td>
                          <span :class="['priority-label', badgeClass(ticket.priority)]"
                            ><span class="priority-bars"><i /><i /><i /></span
                            >{{ ticket.priority }}</span
                          >
                        </td>
                        <td>
                          <div class="assignee">
                            <span
                              :class="[
                                'avatar',
                                'small',
                                { unassigned: ticket.assignee === 'Unassigned' },
                              ]"
                              >{{
                                ticket.assignee === 'Unassigned' ? '—' : initials(ticket.assignee)
                              }}</span>{{ ticket.assignee }}
                          </div>
                        </td>
                        <td class="updated-date">{{ shortDate(ticket.updatedAt) }}</td>
                        <td>
                          <button
                            class="icon-button open-ticket"
                            :aria-label="`Open ${ticket.number}`"
                            @click="edit(ticket)"
                          >
                            <ArrowUpRight :size="17" />
                          </button>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <div v-if="ready && filtered.length" class="mobile-tickets">
                  <article v-for="ticket in visible" :key="ticket.id" class="mobile-ticket">
                    <button class="ticket-title" @click="edit(ticket)">
                      <span class="ticket-number"
                        >{{ ticket.number }}<span>{{ ticket.category }}</span></span
                      ><strong>{{ ticket.title }}</strong>
                    </button>
                    <div class="mobile-ticket-meta">
                      <span :class="['status-badge', badgeClass(ticket.status)]"
                        ><span />{{ ticket.status }}</span
                      ><span :class="['priority-label', badgeClass(ticket.priority)]">{{
                        ticket.priority
                      }}</span
                      ><span>{{ ticket.assignee }}</span>
                    </div>
                  </article>
                </div>
                <footer class="queue-footer">
                  <span
                    >{{ filtered.length ? (page - 1) * 8 + 1 : 0 }}–{{
                      Math.min(page * 8, filtered.length)
                    }}
                    of {{ filtered.length }} tickets</span
                  >
                  <div>
                    <button
                      class="icon-button"
                      aria-label="Previous page"
                      :disabled="page <= 1"
                      @click="page--"
                    >
                      <ChevronLeft :size="16" /></button
                    ><span>{{ page }} / {{ pages }}</span
                    ><button
                      class="icon-button"
                      aria-label="Next page"
                      :disabled="page >= pages"
                      @click="page++"
                    >
                      <ChevronRight :size="16" />
                    </button>
                  </div>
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
                    People <span class="count-pill">{{ people.length }}</span>
                  </h2>
                  <p>Fictional personas. Switch agents using the menu above.</p>
                </div>
              </div>
              <div class="toolbar">
                <label class="search"
                  ><Search :size="17" /><input
                    v-model="query"
                    type="search"
                    aria-label="Search people"
                    placeholder="Find a person or team…"
                /></label>
              </div>
              <div class="people-grid">
                <article v-for="person in people" :key="person.name" class="person-card">
                  <span class="avatar large">{{ initials(person.name) }}</span><span
                    class="person-type"
                    >{{ person.type }}</span
                  >
                  <h3>{{ person.name }}</h3>
                  <p>{{ person.role }}</p>
                  <small>{{ person.team }}</small>
                  <div>
                    {{
                      tickets.filter(
                        (ticket) =>
                          (ticket.assignee === person.name || ticket.requester === person.name) &&
                          ticket.status !== 'Resolved',
                      ).length
                    }}
                    open tickets
                  </div>
                </article>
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
