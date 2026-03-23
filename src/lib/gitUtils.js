// Git/GitHub shared utilities for API routes (server-side only)
import path from 'path';

export const CLONE_BASE_DIR = process.env.DEVSYNC_CLONE_DIR || path.join(process.env.HOME || '/tmp', 'Desktop');
export const GITHUB_TOKEN = process.env.GITHUB_TOKEN;

/**
 * Get the local path for a repository, with path traversal protection.
 * @param {string} repo - Repository in "owner/name" format
 * @returns {{ repoPath: string, error: string|null }}
 */
export function getRepoPath(repo) {
  if (!repo || typeof repo !== 'string') {
    return { repoPath: null, error: 'repo は必須です' };
  }

  // Validate repo format: must be "owner/name" with no path traversal
  const parts = repo.split('/');
  if (parts.length !== 2 || parts.some(p => !p || p === '.' || p === '..' || p.includes('\\'))) {
    return { repoPath: null, error: 'repo の形式が不正です（owner/name 形式で指定してください）' };
  }

  const repoName = parts[1];
  const repoPath = path.join(CLONE_BASE_DIR, repoName);

  // Final check: resolved path must be within CLONE_BASE_DIR
  const resolved = path.resolve(repoPath);
  const baseResolved = path.resolve(CLONE_BASE_DIR);
  if (!resolved.startsWith(baseResolved + path.sep) && resolved !== baseResolved) {
    return { repoPath: null, error: 'パスが不正です' };
  }

  return { repoPath, error: null };
}

/**
 * Get the authenticated GitHub URL for a repository.
 * @param {string} repo - Repository in "owner/name" format
 * @returns {string}
 */
export function getAuthUrl(repo) {
  return `https://${GITHUB_TOKEN}@github.com/${repo}.git`;
}
