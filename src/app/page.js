'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import AppLayout from '@/components/AppLayout';
import { getProjects } from '@/lib/data';
import { getStatusInfo, formatDate, getProjectTypeInfo, isProjectAssignedTo } from '@/lib/constants';
import { useUser } from '@/lib/userContext';
import { useLocale } from '@/lib/localeContext';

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

function ProjectListTable({ sortedProjects, onRowClick, t, locale }) {
  return (
    <div className="card table-scroll-wrap" style={{ padding: 0 }}>
      <table className="project-list-table task-list-table">
        <thead className="task-list-header">
          <tr>
            <th>{t('dashboard.col.project')}</th>
            <th>{t('dashboard.col.type')}</th>
            <th>{t('dashboard.col.status')}</th>
            <th>{t('dashboard.col.progress')}</th>
            <th>{t('dashboard.col.assignee')}</th>
            <th>{t('dashboard.col.updated')}</th>
            <th>{t('dashboard.col.system')}</th>
          </tr>
        </thead>
        <tbody>
          {sortedProjects.map(project => {
            const statusInfo = getStatusInfo(project.status);
            const statusLabel = t(`dashboard.status.${project.status}`) || statusInfo.label;
            const typeInfo = getProjectTypeInfo(project.project_type || 'development');
            const typeLabel = t(`type.${typeInfo.value}`) || typeInfo.label;
            const progress = project.progress_percent || 0;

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
                </td>
                <td>
                  <span className={`project-type-badge type-${typeInfo.value}`}>
                    {typeInfo.icon} {typeLabel}
                  </span>
                </td>
                <td>
                  {progress === 100 ? (
                    <span className="status-badge status-done">{t('dashboard.status.done')}</span>
                  ) : (
                    <span className={`status-badge ${statusInfo.className}`}>{statusLabel}</span>
                  )}
                </td>
                <td style={{ whiteSpace: 'normal' }}>
                  <div className="project-list-progress">
                    <div className="progress-bar-container">
                      <div
                        className="progress-bar-fill"
                        style={{
                          width: `${progress}%`,
                          background: progress === 100 ? '#10b981' : (progress < 35 ? '#f59e0b' : '#0ea5e9'),
                        }}
                      />
                    </div>
                    {progress === 100 ? (
                      <span className="progress-completed-badge">
                        {t('project.completed')}
                      </span>
                    ) : (
                      <span className="progress-text mono">{progress}%</span>
                    )}
                  </div>
                </td>
                <td style={{ color: 'var(--text-2)', fontSize: '12px' }}>
                  {assigneeLabel(project)}
                </td>
                <td style={{ color: 'var(--text-3)', fontSize: '12px' }}>
                  {formatDate(project.updated_at, locale)}
                </td>
                <td onClick={(e) => e.stopPropagation()}>
                  {(project.system_link || project.uploaded_link || project.github_repo) ? (
                    <a
                      href={project.system_link || project.uploaded_link || project.github_repo}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-secondary"
                      style={{ padding: '4px 8px', fontSize: '11px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                    >
                      🔗 Link
                    </a>
                  ) : (
                    <span style={{ color: 'var(--text-3)', fontSize: '12px' }}>—</span>
                  )}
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
  const { locale, t } = useLocale();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isDemo, setIsDemo] = useState(false);
  const [filterStatus, setFilterStatus] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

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
            <span>{t('dashboard.demo')}</span>
          </div>
        )}

        <div className="dashboard-metrics" role="group" aria-label="プロジェクト概要">
          {[
            { label: t('dashboard.all'), value: totalProjects },
            { label: t('dashboard.active'), value: activeProjects },
            { label: t('dashboard.done'), value: completedProjects },
            { label: t('dashboard.avgProgress'), value: `${avgProgress}%` },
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
            <option value="all">{t('dashboard.allStatus')}</option>
            <option value="planning">{t('dashboard.status.planning')}</option>
            <option value="development">{t('dashboard.status.development')}</option>
            <option value="testing">{t('dashboard.status.testing')}</option>
            <option value="done">{t('dashboard.status.done')}</option>
            <option value="hold">{t('dashboard.status.hold')}</option>
          </select>
        </div>

        {loading ? (
          <div className="loading-container"><div className="loading-spinner" /></div>
        ) : sortedProjects.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📋</div>
            <h2 className="empty-state-title">
              {totalProjects === 0
                ? (user?.name ? t('dashboard.noAssigned') : t('dashboard.noProjects'))
                : t('dashboard.noMatch')}
            </h2>
            <p className="empty-state-desc">
              {totalProjects === 0
                ? (user?.name ? t('dashboard.noAssignedDesc') : t('dashboard.noProjectsDesc'))
                : t('dashboard.changeFilter')}
            </p>
            {totalProjects === 0 && (
              <Link href="/projects/new" className="btn btn-primary">{t('dashboard.newProject')}</Link>
            )}
          </div>
        ) : (
          <ProjectListTable
            sortedProjects={sortedProjects}
            onRowClick={(id) => router.push(`/projects/${id}`)}
            t={t}
            locale={locale}
          />
        )}
      </div>
    </AppLayout>
  );
}
