import { NextResponse } from 'next/server';

const GITHUB_TOKEN = process.env.GITHUB_TOKEN;

// GET /api/github/repos — List user's repositories
export async function GET() {
  if (!GITHUB_TOKEN) {
    return NextResponse.json({ error: 'GITHUB_TOKEN が設定されていません', data: [] }, { status: 400 });
  }

  try {
    const res = await fetch('https://api.github.com/user/repos?sort=updated&per_page=50', {
      headers: {
        Authorization: `Bearer ${GITHUB_TOKEN}`,
        Accept: 'application/vnd.github.v3+json',
      },
    });

    if (!res.ok) {
      const error = await res.json();
      return NextResponse.json({ error: error.message || 'GitHub API エラー', data: [] }, { status: res.status });
    }

    const repos = await res.json();
    const data = repos.map(r => ({
      full_name: r.full_name,
      name: r.name,
      description: r.description,
      html_url: r.html_url,
      clone_url: r.clone_url,
      private: r.private,
      updated_at: r.updated_at,
      language: r.language,
    }));

    return NextResponse.json({ data });
  } catch (error) {
    return NextResponse.json({ error: error.message, data: [] }, { status: 500 });
  }
}
