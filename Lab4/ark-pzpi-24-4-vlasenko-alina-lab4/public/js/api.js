import { notify } from './dom.js';
import { HTTP_STATUS } from './constants.js';
import { getLanguage, t } from './i18n.js';

const STORAGE_KEY = 'hh-session';
// Сеанс зберігається до закриття вкладки, тому оновлення сторінки не скидає вхід
let session = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || 'null');
let onSessionExpired = () => {};

export const getSession = () => session;
export const setSessionExpiredHandler = (handler) => { onSessionExpired = handler; };

export function saveSession(value) {
  session = value;
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(value));
}

export function clearSession() {
  session = null;
  sessionStorage.removeItem(STORAGE_KEY);
}

// Ідентифікатор користувача з токена (сервер перевіряє права самостійно)
export function getUserId() {
  const payload = session.token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
  return JSON.parse(atob(payload)).id;
}

// Помилка запиту, про яку користувачу вже показано повідомлення
export class ApiError extends Error {}

async function sendRequest(path, options) {
  try {
    return await fetch(`/api${path}`, options);
  } catch {
    notify(t('offline'), true);
    throw new ApiError(t('offline'));
  }
}

export async function api(path, method = 'GET', body) {
  const headers = { 'Content-Type': 'application/json', 'Accept-Language': getLanguage() };
  if (session) headers.Authorization = `Bearer ${session.token}`;
  const response = await sendRequest(path, { method, headers, body: body && JSON.stringify(body) });
  const data = response.status === HTTP_STATUS.noContent ? null : await response.json();
  if (response.ok) return data;
  if (response.status === HTTP_STATUS.unauthorized && session) onSessionExpired();
  else notify(data.error, true);
  throw new ApiError(data.error);
}
