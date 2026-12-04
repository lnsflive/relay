import { ticketSchema, type Ticket } from '../domain/tickets.ts'
import { assets, services, catalogSchema, seedRelationships } from '../domain/catalog.ts'
import { chatMessageSchema, type ChatMessage } from '../domain/chat.ts'

export function seedChat(now = new Date()): ChatMessage[] {
  const conversation = [
    [
      'Alex Morgan',
      'Morning, team. Let’s use this channel for handoffs and quick questions. Ticket-specific updates can stay in each ticket’s conversation.',
    ],
    [
      'Sam Rivera',
      'I’m covering the hardware queue today. The printer request is waiting for an afternoon maintenance window.',
    ],
    [
      'Jordan Lee',
      'I have the reporting dashboard issue. I reproduced it with a sample account and am checking the endpoint configuration.',
    ],
    [
      'Alex Morgan',
      'Thanks, Jordan. Please keep SD-1045 updated so the next person can follow the investigation.',
    ],
    [
      'Sam Rivera',
      'The guest Wi-Fi request looks separate from the VPN issue. I’m checking the meeting room access point first.',
    ],
    ['Jordan Lee', 'Agreed. The internal network checks look normal in the demo environment.'],
    [
      'Alex Morgan',
      'There are two unassigned requests ready for triage. Anyone can pick one up from the queue.',
    ],
    ['Sam Rivera', 'I can take the monitor request once the delivery day is confirmed.'],
  ] as const
  return conversation.map(([author, text], index) =>
    chatMessageSchema.parse({
      id: crypto.randomUUID(),
      author,
      text,
      sentAt: new Date(now.getTime() - (conversation.length - index) * 300_000).toISOString(),
    }),
  )
}

export const demoAgents = [
  { name: 'Alex Morgan', role: 'Service desk lead', team: 'IT operations' },
  { name: 'Sam Rivera', role: 'Support specialist', team: 'IT operations' },
  { name: 'Jordan Lee', role: 'Systems engineer', team: 'Infrastructure' },
]
export const demoRequesters = [
  { name: 'Taylor Brooks', role: 'Designer', team: 'Product' },
  { name: 'Casey Chen', role: 'People partner', team: 'People' },
  { name: 'Robin Ellis', role: 'Office coordinator', team: 'Operations' },
  { name: 'Drew Patel', role: 'Data analyst', team: 'Analytics' },
  { name: 'Avery Quinn', role: 'Researcher', team: 'Product' },
  { name: 'Morgan West', role: 'Account manager', team: 'Sales' },
  { name: 'Jamie Park', role: 'Project manager', team: 'Operations' },
  { name: 'Riley Stone', role: 'Content designer', team: 'Product' },
]
const conversations = [
  [
    'It seems to happen only when I switch between my home network and the hotspot.',
    'Thanks, Taylor. I found a stale session policy. Testing an updated profile with you next.',
  ],
  [
    'The new starter joins the Product team on Monday. Standard workspace access should be enough.',
    'I have the onboarding checklist ready. We can provision the sample account once the team confirms the tools.',
  ],
  [
    'The display says ready, but the queue has not moved since this morning.',
    'A restart is scheduled after the afternoon meeting. I will check the queue afterward.',
  ],
  [
    'The dashboard was working before the last configuration update.',
    'I reproduced it with the sample account. The reporting service cannot resolve the new endpoint.',
  ],
  [
    'A 27-inch monitor would help with side-by-side document reviews.',
    'There is a spare in the demo inventory. Can you confirm the preferred delivery day?',
  ],
  [
    'The calendar is updating again on both devices.',
    'Confirmed. Closing this after a successful sync check.',
  ],
  [
    'The guest network appears in the list, but the connection times out.',
    'I am checking the access point configuration for that room.',
  ],
  [
    'The replacement keyboard works well. Thank you!',
    'Glad to hear it. Marking the request resolved.',
  ],
]

