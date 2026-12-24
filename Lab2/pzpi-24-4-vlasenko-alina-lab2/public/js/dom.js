// Допоміжні функції для роботи з DOM і повідомленнями
export const byId = (id) => document.getElementById(id);

const NOTICE_DURATION_MS = 4000;
let hideTimer;

export function createElement(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function addButton(container, label, style, onClick) {
  const button = createElement('button', style, label);
  button.onclick = onClick;
  container.append(button);
}

// Спливне повідомлення, порожній рядок його ховає
export function notify(text, isError = false) {
  const message = byId('msg');
  clearTimeout(hideTimer);
  if (text) hideTimer = setTimeout(() => { message.hidden = true; }, NOTICE_DURATION_MS);
  message.textContent = text;
  message.className = isError ? 'error' : '';
  message.hidden = !text;
}
