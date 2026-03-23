import { NextResponse } from 'next/server';
import { simpleGit } from 'simple-git';
import fs from 'fs';
import { getRepoPath } from '@/lib/gitUtils';

// POST /api/github/pull — Pull latest changes
export async function POST(request) {
  try {
    const { repo } = await request.json();
    const { repoPath, error: pathError } = getRepoPath(repo);
    if (pathError) {
      return NextResponse.json({ error: pathError }, { status: 400 });
    }

    if (!fs.existsSync(`${repoPath}/.git`)) {
      return NextResponse.json({ error: 'リポジトリが見つかりません。先にクローンしてください。' }, { status: 404 });
    }

    const git = simpleGit(repoPath);
    const result = await git.pull();

    return NextResponse.json({
      data: {
        message: result.summary.changes > 0
          ? `${result.summary.changes} ファイル更新、${result.summary.insertions} 追加、${result.summary.deletions} 削除`
          : '最新の状態です',
        changes: result.summary.changes || 0,
      },
    });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
