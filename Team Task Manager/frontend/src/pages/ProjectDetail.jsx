import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import Modal from '../components/Modal';
import LoadingSpinner from '../components/LoadingSpinner';
import { IconPlus } from '../components/Icons';

const STATUSES = ['TODO', 'IN_PROGRESS', 'DONE'];
const STATUS_LABELS = { TODO: 'To Do', IN_PROGRESS: 'In Progress', DONE: 'Done' };

export default function ProjectDetail() {
  const { user } = useAuth();
  const { id } = useParams();
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [members, setMembers] = useState([]);
  const [tab, setTab] = useState('tasks');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [taskModal, setTaskModal] = useState(null);
  const [memberModal, setMemberModal] = useState(false);
  const [filter, setFilter] = useState('');

  const isAdmin = project?.myRole === 'ADMIN';

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [projRes, taskRes, memberRes] = await Promise.all([
        api.projects.get(id),
        api.tasks.list(id, filter || undefined),
        api.projects.members(id),
      ]);
      setProject(projRes.project);
      setTasks(taskRes.tasks);
      setMembers(memberRes.members);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [id, filter]);

  useEffect(() => {
    load();
  }, [load]);

  const updateTaskStatus = async (taskId, status) => {
    try {
      const { task } = await api.tasks.update(id, taskId, { status });
      setTasks((prev) => prev.map((t) => (t.id === taskId ? task : t)));
    } catch (e) {
      setError(e.message);
    }
  };

  const deleteTask = async (taskId) => {
    if (!confirm('Delete this task?')) return;
    try {
      await api.tasks.delete(id, taskId);
      setTasks((prev) => prev.filter((t) => t.id !== taskId));
    } catch (e) {
      setError(e.message);
    }
  };

  if (loading) return <LoadingSpinner label="Loading project..." />;
  if (!project) return <div className="form-error">{error || 'Project not found'}</div>;

  return (
    <>
      <header className="page-header">
        <Link to="/projects" className="back-link">← Back to projects</Link>
        <h1>{project.name}</h1>
        <p>{project.description || 'No description'}</p>
        <span className={`badge badge-${project.myRole?.toLowerCase()} page-role-badge`}>
          You are {project.myRole}
        </span>
      </header>

      {error && <div className="form-error">{error}</div>}

      <div className="tabs">
        <button type="button" className={`tab ${tab === 'tasks' ? 'active' : ''}`} onClick={() => setTab('tasks')}>
          Tasks ({tasks.length})
        </button>
        <button type="button" className={`tab ${tab === 'members' ? 'active' : ''}`} onClick={() => setTab('members')}>
          Team ({members.length})
        </button>
      </div>

      {tab === 'tasks' && (
        <>
          <div className="toolbar">
            <select className="select-sm" value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option value="">All statuses</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABELS[s]}
                </option>
              ))}
            </select>
            <button type="button" className="btn btn-primary" onClick={() => setTaskModal({})}>
              <IconPlus /> Add Task
            </button>
          </div>

          {tasks.length === 0 ? (
            <div className="empty-state card">
              <div className="empty-icon">📝</div>
              <h3>No tasks yet</h3>
              <p>Create a task to start tracking work.</p>
            </div>
          ) : (
            <div className="task-list">
              {tasks.map((task) => (
                <div key={task.id} className={`task-item ${task.isOverdue ? 'overdue' : ''}`}>
                  <div>
                    <h4>{task.title}</h4>
                    {task.description && <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: 4 }}>{task.description}</p>}
                    <div className="meta">
                      <span className={`badge badge-${task.status.toLowerCase()}`}>{STATUS_LABELS[task.status]}</span>
                      {task.assignedTo && <span>→ {task.assignedTo.name}</span>}
                      {task.dueDate && (
                        <span className={task.isOverdue ? 'badge badge-overdue' : ''}>
                          Due {new Date(task.dueDate).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="task-actions">
                    <select
                      className="select-sm"
                      value={task.status}
                      onChange={(e) => updateTaskStatus(task.id, e.target.value)}
                    >
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {STATUS_LABELS[s]}
                        </option>
                      ))}
                    </select>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => setTaskModal(task)}>
                      Edit
                    </button>
                    {(isAdmin || task.createdBy?.id === user?.id) && (
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => deleteTask(task.id)}>
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {tab === 'members' && (
        <>
          {isAdmin && (
            <div className="toolbar">
              <span />
              <button type="button" className="btn btn-primary" onClick={() => setMemberModal(true)}>
                + Invite Member
              </button>
            </div>
          )}
          <div className="member-list">
            {members.map((m) => (
              <MemberRow
                key={m.id}
                member={m}
                isAdmin={isAdmin}
                onUpdate={load}
                projectId={id}
              />
            ))}
          </div>
        </>
      )}

      {taskModal !== null && (
        <TaskFormModal
          projectId={id}
          task={taskModal.id ? taskModal : null}
          members={members}
          onClose={() => setTaskModal(null)}
          onSaved={(task, isNew) => {
            if (isNew) setTasks((p) => [task, ...p]);
            else setTasks((p) => p.map((t) => (t.id === task.id ? task : t)));
            setTaskModal(null);
          }}
        />
      )}

      {memberModal && (
        <InviteMemberModal
          projectId={id}
          onClose={() => setMemberModal(false)}
          onInvited={() => {
            setMemberModal(false);
            load();
          }}
        />
      )}
    </>
  );
}

function MemberRow({ member, isAdmin, onUpdate, projectId }) {
  const [updating, setUpdating] = useState(false);

  const changeRole = async (role) => {
    setUpdating(true);
    try {
      await api.projects.updateMember(projectId, member.id, { role });
      onUpdate();
    } finally {
      setUpdating(false);
    }
  };

  const remove = async () => {
    if (!confirm(`Remove ${member.user.name} from the project?`)) return;
    await api.projects.removeMember(projectId, member.id);
    onUpdate();
  };

  return (
    <div className="member-row">
      <div className="info">
        <div className="avatar">{member.user.name.charAt(0)}</div>
        <div>
          <div style={{ fontWeight: 500 }}>{member.user.name}</div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{member.user.email}</div>
        </div>
      </div>
      <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
        {isAdmin ? (
          <>
            <select
              className="select-sm"
              value={member.role}
              disabled={updating}
              onChange={(e) => changeRole(e.target.value)}
            >
              <option value="ADMIN">Admin</option>
              <option value="MEMBER">Member</option>
            </select>
            <button type="button" className="btn btn-danger btn-sm" onClick={remove}>
              Remove
            </button>
          </>
        ) : (
          <span className={`badge badge-${member.role.toLowerCase()}`}>{member.role}</span>
        )}
      </div>
    </div>
  );
}

function TaskFormModal({ projectId, task, members, onClose, onSaved }) {
  const [title, setTitle] = useState(task?.title || '');
  const [description, setDescription] = useState(task?.description || '');
  const [status, setStatus] = useState(task?.status || 'TODO');
  const [assignedToId, setAssignedToId] = useState(task?.assignedToId || task?.assignedTo?.id || '');
  const [dueDate, setDueDate] = useState(task?.dueDate ? task.dueDate.slice(0, 10) : '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const body = {
        title,
        description,
        status,
        assignedToId: assignedToId || null,
        dueDate: dueDate || null,
      };
      if (task) {
        const { task: updated } = await api.tasks.update(projectId, task.id, body);
        onSaved(updated, false);
      } else {
        const { task: created } = await api.tasks.create(projectId, body);
        onSaved(created, true);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title={task ? 'Edit Task' : 'New Task'} onClose={onClose}>
      {error && <div className="form-error">{error}</div>}
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Title</label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} required />
        </div>
        <div className="form-group">
          <label>Description</label>
          <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <div className="form-group">
          <label>Status</label>
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label>Assign to</label>
          <select value={assignedToId} onChange={(e) => setAssignedToId(e.target.value)}>
            <option value="">Unassigned</option>
            {members.map((m) => (
              <option key={m.user.id} value={m.user.id}>
                {m.user.name}
              </option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label>Due date</label>
          <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
        </div>
        <div className="modal-actions">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function InviteMemberModal({ projectId, onClose, onInvited }) {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('MEMBER');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await api.projects.addMember(projectId, { email, role });
      onInvited();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title="Invite Team Member" onClose={onClose}>
      {error && <div className="form-error">{error}</div>}
      <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
        The user must already have an account. Share the signup link if needed.
      </p>
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Email</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <div className="form-group">
          <label>Role</label>
          <select value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="MEMBER">Member</option>
            <option value="ADMIN">Admin</option>
          </select>
        </div>
        <div className="modal-actions">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Inviting...' : 'Invite'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
