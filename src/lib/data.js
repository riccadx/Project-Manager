// Data layer — uses API routes for server-side Turso access

// ── Projects ──

export async function getProjects() {
  try {
    const res = await fetch('/api/projects');
    const json = await res.json();
    return { data: json.data || [], error: json.error || null, isDemo: json.isDemo || false };
  } catch (error) {
    return { data: [], error: error.message, isDemo: false };
  }
}

export async function getProject(id) {
  try {
    const res = await fetch(`/api/projects/${id}`);
    const json = await res.json();
    if (!res.ok) return { data: null, error: json.error, isDemo: json.isDemo || false };
    return { data: json.data, error: null, isDemo: json.isDemo || false };
  } catch (error) {
    return { data: null, error: error.message, isDemo: false };
  }
}

export async function createProject(project) {
  try {
    const res = await fetch('/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(project),
    });
    const json = await res.json();
    if (!res.ok) return { data: null, error: json.error || 'プロジェクトの作成に失敗しました' };
    return { data: json.data || null, error: json.error || null };
  } catch (error) {
    return { data: null, error: error.message };
  }
}

export async function updateProject(id, updates) {
  try {
    const res = await fetch(`/api/projects/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    });
    const json = await res.json();
    return { data: json.data || null, error: json.error || null };
  } catch (error) {
    return { data: null, error: error.message };
  }
}

export async function deleteProject(id) {
  try {
    const res = await fetch(`/api/projects/${id}`, { method: 'DELETE' });
    const json = await res.json();
    return { error: json.error || null };
  } catch (error) {
    return { error: error.message };
  }
}

// ── Members ──

export async function getMembers() {
  try {
    const res = await fetch('/api/members');
    const json = await res.json();
    return { data: json.data || [], error: json.error || null, isDemo: json.isDemo || false };
  } catch (error) {
    return { data: [], error: error.message, isDemo: false };
  }
}

export async function addMemberAPI(name, avatar, role) {
  try {
    const res = await fetch('/api/members', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, avatar, role }),
    });
    const json = await res.json();
    if (!res.ok) return { data: null, error: json.error };
    return { data: json.data, error: null };
  } catch (error) {
    return { data: null, error: error.message };
  }
}

export async function removeMemberAPI(id) {
  try {
    const res = await fetch(`/api/members?id=${id}`, { method: 'DELETE' });
    const json = await res.json();
    return { error: json.error || null };
  } catch (error) {
    return { error: error.message };
  }
}

export async function updateMemberAPI(id, { avatar }) {
  try {
    const res = await fetch('/api/members', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, avatar }),
      cache: 'no-store',
    });
    const json = await res.json();
    if (!res.ok) {
      return { data: null, error: json.error || `更新に失敗しました (${res.status})` };
    }
    return { data: json.data || null, error: null };
  } catch (error) {
    return { data: null, error: error.message };
  }
}

// ── Project storage (general projects) ──

async function parseStorageResponse(res) {
  let json = {};
  try {
    json = await res.json();
  } catch {
    json = { error: 'サーバーからの応答を読み取れませんでした' };
  }
  if (!res.ok) {
    return {
      data: null,
      error: json.error || `リクエストに失敗しました (${res.status})`,
      isDemo: json.isDemo || false,
    };
  }
  return { data: json.data ?? null, error: null, isDemo: json.isDemo || false };
}

export async function getProjectStorage(projectId) {
  try {
    const res = await fetch(`/api/projects/${projectId}/storage`, { cache: 'no-store' });
    const parsed = await parseStorageResponse(res);
    if (parsed.error) {
      return { data: { folders: [], items: [], project_id: projectId }, ...parsed };
    }
    return {
      data: parsed.data || { folders: [], items: [], project_id: projectId },
      error: null,
      isDemo: parsed.isDemo,
    };
  } catch (error) {
    return { data: { folders: [], items: [], project_id: projectId }, error: error.message, isDemo: false };
  }
}

export async function createProjectFolder(projectId, { name, parent_id = '' }) {
  try {
    const res = await fetch(`/api/projects/${projectId}/storage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kind: 'folder', name, parent_id }),
      cache: 'no-store',
    });
    return parseStorageResponse(res);
  } catch (error) {
    return { data: null, error: error.message, isDemo: false };
  }
}

