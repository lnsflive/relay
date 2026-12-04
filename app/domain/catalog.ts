import { z } from 'zod'

const name = z.string().trim().min(2).max(80)
const id = z.string().min(1).max(100)
export const personSchema = z.object({
  id,
  name: name.refine((value) => value !== 'Unassigned', 'Choose a name other than Unassigned.'),
  role: name,
  team: name,
  type: z.enum(['Agent', 'Requester']),
})
export const assetSchema = z.object({
  id,
  tag: name,
  name,
  type: name,
  owner: name,
  location: name,
  serviceId: id,
  lifecycle: z.enum(['In service', 'Available', 'Retired']),
})
export const serviceSchema = z.object({
  id,
  name,
  description: z.string().trim().min(10).max(2000),
  owner: name,
  team: name,
  dependsOn: z.array(id),
})
export type Person = z.infer<typeof personSchema>
export type Asset = z.infer<typeof assetSchema>
export type Service = z.infer<typeof serviceSchema>
export const catalogSchema = z
  .object({
    revision: id,
    people: z.array(personSchema),
    assets: z.array(assetSchema),
    services: z.array(serviceSchema),
  })
  .superRefine((catalog, context) => {
    function issue(message: string) {
      context.addIssue({ code: 'custom', message })
    }
    for (const [label, records] of [
      ['people', catalog.people],
      ['assets', catalog.assets],
      ['services', catalog.services],
    ] as const) {
      if (new Set(records.map((record) => record.id)).size !== records.length)
        issue(`Duplicate IDs in ${label}.`)
      if (new Set(records.map((record) => record.name.toLowerCase())).size !== records.length)
        issue(`Use a unique name in ${label}.`)
    }
    if (!catalog.people.some((person) => person.type === 'Agent'))
      issue('Keep at least one agent in the workspace.')
    if (
      new Set(catalog.assets.map((asset) => asset.tag.toLowerCase())).size !== catalog.assets.length
    )
      issue('Asset tags must be unique.')
    const people = new Set(catalog.people.map((person) => person.name))
    for (const asset of catalog.assets) {
      if (!people.has(asset.owner)) issue(`Choose an existing custodian for ${asset.name}.`)
      if (!catalog.services.some((service) => service.id === asset.serviceId))
        issue(`Choose an existing service for ${asset.name}.`)
    }
    for (const service of catalog.services) {
      if (!people.has(service.owner)) issue(`Choose an existing owner for ${service.name}.`)
    }
    function visit(serviceId: string, path: Set<string>) {
      if (path.has(serviceId)) {
        issue('Service dependencies cannot form a cycle.')
        return
      }
      const service = catalog.services.find((item) => item.id === serviceId)
      if (!service) {
        issue('Choose an existing service dependency.')
        return
      }
      for (const dependency of service.dependsOn) visit(dependency, new Set([...path, serviceId]))
    }
    for (const service of catalog.services) visit(service.id, new Set())
  })
export type Catalog = z.infer<typeof catalogSchema>

export const services: Service[] = [
  {
    id: 'svc-connectivity',
    name: 'Connectivity',
    description: 'Office networking, guest Wi-Fi, and remote access.',
    owner: 'Sam Rivera',
    team: 'Infrastructure',
    dependsOn: [],
  },
  {
    id: 'svc-workspace',
    name: 'Digital workspace',
    description: 'Identity, collaboration, and employee onboarding.',
    owner: 'Alex Morgan',
    team: 'IT operations',
    dependsOn: ['svc-connectivity'],
  },
  {
    id: 'svc-reporting',
    name: 'Reporting platform',
    description: 'Shared dashboards and business reporting.',
    owner: 'Jordan Lee',
    team: 'Data services',
    dependsOn: ['svc-connectivity', 'svc-workspace'],
  },
  {
    id: 'svc-workplace',
    name: 'Workplace equipment',
    description: 'Workstations, peripherals, and shared office equipment.',
    owner: 'Sam Rivera',
    team: 'Workplace services',
    dependsOn: ['svc-connectivity'],
  },
]

export const assets: Asset[] = [
  {
    id: 'ast-vpn',
    tag: 'NET-101',
    name: 'Remote access gateway',
    type: 'Network',
    owner: 'Sam Rivera',
    location: 'Demo datacenter',
    serviceId: 'svc-connectivity',
    lifecycle: 'In service',
  },
  {
    id: 'ast-ap',
    tag: 'NET-102',
    name: 'North meeting room access point',
    type: 'Network',
    owner: 'Jamie Park',
    location: 'North meeting room',
    serviceId: 'svc-connectivity',
    lifecycle: 'In service',
  },
  {
    id: 'ast-identity',
    tag: 'APP-201',
    name: 'Workspace identity tenant',
    type: 'Application',
    owner: 'Alex Morgan',
    location: 'Demo cloud',
    serviceId: 'svc-workspace',
    lifecycle: 'In service',
  },
  {
    id: 'ast-reporting',
    tag: 'APP-202',
    name: 'Reporting application',
    type: 'Application',
    owner: 'Drew Patel',
    location: 'Demo cloud',
    serviceId: 'svc-reporting',
    lifecycle: 'In service',
  },
  {
    id: 'ast-printer',
    tag: 'HW-301',
    name: 'Second-floor shared printer',
    type: 'Printer',
    owner: 'Robin Ellis',
    location: 'Second floor',
    serviceId: 'svc-workplace',
    lifecycle: 'In service',
  },
  {
    id: 'ast-monitor',
    tag: 'HW-302',
    name: '27-inch monitor',
    type: 'Peripheral',
    owner: 'Avery Quinn',
    location: 'Equipment room',
    serviceId: 'svc-workplace',
    lifecycle: 'Available',
  },
  {
    id: 'ast-laptop',
    tag: 'HW-303',
    name: 'Design workstation',
    type: 'Workstation',
    owner: 'Taylor Brooks',
    location: 'Product studio',
    serviceId: 'svc-workplace',
    lifecycle: 'In service',
  },
  {
    id: 'ast-keyboard',
    tag: 'HW-304',
    name: 'Replacement keyboard',
    type: 'Peripheral',
    owner: 'Riley Stone',
    location: 'Product studio',
    serviceId: 'svc-workplace',
    lifecycle: 'In service',
  },
]

export const seedRelationships: Record<string, { assetId: Asset['id']; serviceId: Service['id'] }> =
  {
    'SD-1042': { assetId: 'ast-vpn', serviceId: 'svc-connectivity' },
    'SD-1043': { assetId: 'ast-identity', serviceId: 'svc-workspace' },
    'SD-1044': { assetId: 'ast-printer', serviceId: 'svc-workplace' },
    'SD-1045': { assetId: 'ast-reporting', serviceId: 'svc-reporting' },
    'SD-1046': { assetId: 'ast-monitor', serviceId: 'svc-workplace' },
    'SD-1047': { assetId: 'ast-identity', serviceId: 'svc-workspace' },
    'SD-1048': { assetId: 'ast-ap', serviceId: 'svc-connectivity' },
    'SD-1049': { assetId: 'ast-keyboard', serviceId: 'svc-workplace' },
  }
