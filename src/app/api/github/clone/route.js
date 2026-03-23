import { NextResponse } from 'next/server';
import { simpleGit } from 'simple-git';
import fs from 'fs';
import { CLONE_BASE_DIR, GITHUB_TOKEN, getRepoPath, getAuthUrl } from '@/lib/gitUtils';

// POST /api/github/clone — Clone a repository
export async function POST(request) {
  if (!GITHUB_TOKEN) {
    return NextResponse.json({ error: 'GITHUB_TOKEN が設定されていません' }, { status: 400 });
  }

  try {
    const { repo } = await request.json();
    const { repoPath: clonePath, error: pathError } = getRepoPath(repo);
    if (pathError) {
      return NextResponse.json({ error: pathError }, { status: 400 });
    }

    // If already cloned, return existing path
    if (fs.existsSync(`${clonePath}/.git`)) {
      return NextResponse.json({
        data: { path: clonePath, message: '既にクローン済みです' },
        alreadyCloned: true,
      });
    }

    // Ensure parent directory exists
    fs.mkdirSync(CLONE_BASE_DIR, { recursive: true });

    // Clone with token auth
    const git = simpleGit();
    await git.clone(getAuthUrl(repo), clonePath);

    return NextResponse.json({
      data: { path: clonePath, message: `${repo} をクローンしました` },
      alreadyCloned: false,
    });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
