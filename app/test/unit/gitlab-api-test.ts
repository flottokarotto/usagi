import assert from 'node:assert'
import { describe, it } from 'node:test'
import { Account } from '../../src/models/account'
import { APICheckConclusion, APICheckStatus } from '../../src/lib/api'
import { gitLabCommitStatusToRefCheck } from '../../src/lib/ci-checks/ci-checks'
import { GitHubRepository } from '../../src/models/github-repository'
import { Owner } from '../../src/models/owner'
import { getPullRequestCommitRef } from '../../src/models/pull-request'
import {
  getGitLabAPIEndpoint,
  getGitLabCreateMergeRequestURL,
  getGitLabWebURLFromRemoteURL,
  GitLabAPI,
  gitLabProjectToAPIFullRepository,
  IGitLabCommitStatus,
  isGitLabEndpoint,
  isGitLabRemoteURL,
  isGitLabRepository,
} from '../../src/lib/gitlab-api'

describe('gitlab-api', () => {
  describe('getGitLabAPIEndpoint', () => {
    it('normalizes host URLs and appends /api/v4', () => {
      assert.strictEqual(
        getGitLabAPIEndpoint('https://gitlab.com'),
        'https://gitlab.com/api/v4'
      )
      assert.strictEqual(
        getGitLabAPIEndpoint('https://git.example.org/'),
        'https://git.example.org/api/v4'
      )
      assert.strictEqual(
        getGitLabAPIEndpoint('git.example.org'),
        'https://git.example.org/api/v4'
      )
      assert.strictEqual(
        getGitLabAPIEndpoint('https://git.example.org/api/v4/'),
        'https://git.example.org/api/v4'
      )
    })
  })

  describe('isGitLabEndpoint', () => {
    it('detects gitlab.com, gitlab hostnames, and /api/v4 custom domains', () => {
      assert.strictEqual(isGitLabEndpoint('https://gitlab.com/api/v4'), true)
      assert.strictEqual(
        isGitLabEndpoint('https://GitLab.Company.internal'),
        true
      )
      assert.strictEqual(
        isGitLabEndpoint('https://git.example.org/api/v4'),
        true
      )
      assert.strictEqual(isGitLabEndpoint('https://api.github.com'), false)
      assert.strictEqual(
        isGitLabEndpoint('https://github.example.org/api/v3'),
        false
      )
      assert.strictEqual(isGitLabEndpoint('not-a-url'), false)
    })
  })

  describe('isGitLabRemoteURL', () => {
    it('detects gitlab.com and custom self-hosted domains via signed-in accounts', () => {
      const customAccount = new Account(
        'alice',
        'https://git.example.org/api/v4',
        'glpat-token',
        [],
        '',
        1,
        'Alice'
      )

      assert.strictEqual(
        isGitLabRemoteURL('https://gitlab.com/group/project.git'),
        true
      )
      assert.strictEqual(
        isGitLabRemoteURL('https://git.example.org/group/project.git'),
        false
      )
      assert.strictEqual(
        isGitLabRemoteURL('https://git.example.org/group/project.git', [
          customAccount,
        ]),
        true
      )
      assert.strictEqual(
        isGitLabRemoteURL('git@git.example.org:group/subgroup/project.git', [
          customAccount,
        ]),
        true
      )
    })
  })

  describe('getGitLabWebURLFromRemoteURL', () => {
    it('converts SSH and HTTPS remotes including subgroups', () => {
      assert.strictEqual(
        getGitLabWebURLFromRemoteURL(
          'git@gitlab.com:group/subgroup/project.git'
        ),
        'https://gitlab.com/group/subgroup/project'
      )
      assert.strictEqual(
        getGitLabWebURLFromRemoteURL(
          'ssh://git@git.example.org:2222/group/project.git'
        ),
        'https://git.example.org/group/project'
      )
      assert.strictEqual(
        getGitLabWebURLFromRemoteURL(
          'https://git.example.org/group/project.git'
        ),
        'https://git.example.org/group/project'
      )
    })
  })

  describe('getGitLabCreateMergeRequestURL', () => {
    it('builds the GitLab new merge request URL', () => {
      assert.strictEqual(
        getGitLabCreateMergeRequestURL(
          'https://git.example.org/group/project/',
          'feat/my-branch',
          'main'
        ),
        'https://git.example.org/group/project/-/merge_requests/new?merge_request%5Bsource_branch%5D=feat%2Fmy-branch&merge_request%5Btarget_branch%5D=main'
      )
    })
  })

  describe('gitLabCommitStatusToRefCheck', () => {
    it('maps all GitLab commit status values to IRefCheck', () => {
      const base: Omit<IGitLabCommitStatus, 'status'> = {
        id: 1,
        sha: 'abc123',
        name: 'test-job',
        description: null,
        target_url: 'https://git.example.org/group/project/-/jobs/1',
      }

      const cases: ReadonlyArray<{
        readonly input: IGitLabCommitStatus['status']
        readonly expectedStatus: APICheckStatus
        readonly expectedConclusion: APICheckConclusion | null
      }> = [
        {
          input: 'success',
          expectedStatus: APICheckStatus.Completed,
          expectedConclusion: APICheckConclusion.Success,
        },
        {
          input: 'failed',
          expectedStatus: APICheckStatus.Completed,
          expectedConclusion: APICheckConclusion.Failure,
        },
        {
          input: 'canceled',
          expectedStatus: APICheckStatus.Completed,
          expectedConclusion: APICheckConclusion.Canceled,
        },
        {
          input: 'skipped',
          expectedStatus: APICheckStatus.Completed,
          expectedConclusion: APICheckConclusion.Skipped,
        },
        {
          input: 'manual',
          expectedStatus: APICheckStatus.Completed,
          expectedConclusion: APICheckConclusion.ActionRequired,
        },
        {
          input: 'running',
          expectedStatus: APICheckStatus.InProgress,
          expectedConclusion: null,
        },
        {
          input: 'pending',
          expectedStatus: APICheckStatus.Queued,
          expectedConclusion: null,
        },
      ]

      for (const testCase of cases) {
        const result = gitLabCommitStatusToRefCheck({
          ...base,
          status: testCase.input,
        })
        assert.strictEqual(result.status, testCase.expectedStatus)
        assert.strictEqual(result.conclusion, testCase.expectedConclusion)
        assert.strictEqual(result.appName, 'GitLab CI')
        assert.strictEqual(result.htmlUrl, base.target_url)
      }
    })
  })

  describe('isGitLabRepository & getPullRequestCommitRef', () => {
    it('detects GitLab repositories and returns the right commit ref', () => {
      const gitLabRepo = new GitHubRepository(
        'project',
        new Owner('group', 'https://git.example.org/api/v4', 1),
        1,
        false,
        'https://git.example.org/group/project'
      )
      const gitHubRepo = new GitHubRepository(
        'desktop',
        new Owner('desktop', 'https://api.github.com', 2),
        2,
        false,
        'https://github.com/desktop/desktop'
      )

      assert.strictEqual(isGitLabRepository(gitLabRepo), true)
      assert.strictEqual(isGitLabRepository(gitHubRepo), false)
      assert.strictEqual(getPullRequestCommitRef(42), 'refs/pull/42/head')
      assert.strictEqual(
        getPullRequestCommitRef(42, true),
        'refs/merge-requests/42/head'
      )
    })
  })

  describe('GitLabAPI groups, project creation, and issues', () => {
    it('fetches groups, creates projects via POST, and fetches issues with updatedAfter', async t => {
      const requests: Array<{
        readonly url: string
        readonly method: string
        readonly headers: Record<string, string>
        readonly body?: string
      }> = []

      const originalFetch = globalThis.fetch
      t.after(() => {
        globalThis.fetch = originalFetch
      })

      globalThis.fetch = async (
        input: RequestInfo | URL,
        init?: RequestInit
      ) => {
        const url = input.toString()
        const headers = (init?.headers ?? {}) as Record<string, string>
        requests.push({
          url,
          method: init?.method ?? 'GET',
          headers,
          body: typeof init?.body === 'string' ? init.body : undefined,
        })

        if (url.includes('/groups')) {
          return {
            ok: true,
            status: 200,
            json: async () => [
              {
                id: 77,
                name: 'Platform',
                path: 'platform',
                full_path: 'acme/platform',
                full_name: 'Acme / Platform',
                web_url: 'https://git.example.org/groups/acme/platform',
                avatar_url: null,
              },
            ],
          } as unknown as Response
        }

        if (url.endsWith('/projects') && init?.method === 'POST') {
          return {
            ok: true,
            status: 201,
            json: async () => ({
              id: 501,
              name: 'my-repo',
              path: 'my-repo',
              name_with_namespace: 'Acme / Platform / my-repo',
              path_with_namespace: 'acme/platform/my-repo',
              description: 'Demo',
              default_branch: 'main',
              ssh_url_to_repo: 'git@git.example.org:acme/platform/my-repo.git',
              http_url_to_repo:
                'https://git.example.org/acme/platform/my-repo.git',
              web_url: 'https://git.example.org/acme/platform/my-repo',
              visibility: 'private',
              archived: false,
            }),
          } as unknown as Response
        }

        return {
          ok: true,
          status: 200,
          json: async () => [
            {
              id: 9001,
              iid: 14,
              title: 'Fix login',
              state: 'opened',
              updated_at: '2026-12-01T10:00:00Z',
            },
          ],
        } as unknown as Response
      }

      const api = new GitLabAPI('https://git.example.org', 'glpat-secret')

      const groups = await api.getGroups()
      assert.strictEqual(groups.length, 1)
      assert.strictEqual(groups[0].full_path, 'acme/platform')

      const project = await api.createProject({
        name: 'my-repo',
        description: 'Demo',
        visibility: 'private',
        namespace_id: 77,
      })
      const fullRepo = gitLabProjectToAPIFullRepository(
        project,
        'https://git.example.org/api/v4'
      )
      assert.strictEqual(fullRepo.owner.login, 'acme/platform')
      assert.strictEqual(fullRepo.permissions?.push, true)

      const updatedAfter = new Date('2026-12-01T00:00:00.000Z')
      const issues = await api.getIssues(
        'acme/platform/my-repo',
        'all',
        updatedAfter
      )
      assert.strictEqual(issues.length, 1)
      assert.strictEqual(issues[0].iid, 14)

      assert.strictEqual(requests[1].method, 'POST')
      assert.strictEqual(requests[1].headers['PRIVATE-TOKEN'], 'glpat-secret')
      assert.strictEqual(
        requests[1].headers['Content-Type'],
        'application/json'
      )
      assert.deepStrictEqual(JSON.parse(requests[1].body ?? '{}'), {
        name: 'my-repo',
        visibility: 'private',
        description: 'Demo',
        namespace_id: 77,
      })

      assert.ok(requests[2].url.includes('state=all'))
      assert.ok(
        requests[2].url.includes(
          `updated_after=${encodeURIComponent(updatedAfter.toISOString())}`
        )
      )
    })
  })
})