export async function createProjectItem(projectId, item) {
  try {
    const res = await fetch(`/api/projects/${projectId}/storage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kind: 'item', ...item }),
      cache: 'no-store',
    });
    return parseStorageResponse(res);
  } catch (error) {
    return { data: null, error: error.message, isDemo: false };
  }
}

export async function updateProjectStorage(projectId, payload) {
  try {
    const res = await fetch(`/api/projects/${projectId}/storage`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      cache: 'no-store',
    });
    return parseStorageResponse(res);
  } catch (error) {
    return { data: null, error: error.message, isDemo: false };
  }
}

export async function deleteProjectStorage(projectId, kind, id) {
  try {
    const res = await fetch(`/api/projects/${projectId}/storage?kind=${kind}&id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
      cache: 'no-store',
    });
    const parsed = await parseStorageResponse(res);
    return { error: parsed.error };
  } catch (error) {
    return { error: error.message };
  }
}

// ── Handoff Notes ──

export async function getHandoffNotes(projectId) {
  try {
    const res = await fetch(`/api/handoff-notes?project_id=${projectId}`);
    const json = await res.json();
    return { data: json.data || [], error: json.error || null };
  } catch (error) {
    return { data: [], error: error.message };
  }
}

export async function createHandoffNote(note) {
  try {
    const res = await fetch('/api/handoff-notes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(note),
    });
    const json = await res.json();
    if (!res.ok) return { data: null, error: json.error };
    return { data: json.data, error: null };
  } catch (error) {
    return { data: null, error: error.message };
  }
}

// ── Memos ──

export async function getMemos(projectId) {
  try {
    const res = await fetch(`/api/memos?project_id=${encodeURIComponent(projectId)}`);
    const json = await res.json();
    return { data: json.data || [], error: json.error || null, isDemo: json.isDemo || false };
  } catch (error) {
    return { data: [], error: error.message, isDemo: false };
  }
}

export async function createMemo(memo) {
  try {
    const res = await fetch('/api/memos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(memo),
    });
    const json = await res.json();
    if (!res.ok) return { data: null, error: json.error || 'メモの保存に失敗しました' };
    return { data: json.data || null, error: null, isDemo: json.isDemo || false };
  } catch (error) {
    return { data: null, error: error.message };
  }
}

// ── Activity Logs ──

export async function getActivityLogs(projectId) {
  try {
    const res = await fetch(`/api/activity-logs?project_id=${projectId}`);
    const json = await res.json();
    return { data: json.data || [], error: json.error || null };
  } catch (error) {
    return { data: [], error: error.message };
  }
}

export async function createActivityLog(log) {
  try {
    await fetch('/api/activity-logs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(log),
    });
  } catch {
    // Best effort — don't fail on log errors
  }
}

// ── GitHub ──

export async function getGitHubRepos() {
  try {
    const res = await fetch('/api/github/repos');
    const json = await res.json();
    return { data: json.data || [], error: json.error || null };
  } catch (error) {
    return { data: [], error: error.message };
  }
}

export async function cloneRepo(repo, projectId) {
  try {
    const res = await fetch('/api/github/clone', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ repo, project_id: projectId }),
    });
    const json = await res.json();
    if (!res.ok) return { data: null, error: json.error };
    return { data: json.data, error: null, alreadyCloned: json.alreadyCloned };
  } catch (error) {
    return { data: null, error: error.message };
  }
}

export async function pullRepo(repo) {
  try {
    const res = await fetch('/api/github/pull', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ repo }),
    });
    const json = await res.json();
    if (!res.ok) return { data: null, error: json.error };
    return { data: json.data, error: null };
  } catch (error) {
    return { data: null, error: error.message };
  }
}

export async function pushRepo(repo, message, authorName) {
  try {
    const res = await fetch('/api/github/push', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ repo, message, author_name: authorName }),
    });
    const json = await res.json();
    if (!res.ok) return { data: null, error: json.error };
    return { data: json.data, error: null };
  } catch (error) {
    return { data: null, error: error.message };
  }
}

export async function getRepoStatus(repo) {
  try {
    const res = await fetch(`/api/github/status?repo=${encodeURIComponent(repo)}`);
    const json = await res.json();
    if (!res.ok) return { data: null, error: json.error };
    return { data: json.data, error: null };
  } catch (error) {
    return { data: null, error: error.message };
  }
}

