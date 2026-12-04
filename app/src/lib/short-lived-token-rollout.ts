import { isGHES } from './endpoint-capabilities'
import { enableShortLivedTokens } from './feature-flag'
import { isGitLabEndpoint } from './gitlab-api'

/**
 * Determine whether to request short-lived OAuth tokens for the given endpoint.
 * Returns false for GHES and GitLab instances, and otherwise uses local feature flags.
 */
export async function shouldRequestShortLivedTokens(
  endpoint: string
): Promise<boolean> {
  if (isGHES(endpoint) || isGitLabEndpoint(endpoint)) {
    return false
  }

  return enableShortLivedTokens()
}
