import assert from 'node:assert'
import { describe, it } from 'node:test'
import { Account } from '../../src/models/account'
import { APICheckConclusion, APICheckStatus } from '../../src/lib/api'
import { gitLabCommitStatusToRefCheck } from '../../src/lib/ci-checks/ci-checks'
import {
  getGitLabAPIEndpoint,
  getGitLabCreateMergeRequestURL,
  getGitLabWebURLFromRemoteURL,
  IGitLabCommitStatus,
  isGitLabEndpoint,
  isGitLabRemoteURL,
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
})
