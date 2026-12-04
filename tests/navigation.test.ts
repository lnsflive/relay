import { test } from 'node:test'
import assert from 'node:assert/strict'
import { viewPath, workspaceQuerySchema } from '../app/domain/navigation.ts'

test('URL query validation restores supported filters and rejects malformed values', () => {
  assert.deepEqual(
    workspaceQuerySchema.parse({
      q: 'printer',
      status: 'Pending',
      priority: 'Low',
      sort: 'priority',
      page: '2',
    }),
    {
      scope: 'team',
      direction: 'desc',
      inventory: 'assets',
      asset: '',
      service: '',
      view: 'all',
      q: 'printer',
      status: 'Pending',
      priority: 'Low',
      sort: 'priority',
      page: 2,
    },
  )
  assert.deepEqual(
    workspaceQuerySchema.parse({
      q: ['multiple', 'values'],
      status: 'bogus',
      priority: 'bogus',
      page: '-3',
    }),
    {
      scope: 'team',
      direction: 'desc',
      inventory: 'assets',
      asset: '',
      service: '',
      view: 'all',
      q: '',
      status: '',
      priority: '',
      sort: 'updated',
      page: 1,
    },
  )
  assert.equal(viewPath('Team chat'), '/chat')
  assert.equal(viewPath('Tickets'), '/tickets')
})
