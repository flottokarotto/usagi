import assert from 'node:assert'
import * as crypto from 'crypto'
import { describe, it } from 'node:test'
import { createCommitURL } from '../../src/lib/commit-url'
import { GitHubRepository } from '../../src/models/github-repository'
import { Owner } from '../../src/models/owner'

describe('createCommitURL', () => {
  const sha = '0123456789abcdef0123456789abcdef01234567'
  const filePath = 'src/app.ts'

  it('creates GitHub commit and diff URLs', () => {
    const repo = new GitHubRepository(
      'desktop',
      new Owner('desktop', 'https://api.github.com', 1),
      1,
      false,
      'https://github.com/desktop/desktop'
    )

    assert.strictEqual(
      createCommitURL(repo, sha),
      `https://github.com/desktop/desktop/commit/${sha}`
    )

    const expectedSha256 = crypto
      .createHash('sha256')
      .update(filePath)
      .digest('hex')
    assert.strictEqual(
      createCommitURL(repo, sha, filePath),
      `https://github.com/desktop/desktop/commit/${sha}#diff-${expectedSha256}`
    )
  })

  it('creates GitLab.com commit and diff URLs', () => {
    const repo = new GitHubRepository(
      'project',
      new Owner('group/subgroup', 'https://gitlab.com/api/v4', 2),
      2,
      false,
      'https://gitlab.com/group/subgroup/project'
    )

    assert.strictEqual(
      createCommitURL(repo, sha),
      `https://gitlab.com/group/subgroup/project/-/commit/${sha}`
    )

    const expectedSha1 = crypto
      .createHash('sha1')
      .update(filePath)
      .digest('hex')
    assert.strictEqual(
      createCommitURL(repo, sha, filePath),
      `https://gitlab.com/group/subgroup/project/-/commit/${sha}#${expectedSha1}`
    )
  })

  it('creates self-hosted custom-domain GitLab commit URLs', () => {
    const repo = new GitHubRepository(
      'app',
      new Owner('team', 'https://git.example.org/api/v4', 3),
      3,
      false,
      'https://git.example.org/team/app'
    )

    assert.strictEqual(
      createCommitURL(repo, sha),
      `https://git.example.org/team/app/-/commit/${sha}`
    )
  })
})
