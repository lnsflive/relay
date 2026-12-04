# Relay service operations

A portfolio service operations workspace built with Nuxt, Vue, TypeScript, Nuxt UI, and IndexedDB. It revisits a PHP CRUD demo originally used for lab data entry.

The UI uses Nuxt UI components for navigation, ticket tables, pagination, form validation, inputs, selects, textareas, badges, avatars, cards, and overlays. Custom CSS defines the workspace layout and scroll regions; standard controls retain the Nuxt UI theme.

The workspace starts with eight fictional tickets, eleven fictional people, eight reference assets, four services, ticket conversation histories, and a seeded team chat. Visitors can create, search, filter, assign, edit, discuss, resolve, and delete tickets. A persona menu simulates three support agents in ticket replies and standalone team chat. Reset restores the sample workspace, including chat messages and ticket relationships.

## Connected workspaces

- **Dashboard** uses Nuxt UI charts for category, status, and workload distributions. Widgets and service health update from current ticket data. High and critical tickets affect linked services; upstream service risk also marks downstream services at risk. These are demo rules, not live monitoring.
- **Tickets** offers Table and Kanban views of the same records. Drag cards between status columns on desktop or use each card's status menu on touch and keyboard devices. Moves use the same revision checks and activity history as form edits.
- **Infrastructure** contains fictional reference assets and services. Follow custodians, service owners, upstream dependencies, supporting assets, and related tickets. The catalog is read-only; ticket relationships are editable.
- **People** links to assets in each person's care. Team chat remains a separate conversation workspace.

The shared model is a person caring for an asset, an asset supporting a service, and a ticket referencing that asset or service. A service may depend on other services. Ticket validation rejects an asset that belongs to a different selected service. Dashboard values and relationship lists are derived rather than stored as duplicate state.

## Workspace URLs

| URL               | View                 |
| ----------------- | -------------------- |
| `/dashboard`      | Operations dashboard |
| `/tickets`        | Tickets              |
| `/infrastructure` | Assets and services  |
| `/chat`           | Team chat            |
| `/people`         | Demo people          |

The root URL redirects to `/dashboard`. All, Open, Unassigned, and Resolved are quick filters on the shared ticket dataset. Layout, quick filter, search, status, priority, relationship filters, sort order, pagination, and open ticket are encoded in query parameters. For example, `/tickets?layout=board&view=open` opens the Kanban view of open work, and `/tickets?asset=ast-reporting` shows requests related to the reporting asset. `/infrastructure?inventory=services&record=svc-reporting` opens that service's relationships. Refresh and browser back/forward restore those views. A ticket link can only open a record present in that visitor's browser workspace.

The selected demo persona is remembered in localStorage. An unsent team chat draft is saved in sessionStorage for its browser tab. Saved tickets and chat messages remain in IndexedDB.

## Run locally

Use Node 22.18 or newer.

```sh
npm ci
npm run dev
```

Open the local URL printed by Nuxt. No database, credentials, or environment file is required.

## Verify changes

```sh
npm test
npm run typecheck
npx playwright install chromium
npm run test:e2e
```

The storage suite checks CRUD, persistence, reset, empty workspaces, and concurrent edits. Browser tests exercise the user workflow on desktop and mobile, separate visitor contexts, seeded conversations, and unavailable storage.

## Data ownership

IndexedDB holds tickets, their activity histories, and team chat messages in the visitor's browser. Tabs on the same origin share the workspace. Independent browser profiles and devices have independent data. Revision checks reject stale ticket edits, and tabs announce changes through BroadcastChannel. Clearing browser data removes the workspace. If storage cannot be opened, the demo runs in memory and displays a session-only notice. Database version 2 added chat; version 3 connects existing sample tickets to the reference catalog without replacing user edits. Older custom tickets remain unlinked until edited.

There are no application API routes, real authentication, emails, or conversations shared between visitors. The persona switcher is a simulation. Use fictional information only. Browser storage is subject to eviction and is not a durable record system.

The alternatives considered were a shared SQLite service and isolated database containers. Both require a backend and server-side abuse controls. Browser storage allows visitors to exercise the full CRUD workflow without touching a shared database. A production multi-user edition would need authentication, authorization, server validation, and a separate persistence implementation.

## Static deployment

In an authorized build environment:

```sh
npm run generate
```

Publish **only `.output/public/`** to static hosting. For the old subdirectory, set the base URL while generating:

```sh
NUXT_APP_BASE_URL=/Projects/crud/ npm run generate
```

Serve `index.html` as the directory index. Static generation is configured to emit an HTML entry for each workspace URL so direct links and refresh work on static hosting. If a host uses a single SPA entry instead, configure it to serve that entry for workspace routes. An explicit web-server redirect from `/Projects/crud/login.php` to `/Projects/crud/` can preserve the old demo link after deployment. Do not upload this repository or the `legacy/` directory as a public website.

The original live login is currently broken. The replacement has not been deployed.

## Source map

- `app/domain/tickets.ts`: authoritative schemas, ticket creation, revisions, and filtering.
- `app/domain/chat.ts`: team message schema and creation.
- `app/domain/catalog.ts`: fictional assets, services, dependencies, and sample ticket links.
- `app/domain/operations.ts`: relationship queries, dashboard aggregates, and service impact rules.
- `app/data/seed.ts`: fictional people, tickets, and conversation histories.
- `app/data/store.ts`: IndexedDB transactions, initialization, persistence, and conflict checks.
- `app/composables/useDesk.ts`: workspace lifecycle, tab synchronization, and session fallback.
- `app/components/TicketEditor.vue`: ticket fields, conversations, and delete confirmation.
- `app/components/TeamChat.vue`: seeded team chat with a fixed composer and scrollable history.
- `app/components/TicketBoard.vue`: Kanban drag-and-drop and accessible status controls.
- `app/components/OperationsDashboard.vue`: charts and live operational widgets.
- `app/components/InfrastructureWorkspace.vue`: reference catalog and relationship exploration.
- `app/app.vue`: shared Nuxt UI root and routed page rendering.
- `app/pages/index.vue`: workspace shell, queue, overview, people, persona selection, and reset.
- `app/router.options.ts`: distinct workspace routes sharing the persistent workspace component.
- `app/domain/navigation.ts`: route definitions and query parameter validation.

## Original PHP project

`legacy/` preserves the original PHP, jQuery, styles, and images. It is historical source and is excluded from Nuxt's public assets. The rewrite does not load it or connect to its database.

On December 3, 2026, the old login returned HTTP 500. Server logs identified an undefined `mysqli_connect()` function in the active PHP 8.2 profile. The database schema and row counts were inspected read-only. No existing records or credentials were copied into the new app.

Dependency overrides select patched `minimatch` and `tar` versions for Nuxt's transitive tooling dependencies. Remove them when upstream dependency ranges include the fixes.
