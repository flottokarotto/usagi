import assert from 'node:assert'
import { describe, it } from 'node:test'
import { IssuesStore } from '../../src/lib/stores/issues-store'
import { Account } from '../../src/models/account'
import { GitHubRepository } from '../../src/models/github-repository'
import { Owner } from '../../src/models/owner'
import { TestIssuesDatabase } from '../helpers/databases/test-issues-database'

describe('IssuesStore (GitLab)', () => {
  it('fetches opened issues and applies delta updates for GitLab repositories', async t => {
    const db = new TestIssuesDatabase()
    await db.reset()
    t.after(async () => {
      await db.delete()
    })

    const store = new IssuesStore(db)
    const endpoint = 'https://git.example.org/api/v4'
    const account = new Account(
      'alice',
      endpoint,
      'glpat-secret',
      [],
      '',
      1,
      'Alice'
    )
    const repository = new GitHubRepository(
      'my-project',
      new Owner('acme/platform', endpoint, 42),
      42,
      false,
      'https://git.example.org/acme/platform/my-project'
    )

    const requestedUrls: Array<string> = []
    let callCount = 0
    const originalFetch = globalThis.fetch
    t.after(() => {
      globalThis.fetch = originalFetch
    })

    globalThis.fetch = async (input: RequestInfo | URL) => {
      requestedUrls.push(input.toString())
      callCount++

      if (callCount === 1) {
        return {
          ok: true,
          status: 200,
          json: async () => [
            {
              id: 1001,
              iid: 12,
              title: 'Support self-hosted GitLab',
              state: 'opened',
              updated_at: '2026-12-01T10:00:00.000Z',
            },
            {
              id: 1002,
              iid: 15,
              title: 'Fix clone dialog pagination',
              state: 'opened',
              updated_at: '2026-12-02T12:00:00.000Z',
            },
          ],
        } as unknown as Response
      }

      return {
        ok: true,
        status: 200,
        json: async () => [
          {
            id: 1001,
            iid: 12,
            title: 'Support self-hosted GitLab',
            state: 'closed',
            updated_at: '2026-12-03T08:00:00.000Z',
          },
          {
            id: 1003,
            iid: 18,
            title: 'Add GitLab issue autocomplete',
            state: 'opened',
            updated_at: '2026-12-03T09:00:00.000Z',
          },
        ],
      } as unknown as Response
    }

    await store.refreshIssues(repository, account)
    const initialHits = await store.getIssuesMatching(repository, '')
    assert.deepStrictEqual(
      initialHits.map(h => h.number),
      [15, 12]
    )
    assert.ok(requestedUrls[0].includes('state=opened'))

    await store.refreshIssues(repository, account)
    const updatedHits = await store.getIssuesMatching(
      repository,
      'autocomplete'
    )
    assert.strictEqual(updatedHits.length, 1)
    assert.strictEqual(updatedHits[0].number, 18)

    const allRemaining = await store.getIssuesMatching(repository, '')
    assert.deepStrictEqual(
      allRemaining.map(h => h.number),
      [18, 15]
    )
    assert.ok(requestedUrls[1].includes('state=all'))
    assert.ok(requestedUrls[1].includes('updated_after='))
  })
})
