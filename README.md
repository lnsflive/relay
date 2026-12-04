# Relay service operations

A portfolio service operations workspace built with Nuxt, Vue, TypeScript, Nuxt UI, and IndexedDB. It revisits a PHP CRUD demo originally used for lab data entry.

[Try the live Relay demo](https://www.jaimegonzalezjr.com/Projects/relay/)

The UI uses Nuxt UI components for navigation, ticket tables, pagination, form validation, inputs, selects, textareas, badges, avatars, cards, and overlays. Custom CSS defines the workspace layout and scroll regions; standard controls retain the Nuxt UI theme.

The workspace starts with eight fictional tickets, eleven fictional people, eight assets, four services, ticket conversation histories, and a seeded team chat. Visitors can create, search, filter, assign, edit, discuss, resolve, and delete tickets. A persona menu simulates three support agents in ticket replies and standalone team chat. Reset restores the sample workspace, including chat messages and ticket relationships.

<!-- original-version -->
## Original version

<img src="docs/screenshots/original/ss1.png" alt="Original CRUD-APP interface" width="320" />

Earlier screenshots are preserved here; current screenshots remain below.

<details>
<summary>More original screenshots</summary>

<img src="docs/screenshots/original/ss2.png" alt="Original CRUD-APP screenshot 2" width="720" />

<img src="docs/screenshots/original/ss3.png" alt="Original CRUD-APP screenshot 3" width="720" />

<img src="docs/screenshots/original/ss4.png" alt="Original CRUD-APP screenshot 4" width="720" />

</details>
<!-- /original-version -->

## Current screenshots

The screenshots show the fictional sample workspace. Each visitor gets an independent copy in their browser.

![Operations dashboard with request totals and charts](docs/screenshots/dashboard.png)

| Ticket queue                                                                      | Kanban board                                                             |
| --------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| ![Sortable tickets with status and priority badges](docs/screenshots/tickets.png) | ![Team board with tickets grouped by status](docs/screenshots/board.png) |

| Service relationships                                                                                   | People                                                                              |
| ------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| ![Services with owners, dependencies, assets, and related tickets](docs/screenshots/infrastructure.png) | ![People directory with roles, teams, and asset links](docs/screenshots/people.png) |

| Ticket conversation                                                                                       | Team chat                                                                            |
| --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| ![Ticket editor with conversation history and a reply composer](docs/screenshots/ticket-conversation.png) | ![Seeded team conversation with a fixed message composer](docs/screenshots/chat.png) |

## Connected workspaces

- **Dashboard** uses Nuxt UI charts for category, status, and workload distributions. Widgets and service health update from current ticket data. High and critical tickets affect linked services; upstream service risk also marks downstream services at risk. These are demo rules, not live monitoring.
- **Tickets** has sortable column headers and selectable rows. Each row has actions for assigning to yourself, resolving or reopening, and deleting. Delete confirmation uses a modal.
- **Board** is a separate workspace with no table filter toolbar. Drag cards between status columns, drag the grip on touch devices, or focus the grip and press Left or Right. Moves use the same revision checks and activity history as form edits.
- **Infrastructure** contains fictional reference assets and services. Follow custodians, service owners, upstream dependencies, supporting assets, and related tickets. Create, edit, and delete assets and services using their record editors. Asset tags are unique and service dependencies cannot form cycles.
- **People** supports creating, editing, and deleting people, with links to assets in their care. Agents appear in the header person menu and ticket assignment controls. Team chat remains a separate conversation workspace.

Dashboard, Tickets, and Board default to **Team · All**, which includes every agent and unassigned work. **My work** is the second tab and shows tickets assigned to the person selected in the header. This scope follows sidebar navigation and is stored in the URL. Reset restores all sample records while keeping the current workspace and scope.

The shared model is a person caring for an asset, an asset supporting a service, and a ticket referencing that asset or service. A service may depend on other services. Ticket validation rejects an asset that belongs to a different selected service. Dashboard values and relationship lists are derived rather than stored as duplicate state.

## Workspace URLs

| URL               | View                   |
| ----------------- | ---------------------- |
| `/dashboard`      | Operations dashboard   |
| `/tickets`        | Tickets                |
| `/board`          | Personal or team board |
| `/infrastructure` | Assets and services    |
| `/chat`           | Team chat              |
| `/people`         | Demo people            |

The root URL redirects to `/dashboard`. All, Open, Unassigned, and Resolved are quick filters on the shared ticket dataset. Scope, quick filter, search, status, priority, relationship filters, sort column and direction, pagination, and open ticket are encoded in query parameters. For example, `/board?scope=team` opens the team board, and `/tickets?scope=team&asset=ast-reporting` shows requests related to the reporting asset. `/infrastructure?inventory=services&record=svc-reporting` opens that service's relationships. Refresh and browser back/forward restore those views. A ticket link can only open a record present in that visitor's browser workspace.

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

IndexedDB holds people, assets, services, tickets, their activity histories, and team chat messages in the visitor's browser. Tabs on the same origin share the workspace. Independent browser profiles and devices have independent data. Revision checks reject stale ticket edits, and tabs announce changes through BroadcastChannel. Clearing browser data removes the workspace. If storage cannot be opened, the demo runs in memory and displays a session-only notice. Database version 2 added chat; version 3 connects existing sample tickets to the reference catalog without replacing user edits. Older custom tickets remain unlinked until edited. Version 4 adds an editable catalog without replacing existing ticket edits. Catalog changes use an optimistic revision check and update ticket references in the same transaction. Person renames update ownership and ticket references while leaving conversation authors as historical text. Asset deletion clears ticket asset links; service deletion clears service links after supporting assets and dependent services have been reassigned. People with active record references must also be reassigned before deletion.

There are no application API routes, real authentication, emails, or conversations shared between visitors. The persona switcher is a simulation. Use fictional information only. Browser storage is subject to eviction and is not a durable record system.

The alternatives considered were a shared SQLite service and isolated database containers. Both require a backend and server-side abuse controls. Browser storage allows visitors to exercise the full CRUD workflow without touching a shared database. A production multi-user edition would need authentication, authorization, server validation, and a separate persistence implementation.

## Static deployment

In an authorized build environment:

```sh
npm run generate
```

Publish **only `.output/public/`** to static hosting. The portfolio deployment uses `/Projects/relay/`; set that base URL while generating:

```sh
NUXT_APP_BASE_URL=/Projects/relay/ npm run generate
```

Serve `index.html` as the directory index. Static generation is configured to emit an HTML entry for each workspace URL so direct links and refresh work on static hosting. If a host uses a single SPA entry instead, configure it to serve that entry for workspace routes. The old `/Projects/crud/` and `/Projects/crud/login.php` entry points redirect to `/Projects/relay/`, preserving existing portfolio links. Do not upload this repository or the `legacy/` directory as a public website.

Relay is served as static files through Synology Web Station. The published artifact was generated with Node 24 in a Debian Bookworm environment. It has no PHP runtime or MariaDB dependency. Direct workspace URLs, such as `/Projects/relay/tickets`, load the generated route entries.

The separate [Projects entry page](https://www.jaimegonzalezjr.com/Projects/) is a refreshed Hydra sign-in mockup with a link to Relay. It does not authenticate, submit credentials, or store them. The form disables autocomplete and uses `new-password` for the password field to discourage saved-password autofill. An index page suppresses a directory listing at that URL; it does not restrict access to individual project paths.

`deployment/projects/index.html` and `deployment/projects/hydra.svg` contain that entry page. The Hydra favicon is explicitly linked only by the entry page. Relay links its own `public/relay.svg` using its configured base URL, so the nested app does not reuse Hydra's icon. No domain-root or portfolio favicon is changed.

`deployment/projects/relay-redirects.nginx.conf` contains the two legacy-path redirects for the Web Station frontend. Install it as a server-context include, validate the Nginx configuration, then apply a graceful reload. The retired `crud` directory and the original Projects index are archived outside the public web root. Publish only the entry page and its SVG to `/Projects/`; do not put the Nginx configuration or backups in the public directory.

## Source map

- `app/domain/tickets.ts`: authoritative schemas, ticket creation, revisions, and filtering.
- `app/domain/chat.ts`: team message schema and creation.
- `app/domain/catalog.ts`: person, asset, service, and catalog schemas with dependency validation.
- `app/domain/catalogChanges.ts`: catalog changes and consistent ticket relationship updates.
- `app/domain/operations.ts`: relationship queries, dashboard aggregates, and service impact rules.
- `app/data/seed.ts`: fictional people, tickets, and conversation histories.
- `app/data/store.ts`: IndexedDB transactions, initialization, persistence, and conflict checks.
- `app/composables/useDesk.ts`: workspace lifecycle, tab synchronization, and session fallback.
- `app/components/TicketEditor.vue`: ticket fields, conversations, and delete confirmation.
- `app/components/TeamChat.vue`: seeded team chat with a fixed composer and scrollable history.
- `app/components/TicketBoard.vue`: board dragging and keyboard moves.
- `app/components/TicketTable.vue`: sortable ticket headers, row opening, and action menus.
- `app/components/RecordEditor.vue`: person, asset, and service CRUD forms.
- `app/components/OperationsDashboard.vue`: charts and live operational widgets.
- `app/components/InfrastructureWorkspace.vue`: editable inventory and relationship exploration.
- `app/app.vue`: shared Nuxt UI root and routed page rendering.
- `app/pages/index.vue`: workspace shell, queue, overview, people, persona selection, and reset.
- `app/router.options.ts`: distinct workspace routes sharing the persistent workspace component.
- `app/domain/navigation.ts`: route definitions and query parameter validation.

## Original PHP project

`legacy/` preserves the original PHP, jQuery, styles, and images. It is historical source and is excluded from Nuxt's public assets. The rewrite does not load it or connect to its database.

On December 3, 2026, the old login returned HTTP 500. Server logs identified an undefined `mysqli_connect()` function in the active PHP 8.2 profile. The database schema and row counts were inspected read-only. No existing records or credentials were copied into the new app.

Dependency overrides select patched `minimatch` and `tar` versions for Nuxt's transitive tooling dependencies. Remove them when upstream dependency ranges include the fixes.

## Cover artwork

[Project cover artwork and provenance](docs/cover-art/README.md). Gameplay and application screenshots remain separate from the illustrated cover.
