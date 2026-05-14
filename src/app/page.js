'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import AppLayout from '@/components/AppLayout';
import { getProjects, getTasks } from '@/lib/data';
import { getStatusInfo, getDifficultyInfo } from '@/lib/constants';
import { useUser } from '@/lib/userContext';

export default function Dashboard() {
  const { user } = useUser();
  const [projects, setProjects] = useState([]);
  const [userTasks, setUserTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isDemo, setIsDemo] = useState(false);
  const [filterStatus, setFilterStatus] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => { loadInitialData(); }, [user]);

  async function loadInitialData() {
    setLoading(true);
    const [{ data: pData, error: pError, isDemo: demo }, { data: tData }] = await Promise.all([
      getProjects(),
      getTasks()
    ]);
    if (!pError && pData) { setProjects(pData); setIsDemo(demo); }
    if (tData && user) {
      setUserTasks(tData.filter(t => t.assigned_to === user.name && t.status !== 'done'));
    }
    setLoading(false);
  }

  const filteredProjects = projects.filter(p => {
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

  const totalProjects = projects.length;
  const activeProjects = projects.filter(p => ['development', 'testing', 'planning'].includes(p.status)).length;
  const completedProjects = projects.filter(p => p.status === 'done').length;
  const avgProgress = totalProjects > 0
    ? Math.round(projects.reduce((s, p) => s + (p.progress_percent || 0), 0) / totalProjects)
    : 0;

  const statusColor = {
    planning: 'var(--st-planning)',
    development: 'var(--st-dev)',
    testing: 'var(--st-testing)',
    done: 'var(--st-done)',
    hold: 'var(--st-hold)',
  };

  const chartHeight = 340;

  return (
    <AppLayout>
      <div className="page-container" style={{ maxWidth: '1200px' }}>
        {isDemo && (
          <div className="demo-banner">
            <span>⚠</span>
            <span>デモモードで動作中 — Tursoを設定すると実データで動作します</span>
          </div>
        )}

        {/* Header */}
        <div className="page-header">
          <div className="page-header-row">
            <div>
              <h1 className="page-title">プロジェクトレース</h1>
              <p className="page-description">ゴールに向けた各プロジェクトの進捗を一目で把握</p>
            </div>
            <Link href="/projects/new" className="btn btn-primary">＋ 新規プロジェクト</Link>
          </div>
        </div>

        {/* My Tasks */}
        {user && (
          <div className="card" style={{ marginBottom: 'var(--sp-5)' }}>
            <h2 style={{ fontSize: '18px', marginBottom: 'var(--sp-4)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span>🎯 {user.name} さんの今日のタスク</span>
              <span style={{ fontSize: '12px', background: 'var(--brand-primary)', color: 'white', padding: '2px 8px', borderRadius: '12px' }}>
                残り {userTasks.length} 件
              </span>
            </h2>
            {userTasks.length === 0 ? (
              <p style={{ color: 'var(--text-3)', fontSize: '13px' }}>残っているタスクはありません！素晴らしいです🎉</p>
            ) : (
              <div style={{ display: 'grid', gap: 'var(--sp-3)', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))' }}>
                {userTasks.slice(0, 4).map(task => {
                  const proj = projects.find(p => p.id === task.project_id);
                  return (
                    <Link key={task.id} href={`/projects/${task.project_id}`} style={{ textDecoration: 'none' }}>
                      <div style={{ padding: 'var(--sp-3)', background: 'var(--bg-subtle)', borderRadius: 'var(--r-sm)', border: '1px solid var(--border)' }}>
                        <div style={{ fontSize: '14px', fontWeight: '500', color: 'var(--text-1)' }}>{task.title}</div>
                        <div style={{ fontSize: '11px', color: 'var(--text-3)', marginTop: '4px' }}>
                          📂 {proj ? proj.name : 'プロジェクト未設定'}
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
            {userTasks.length > 4 && (
              <div style={{ marginTop: 'var(--sp-3)', fontSize: '12px', color: 'var(--text-3)' }}>
                ...他 {userTasks.length - 4} 件のタスクがあります
              </div>
            )}
          </div>
        )}

        {/* Stats */}
        <div className="stats-grid">
          {[
            { label: '全件', value: totalProjects },
            { label: '進行中', value: activeProjects },
            { label: '完了', value: completedProjects },
            { label: '平均進捗', value: `${avgProgress}%` },
          ].map(s => (
            <div key={s.label} className="stat-card">
              <div>
                <div className="stat-label">{s.label}</div>
                <div className="stat-value">{s.value}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="filter-bar">
          <input
            type="text"
            placeholder="プロジェクトを検索..."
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
        </div>

        {/* Chart */}
        {loading ? (
          <div className="loading-container"><div className="loading-spinner" /></div>
        ) : sortedProjects.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📊</div>
            <h2 className="empty-state-title">
              {totalProjects === 0 ? 'プロジェクトがありません' : '一致するプロジェクトがありません'}
            </h2>
            <p className="empty-state-desc">
              {totalProjects === 0 ? '最初のプロジェクトを作成して始めましょう' : '検索条件を変更してください'}
            </p>
            {totalProjects === 0 && (
              <Link href="/projects/new" className="btn btn-primary">＋ 新規プロジェクト</Link>
            )}
          </div>
        ) : (
          <div className="chart-container">
            {/* Chart body */}
            <div style={{ position: 'relative', height: `${chartHeight}px`, marginLeft: '40px' }}>
              {/* Goal line at 100% */}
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

              {/* Grid lines */}
              {[25, 50, 75].map(pct => (
                <div key={pct} style={{
                  position: 'absolute', left: 0, right: 0,
                  bottom: `${(pct / 100) * chartHeight}px`,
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
              {/* 0% */}
              <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, borderTop: '1px solid var(--border-hover)', pointerEvents: 'none' }}>
                <span className="mono" style={{ position: 'absolute', left: '-32px', top: '-8px', fontSize: '10px', color: 'var(--text-3)' }}>0%</span>
              </div>

              {/* Bars */}
              {sortedProjects.map((project, i) => {
                const progress = project.progress_percent || 0;
                const barH = Math.max((progress / 100) * chartHeight, 6);
                const colCount = sortedProjects.length;
                const color = statusColor[project.status] || 'var(--st-dev)';

                return (
                  <Link key={project.id} href={`/projects/${project.id}`} style={{
                    position: 'absolute', bottom: 0,
                    left: `${((i + 0.5) / colCount) * 100}%`,
                    transform: 'translateX(-50%)',
                    display: 'flex', flexDirection: 'column', alignItems: 'center',
                    textDecoration: 'none', zIndex: 2,
                  }}>

                    {/* % label */}
                    <div className="mono" style={{
                      position: 'absolute', bottom: `${barH + 6}px`,
                      fontSize: '12px', fontWeight: 700,
                      color: project.status === 'done' ? 'var(--st-done)' : 'var(--text-1)',
                      whiteSpace: 'nowrap',
                    }}>
                      {progress}%
                    </div>
                    {/* Bar */}
                    <div style={{
                      width: '32px', height: `${barH}px`,
                      background: color,
                      borderRadius: '4px 4px 2px 2px',
                      opacity: 0.85,
                      transition: 'opacity 150ms ease',
                    }}
                      onMouseEnter={e => e.currentTarget.style.opacity = '1'}
                      onMouseLeave={e => e.currentTarget.style.opacity = '0.85'}
                    />
                  </Link>
                );
              })}
            </div>

            {/* Labels below chart */}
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
                      {project.assigned_to ? (
                        project.assigned_to.includes(',') ? `👥 ${project.assigned_to}` : `👤 ${project.assigned_to}`
                      ) : `👤 ${project.created_by || '—'}`}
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

            {/* Legend */}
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
        )}
      </div>
    </AppLayout>
  );
}