const examples = [
  [
    '1042',
    'VPN disconnects during remote sessions',
    'Network',
    'High',
    'In progress',
    'Alex Morgan',
    'Taylor Brooks',
    'Remote connections drop after about ten minutes. Check the gateway session timeout and test a fresh client profile.',
  ],
  [
    '1043',
    'New starter needs workspace access',
    'Access',
    'Medium',
    'New',
    'Unassigned',
    'Casey Chen',
    'Set up a fictional new starter with access to the shared workspace and the design tools before Monday.',
  ],
  [
    '1044',
    'Shared printer queue is stuck',
    'Hardware',
    'Low',
    'Pending',
    'Sam Rivera',
    'Robin Ellis',
    'The second-floor printer shows jobs as queued but nothing prints. Waiting for a maintenance window to restart the device.',
  ],
  [
    '1045',
    'Reporting dashboard fails to load',
    'Software',
    'Critical',
    'In progress',
    'Jordan Lee',
    'Drew Patel',
    'The demo reporting dashboard shows an error for all sample users. Investigate the latest configuration change.',
  ],
  [
    '1046',
    'Request a second monitor',
    'Service request',
    'Low',
    'New',
    'Unassigned',
    'Avery Quinn',
    'A sample workstation needs an additional monitor for reviewing documents. Confirm inventory and arrange delivery.',
  ],
  [
    '1047',
    'Calendar sync restored',
    'Software',
    'Medium',
    'Resolved',
    'Alex Morgan',
    'Morgan West',
    'Calendar events were delayed across sample devices. Reconnecting the account restored normal synchronization.',
  ],
  [
    '1048',
    'Guest Wi-Fi unavailable in meeting room',
    'Network',
    'High',
    'New',
    'Sam Rivera',
    'Jamie Park',
    'The guest network cannot be reached from the north meeting room. Internal connectivity appears normal.',
  ],
  [
    '1049',
    'Replace worn keyboard',
    'Hardware',
    'Low',
    'Resolved',
    'Jordan Lee',
    'Riley Stone',
    'Several keys on the sample workstation keyboard stopped responding. A replacement was delivered and tested.',
  ],
] as const

export function seedTickets(now = new Date()): Ticket[] {
  const generation = crypto.randomUUID()
  return examples.map(
    ([number, title, category, priority, status, assignee, requester, description], index) => {
      const createdAt = new Date(now.getTime() - (index + 2) * 3_600_000).toISOString()
      return ticketSchema.parse({
        id: `sample-${number}-${generation}`,
        number: `SD-${number}`,
        title,
        description,
        category,
        priority,
        status,
        assignee,
        requester,
        ...seedRelationships[`SD-${number}`],
        revision: 1,
        createdAt,
        updatedAt: new Date(Date.parse(createdAt) + 1_200_000).toISOString(),
        activity: [
          {
            id: `sample-event-${number}`,
            at: createdAt,
            kind: 'created',
            author: requester,
            text: 'Ticket created.',
          },
          {
            id: `sample-reply-${number}-1`,
            at: new Date(Date.parse(createdAt) + 600_000).toISOString(),
            kind: 'note',
            author: requester,
            text: conversations[index]?.[0] ?? 'Could you take a look at this request?',
          },
          {
            id: `sample-reply-${number}-2`,
            at: new Date(Date.parse(createdAt) + 1_200_000).toISOString(),
            kind: 'note',
            author: assignee === 'Unassigned' ? 'Alex Morgan' : assignee,
            text: conversations[index]?.[1] ?? 'We are looking into it.',
          },
        ],
      })
    },
  )
}

export function seedCatalog() {
  return catalogSchema.parse({
    revision: crypto.randomUUID(),
    assets,
    services,
    people: [
      ...demoAgents.map((person, index) => ({ ...person, id: `agent-${index}`, type: 'Agent' })),
      ...demoRequesters.map((person, index) => ({
        ...person,
        id: `requester-${index}`,
        type: 'Requester',
      })),
    ],
  })
}
