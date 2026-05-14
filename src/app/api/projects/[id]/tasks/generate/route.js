import { turso } from '@/lib/turso';
import { NextResponse } from 'next/server';

export async function POST(request, { params }) {
  const { id } = await params;
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return NextResponse.json({ error: '環境変数 GEMINI_API_KEY が設定されていません。' }, { status: 500 });
  }

  try {
    // 1. プロジェクト情報を取得
    let project = null;
    if (turso) {
      const pRes = await turso.execute({ sql: 'SELECT name, description FROM projects WHERE id = ?', args: [id] });
      if (pRes.rows.length === 0) return NextResponse.json({ error: 'プロジェクトが見つかりません' }, { status: 404 });
      project = pRes.rows[0];
    } else {
      return NextResponse.json({ error: 'デモ環境ではAI自動生成は使用できません。' }, { status: 400 });
    }

    const { name, description } = project;

    // 2. Gemini API 呼び出し
    const prompt = `
以下のプロジェクトの概要から、必要となる具体的なタスク（TODO）を5〜10個ほど提案してください。
出力はJSONの一次元配列（各要素はタスク名を表す文字列）のみにしてください。余計なマークダウンや説明は一切不要です。

プロジェクト名: ${name}
プロジェクト概要: ${description || 'なし'}

例:
["要件定義をまとめる", "データベースの設計", "Next.jsプロジェクトの初期セットアップ"]
`.trim();

    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: "application/json",
        }
      }),
    });

    if (!response.ok) {
      const err = await response.text();
      console.error("Gemini API Error:", err);
      return NextResponse.json({ error: 'AIタスク生成に失敗しました。' }, { status: 500 });
    }

    const data = await response.json();
    const resultText = data.candidates?.[0]?.content?.parts?.[0]?.text;
    
    if (!resultText) {
      return NextResponse.json({ error: 'AIからの応答が空でした。' }, { status: 500 });
    }

    let tasks;
    try {
      tasks = JSON.parse(resultText);
      if (!Array.isArray(tasks)) throw new Error('Not an array');
    } catch(e) {
      console.error("JSON parse error:", resultText);
      return NextResponse.json({ error: 'AIの応答の解析に失敗しました。' }, { status: 500 });
    }

    // 3. データベースにタスクを登録
    const now = new Date().toISOString();
    const tRes = await turso.execute({ sql: 'SELECT MAX(sort_order) as max_order FROM tasks WHERE project_id = ?', args: [id] });
    let currentOrder = tRes.rows[0].max_order !== null ? Number(tRes.rows[0].max_order) + 1 : 0;

    for (const taskTitle of tasks) {
      const taskId = `task-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      await turso.execute({
        sql: `INSERT INTO tasks (id, project_id, title, status, priority, sort_order, created_at, updated_at)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [taskId, id, taskTitle, 'todo', 'medium', currentOrder, now, now],
      });
      currentOrder++;
    }

    return NextResponse.json({ data: tasks });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
