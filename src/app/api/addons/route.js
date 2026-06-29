import { turso } from '@/lib/turso';
import { DEMO_ADDONS } from '@/lib/constants';
import { NextResponse } from 'next/server';

function newAddonId() {
  return `addon-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

// GET /api/addons
export async function GET() {
  if (!turso) {
    return NextResponse.json({ data: DEMO_ADDONS, isDemo: true });
  }

  try {
    const result = await turso.execute({
      sql: 'SELECT * FROM system_addons ORDER BY created_at ASC',
      args: [],
    });
    return NextResponse.json({ data: result.rows, isDemo: false });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// POST /api/addons
export async function POST(request) {
  try {
    const body = await request.json();
    const { name, url, icon } = body;

    if (!name?.trim() || !url?.trim()) {
      return NextResponse.json(
        { error: 'name and url are required' },
        { status: 400 }
      );
    }

    const id = newAddonId();
    const addonIcon = (icon || '🔗').trim();
    const addonName = name.trim();
    const addonUrl = url.trim();

    if (!turso) {
      const addon = {
        id,
        name: addonName,
        url: addonUrl,
        icon: addonIcon,
      };
      DEMO_ADDONS.push(addon);
      return NextResponse.json({ data: addon, isDemo: true }, { status: 201 });
    }

    await turso.execute({
      sql: 'INSERT INTO system_addons (id, name, url, icon) VALUES (?, ?, ?, ?)',
      args: [id, addonName, addonUrl, addonIcon],
    });

    const result = await turso.execute({
      sql: 'SELECT * FROM system_addons WHERE id = ?',
      args: [id],
    });
    return NextResponse.json({ data: result.rows[0], isDemo: false }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// DELETE /api/addons?id=xxx
export async function DELETE(request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');

  if (!id) {
    return NextResponse.json({ error: 'id is required' }, { status: 400 });
  }

  if (!turso) {
    const index = DEMO_ADDONS.findIndex(a => a.id === id);
    if (index !== -1) {
      DEMO_ADDONS.splice(index, 1);
    }
    return NextResponse.json({ success: true, isDemo: true });
  }

  try {
    await turso.execute({
      sql: 'DELETE FROM system_addons WHERE id = ?',
      args: [id],
    });
    return NextResponse.json({ success: true, isDemo: false });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
