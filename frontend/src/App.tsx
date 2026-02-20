import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';

type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'DONE';
type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH';
type SortDirection = 'ASC' | 'DESC';

interface Task {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  createdAt: string;
  updatedAt: string;
}

interface TaskStats {
  total: number;
  byStatus: Record<TaskStatus, number>;
  byPriority: Record<TaskPriority, number>;
  completionRate: number;
}

interface TaskFilters {
  status: '' | TaskStatus;
  priority: '' | TaskPriority;
  createdFrom: string;
  createdTo: string;
  sortDirection: SortDirection;
}

interface LoginResponse {
  accessToken: string;
}

const API_BASE =
  import.meta.env.VITE_API_URL?.toString() ?? 'http://localhost:3000/api';

const statusLabels: Record<TaskStatus, string> = {
  TODO: 'To do',
  IN_PROGRESS: 'In progress',
  DONE: 'Done',
};

const priorityLabels: Record<TaskPriority, string> = {
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
};

function dateOnlyToIso(value: string, endOfDay: boolean): string {
  if (!value) {
    return '';
  }

  if (endOfDay) {
    return new Date(`${value}T23:59:59.999`).toISOString();
  }

  return new Date(`${value}T00:00:00.000`).toISOString();
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  return 'Unexpected error';
}

