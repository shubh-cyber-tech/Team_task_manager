import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import Modal from '../components/Modal';
import { IconPlus, IconProjects } from '../components/Icons';
import LoadingSpinner from '../components/LoadingSpinner';

export default function Projects() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    api.projects
      .list()
      .then(({ projects }) => setProjects(projects))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { project } = await api.projects.create({ name, description });
      setShowModal(false);
      setName('');
      setDescription('');
      navigate(`/projects/${project.id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <header className="page-header">
        <h1>Projects</h1>
        <p>Manage your team projects and collaborate</p>
      </header>

      <div className="toolbar">
        <span className="toolbar-meta">{projects.length} project{projects.length !== 1 ? 's' : ''}</span>
        <button type="button" className="btn btn-primary" onClick={() => setShowModal(true)}>
          <IconPlus />
          New Project
        </button>
      </div>

      {error && <div className="form-error">{error}</div>}

      {loading ? (
        <LoadingSpinner label="Loading projects..." />
      ) : projects.length === 0 ? (
        <div className="empty-state card">
          <div className="empty-icon">
            <IconProjects />
          </div>
          <h3>No projects yet</h3>
          <p>Create your first project to start assigning tasks to your team.</p>
          <button type="button" className="btn btn-primary" style={{ marginTop: '1.25rem' }} onClick={() => setShowModal(true)}>
            <IconPlus />
            Create Project
          </button>
        </div>
      ) : (
        <div className="project-grid">
          {projects.map((p) => (
            <Link key={p.id} to={`/projects/${p.id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
              <article className="card project-card">
                <div className="project-card-header">
                  <div className="project-card-icon">
                    <IconProjects />
                  </div>
                  <span className={`badge badge-${p.myRole?.toLowerCase()}`}>{p.myRole}</span>
                </div>
                <h3>{p.name}</h3>
                <p>{p.description || 'No description yet'}</p>
                <div className="project-meta">
                  <span>📋 {p.taskCount} tasks</span>
                  <span>👥 {p.memberCount} members</span>
                </div>
              </article>
            </Link>
          ))}
        </div>
      )}

      {showModal && (
        <Modal title="New Project" onClose={() => setShowModal(false)}>
          <form onSubmit={handleCreate}>
            <div className="form-group">
              <label htmlFor="pname">Project name</label>
              <input id="pname" value={name} onChange={(e) => setName(e.target.value)} required placeholder="Marketing Q2" />
            </div>
            <div className="form-group">
              <label htmlFor="pdesc">Description</label>
              <textarea id="pdesc" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What is this project about?" />
            </div>
            <div className="modal-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Creating...' : 'Create Project'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
