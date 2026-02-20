import { writeFile } from 'node:fs/promises';

const baseUrl = 'http://localhost:3000/api';

async function request({ method, path, token, body }) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const text = await response.text();
  let parsed;
  try {
    parsed = text ? JSON.parse(text) : null;
  } catch {
    parsed = text;
  }

  return {
    request: { method, path, body: body ?? null },
    response: {
      status: response.status,
      statusText: response.statusText,
      body: parsed,
    },
  };
}

const suffix = Date.now();

const results = [];

results.push(
  await request({ method: 'GET', path: '/tasks' }),
);

const login = await request({
  method: 'POST',
  path: '/auth/login',
  body: {
    username: 'admin',
    password: 'admin123',
  },
});
results.push(login);

const token = login.response.body?.accessToken;
if (!token) {
  throw new Error('Login failed: no access token in response');
}

const created = [];
created.push(
  await request({
    method: 'POST',
    path: '/tasks',
    token,
    body: {
      title: `Prepare report ${suffix}`,
      description: 'Collect metrics and prepare final report',
      status: 'TODO',
      priority: 'HIGH',
    },
  }),
);
created.push(
  await request({
    method: 'POST',
    path: '/tasks',
    token,
    body: {
      title: `Fix bug ${suffix}`,
      description: 'Investigate and fix production issue',
      status: 'IN_PROGRESS',
      priority: 'MEDIUM',
    },
  }),
);
created.push(
  await request({
    method: 'POST',
    path: '/tasks',
    token,
    body: {
      title: `Write tests ${suffix}`,
      description: 'Write unit tests for services',
      status: 'DONE',
      priority: 'LOW',
    },
  }),
);
results.push(...created);

const task1Id = created[0].response.body?.id;
const task2Id = created[1].response.body?.id;

results.push(
  await request({ method: 'GET', path: '/tasks', token }),
  await request({ method: 'GET', path: '/tasks?status=TODO', token }),
  await request({ method: 'GET', path: '/tasks?priority=HIGH&sortDirection=ASC', token }),
  await request({ method: 'GET', path: '/tasks?createdFrom=2026-01-01T00:00:00.000Z&createdTo=2026-12-31T23:59:59.999Z', token }),
);

if (task1Id) {
  results.push(await request({ method: 'GET', path: `/tasks/${task1Id}`, token }));
}

if (task2Id) {
  results.push(
    await request({
      method: 'PATCH',
      path: `/tasks/${task2Id}`,
      token,
      body: {
        status: 'DONE',
        priority: 'HIGH',
      },
    }),
  );
}

results.push(await request({ method: 'GET', path: '/tasks/stats', token }));

if (task1Id) {
  results.push(await request({ method: 'DELETE', path: `/tasks/${task1Id}`, token }));
  results.push(await request({ method: 'GET', path: `/tasks/${task1Id}`, token }));
}

results.push(await request({ method: 'GET', path: '/tasks', token }));

await writeFile(
  new URL('./api-results.json', import.meta.url),
  JSON.stringify({ generatedAt: new Date().toISOString(), results }, null, 2),
  'utf8',
);

console.log('Saved screenshots/api-results.json');