async function apiRequest<T>(
  path: string,
  options: {
    method?: string;
    token?: string;
    body?: unknown;
  } = {},
): Promise<T> {
  const headers: Record<string, string> = {};

  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(`${API_BASE}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const text = await response.text();
  const payload = text ? (JSON.parse(text) as unknown) : null;

  if (!response.ok) {
    const message =
      typeof payload === 'object' && payload !== null && 'message' in payload
        ? String((payload as { message: string | string[] }).message)
        : `${response.status} ${response.statusText}`;
    throw new Error(message);
  }

  return payload as T;
}

function App() {
  const [token, setToken] = useState<string>(() => localStorage.getItem('tm_token') ?? '');
  const [loginForm, setLoginForm] = useState({ username: 'admin', password: 'admin123' });

  const [filters, setFilters] = useState<TaskFilters>({
    status: '',
    priority: '',
    createdFrom: '',
    createdTo: '',
    sortDirection: 'DESC',
  });

  const [newTask, setNewTask] = useState({
    title: '',
    description: '',
    status: 'TODO' as TaskStatus,
    priority: 'MEDIUM' as TaskPriority,
  });

  const [tasks, setTasks] = useState<Task[]>([]);
  const [stats, setStats] = useState<TaskStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const sortedTasks = useMemo(() => tasks, [tasks]);

  useEffect(() => {
    if (!token) {
      return;
    }

    void refreshData(filters);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  useEffect(() => {
    if (!notice) {
      return;
    }

    const timer = window.setTimeout(() => {
      setNotice('');
    }, 3500);

    return () => {
      window.clearTimeout(timer);
    };
  }, [notice]);

  async function refreshData(activeFilters: TaskFilters) {
    if (!token) {
      return;
    }

    setLoading(true);
    setError('');

    try {
      const query = new URLSearchParams();

      if (activeFilters.status) {
        query.set('status', activeFilters.status);
      }

      if (activeFilters.priority) {
        query.set('priority', activeFilters.priority);
      }

      if (activeFilters.createdFrom) {
        query.set('createdFrom', dateOnlyToIso(activeFilters.createdFrom, false));
      }

      if (activeFilters.createdTo) {
        query.set('createdTo', dateOnlyToIso(activeFilters.createdTo, true));
      }

      query.set('sortDirection', activeFilters.sortDirection);

      const [tasksResponse, statsResponse] = await Promise.all([
        apiRequest<Task[]>(`/tasks?${query.toString()}`, { token }),
        apiRequest<TaskStats>('/tasks/stats', { token }),
      ]);

      setTasks(tasksResponse);
      setStats(statsResponse);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setBusy(true);
    setError('');

    try {
      const response = await apiRequest<LoginResponse>('/auth/login', {
        method: 'POST',
        body: loginForm,
      });

      setToken(response.accessToken);
      localStorage.setItem('tm_token', response.accessToken);
      setNotice('You are logged in');
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  function handleLogout() {
    localStorage.removeItem('tm_token');
    setToken('');
    setTasks([]);
    setStats(null);
    setNotice('Session closed');
  }

  async function handleCreateTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!token) {
      return;
    }

    setBusy(true);
    setError('');

    try {
      await apiRequest<Task>('/tasks', {
        method: 'POST',
        token,
        body: newTask,
      });

      setNewTask({
        title: '',
        description: '',
        status: 'TODO',
        priority: 'MEDIUM',
      });

      await refreshData(filters);
      setNotice('Task created');
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  async function handleUpdateTask(taskId: string, patch: Partial<Task>) {
    if (!token) {
      return;
    }

    setBusy(true);
    setError('');

    try {
      await apiRequest<Task>(`/tasks/${taskId}`, {
        method: 'PATCH',
        token,
        body: patch,
      });
      await refreshData(filters);
      setNotice('Task updated');
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteTask(taskId: string) {
    if (!token) {
      return;
    }

    setBusy(true);
    setError('');

    try {
      await apiRequest<null>(`/tasks/${taskId}`, {
        method: 'DELETE',
        token,
      });
      await refreshData(filters);
      setNotice('Task deleted');
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  async function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await refreshData(filters);
  }

  async function clearFilters() {
    const cleared: TaskFilters = {
      status: '',
      priority: '',
      createdFrom: '',
      createdTo: '',
      sortDirection: 'DESC',
    };

    setFilters(cleared);
    await refreshData(cleared);
  }

  const doneWidth = `${Math.max(4, Math.min(100, stats?.completionRate ?? 0))}%`;

  return (
    <div className="page">
      <div className="grain" />
      <div className="decor decor-one" />
      <div className="decor decor-two" />

      <main className="shell">
        <section className="hero reveal">
          <p className="eyebrow">Task Manager</p>
          <h1>Priority-first task desk</h1>
          <p>
            A compact command panel for planning, tracking, and finishing work
            with live backend stats.
          </p>
          <div className="pill-row">
            <span className="pill">NestJS + PostgreSQL</span>
            <span className="pill">JWT Protected API</span>
            <span className="pill">Smart Filters</span>
          </div>
        </section>

        {!token ? (
          <section className="login-card reveal delay-1">
            <h2>Sign in</h2>
            <p>Use API credentials from backend `.env`.</p>
            <form className="stack" onSubmit={handleLogin} data-testid="login-form">
              <label>
                Username
                <input
                  name="username"
                  value={loginForm.username}
                  onChange={(event) =>
                    setLoginForm((prev) => ({ ...prev, username: event.target.value }))
                  }
                  required
                />
              </label>
              <label>
                Password
                <input
                  name="password"
                  type="password"
                  value={loginForm.password}
                  onChange={(event) =>
                    setLoginForm((prev) => ({ ...prev, password: event.target.value }))
                  }
                  required
                />
              </label>
              <button
                className="btn solid"
                type="submit"
                disabled={busy}
                data-testid="login-submit"
              >
                {busy ? 'Signing in...' : 'Sign in'}
              </button>
            </form>
          </section>
        ) : (
          <>
            <section className="toolbar reveal delay-1">
              <div>
                <h2>Workspace</h2>
                <p>Everything below is backed by `/api/tasks`.</p>
              </div>
              <div className="actions">
                <button className="btn ghost" type="button" onClick={() => void refreshData(filters)}>
                  Refresh
                </button>
                <button className="btn warn" type="button" onClick={handleLogout}>
                  Logout
                </button>
              </div>
            </section>

            {notice ? <div className="toast ok">{notice}</div> : null}
            {error ? <div className="toast err">{error}</div> : null}

            <section className="stats reveal delay-2">
              <article>
                <h3>Total tasks</h3>
                <strong>{stats?.total ?? 0}</strong>
              </article>
              <article>
                <h3>Done</h3>
                <strong>{stats?.byStatus.DONE ?? 0}</strong>
              </article>
              <article>
                <h3>In progress</h3>
                <strong>{stats?.byStatus.IN_PROGRESS ?? 0}</strong>
              </article>
              <article>
                <h3>Completion</h3>
                <strong>{stats?.completionRate ?? 0}%</strong>
              </article>
              <div className="progress-wrap">
                <div className="progress-track">
                  <div className="progress-fill" style={{ width: doneWidth }} />
                </div>
              </div>
            </section>

            <section className="layout reveal delay-3">
              <aside className="panel">
                <h3>Create task</h3>
                <form className="stack" onSubmit={handleCreateTask} data-testid="create-form">
                  <label>
                    Title
                    <input
                      name="create-title"
                      minLength={3}
                      maxLength={255}
                      value={newTask.title}
                      onChange={(event) =>
                        setNewTask((prev) => ({ ...prev, title: event.target.value }))
                      }
                      placeholder="Quarterly planning"
                      required
                    />
                  </label>

                  <label>
                    Description
                    <textarea
                      name="create-description"
                      maxLength={1000}
                      value={newTask.description}
                      onChange={(event) =>
                        setNewTask((prev) => ({ ...prev, description: event.target.value }))
                      }
                      placeholder="Write details"
                      rows={4}
                      required
                    />
                  </label>

                  <div className="dual">
                    <label>
                      Status
                      <select
                        name="create-status"
                        value={newTask.status}
                        onChange={(event) =>
                          setNewTask((prev) => ({
                            ...prev,
                            status: event.target.value as TaskStatus,
                          }))
                        }
                      >
                        {Object.entries(statusLabels).map(([value, label]) => (
                          <option key={value} value={value}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Priority
                      <select
                        name="create-priority"
                        value={newTask.priority}
                        onChange={(event) =>
                          setNewTask((prev) => ({
                            ...prev,
                            priority: event.target.value as TaskPriority,
                          }))
                        }
                      >
                        {Object.entries(priorityLabels).map(([value, label]) => (
                          <option key={value} value={value}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <button
                    className="btn solid"
                    type="submit"
                    disabled={busy}
                    data-testid="create-submit"
                  >
                    {busy ? 'Saving...' : 'Create task'}
                  </button>
                </form>
              </aside>

              <section className="panel wide">
                <div className="panel-head">
                  <h3>Tasks</h3>
                  <p>{loading ? 'Loading...' : `${tasks.length} item(s)`}</p>
                </div>

                <form className="filters" onSubmit={applyFilters} data-testid="filters-form">
                  <label>
                    Status
                    <select
                      name="filter-status"
                      value={filters.status}
                      onChange={(event) =>
                        setFilters((prev) => ({
                          ...prev,
                          status: event.target.value as '' | TaskStatus,
                        }))
                      }
                    >
                      <option value="">Any</option>
                      {Object.entries(statusLabels).map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    Priority
                    <select
                      name="filter-priority"
                      value={filters.priority}
                      onChange={(event) =>
                        setFilters((prev) => ({
                          ...prev,
                          priority: event.target.value as '' | TaskPriority,
                        }))
                      }
                    >
                      <option value="">Any</option>
                      {Object.entries(priorityLabels).map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    From
                    <input
                      name="filter-from"
                      type="date"
                      value={filters.createdFrom}
                      onChange={(event) =>
                        setFilters((prev) => ({ ...prev, createdFrom: event.target.value }))
                      }
                    />
                  </label>

                  <label>
                    To
                    <input
                      name="filter-to"
                      type="date"
                      value={filters.createdTo}
                      onChange={(event) =>
                        setFilters((prev) => ({ ...prev, createdTo: event.target.value }))
                      }
                    />
                  </label>

                  <label>
                    Sort
                    <select
                      name="filter-sort"
                      value={filters.sortDirection}
                      onChange={(event) =>
                        setFilters((prev) => ({
                          ...prev,
                          sortDirection: event.target.value as SortDirection,
                        }))
                      }
                    >
                      <option value="DESC">Newest first</option>
                      <option value="ASC">Oldest first</option>
                    </select>
                  </label>

                  <div className="filter-actions">
                    <button
                      className="btn solid"
                      type="submit"
                      disabled={loading}
                      data-testid="filters-apply"
                    >
                      Apply
                    </button>
                    <button
                      className="btn ghost"
                      type="button"
                      onClick={() => void clearFilters()}
                      disabled={loading}
                      data-testid="filters-reset"
                    >
                      Reset
                    </button>
                  </div>
                </form>

                <div className="cards" role="list" data-testid="tasks-list">
                  {sortedTasks.length === 0 ? (
                    <div className="empty">No tasks for selected filters.</div>
                  ) : (
                    sortedTasks.map((task, index) => (
                      <article
                        key={task.id}
                        className="task-card"
                        data-testid={`task-card-${task.id}`}
                        style={{ animationDelay: `${Math.min(index * 60, 400)}ms` }}
                      >
                        <header>
                          <h4>{task.title}</h4>
                          <span className={`priority ${task.priority.toLowerCase()}`}>
                            {priorityLabels[task.priority]}
                          </span>
                        </header>
                        <p>{task.description}</p>
                        <div className="meta">
                          <span>Created: {new Date(task.createdAt).toLocaleString()}</span>
                          <span>Updated: {new Date(task.updatedAt).toLocaleString()}</span>
                        </div>
                        <div className="inline-controls">
                          <label>
                            Status
                            <select
                              name={`task-status-${task.id}`}
                              value={task.status}
                              onChange={(event) =>
                                void handleUpdateTask(task.id, {
                                  status: event.target.value as TaskStatus,
                                })
                              }
                              disabled={busy}
                            >
                              {Object.entries(statusLabels).map(([value, label]) => (
                                <option key={value} value={value}>
                                  {label}
                                </option>
                              ))}
                            </select>
                          </label>
                          <label>
                            Priority
                            <select
                              name={`task-priority-${task.id}`}
                              value={task.priority}
                              onChange={(event) =>
                                void handleUpdateTask(task.id, {
                                  priority: event.target.value as TaskPriority,
                                })
                              }
                              disabled={busy}
                            >
                              {Object.entries(priorityLabels).map(([value, label]) => (
                                <option key={value} value={value}>
                                  {label}
                                </option>
                              ))}
                            </select>
                          </label>
                          <button
                            className="btn danger"
                            type="button"
                            onClick={() => void handleDeleteTask(task.id)}
                            disabled={busy}
                            data-testid={`task-delete-${task.id}`}
                          >
                            Delete
                          </button>
                        </div>
                      </article>
                    ))
                  )}
                </div>
              </section>
            </section>
          </>
        )}
      </main>
    </div>
  );
}

export default App;
