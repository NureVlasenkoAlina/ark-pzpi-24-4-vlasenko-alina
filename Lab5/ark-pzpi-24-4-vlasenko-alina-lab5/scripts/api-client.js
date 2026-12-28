// Запити до API, спільні для сценаріїв командного рядка
const BASE_URL = process.env.API_URL || 'http://localhost:3000/api';
const PASSWORD = process.env.DEMO_PASSWORD || 'demo12345';

async function request(method, path, { token, body, language = 'uk' } = {}) {
  const headers = { 'Content-Type': 'application/json', 'Accept-Language': language };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(BASE_URL + path, { method, headers, body: body && JSON.stringify(body) });
  const text = await response.text();
  return { status: response.status, ok: response.ok, data: text ? JSON.parse(text) : null };
}

module.exports = { request, PASSWORD };
