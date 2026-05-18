import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/LoadingSpinner';

const STATUS_LABELS = { TODO: 'To Do', IN_PROGRESS: 'In Progress', DONE: 'Done' };

function TaskRow({ task }) {
  return (
    <div className={`task-item ${task.isOverdue ? 'overdue' : ''}`}>
      <div>
        <h4>{task.title}</h4>
        <div className="meta">
          <span>{task.project?.name}</span>
          {task.assignedTo && <span>→ {task.assignedTo.name}</span>}
          {task.dueDate && (
            <span className={task.isOverdue ? 'badge badge-overdue' : ''}>
              Due {new Date(task.dueDate).toLocaleDateString()}
            </span>
          )}
        </div>
      </div>
      <span className={`badge badge-${task.status.toLowerCase()}`}>
        {STATUS_LABELS[task.status]}
      </span>
    </div>
  );
}

const STAT_ICONS = {
  total: '📋',
  todo: '○',
  progress: '◐',
  done: '✓',
  overdue: '!',
};

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .dashboard()
      .then(setData)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading dashboard..." />;
  if (error) return <div className="form-error">{error}</div>;

  const { stats, overdueTasks, myTasks, recentTasks } = data;
  const completionPct = stats.total > 0 ? Math.round((stats.done / stats.total) * 100) : 0;
  const firstName = user?.name?.split(' ')[0] || 'there';

  return (
    <>
      <header className="page-header">
        <p className="greeting">Good to see you, {firstName}</p>
        <h1>Dashboard</h1>
        <p>Overview of your tasks and project progress</p>
      </header>

      <div className="progress-wrap card">
        <div className="progress-header">
          <span>Overall completion</span>
          <span>{completionPct}%</span>
        </div>
        <div className="progress-bar">
          <div className="progress-fill" style={{ width: `${completionPct}%` }} />
        </div>
      </div>

      <div className="card-grid">
        {[
          { key: 'total', label: 'Total Tasks', value: stats.total },
          { key: 'todo', label: 'To Do', value: stats.todo },
          { key: 'progress', label: 'In Progress', value: stats.inProgress },
          { key: 'done', label: 'Completed', value: stats.done },
          { key: 'overdue', label: 'Overdue', value: stats.overdue },
        ].map((s) => (
          <div key={s.key} className={`card stat-card ${s.key}`}>
            <div className="stat-icon">{STAT_ICONS[s.key]}</div>
            <div className="value">{s.value}</div>
            <div className="label">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="two-col">
        <section className="section-card">
          <h2 className="section-title">My Active Tasks</h2>
          {myTasks.length === 0 ? (
            <div className="empty-state card">
              <div className="empty-icon">✓</div>
              <h3>All caught up</h3>
              <p>No tasks assigned to you right now</p>
            </div>
          ) : (
            <div className="task-list">
              {myTasks.map((t) => (
                <Link key={t.id} to={`/projects/${t.projectId}`}>
                  <TaskRow task={t} />
                </Link>
              ))}
            </div>
          )}
        </section>

        <section className="section-card">
          <h2 className="section-title">Overdue</h2>
          {overdueTasks.length === 0 ? (
            <div className="empty-state card">
              <div className="empty-icon">🎉</div>
              <h3>On schedule</h3>
              <p>No overdue tasks — great job!</p>
            </div>
          ) : (
            <div className="task-list">
              {overdueTasks.map((t) => (
                <Link key={t.id} to={`/projects/${t.projectId}`}>
                  <TaskRow task={t} />
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>

      <section className="section-card" style={{ marginTop: '2rem' }}>
        <h2 className="section-title">Recent Activity</h2>
        {recentTasks.length === 0 ? (
          <div className="empty-state card">
            <div className="empty-icon">📁</div>
            <h3>No activity yet</h3>
            <p>
              <Link to="/projects">Create a project</Link> to get started
            </p>
          </div>
        ) : (
          <div className="task-list">
            {recentTasks.map((t) => (
              <Link key={t.id} to={`/projects/${t.projectId}`}>
                <TaskRow task={t} />
              </Link>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
