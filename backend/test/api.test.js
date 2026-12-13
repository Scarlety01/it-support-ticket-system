import test from 'node:test';
import assert from 'node:assert/strict';

const base = process.env.API_BASE_URL || 'http://localhost:5001/api';
const employeeEmail = process.env.TEST_EMPLOYEE_EMAIL;
const employeePassword = process.env.TEST_EMPLOYEE_PASSWORD;
const staffEmail = process.env.TEST_STAFF_EMAIL;
const staffPassword = process.env.TEST_STAFF_PASSWORD;
const configured = Boolean(employeeEmail && employeePassword && staffEmail && staffPassword);

async function request(path, { token, method = 'GET', body } = {}) {
  const response = await fetch(`${base}${path}`, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    ...(body ? { body: JSON.stringify(body) } : {})
  });
  const data = await response.json().catch(() => ({}));
  return { status: response.status, data };
}

test('health endpoint reports database connected', async () => {
  const result = await request('/health');
  assert.equal(result.status, 200);
  assert.equal(result.data.status, 'ok');
  assert.equal(result.data.database, 'connected');
});

test('role-based API checks (set TEST_* environment variables to enable)', { skip: !configured }, async () => {
  const employeeLogin = await request('/auth/login', {
    method: 'POST', body: { email: employeeEmail, password: employeePassword }
  });
  const staffLogin = await request('/auth/login', {
    method: 'POST', body: { email: staffEmail, password: staffPassword }
  });
  assert.equal(employeeLogin.status, 200);
  assert.equal(staffLogin.status, 200);
  const employeeToken = employeeLogin.data.token;
  const staffToken = staffLogin.data.token;
  assert.ok(employeeToken);
  assert.ok(staffToken);

  const me = await request('/auth/me', { token: employeeToken });
  assert.equal(me.status, 200);
  assert.equal(me.data.role, 'Employee');

  const noToken = await request('/tickets');
  assert.equal(noToken.status, 401);

  const employeeUsers = await request('/users', { token: employeeToken });
  assert.equal(employeeUsers.status, 403);
  const forbiddenStatusChange = await request('/tickets/999999/status', {
    token: employeeToken, method: 'PATCH', body: { status: 'Resolved' }
  });
  assert.equal(forbiddenStatusChange.status, 403);

  const employeeTickets = await request('/tickets', { token: employeeToken });
  assert.equal(employeeTickets.status, 200);
  assert.ok(Array.isArray(employeeTickets.data));
  assert.ok(employeeTickets.data.every(ticket => ticket.requester_id === employeeLogin.data.user.id));
  if (employeeTickets.data.length) {
    const ownHistory = await request(`/tickets/${employeeTickets.data[0].id}/history`, { token: employeeToken });
    assert.equal(ownHistory.status, 200);
  }

  const staffUsers = await request('/users', { token: staffToken });
  assert.equal(staffUsers.status, 200);

  const paged = await request('/tickets?page=1&pageSize=5', { token: staffToken });
  assert.equal(paged.status, 200);
  assert.ok(Array.isArray(paged.data.data));
  assert.ok(paged.data.pagination);
});