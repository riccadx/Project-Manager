import { NextResponse } from 'next/server';
import { simpleGit } from 'simple-git';
import fs from 'fs';
import { getRepoPath } from '@/lib/gitUtils';

// GET /api/github/status?repo=owner/name — Check local repo status
export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const repo = searchParams.get('repo');

  const { repoPath, error: pathError } = getRepoPath(repo);
  if (pathError) {
    return NextResponse.json({ error: pathError }, { status: 400 });
  }

  // Check if cloned
  if (!fs.existsSync(`${repoPath}/.git`)) {
    return NextResponse.json({
      data: {
        cloned: false,
        path: null,
        branch: null,
        modified: 0,
        added: 0,
        deleted: 0,
        files: [],
      },
    });
  }

  try {
    const git = simpleGit(repoPath);
    const status = await git.status();
    const log = await git.log({ maxCount: 1 });

    return NextResponse.json({
      data: {
        cloned: true,
        path: repoPath,
        branch: status.current,
        modified: status.modified.length,
        added: status.not_added.length + status.created.length,
        deleted: status.deleted.length,
        files: status.files.map(f => ({ path: f.path, status: f.working_dir })),
        lastCommit: log.latest ? {
          hash: log.latest.hash.slice(0, 7),
          message: log.latest.message,
          author: log.latest.author_name,
          date: log.latest.date,
        } : null,
      },
    });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
