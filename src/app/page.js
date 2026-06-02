'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import AppLayout from '@/components/AppLayout';
import { getProjects } from '@/lib/data';
import { getStatusInfo, formatDate, getProjectTypeInfo, isProjectAssignedTo } from '@/lib/constants';
import { useUser } from '@/lib/userContext';

const CHART_HEIGHT = 340;

const STATUS_COLOR = {
  planning: 'var(--st-planning)',
  development: 'var(--st-dev)',
  testing: 'var(--st-testing)',
  done: 'var(--st-done)',
  hold: 'var(--st-hold)',
};

function assigneeLabel(project) {
  if (project.assigned_to) {
    return project.assigned_to.includes(',')
      ? `👥 ${project.assigned_to}`
      : `👤 ${project.assigned_to}`;
  }
  return `👤 ${project.created_by || '—'}`;
}

function ProjectRaceChart({ sortedProjects }) {
  return (
    <div className="chart-container">
      <div style={{ position: 'relative', height: `${CHART_HEIGHT}px`, marginLeft: '40px' }}>
        <div style={{
          position: 'absolute', left: '-40px', right: 0, top: 0,
          display: 'flex', alignItems: 'center', gap: '8px',
          transform: 'translateY(-50%)', zIndex: 3, pointerEvents: 'none',
        }}>
          <span style={{ fontSize: '12px' }}>🏁</span>
          <div style={{ flex: 1, height: '2px', background: 'repeating-linear-gradient(90deg, var(--st-done) 0 8px, transparent 8px 16px)' }} />
          <span className="chart-goal-text">Goal</span>
          <div style={{ flex: 1, height: '2px', background: 'repeating-linear-gradient(90deg, var(--st-done) 0 8px, transparent 8px 16px)' }} />
          <span style={{ fontSize: '12px' }}>🏁</span>
        </div>

        {[25, 50, 75].map(pct => (
          <div key={pct} style={{
            position: 'absolute', left: 0, right: 0,
            bottom: `${(pct / 100) * CHART_HEIGHT}px`,
            borderTop: '1px solid var(--border)',
            pointerEvents: 'none',
          }}>
            <span className="mono" style={{
              position: 'absolute', left: '-40px', top: '-8px',
              fontSize: '10px', color: 'var(--text-3)',
            }}>
              {pct}%
            </span>
          </div>
        ))}
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, borderTop: '1px solid var(--border-hover)', pointerEvents: 'none' }}>
          <span className="mono" style={{ position: 'absolute', left: '-32px', top: '-8px', fontSize: '10px', color: 'var(--text-3)' }}>0%</span>
        </div>

        {sortedProjects.map((project, i) => {
          const progress = project.progress_percent || 0;
          const barH = Math.max((progress / 100) * CHART_HEIGHT, 6);
          const colCount = sortedProjects.length;
          const color = STATUS_COLOR[project.status] || 'var(--st-dev)';

          return (
            <Link key={project.id} href={`/projects/${project.id}`} style={{
              position: 'absolute', bottom: 0,
              left: `${((i + 0.5) / colCount) * 100}%`,
              transform: 'translateX(-50%)',
              display: 'flex', flexDirection: 'column', alignItems: 'center',
              textDecoration: 'none', zIndex: 2,
            }}>
              <div className="mono" style={{
                position: 'absolute', bottom: `${barH + 6}px`,
                fontSize: '12px', fontWeight: 700,
                color: project.status === 'done' ? 'var(--st-done)' : 'var(--text-1)',
                whiteSpace: 'nowrap',
              }}>
                {progress}%
              </div>
              <div style={{
                width: '32px', height: `${barH}px`,
                background: color,
                borderRadius: '4px 4px 2px 2px',
                opacity: 0.85,
                transition: 'opacity 150ms ease',
              }}
                onMouseEnter={e => { e.currentTarget.style.opacity = '1'; }}
                onMouseLeave={e => { e.currentTarget.style.opacity = '0.85'; }}
              />
            </Link>
          );
        })}
      </div>

      <div style={{
        display: 'flex', marginTop: 'var(--sp-4)',
        paddingTop: 'var(--sp-4)', paddingLeft: '40px',
        borderTop: '1px solid var(--border)',
      }}>
        {sortedProjects.map(project => {
          const statusInfo = getStatusInfo(project.status);
          return (
            <Link key={project.id} href={`/projects/${project.id}`} style={{
              flex: 1, display: 'flex', flexDirection: 'column',
              alignItems: 'center', gap: '4px',
              textDecoration: 'none', minWidth: 0,
            }}>
              <span style={{
                fontSize: '11px', fontWeight: 600, color: 'var(--text-1)',
                textAlign: 'center', lineHeight: 1.3,
                overflow: 'hidden', textOverflow: 'ellipsis',
                display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical',
                maxWidth: '100%', padding: '0 2px',
              }}>
                {project.name}
              </span>
              <span className={`status-badge ${statusInfo.className}`} style={{ fontSize: '9px', padding: '1px 6px' }}>
                {statusInfo.label}
              </span>
              <span style={{ fontSize: '9px', color: 'var(--text-3)', display: 'flex', alignItems: 'center', gap: '3px' }}>
                {assigneeLabel(project)}
              </span>
              {project.github_repo && (
                <span style={{
                  fontSize: '8px', color: 'var(--accent)', padding: '1px 5px',
                  borderRadius: '3px', background: 'rgba(96,165,250,0.08)',
                  display: 'flex', alignItems: 'center', gap: '2px',
                }}>
                  🔗 GitHub
                </span>
              )}
            </Link>
          );
        })}
      </div>

      <div style={{
        display: 'flex', justifyContent: 'center', gap: 'var(--sp-4)',
        marginTop: 'var(--sp-5)', paddingTop: 'var(--sp-4)',
        borderTop: '1px solid var(--border)', flexWrap: 'wrap',
      }}>
        {[
          { label: '企画中', color: 'var(--st-planning)' },
          { label: '開発中', color: 'var(--st-dev)' },
          { label: 'テスト中', color: 'var(--st-testing)' },
          { label: '完了', color: 'var(--st-done)' },
          { label: '保留', color: 'var(--st-hold)' },
        ].map(item => (
          <div key={item.label} className="legend-item">
            <div className="legend-dot" style={{ background: item.color }} />
            <span>{item.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function ProjectListTable({ sortedProjects, onRowClick }) {
  return (
    <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
      <table className="project-list-table task-list-table">
        <thead className="task-list-header">
          <tr>
            <th>プロジェクト</th>
            <th>種別</th>
            <th>ステータス</th>
            <th>進捗</th>
            <th>担当</th>
            <th>更新日</th>
          </tr>
        </thead>
        <tbody>
          {sortedProjects.map(project => {
            const statusInfo = getStatusInfo(project.status);
            const typeInfo = getProjectTypeInfo(project.project_type || 'development');
            const progress = project.progress_percent || 0;
            const isDev = typeInfo.value === 'development';

            return (
              <tr
                key={project.id}
                className="task-list-row"
                onClick={() => onRowClick(project.id)}
              >
                <td style={{ whiteSpace: 'normal', maxWidth: '320px' }}>
                  <div className="project-list-name">{project.name}</div>
                  {project.description && (
                    <div className="project-list-desc">{project.description}</div>
                  )}
                  {isDev && project.github_repo && (
                    <span style={{
                      fontSize: '10px', color: 'var(--accent)', marginTop: '4px',
                      display: 'inline-flex', alignItems: 'center', gap: '2px',
                    }}>
                      🔗 GitHub
                    </span>
                  )}
                </td>
                <td>
                  <span className={`project-type-badge type-${typeInfo.value}`}>
                    {typeInfo.icon} {typeInfo.label}
                  </span>
                </td>
                <td>
                  <span className={`status-badge ${statusInfo.className}`}>{statusInfo.label}</span>
                </td>
                <td style={{ whiteSpace: 'normal' }}>
                  <div className="project-list-progress">
                    <div className="progress-bar-container">
                      <div
                        className="progress-bar-fill"
                        style={{
                          width: `${progress}%`,
                          background: STATUS_COLOR[project.status] || 'var(--cta)',
                        }}
                      />
                    </div>
                    <span className="progress-text mono">{progress}%</span>
                  </div>
                </td>
                <td style={{ color: 'var(--text-2)', fontSize: '12px' }}>
                  {assigneeLabel(project)}
                </td>
                <td style={{ color: 'var(--text-3)', fontSize: '12px' }}>
                  {formatDate(project.updated_at)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default function Dashboard() {
  const router = useRouter();
  const { user, isAdmin } = useUser();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isDemo, setIsDemo] = useState(false);
  const [filterStatus, setFilterStatus] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState('list');

  useEffect(() => { loadInitialData(); }, [user?.name]);

  async function loadInitialData() {
    setLoading(true);
    const { data: pData, error: pError, isDemo: demo } = await getProjects();
    if (!pError && pData) { setProjects(pData); setIsDemo(demo); }
    setLoading(false);
  }

  const myProjects = user?.name
    ? projects.filter(p => isProjectAssignedTo(p, user.name, isAdmin))
    : projects;

  const filteredProjects = myProjects.filter(p => {
    const matchesStatus = filterStatus === 'all' || p.status === filterStatus;
    const matchesSearch = !searchQuery ||
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.description && p.description.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesStatus && matchesSearch;
  });

  const sortedProjects = [...filteredProjects].sort((a, b) => {
    if (a.status === 'done' && b.status !== 'done') return 1;
    if (a.status !== 'done' && b.status === 'done') return -1;
    return (b.progress_percent || 0) - (a.progress_percent || 0);
  });

  const totalProjects = myProjects.length;
  const activeProjects = myProjects.filter(p => ['development', 'testing', 'planning'].includes(p.status)).length;
  const completedProjects = myProjects.filter(p => p.status === 'done').length;
  const avgProgress = totalProjects > 0
    ? Math.round(myProjects.reduce((s, p) => s + (p.progress_percent || 0), 0) / totalProjects)
    : 0;

  return (
    <AppLayout>
      <div className="page-container" style={{ maxWidth: '1200px' }}>
        {isDemo && (
          <div className="demo-banner">
            <span>⚠</span>
            <span>デモモードで動作中 — Tursoを設定すると実データで動作します</span>
          </div>
        )}

        <div className="dashboard-metrics" role="group" aria-label="プロジェクト概要">
          {[
            { label: '全件', value: totalProjects },
            { label: '進行中', value: activeProjects },
            { label: '完了', value: completedProjects },
            { label: '平均進捗', value: `${avgProgress}%` },
          ].map(s => (
            <div key={s.label} className="dashboard-metric">
              <span className="dashboard-metric-value">{s.value}</span>
              <span className="dashboard-metric-label">{s.label}</span>
            </div>
          ))}
        </div>

        <div className="filter-bar">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
            <option value="all">全ステータス</option>
            <option value="planning">企画中</option>
            <option value="development">開発中</option>
            <option value="testing">テスト中</option>
            <option value="done">完了</option>
            <option value="hold">保留</option>
          </select>
          <div className="view-toggle" role="group" aria-label="表示形式">
            <button
              type="button"
              className={`view-toggle-btn${viewMode === 'list' ? ' is-active' : ''}`}
              onClick={() => setViewMode('list')}
            >
              一覧
            </button>
            <button
              type="button"
              className={`view-toggle-btn${viewMode === 'chart' ? ' is-active' : ''}`}
              onClick={() => setViewMode('chart')}
            >
              チャート
            </button>
          </div>
        </div>

        {loading ? (
          <div className="loading-container"><div className="loading-spinner" /></div>
        ) : sortedProjects.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">{viewMode === 'list' ? '📋' : '📊'}</div>
            <h2 className="empty-state-title">
              {totalProjects === 0
                ? (user?.name ? '担当のプロジェクトがありません' : 'プロジェクトがありません')
                : '一致するプロジェクトがありません'}
            </h2>
            <p className="empty-state-desc">
              {totalProjects === 0
                ? (user?.name ? '参加しているプロジェクトがまだ登録されていません' : '最初のプロジェクトを作成して始めましょう')
                : '検索条件を変更してください'}
            </p>
            {totalProjects === 0 && (
              <Link href="/projects/new" className="btn btn-primary">＋ 新規プロジェクト</Link>
            )}
          </div>
        ) : viewMode === 'list' ? (
          <ProjectListTable
            sortedProjects={sortedProjects}
            onRowClick={(id) => router.push(`/projects/${id}`)}
          />
        ) : (
          <ProjectRaceChart sortedProjects={sortedProjects} />
        )}
      </div>
    </AppLayout>
  );
}