// ── Tasks ──

export async function getTasks(filters = {}) {
  try {
    const params = new URLSearchParams();
    if (filters.status) params.set('status', filters.status);
    if (filters.category) params.set('category', filters.category);
    if (filters.project_id) params.set('project_id', filters.project_id);
    const qs = params.toString();
    const res = await fetch(`/api/tasks${qs ? `?${qs}` : ''}`);
    const json = await res.json();
    return { data: json.data || [], error: json.error || null, isDemo: json.isDemo || false };
  } catch (error) {
    return { data: [], error: error.message, isDemo: false };
  }
}

export async function getTask(id) {
  try {
    const res = await fetch(`/api/tasks/${id}`);
    const json = await res.json();
    if (!res.ok) return { data: null, error: json.error };
    return { data: json.data, error: null };
  } catch (error) {
    return { data: null, error: error.message };
  }
}

export async function createTask(task) {
  try {
    const res = await fetch('/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(task),
    });
    const json = await res.json();
    return { data: json.data || null, error: json.error || null };
  } catch (error) {
    return { data: null, error: error.message };
  }
}

function withActor(body, actor, options = {}) {
  let payload = actor?.name
    ? { ...body, actor_name: actor.name, actor_avatar: actor.avatar || '👨‍💻' }
    : body;
  if (options.projectId) {
    payload = { ...payload, log_project_id: options.projectId };
  }
  return payload;
}

export async function updateTask(id, updates, actor, options) {
  try {
    const res = await fetch(`/api/tasks/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(withActor(updates, actor, options)),
    });
    const json = await res.json();
    return { data: json.data || null, error: json.error || null };
  } catch (error) {
    return { data: null, error: error.message };
  }
}

export async function deleteTask(id) {
  try {
    const res = await fetch(`/api/tasks/${id}`, { method: 'DELETE' });
    const json = await res.json();
    return { error: json.error || null };
  } catch (error) {
    return { error: error.message };
  }
}

export async function reorderTask(taskId, newStatus, newSortOrder, actor, options) {
  try {
    const res = await fetch('/api/tasks/reorder', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(withActor({ taskId, newStatus, newSortOrder }, actor, options)),
    });
    const json = await res.json();
    return { error: json.error || null };
  } catch (error) {
    return { error: error.message };
  }
}

// ── DB Admin ──

export async function getDbTables() {
  try {
    const res = await fetch('/api/db/tables');
    const json = await res.json();
    return { data: json.data || [], error: json.error || null };
  } catch (error) {
    return { data: [], error: error.message };
  }
}

export async function executeDbQuery(sql, args = []) {
  try {
    const res = await fetch('/api/db/query', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sql, args }),
    });
    const json = await res.json();
    if (!res.ok) return { data: null, error: json.error };
    return { data: json.data, error: null };
  } catch (error) {
    return { data: null, error: error.message };
  }
}

// ── Comments (Project Chat) ──

export async function getComments(projectId) {
  try {
    const res = await fetch(`/api/comments?project_id=${encodeURIComponent(projectId)}`);
    const json = await res.json();
    if (!res.ok) return { data: [], error: json.error };
    return { data: json.data || [], error: null };
  } catch (error) {
    return { data: [], error: error.message };
  }
}

export async function createComment(data) {
  try {
    const res = await fetch('/api/comments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const json = await res.json();
    if (!res.ok) return { data: null, error: json.error };
    return { data: json.data, error: null };
  } catch (error) {
    return { data: null, error: error.message };
  }
}

export async function markCommentsAsRead(projectId, readerName) {
  try {
    const res = await fetch('/api/comments', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ project_id: projectId, reader_name: readerName }),
    });
    const json = await res.json();
    if (!res.ok) return { error: json.error };
    return { error: null, updatedCount: json.updatedCount };
  } catch (error) {
    return { error: error.message };
  }
}

export async function deleteComment(id, authorName, isAdmin = false) {
  try {
    const res = await fetch(`/api/comments/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ author_name: authorName, is_admin: isAdmin }),
    });
    const json = await res.json();
    if (!res.ok) return { success: false, error: json.error };
    return { success: true, error: null };
  } catch (error) {
    return { success: false, error: error.message };
  }
}
