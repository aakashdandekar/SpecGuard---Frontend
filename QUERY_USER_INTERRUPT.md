# Frontend Interruption Guide (`query_user`) — React Web Client

This document describes how the React + Vite web client (`client/`) receives live `query_user` interruptions from the FastAPI + Gemma backend and sends the user's free-text reply back to unblock the model.

---

## 1. End-to-End Architecture

```
+----------------------+        GET /chats/{chat_id}/events (SSE)           +------------------------+
|  client/             | <---------------------------------------------------- |  server/               |
|  ChatPage.jsx        |                                                       |  FastAPI Router        |
|  (EventSource +      |        POST /chats/{chat_id}/answer                 |  (src/chatmodule)      |
|   Inline Prompt UI)  | ----------------------------------------------------> |                        |
+----------------------+                                                       +-----------+------------+
                                                                                           |
                                                                           Redis Pub/Sub & BLPOP / RPUSH
                                                                                           |
                                                                               +-----------v------------+
                                                                               |  Gemma AFC Thread      |
                                                                               |  tools.query_user()    |
                                                                               +------------------------+
```

1. When Gemma calls `query_user(question)` during a chat/review turn, `tools.py` stores pending state in Redis (`specguard:chat:{chat_id}:pending_query` and `specguard:question:{question_id}:meta`), publishes a `user_query` event to `specguard:chat:{chat_id}:events`, and blocks on `BLPOP specguard:question:{question_id}:answer`. (`chatmodule` sets `current_chat_id` to `str(chat.id)`).
2. FastAPI streams that `user_query` event over Server-Sent Events (`GET /chats/{chat_id}/events`). If the client reconnects mid-question, the SSE endpoint immediately replays `pending_query` on connect.
3. The React UI displays a focused **free-text** interruption card (no selectable option buttons — matching `gemma.py`'s `SYSTEM_INSTRUCTION` constraint) and sends the user's reply to `POST /chats/{chat_id}/answer`.
4. FastAPI validates ownership and pushes the answer to Redis (`RPUSH`), waking `query_user()` so Gemma resumes the review.

---

## 2. Backend Contract

### `GET /chats/{chat_id}/events` (SSE)
- **Auth**: Cookie (`access_token`) or `Authorization: Bearer <token>`.
- **Headers**: `withCredentials: true` (for `EventSource`).
- **Events**:
  - `event: user_query`
    ```json
    {
      "type": "user_query",
      "chat_id": "rev-123",
      "user_id": "uuid",
      "question_id": "uuid",
      "question": "In src/auth/jwt.ts:42, should staging tokens ever bypass expiration?",
      "timestamp": "2026-12-29T07:45:00+00:00"
    }
    ```
  - `event: user_query_timeout`
    ```json
    {
      "type": "user_query_timeout",
      "chat_id": "rev-123",
      "user_id": "uuid",
      "question_id": "uuid",
      "timestamp": "2026-12-29T07:50:00+00:00"
    }
    ```
  - `: ping` (SSE comment keep-alive every 15s)

### `POST /chats/{chat_id}/answer`
- **Auth**: Cookie (`access_token`) or `Authorization: Bearer <token>`.
- **CSRF / CORS**:
  - `server/main.py` enforces `csrf_origin_check` on `POST` requests with `access_token` cookies.
  - Ensure `http://localhost:5173` (Vite dev server) is in `CORS_ORIGINS` (already included in `.env.example` default).
- **Request Body** (`SubmitChatAnswerRequestSchema`):
  ```json
  {
    "question_id": "uuid",
    "answer": "No, staging must enforce expiration identically to production."
  }
  ```
- **Response (`200 OK`)** (`GetChatAnswerResponseSchema`):
  ```json
  {
    "status": "delivered",
    "chat_id": "uuid",
    "question_id": "uuid"
  }
  ```
- **Error Codes**:
  - `401 TOKEN_EXPIRED` / `TOKEN_MISSING` / `TOKEN_INVALID` -> Call `POST /auth/refresh` with `credentials: 'include'` and retry.
  - `403 QUESTION_FORBIDDEN` -> Question belongs to another user or session.
  - `404 QUESTION_NOT_FOUND` -> Question expired or was already answered.
  - `422` -> Blank `answer` or `question_id`.

---

## 3. React Integration (`client/src/pages/ChatPage.jsx`)

### A. State to Add in `ChatPage.jsx`
- `activeChatId` (string | null): backend `chat_id` (from `POST /chats`) for the current review run.
- `pendingQuestion` (`{ question_id, question, timestamp } | null`): active interruption awaiting user input.
- `isSubmittingAnswer` (boolean): prevents duplicate `POST /chats/{chat_id}/answer` submissions.

### B. SSE Subscription Lifecycle
Attach an `EventSource` whenever `activeChatId` is active:

```jsx
const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5050';

useEffect(() => {
  if (!activeChatId) return;

  const es = new EventSource(`${API_BASE}/chats/${activeChatId}/events`, {
    withCredentials: true,
  });

  es.addEventListener('user_query', (event) => {
    const payload = JSON.parse(event.data);
    setPendingQuestion({
      question_id: payload.question_id,
      question: payload.question,
      timestamp: payload.timestamp,
    });
  });

  es.addEventListener('user_query_timeout', (event) => {
    const payload = JSON.parse(event.data);
    setPendingQuestion((curr) =>
      curr?.question_id === payload.question_id ? null : curr
    );
  });

  return () => es.close();
}, [activeChatId]);
```

> Note: Native `EventSource` does not expose HTTP status codes on `onerror`. If the access token expires before/during a review, pre-refresh via `POST /auth/refresh` or check `/auth/me` on `onerror` before reconnecting.

### C. Interruption UI & Free-Text Reply Submission
1. **In `.chat-stream`**: When `pendingQuestion` is non-null, render an inline interruption card showing `pendingQuestion.question` and a badge (`Awaiting Your Input`) so the user sees the exact file/symbol reference SpecGuard is asking about.
2. **In `.composer-dock`**:
   - Switch placeholder to `"Reply to SpecGuard's question..."` and button label to `"Send Reply ↑"`.
   - Keep the input **free-text only** (do not render choice buttons).
   - On submit, `POST` to `${API_BASE}/chats/${activeChatId}/answer` with `credentials: 'include'`:

```js
async function submitQueryAnswer(chatId, questionId, answer) {
  const res = await fetch(`${API_BASE}/chats/${chatId}/answer`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question_id: questionId, answer }),
  });

  if (res.status === 401) {
    const refreshRes = await fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
    });
    if (refreshRes.ok) {
      return submitQueryAnswer(chatId, questionId, answer);
    }
  }

  if (!res.ok) {
    throw new Error(`Failed to submit answer (${res.status})`);
  }
  return res.json();
}
```

3. On `200 OK`, append the user's answer into the thread message list, clear `pendingQuestion`, and keep the SSE stream open until the review finishes.
