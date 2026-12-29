/**
 * SpecGuard FastAPI Client
 * Driven by the configurable backend API variable VITE_API_BASE_URL.
 */

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5050'
).replace(/\/+$/, '');

export const GEMMA4_MODELS = [
  { id: 'gemma-4-26b-a4b-it', label: 'Gemma 4 26B A4B' },
  { id: 'gemma-4-31b-it', label: 'Gemma 4 31B' }
];

function extractErrorMessage(data, fallbackStatus) {
  if (!data) return `Request failed (${fallbackStatus})`;
  if (typeof data.detail === 'string') return data.detail;
  if (data.detail?.message) return data.detail.message;
  if (Array.isArray(data.detail) && data.detail.length > 0) {
    return data.detail.map((d) => d.msg || d.message).filter(Boolean).join('; ');
  }
  if (data.message) return data.message;
  return `Request failed (${fallbackStatus})`;
}

async function tryRefreshSession() {
  try {
    const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
      method: 'POST',
      credentials: 'include'
    });
    return res.ok;
  } catch {
    return false;
  }
}

async function apiFetch(path, options = {}, { allowRefresh = true } = {}) {
  const { headers = {}, ...rest } = options;
  let res;
  try {
    res = await fetch(`${API_BASE_URL}${path}`, {
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...headers
      },
      ...rest
    });
  } catch {
    const err = new Error(`Unable to reach SpecGuard backend at ${API_BASE_URL}`);
    err.network = true;
    throw err;
  }

  if (
    res.status === 401 &&
    allowRefresh &&
    !path.startsWith('/auth/login') &&
    !path.startsWith('/auth/register') &&
    !path.startsWith('/auth/refresh')
  ) {
    const refreshed = await tryRefreshSession();
    if (refreshed) {
      return apiFetch(path, options, { allowRefresh: false });
    }
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(extractErrorMessage(data, res.status));
    err.status = res.status;
    err.code = data?.detail?.code;
    throw err;
  }
  return data;
}

/* =========================== Health =========================== */

export async function checkHealth() {
  return apiFetch('/health', { method: 'GET' }, { allowRefresh: false });
}

/* ============================ Auth ============================ */

export async function registerUser({ name, email, password }) {
  return apiFetch(
    '/auth/register',
    { method: 'POST', body: JSON.stringify({ name, email, password }) },
    { allowRefresh: false }
  );
}

export async function loginUser({ email, password }) {
  return apiFetch(
    '/auth/login',
    { method: 'POST', body: JSON.stringify({ email, password }) },
    { allowRefresh: false }
  );
}

export async function refreshAuth() {
  return apiFetch('/auth/refresh', { method: 'POST' }, { allowRefresh: false });
}

export async function logoutUser() {
  return apiFetch('/auth/logout', { method: 'POST' }, { allowRefresh: false });
}

export async function getCurrentUser() {
  return apiFetch('/auth/me', { method: 'GET' });
}

export async function updateUserProfile({ name, email, current_password, new_password }) {
  const body = {};
  if (name !== undefined) body.name = name;
  if (email !== undefined) body.email = email;
  if (current_password) body.current_password = current_password;
  if (new_password) body.new_password = new_password;

  return apiFetch('/auth/me', {
    method: 'PATCH',
    body: JSON.stringify(body)
  });
}

export async function deleteUserAccount() {
  return apiFetch('/auth/me', { method: 'DELETE' });
}

/* ============================ Chats =========================== */

export async function createChat({ title, thinking_level = 'medium', model = GEMMA4_MODELS[0].id, repo_url }) {
  const body = { title, thinking_level, model };
  if (repo_url) body.repo_url = repo_url;
  return apiFetch('/chats', {
    method: 'POST',
    body: JSON.stringify(body)
  });
}

export async function listChats({ limit = 50, offset = 0 } = {}) {
  return apiFetch(`/chats?limit=${limit}&offset=${offset}`, { method: 'GET' });
}

export async function getChat(chatId, { message_limit = 100, message_offset = 0 } = {}) {
  return apiFetch(
    `/chats/${encodeURIComponent(chatId)}?message_limit=${message_limit}&message_offset=${message_offset}`,
    { method: 'GET' }
  );
}

export async function updateChat(chatId, { title, thinking_level, model, repo_url }) {
  const body = {};
  if (title !== undefined) body.title = title;
  if (thinking_level !== undefined) body.thinking_level = thinking_level;
  if (model !== undefined) body.model = model;
  if (repo_url !== undefined) body.repo_url = repo_url;

  return apiFetch(`/chats/${encodeURIComponent(chatId)}`, {
    method: 'PATCH',
    body: JSON.stringify(body)
  });
}

export async function deleteChat(chatId) {
  return apiFetch(`/chats/${encodeURIComponent(chatId)}`, { method: 'DELETE' });
}

export async function getChatQuotas() {
  return apiFetch('/chats/quotas', { method: 'GET' });
}

export async function resetChatQuotas() {
  return apiFetch('/chats/quotas/reset', { method: 'POST' });
}

