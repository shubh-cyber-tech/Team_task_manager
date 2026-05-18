const API = 'https://teamtaskmanager-production-43e9.up.railway.app/api';

function getToken() {
  return localStorage.getItem('token');
}

async function request(path, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  const token = getToken();

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const msg =
      data.error ||
      data.errors?.[0]?.msg ||
      'Request failed';

    throw new Error(msg);
  }

  return data;
}

export const api = {
  signup: (body) =>
    request('/auth/signup', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  login: (body) =>
    request('/auth/login', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  me: () => request('/auth/me'),

  dashboard: () => request('/dashboard'),

  projects: {
    list: () => request('/projects'),

    get: (id) => request(`/projects/${id}`),

    create: (body) =>
      request('/projects', {
        method: 'POST',
        body: JSON.stringify(body),
      }),

    update: (id, body) =>
      request(`/projects/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(body),
      }),

    delete: (id) =>
      request(`/projects/${id}`, {
        method: 'DELETE',
      }),

    members: (id) =>
      request(`/projects/${id}/members`),

    addMember: (id, body) =>
      request(`/projects/${id}/members`, {
        method: 'POST',
        body: JSON.stringify(body),
      }),

    updateMember: (id, memberId, body) =>
      request(`/projects/${id}/members/${memberId}`, {
        method: 'PATCH',
        body: JSON.stringify(body),
      }),

    removeMember: (id, memberId) =>
      request(`/projects/${id}/members/${memberId}`, {
        method: 'DELETE',
      }),
  },

  tasks: {
    list: (projectId, status) => {
      const q = status ? `?status=${status}` : '';

      return request(`/projects/${projectId}/tasks${q}`);
    },

    create: (projectId, body) =>
      request(`/projects/${projectId}/tasks`, {
        method: 'POST',
        body: JSON.stringify(body),
      }),

    update: (projectId, taskId, body) =>
      request(`/projects/${projectId}/tasks/${taskId}`, {
        method: 'PATCH',
        body: JSON.stringify(body),
      }),

    delete: (projectId, taskId) =>
      request(`/projects/${projectId}/tasks/${taskId}`, {
        method: 'DELETE',
      }),
  },
};
