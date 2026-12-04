import assert from 'node:assert'
import { afterEach, beforeEach, describe, it } from 'node:test'
import { enableShortLivedTokens } from '../../src/lib/feature-flag'
import { shouldRequestShortLivedTokens } from '../../src/lib/short-lived-token-rollout'

describe('short-lived token rollout', () => {
  const development = __DEV__
  const channel = __RELEASE_CHANNEL__
  const preview = process.env.GITHUB_DESKTOP_PREVIEW_FEATURES

  beforeEach(() => {
    Object.assign(globalThis, {
      __DEV__: false,
      __RELEASE_CHANNEL__: 'production',
    })
    delete process.env.GITHUB_DESKTOP_PREVIEW_FEATURES
  })

  afterEach(() => {
    Object.assign(globalThis, {
      __DEV__: development,
      __RELEASE_CHANNEL__: channel,
    })
    if (preview === undefined) {
      delete process.env.GITHUB_DESKTOP_PREVIEW_FEATURES
    } else {
      process.env.GITHUB_DESKTOP_PREVIEW_FEATURES = preview
    }
  })

  for (const build of ['production', 'beta', 'development', 'preview']) {
    it(`uses the ${build} build's local opt-in without calling Central, and skips GHES and GitLab`, async t => {
      Object.assign(globalThis, {
        __DEV__: build === 'development',
        __RELEASE_CHANNEL__: build === 'beta' ? 'beta' : 'production',
      })
      if (build === 'preview') {
        process.env.GITHUB_DESKTOP_PREVIEW_FEATURES = '1'
      }
      const optedIn = build !== 'production'
      assert.strictEqual(enableShortLivedTokens(), optedIn)

      const fetchMock = t.mock.method(globalThis, 'fetch', async () => {
        throw new Error('Unexpected network request to Central')
      })

      for (const endpoint of [
        'https://api.github.com',
        'https://api.customer.ghe.com',
      ]) {
        assert.strictEqual(
          await shouldRequestShortLivedTokens(endpoint),
          optedIn
        )
      }

      assert.strictEqual(
        await shouldRequestShortLivedTokens(
          'https://enterprise.example.com/api/v3'
        ),
        false
      )
      assert.strictEqual(
        await shouldRequestShortLivedTokens('https://gitlab.com/api/v4'),
        false
      )
      assert.strictEqual(
        await shouldRequestShortLivedTokens('https://git.example.org/api/v4'),
        false
      )
      assert.strictEqual(fetchMock.mock.callCount(), 0)
    })
  }
})