export async function submitChatAnswer(chatId, { question_id, answer }) {
  return apiFetch(`/chats/${encodeURIComponent(chatId)}/answer`, {
    method: 'POST',
    body: JSON.stringify({ question_id, answer })
  });
}

/**
 * Streams POST /chats/{chat_id}/messages SSE events:
 *  - event: chunk -> { text }
 *  - event: done  -> { message_id, chat_id, content, parsed }
 *  - event: error -> { code, message }
 */
export async function streamChatMessage(
  chatId,
  content,
  { signal, images, onChunk, onDone, onError } = {},
  { allowRefresh = true } = {}
) {
  const payload = { content };
  if (Array.isArray(images) && images.length > 0) {
    payload.images = images;
  }

  let res;
  try {
    res = await fetch(`${API_BASE_URL}/chats/${encodeURIComponent(chatId)}/messages`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal
    });
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    throw new Error(`Unable to reach SpecGuard backend at ${API_BASE_URL}`);
  }

  if (res.status === 401 && allowRefresh) {
    const refreshed = await tryRefreshSession();
    if (refreshed) {
      return streamChatMessage(chatId, content, { signal, images, onChunk, onDone, onError }, { allowRefresh: false });
    }
  }

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    const err = new Error(extractErrorMessage(data, res.status));
    err.status = res.status;
    err.code = data?.detail?.code;
    throw err;
  }

  if (!res.body) {
    throw new Error('Streaming response body unavailable');
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  const dispatchEventBlock = (block) => {
    const lines = block.split('\n');
    let eventName = 'message';
    const dataLines = [];

    for (const rawLine of lines) {
      const line = rawLine.trimEnd();
      if (!line || line.startsWith(':')) continue;
      if (line.startsWith('event:')) {
        eventName = line.slice(6).trim();
      } else if (line.startsWith('data:')) {
        dataLines.push(line.slice(5).trim());
      }
    }

    if (dataLines.length === 0) return;
    const rawData = dataLines.join('\n');
    let parsedData = null;
    try {
      parsedData = JSON.parse(rawData);
    } catch {
      parsedData = { text: rawData };
    }

    if (eventName === 'chunk') {
      onChunk?.(parsedData.text || '');
    } else if (eventName === 'done') {
      onDone?.(parsedData);
    } else if (eventName === 'error') {
      onError?.(parsedData);
    }
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n');

    let boundary = buffer.indexOf('\n\n');
    while (boundary !== -1) {
      const block = buffer.slice(0, boundary);
      buffer = buffer.slice(boundary + 2);
      dispatchEventBlock(block);
      boundary = buffer.indexOf('\n\n');
    }
  }

  if (buffer.trim()) {
    dispatchEventBlock(buffer);
  }
}

/**
 * Subscribes to GET /chats/{chat_id}/events for live query_user interruptions.
 * Uses fetch() ReadableStream so 401 TOKEN_EXPIRED triggers /auth/refresh and reconnect.
 */
export function subscribeChatEvents(chatId, { onUserQuery, onTimeout, onError } = {}) {
  const controller = new AbortController();
  let attempt = 0;

  const dispatchFrame = (block) => {
    const lines = block.split('\n');
    let eventName = 'message';
    const dataLines = [];

    for (const rawLine of lines) {
      const line = rawLine.trimEnd();
      if (!line || line.startsWith(':')) continue;
      if (line.startsWith('event:')) {
        eventName = line.slice(6).trim();
      } else if (line.startsWith('data:')) {
        dataLines.push(line.slice(5).trim());
      }
    }

    if (dataLines.length === 0) return;
    try {
      const payload = JSON.parse(dataLines.join('\n'));
      if (eventName === 'user_query') {
        onUserQuery?.(payload);
      } else if (eventName === 'user_query_timeout') {
        onTimeout?.(payload);
      }
    } catch {
      // ignore malformed event
    }
  };

  const connect = async () => {
    while (!controller.signal.aborted) {
      try {
        const res = await fetch(`${API_BASE_URL}/chats/${encodeURIComponent(chatId)}/events`, {
          method: 'GET',
          credentials: 'include',
          headers: { Accept: 'text/event-stream' },
          signal: controller.signal
        });

        if (res.status === 401) {
          const refreshed = await tryRefreshSession();
          if (refreshed && !controller.signal.aborted) {
            continue;
          }
          onError?.(new Error('Session expired while listening for review events.'));
          return;
        }

        if (!res.ok || !res.body) {
          throw new Error(`Event stream failed (${res.status})`);
        }

        attempt = 0;
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (!controller.signal.aborted) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n');

          let boundary = buffer.indexOf('\n\n');
          while (boundary !== -1) {
            const block = buffer.slice(0, boundary);
            buffer = buffer.slice(boundary + 2);
            dispatchFrame(block);
            boundary = buffer.indexOf('\n\n');
          }
        }
      } catch (err) {
        if (controller.signal.aborted || err?.name === 'AbortError') return;
        onError?.(err);
      }

      if (controller.signal.aborted) return;
      const delayMs = [1000, 2000, 5000][Math.min(attempt, 2)];
      attempt += 1;
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  };

  connect();
  return () => controller.abort();
}
