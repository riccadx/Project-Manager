import { NextResponse } from 'next/server';
import { simpleGit } from 'simple-git';
import fs from 'fs';
import { GITHUB_TOKEN, getRepoPath, getAuthUrl } from '@/lib/gitUtils';

// POST /api/github/push — Commit and push changes
export async function POST(request) {
  try {
    const { repo, message, author_name } = await request.json();
    const { repoPath, error: pathError } = getRepoPath(repo);
    if (pathError) {
      return NextResponse.json({ error: pathError }, { status: 400 });
    }

    if (!fs.existsSync(`${repoPath}/.git`)) {
      return NextResponse.json({ error: 'リポジトリが見つかりません。先にクローンしてください。' }, { status: 404 });
    }

    const git = simpleGit(repoPath);

    // Check if there are changes
    const status = await git.status();
    if (status.files.length === 0) {
      return NextResponse.json({
        data: { message: '変更がありません', filesChanged: 0 },
      });
    }

    // Stage all and commit
    const commitMsg = message || `DevSync: ${author_name || 'unknown'} による更新`;
    await git.add('.');
    await git.commit(commitMsg);

    // Push with explicit auth URL to ensure token is used
    await git.push(getAuthUrl(repo), status.current || 'main');

    return NextResponse.json({
      data: {
        message: `${status.files.length} ファイルをプッシュしました`,
        filesChanged: status.files.length,
        commitMessage: commitMsg,
      },
    });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
