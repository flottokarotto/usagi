import * as crypto from 'crypto'
import { GitHubRepository } from '../models/github-repository'
import { isGitLabRepository } from './gitlab-api'

/** Method to create the url for viewing a commit on GitHub or GitLab */
export function createCommitURL(
  gitHubRepository: GitHubRepository,
  SHA: string,
  filePath?: string
): string | null {
  const baseURL = gitHubRepository.htmlURL

  if (baseURL === null) {
    return null
  }

  const isGitLab = isGitLabRepository(gitHubRepository)
  const commitBase = isGitLab
    ? `${baseURL}/-/commit/${SHA}`
    : `${baseURL}/commit/${SHA}`

  if (filePath === undefined) {
    return commitBase
  }

  if (isGitLab) {
    const fileHash = crypto.createHash('sha1').update(filePath).digest('hex')
    return `${commitBase}#${fileHash}`
  }

  const fileHash = crypto.createHash('sha256').update(filePath).digest('hex')
  const fileSuffix = '#diff-' + fileHash

  return `${commitBase}${fileSuffix}`
}
