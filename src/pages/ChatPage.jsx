import { useEffect, useRef, useState } from 'react';
import {
  ArrowUp,
  Copy,
  GitBranch,
  GitPullRequest,
  ImagePlus,
  LogIn,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Square,
  SquarePen,
  User,
  X
} from 'lucide-react';
import SpecGuardLogo from '../components/SpecGuardLogo.jsx';
import MarkdownRenderer from '../components/MarkdownRenderer.jsx';
import BugReportList, { parseBugReports } from '../components/BugReportList.jsx';
import HeroCanvas from '../components/three/HeroCanvas.jsx';
import {
  GEMMA4_MODELS,
  createChat,
  deleteChat,
  getChat,
  getChatQuotas,
  listChats,
  streamChatMessage,
  submitChatAnswer,
  subscribeChatEvents,
  updateChat
} from '../api/specguardApi.js';
import {
  EFFORT_LEVELS,
  getEffortConfig
} from '../chat/effortQuota.js';
import { findMismatchedGitHubRepo, parseGitHubRepoUrl } from '../chat/repoScope.js';

const CHAT_REPOS_KEY = 'specguard_chat_repos_v1';
const MODEL_STORAGE = 'specguard_gemma4_model_v1';
const EFFORT_STORAGE = 'specguard_thinking_effort_v1';
const SIDEBAR_WIDTH_KEY = 'specguard_sidebar_width_v1';
const DEFAULT_SIDEBAR_WIDTH = 260;
const CHATS_PAGE_SIZE = 50;
const MAX_MESSAGE_CHARS = 32000;
const MAX_IMAGES_PER_MESSAGE = 4;
const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
const ALLOWED_IMAGE_MIME_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);

function loadChatRepos() {
  try {
    const raw = localStorage.getItem(CHAT_REPOS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveChatRepo(chatId, repo) {
  try {
    const all = loadChatRepos();
    all[chatId] = repo;
    localStorage.setItem(CHAT_REPOS_KEY, JSON.stringify(all));
  } catch {
    // ignore
  }
}

function resolveChatRepo(chat, repoMap) {
  if (!chat) return null;
  const fromServer = parseGitHubRepoUrl(chat.repo_url);
  if (fromServer) return fromServer;
  if (repoMap[chat.id]) return repoMap[chat.id];
  return parseGitHubRepoUrl(chat.title);
}

function loadSelectedModel() {
  try {
    const saved = localStorage.getItem(MODEL_STORAGE);
    if (GEMMA4_MODELS.some((m) => m.id === saved)) return saved;
  } catch {
    // ignore
  }
  return GEMMA4_MODELS[0].id;
}

function loadThinkingEffort() {
  try {
    const val = localStorage.getItem(EFFORT_STORAGE);
    if (val === 'low' || val === 'medium' || val === 'high') return val;
  } catch {
    // ignore
  }
  return 'medium';
}

function loadSidebarWidth() {
  try {
    const raw = Number(localStorage.getItem(SIDEBAR_WIDTH_KEY));
    if (Number.isFinite(raw) && raw >= 220 && raw <= 440) return raw;
  } catch {
    // ignore
  }
  return DEFAULT_SIDEBAR_WIDTH;
}

function readImageFile(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      resolve({
        id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: file.name || 'pasted-image.png',
        mimeType: file.type || 'image/png',
        dataUrl: typeof reader.result === 'string' ? reader.result : ''
      });
    };
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(file);
  });
}

function getInitials(user) {
  const src = user?.name || user?.email || 'U';
  return src
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export default function ChatPage({
  user,
  onGoHome,
  onOpenAuth,
  onOpenProfile
}) {
  const [chats, setChats] = useState([]);
  const [chatsTotal, setChatsTotal] = useState(0);
  const [loadingMoreChats, setLoadingMoreChats] = useState(false);
  const [chatRepos, setChatRepos] = useState(loadChatRepos);
  const [activeChatId, setActiveChatId] = useState(null);
  const [messagesByChat, setMessagesByChat] = useState({});
  const [loadingChats, setLoadingChats] = useState(false);
  const [quotas, setQuotas] = useState(null);

  const [repoUrlInput, setRepoUrlInput] = useState('');
  const [repoUrlError, setRepoUrlError] = useState('');
  const [creatingRepoChat, setCreatingRepoChat] = useState(false);

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [sidebarWidth, setSidebarWidth] = useState(loadSidebarWidth);
  const [isResizing, setIsResizing] = useState(false);

  const [selectedModel, setSelectedModel] = useState(loadSelectedModel);
  const [thinkingEffort, setThinkingEffort] = useState(loadThinkingEffort);

  const [pendingImages, setPendingImages] = useState([]);
  const [isDragOver, setIsDragOver] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [composerValue, setComposerValue] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [copiedMsgId, setCopiedMsgId] = useState(null);
  const [notice, setNotice] = useState('');

  // Live query_user interruption state
  const [pendingQuestion, setPendingQuestion] = useState(null);
  const [isSubmittingAnswer, setIsSubmittingAnswer] = useState(false);

  const streamRef = useRef(null);
  const textareaRef = useRef(null);
  const searchInputRef = useRef(null);
  const repoInputRef = useRef(null);
  const fileInputRef = useRef(null);
  const abortRef = useRef(null);

  useEffect(() => () => abortRef.current?.abort(), []);

  useEffect(() => {
    try {
      localStorage.setItem(MODEL_STORAGE, selectedModel);
    } catch {
      // ignore
    }
  }, [selectedModel]);

  useEffect(() => {
    try {
      localStorage.setItem(EFFORT_STORAGE, thinkingEffort);
    } catch {
      // ignore
    }
  }, [thinkingEffort]);

  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_WIDTH_KEY, String(sidebarWidth));
    } catch {
      // ignore
    }
  }, [sidebarWidth]);

  // Load chats and quotas from FastAPI when signed in
  useEffect(() => {
    if (!user) {
      setChats([]);
      setChatsTotal(0);
      setQuotas(null);
      setActiveChatId(null);
      setMessagesByChat({});
      return;
    }
    setLoadingChats(true);
    listChats({ limit: CHATS_PAGE_SIZE, offset: 0 })
      .then((res) => {
        setChats(res.items || []);
        setChatsTotal(Number(res.total) || 0);
      })
      .catch((err) => {
        setNotice(err?.message || 'Unable to load chats from backend.');
      })
      .finally(() => setLoadingChats(false));

    getChatQuotas()
      .then((q) => setQuotas(q))
      .catch(() => setQuotas(null));
  }, [user]);

  // Subscribe to SSE query_user events for the active chat
  useEffect(() => {
    if (!user || !activeChatId) {
      setPendingQuestion(null);
      return undefined;
    }
    const unsubscribe = subscribeChatEvents(activeChatId, {
      onUserQuery: (payload) => {
        setPendingQuestion({
          question_id: payload.question_id,
          question: payload.question,
          timestamp: payload.timestamp
        });
      },
      onTimeout: (payload) => {
        setPendingQuestion((curr) => (curr?.question_id === payload.question_id ? null : curr));
      }
    });
    return unsubscribe;
  }, [user, activeChatId]);

  const activeChat = chats.find((c) => c.id === activeChatId) || null;
  const activeMessages = activeChatId ? messagesByChat[activeChatId] || [] : [];
  const activeRepo = resolveChatRepo(activeChat, chatRepos);

  useEffect(() => {
    if (streamRef.current) {
      streamRef.current.scrollTop = streamRef.current.scrollHeight;
    }
  }, [activeChatId, activeMessages, pendingQuestion]);

  const startSidebarResize = (e) => {
    if (sidebarCollapsed) return;
    e.preventDefault();
    setIsResizing(true);
    document.body.style.userSelect = 'none';
    const startX = e.clientX;
    const startW = sidebarWidth;

    const onMove = (moveEvent) => {
      const next = Math.min(440, Math.max(220, startW + (moveEvent.clientX - startX)));
      setSidebarWidth(next);
    };
    const onUp = () => {
      setIsResizing(false);
      document.body.style.userSelect = '';
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const handleImageFiles = async (fileList) => {
    const files = Array.from(fileList || []).filter((f) => f.type && f.type.startsWith('image/'));
    if (files.length === 0) return;

    const validFiles = [];
    for (const f of files) {
      if (!ALLOWED_IMAGE_MIME_TYPES.has(f.type)) {
        setNotice(`Unsupported image type (${f.type}). Allowed: PNG, JPEG, WEBP, GIF.`);
        continue;
      }
      if (f.size > MAX_IMAGE_BYTES) {
        setNotice(`"${f.name}" exceeds the 4 MB image limit.`);
        continue;
      }
      validFiles.push(f);
    }

    const availableSlots = Math.max(0, MAX_IMAGES_PER_MESSAGE - pendingImages.length);
    if (validFiles.length > availableSlots) {
      setNotice(`Maximum ${MAX_IMAGES_PER_MESSAGE} images per message.`);
    }
    const toLoad = validFiles.slice(0, availableSlots);
    if (toLoad.length === 0) return;

    const loaded = (await Promise.all(toLoad.map(readImageFile))).filter((item) => item && item.dataUrl);
    if (loaded.length > 0) {
      setPendingImages((prev) => [...prev, ...loaded]);
    }
  };

  const handlePaste = async (e) => {
    const items = Array.from(e.clipboardData?.items || []);
    const imageFiles = items
      .filter((item) => item.type && item.type.startsWith('image/'))
      .map((item) => item.getAsFile())
      .filter(Boolean);
    if (imageFiles.length > 0) {
      e.preventDefault();
      await handleImageFiles(imageFiles);
    }
  };

  const handleSelectChat = async (chat) => {
    abortRef.current?.abort();
    setIsStreaming(false);
    setPendingQuestion(null);
    setNotice('');
    setActiveChatId(chat.id);
    if (chat.model) setSelectedModel(chat.model);
    if (chat.thinking_level) setThinkingEffort(chat.thinking_level);

    if (!messagesByChat[chat.id]) {
      try {
        const detail = await getChat(chat.id);
        setMessagesByChat((prev) => ({
          ...prev,
          [chat.id]: (detail.messages || []).map((m) => ({
            id: m.id,
            role: m.role === 'model' ? 'assistant' : m.role,
            content: m.content
          }))
        }));
      } catch (err) {
        setNotice(err?.message || 'Failed to load chat messages.');
      }
    }
  };

  const handleCreateRepoChat = async (e) => {
    e.preventDefault();
    setRepoUrlError('');
    setNotice('');

    if (!user) {
      onOpenAuth('login');
      return;
    }

    const parsed = parseGitHubRepoUrl(repoUrlInput);
    if (!parsed) {
      setRepoUrlError('Enter a valid GitHub repository URL (e.g., https://github.com/owner/repo).');
      return;
    }

    setCreatingRepoChat(true);
    try {
      const created = await createChat({
        title: parsed.fullName,
        thinking_level: thinkingEffort,
        model: selectedModel,
        repo_url: parsed.url
      });
      saveChatRepo(created.id, parsed);
      setChatRepos((prev) => ({ ...prev, [created.id]: parsed }));
      setChats((prev) => [created, ...prev]);
      setChatsTotal((prev) => prev + 1);
      setMessagesByChat((prev) => ({ ...prev, [created.id]: [] }));
      setActiveChatId(created.id);
      setRepoUrlInput('');
      setTimeout(() => textareaRef.current?.focus(), 40);
    } catch (err) {
      setRepoUrlError(err?.message || 'Failed to create repository chat.');
    } finally {
      setCreatingRepoChat(false);
    }
  };

  const handleModelChange = async (nextModel) => {
    setSelectedModel(nextModel);
    if (activeChatId) {
      try {
        const updated = await updateChat(activeChatId, { model: nextModel });
        setChats((prev) => prev.map((c) => (c.id === activeChatId ? updated : c)));
      } catch {
        // ignore update error
      }
    }
  };

  const handleEffortChange = async (nextEffort) => {
    setThinkingEffort(nextEffort);
    setNotice('');
    if (activeChatId) {
      try {
        const updated = await updateChat(activeChatId, { thinking_level: nextEffort });
        setChats((prev) => prev.map((c) => (c.id === activeChatId ? updated : c)));
      } catch {
        // ignore update error
      }
    }
  };

  const currentEffortCfg = getEffortConfig(thinkingEffort);

  const sendPrompt = async (text) => {
    const clean = text.trim();
    const imagesToSend = [...pendingImages];

    // If Gemma is awaiting a free-text query_user answer, route reply to /chats/{id}/answer
    if (pendingQuestion && activeChatId) {
      if (!clean || isSubmittingAnswer) return;
      const askedQuestion = pendingQuestion.question;
      setIsSubmittingAnswer(true);
      setNotice('');
      try {
        await submitChatAnswer(activeChatId, {
          question_id: pendingQuestion.question_id,
          answer: clean
        });
        setComposerValue('');
        if (textareaRef.current) textareaRef.current.style.height = 'auto';
        setMessagesByChat((prev) => ({
          ...prev,
          [activeChatId]: [
            ...(prev[activeChatId] || []),
            {
              id: `q-${Date.now()}`,
              role: 'assistant',
              model: selectedModel,
              effort: currentEffortCfg.label,
              content: askedQuestion
            },
            {
              id: `ans-${Date.now() + 1}`,
              role: 'user',
              content: clean
            }
          ]
        }));
        setPendingQuestion(null);
      } catch (err) {
        setNotice(err?.message || 'Failed to submit answer.');
      } finally {
        setIsSubmittingAnswer(false);
      }
      return;
    }

    if ((!clean && imagesToSend.length === 0) || isStreaming) return;
    setNotice('');

    if (!user) {
      onOpenAuth('login');
      return;
    }

    if (!activeChatId || !activeRepo) {
      setRepoUrlError('Enter a GitHub repository URL above before sending a message.');
      repoInputRef.current?.focus();
      return;
    }

    const mismatchedRepo = findMismatchedGitHubRepo(clean, activeRepo);
    if (mismatchedRepo) {
      setNotice(
        `This chat is locked to ${activeRepo.fullName}. Click "New chat" to review pull requests from ${mismatchedRepo}.`
      );
      return;
    }

    const baseText =
      clean || `Review the attached screenshot(s) for ${activeRepo.fullName}.`;
    const scopePrefix =
      clean && activeMessages.length === 0 && !clean.toLowerCase().includes(activeRepo.fullName.toLowerCase())
        ? `[Repository: ${activeRepo.url}]\n\n`
        : '';
    const outgoingContent = clean ? `${scopePrefix}${clean}` : '';

    if (outgoingContent.length > MAX_MESSAGE_CHARS) {
      setNotice(
        `Message is ${outgoingContent.length.toLocaleString()} characters (limit is ${MAX_MESSAGE_CHARS.toLocaleString()}). Shorten the diff or paste a GitHub PR link.`
      );
      return;
    }

    const imagePayloads = imagesToSend.map((img) => ({
      name: img.name,
      mime_type: img.mimeType,
      data_base64: img.dataUrl
    }));

    setPendingImages([]);
    setComposerValue('');
    if (textareaRef.current) textareaRef.current.style.height = 'auto';

    const userMsg = {
      id: `u-${Date.now()}`,
      role: 'user',
      images: imagesToSend,
      content: baseText
    };
    const assistantId = `a-${Date.now() + 1}`;
    const placeholderMsg = {
      id: assistantId,
      role: 'assistant',
      model: selectedModel,
      effort: currentEffortCfg.label,
      streaming: true,
      content: ''
    };

    setMessagesByChat((prev) => ({
      ...prev,
      [activeChatId]: [...(prev[activeChatId] || []), userMsg, placeholderMsg]
    }));

    setIsStreaming(true);
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      let accumulated = '';
      await streamChatMessage(activeChatId, outgoingContent, {
        signal: controller.signal,
        images: imagePayloads,
        onChunk: (chunkText) => {
          accumulated += chunkText;
          setMessagesByChat((prev) => ({
            ...prev,
            [activeChatId]: (prev[activeChatId] || []).map((m) =>
              m.id === assistantId ? { ...m, content: accumulated } : m
            )
          }));
        },
        onDone: (donePayload) => {
          setMessagesByChat((prev) => ({
            ...prev,
            [activeChatId]: (prev[activeChatId] || []).map((m) =>
              m.id === assistantId
                ? {
                    ...m,
                    id: donePayload.message_id || assistantId,
                    content: donePayload.content || accumulated,
                    parsed: donePayload.parsed || null,
                    streaming: false
                  }
                : m
            )
          }));
          getChatQuotas().then((q) => setQuotas(q)).catch(() => {});
        },
        onError: (errPayload) => {
          setMessagesByChat((prev) => ({
            ...prev,
            [activeChatId]: (prev[activeChatId] || []).map((m) =>
              m.id === assistantId
                ? {
                    ...m,
                    content: errPayload?.message || 'Failed to generate response.',
                    streaming: false,
                    error: true
                  }
                : m
            )
          }));
        }
      });

      // Ensure streaming flag clears if stream closed without explicit done
      setMessagesByChat((prev) => ({
        ...prev,
        [activeChatId]: (prev[activeChatId] || []).map((m) =>
          m.id === assistantId && m.streaming ? { ...m, streaming: false } : m
        )
      }));
    } catch (err) {
      const aborted = err?.name === 'AbortError';
      if (!aborted && err?.status === 429) {
        setMessagesByChat((prev) => ({
          ...prev,
          [activeChatId]: (prev[activeChatId] || []).filter(
            (m) => m.id !== userMsg.id && m.id !== assistantId
          )
        }));
        setNotice(err.message);
      } else {
        setMessagesByChat((prev) => ({
          ...prev,
          [activeChatId]: (prev[activeChatId] || []).map((m) =>
            m.id === assistantId
              ? {
                  ...m,
                  content: aborted ? 'Generation stopped.' : err?.message || 'Request failed.',
                  streaming: false,
                  error: !aborted
                }
              : m
          )
        }));
      }
    } finally {
      abortRef.current = null;
      setIsStreaming(false);
    }
  };

  const handleStopStreaming = () => {
    abortRef.current?.abort();
  };

  const handleNewChat = () => {
    abortRef.current?.abort();
    setIsStreaming(false);
    setActiveChatId(null);
    setPendingQuestion(null);
    setPendingImages([]);
    setRepoUrlInput('');
    setRepoUrlError('');
    setNotice('');
    setTimeout(() => repoInputRef.current?.focus(), 40);
  };

  const handleDeleteChat = async (chatId) => {
    try {
      await deleteChat(chatId);
      setChats((prev) => prev.filter((item) => item.id !== chatId));
      setChatsTotal((prev) => Math.max(0, prev - 1));
      setMessagesByChat((prev) => {
        const next = { ...prev };
        delete next[chatId];
        return next;
      });
      if (activeChatId === chatId) setActiveChatId(null);
    } catch (err) {
      setNotice(err?.message || 'Unable to delete chat.');
    }
  };

  const handleLoadMoreChats = async () => {
    if (loadingMoreChats || chats.length >= chatsTotal) return;
    setLoadingMoreChats(true);
    try {
      const res = await listChats({ limit: CHATS_PAGE_SIZE, offset: chats.length });
      const nextItems = res.items || [];
      setChats((prev) => {
        const seen = new Set(prev.map((c) => c.id));
        return [...prev, ...nextItems.filter((c) => !seen.has(c.id))];
      });
      setChatsTotal(Number(res.total) || 0);
    } catch (err) {
      setNotice(err?.message || 'Unable to load more chats.');
    } finally {
      setLoadingMoreChats(false);
    }
  };

  const filteredChats = chats.filter((c) =>
    (c.title || '').toLowerCase().includes(searchQuery.trim().toLowerCase())
  );

  const composerDisabled = !activeChatId && !pendingQuestion;

  return (
    <div className="chat-shell">
      {/* Claude-Style Resizable & Collapsible Sidebar */}
      <aside
        className={`chat-sidebar ${sidebarCollapsed ? 'collapsed' : ''} ${isResizing ? 'resizing' : ''}`}
        style={!sidebarCollapsed ? { width: `${sidebarWidth}px` } : undefined}
        aria-label="Conversations"
      >
        {sidebarCollapsed ? (
          <div className="sidebar-rail">
            <div className="sidebar-rail-top">
              <button
                type="button"
                className="rail-icon-btn"
                title="SpecGuard Home"
                onClick={onGoHome}
              >
                <SpecGuardLogo size={20} />
              </button>
              <button
                type="button"
                className="rail-icon-btn"
                title="Expand sidebar"
                onClick={() => setSidebarCollapsed(false)}
              >
                <PanelLeftOpen size={17} />
              </button>
            </div>

            <div className="sidebar-rail-nav">
              <button
                type="button"
                className="rail-icon-btn"
                title="New chat"
                onClick={handleNewChat}
              >
                <SquarePen size={17} />
              </button>
              <button
                type="button"
                className="rail-icon-btn"
                title="Search chats"
                onClick={() => {
                  setSidebarCollapsed(false);
                  setTimeout(() => searchInputRef.current?.focus(), 60);
                }}
              >
                <Search size={17} />
              </button>
            </div>

            <div className="sidebar-rail-bottom">
              <button
                type="button"
                className="rail-icon-btn"
                title={user ? 'Profile' : 'Sign in'}
                onClick={() => (user ? onOpenProfile() : onOpenAuth('login'))}
              >
                <User size={16} />
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="sidebar-top">
              <a
                href="/"
                className="brand-link"
                onClick={(e) => {
                  e.preventDefault();
                  onGoHome();
                }}
              >
                <SpecGuardLogo size={20} />
                <span className="sidebar-brand-text">SpecGuard</span>
              </a>
              <button
                type="button"
                className="rail-icon-btn"
                title="Collapse sidebar"
                onClick={() => setSidebarCollapsed(true)}
              >
                <PanelLeftClose size={17} />
              </button>
            </div>

            <div className="sidebar-controls">
              <button type="button" className="sidebar-nav-btn" onClick={handleNewChat}>
                <SquarePen size={15} />
                <span>New chat</span>
              </button>

              <div className="sidebar-search-wrap">
                <Search size={14} className="sidebar-search-icon" />
                <input
                  ref={searchInputRef}
                  type="text"
                  className="sidebar-search"
                  placeholder="Search chats..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>

            <div className="thread-list-scroll">
              <div className="thread-group-label">Recents</div>
              {loadingChats ? (
                <div className="thread-empty-note">Loading chats...</div>
              ) : filteredChats.length === 0 ? (
                <div className="thread-empty-note">
                  {user ? 'No recent chats yet.' : 'Sign in to view your repo chats.'}
                </div>
              ) : (
                filteredChats.map((c) => {
                  const r = resolveChatRepo(c, chatRepos);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      className={`thread-item ${c.id === activeChatId ? 'active' : ''}`}
                      onClick={() => handleSelectChat(c)}
                    >
                      <span className="thread-item-body">
                        <span className="thread-title-text">{c.title}</span>
                        {r && <span className="thread-repo-sub">{r.fullName}</span>}
                      </span>
                      <span
                        className="thread-del-btn"
                        title="Delete chat"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteChat(c.id);
                        }}
                      >
                        <X size={13} />
                      </span>
                    </button>
                  );
                })
              )}
              {!loadingChats && chats.length < chatsTotal && !searchQuery.trim() && (
                <button
                  type="button"
                  className="sidebar-nav-btn"
                  style={{ justifyContent: 'center', marginTop: '6px' }}
                  disabled={loadingMoreChats}
                  onClick={handleLoadMoreChats}
                >
                  {loadingMoreChats ? 'Loading...' : `Load more (${chatsTotal - chats.length})`}
                </button>
              )}
            </div>

            <div className="sidebar-footer">
              {user ? (
                <button type="button" className="sidebar-profile-btn" onClick={onOpenProfile}>
                  <span className="avatar-circle sm">{getInitials(user)}</span>
                  <span className="sidebar-profile-meta">
                    <span className="sidebar-profile-name">{user.name}</span>
                    <span className="sidebar-profile-email">{user.email}</span>
                  </span>
                </button>
              ) : (
                <button type="button" className="sidebar-profile-btn" onClick={() => onOpenAuth('login')}>
                  <LogIn size={15} />
                  <span>Sign in / Register</span>
                </button>
              )}
            </div>

            <div
              className={`sidebar-resizer ${isResizing ? 'active' : ''}`}
              onPointerDown={startSidebarResize}
              onDoubleClick={() => setSidebarWidth(DEFAULT_SIDEBAR_WIDTH)}
              title="Drag to resize sidebar (double-click to reset)"
            />
          </>
        )}
      </aside>

      {/* Center Workspace */}
      <section className="chat-main">
        <HeroCanvas
          className={`chat-space-canvas ${activeMessages.length > 0 ? 'dimmed' : ''}`}
          variant="chat"
          mode={isStreaming ? 'thinking' : 'idle'}
          scrollContainerRef={streamRef}
        />
        <header className="chat-topbar">
          <div className="topbar-left">
            <a
              href="/"
              className="topbar-logo-link"
              title="SpecGuard Home"
              onClick={(e) => {
                e.preventDefault();
                onGoHome();
              }}
            >
              <SpecGuardLogo size={22} />
            </a>
            {activeRepo && (
              <a
                href={activeRepo.url}
                target="_blank"
                rel="noreferrer"
                className="repo-scope-pill"
                title={`This chat only reviews PRs for ${activeRepo.fullName}`}
              >
                <GitPullRequest size={13} />
                <span>{activeRepo.fullName}</span>
              </a>
            )}
          </div>

          <div className="topbar-right">
            <select
              className="model-select"
              aria-label="Select Gemma 4 Model"
              value={selectedModel}
              onChange={(e) => handleModelChange(e.target.value)}
            >
              {GEMMA4_MODELS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label} ({m.id})
                </option>
              ))}
            </select>

            <div className="effort-slider-control" aria-label="Thinking Effort">
              <div className="effort-slider-meta">
                <span className="effort-title">Thinking</span>
                {quotas?.[thinkingEffort] && (
                  <span style={{ fontSize: '11px', color: 'var(--sg-text-muted)', marginLeft: '6px' }}>
                    {quotas[thinkingEffort].remaining}/{quotas[thinkingEffort].limit}
                  </span>
                )}
              </div>
              <div className="effort-labels">
                {EFFORT_LEVELS.map((lvl) => (
                  <button
                    key={lvl.id}
                    type="button"
                    aria-pressed={thinkingEffort === lvl.id}
                    className={`effort-step-btn ${thinkingEffort === lvl.id ? 'active' : ''}`}
                    onClick={() => handleEffortChange(lvl.id)}
                  >
                    {lvl.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </header>

        <div className="chat-stream" ref={streamRef}>
          <div className="chat-stream-inner">
            {!activeChat ? (
              <div className="chat-welcome">
                <h1>SpecGuard AI</h1>
                <p>
                  Enter a GitHub repository URL to start a new review session. Each chat is scoped exclusively to that
                  repository&apos;s pull requests.
                </p>

                <div className="repo-setup-card">
                  <div className="repo-setup-head">
                    <GitBranch size={16} className="text-accent" />
                    <span>GitHub Repository URL</span>
                  </div>

                  {!user ? (
                    <div className="repo-auth-gate">
                      <p className="repo-setup-hint">
                        Sign in to your SpecGuard account to create a repository-scoped PR review chat.
                      </p>
                      <button type="button" className="sg-btn-primary sg-btn-sm" onClick={() => onOpenAuth('login')}>
                        Sign in to continue
                      </button>
                    </div>
                  ) : (
                    <form className="repo-setup-form" onSubmit={handleCreateRepoChat}>
                      <input
                        ref={repoInputRef}
                        type="text"
                        className="repo-setup-input"
                        value={repoUrlInput}
                        onChange={(e) => {
                          setRepoUrlInput(e.target.value);
                          if (repoUrlError) setRepoUrlError('');
                        }}
                        placeholder="https://github.com/owner/repo"
                      />
                      <button
                        type="submit"
                        className="sg-btn-primary sg-btn-sm"
                        disabled={creatingRepoChat}
                      >
                        {creatingRepoChat ? 'Starting...' : 'Start PR Review'}
                      </button>
                    </form>
                  )}

                  {repoUrlError && <div className="repo-setup-error">{repoUrlError}</div>}
                  <p className="repo-setup-hint">
                    This chat will only review pull requests for the repository you enter.
                  </p>
                </div>
              </div>
            ) : activeMessages.length === 0 && !pendingQuestion ? (
              <div className="repo-locked-empty">
                <div className="repo-scope-pill">
                  <GitPullRequest size={14} />
                  <span>{activeRepo?.fullName}</span>
                </div>
                <h2>Ready to review pull requests for {activeRepo?.fullName}</h2>
                <p>
                  Paste a pull request link or diff from <code>{activeRepo?.fullName}</code> below to begin.
                </p>
              </div>
            ) : (
              activeMessages.map((msg) => {
                if (msg.role === 'user') {
                  return (
                    <div key={msg.id} className="msg-user">
                      {msg.images?.length > 0 && (
                        <div className="msg-images-grid">
                          {msg.images.map((img) => (
                            <img
                              key={img.id}
                              src={img.dataUrl}
                              alt={img.name}
                              className="msg-image-thumb"
                            />
                          ))}
                        </div>
                      )}
                      <div>{msg.content}</div>
                    </div>
                  );
                }

                const bugReports = parseBugReports(msg.content, msg.parsed);

                return (
                  <div key={msg.id} className="msg-assistant">
                    <div className="assistant-badge-row">
                      <SpecGuardLogo size={18} />
                      <span>SpecGuard</span>
                      <span className="assistant-model-meta">
                        · {msg.model || selectedModel} · {msg.effort || currentEffortCfg.label}
                      </span>
                    </div>

                    {msg.streaming ? (
                      <div className="msg-loading">
                        {msg.content
                          ? `Reviewing ${activeRepo?.fullName || 'pull request'}...`
                          : `Generating review with ${msg.model || selectedModel}...`}
                      </div>
                    ) : msg.error ? (
                      <div className="msg-error">{msg.content}</div>
                    ) : bugReports ? (
                      <BugReportList reports={bugReports} />
                    ) : (
                      <MarkdownRenderer content={msg.content || ''} />
                    )}

                    {!msg.streaming && !msg.error && msg.content && (
                      <div className="msg-actions">
                        <button
                          type="button"
                          className="icon-btn"
                          onClick={() => {
                            navigator.clipboard?.writeText(msg.content || '').catch(() => {});
                            setCopiedMsgId(msg.id);
                            setTimeout(() => setCopiedMsgId(null), 1200);
                          }}
                        >
                          <Copy size={12} />
                          <span>{copiedMsgId === msg.id ? 'Copied' : 'Copy'}</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}

            {pendingQuestion && (
              <div className="query-interrupt-card">
                <div className="query-interrupt-head">
                  <span className="query-interrupt-badge">Awaiting Your Input</span>
                </div>
                <p className="query-interrupt-text">{pendingQuestion.question}</p>
              </div>
            )}
          </div>
        </div>

        {/* Clean Composer with Image Upload + Clipboard Paste + Drag & Drop */}
        <div className="composer-dock">
          <div className="composer-inner">
            {notice && (
              <div className="quota-banner">
                <span>{notice}</span>
                {!user ? (
                  <button
                    type="button"
                    className="sg-btn-secondary sg-btn-sm"
                    onClick={() => onOpenAuth('login')}
                  >
                    Sign in
                  </button>
                ) : (
                  <button
                    type="button"
                    className="icon-btn icon-btn-xs"
                    aria-label="Dismiss notice"
                    onClick={() => setNotice('')}
                  >
                    <X size={12} />
                  </button>
                )}
              </div>
            )}

            <div
              className={`composer-box ${isDragOver ? 'drag-active' : ''} ${composerDisabled ? 'disabled' : ''}`}
              onDragOver={(e) => {
                if (composerDisabled) return;
                e.preventDefault();
                setIsDragOver(true);
              }}
              onDragLeave={() => setIsDragOver(false)}
              onDrop={async (e) => {
                if (composerDisabled) return;
                e.preventDefault();
                setIsDragOver(false);
                await handleImageFiles(e.dataTransfer?.files);
              }}
            >
              {pendingImages.length > 0 && (
                <div className="image-preview-row">
                  {pendingImages.map((img, idx) => (
                    <div key={img.id} className="image-preview-chip">
                      <img src={img.dataUrl} alt={img.name} className="image-preview-thumb" />
                      <span className="image-preview-name">{img.name}</span>
                      <button
                        type="button"
                        className="image-remove-btn"
                        title="Remove image"
                        onClick={() =>
                          setPendingImages((prev) => prev.filter((_, i) => i !== idx))
                        }
                      >
                        <X size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                className="composer-file-input"
                onChange={async (e) => {
                  await handleImageFiles(e.target.files);
                  e.target.value = '';
                }}
              />

              <textarea
                ref={textareaRef}
                className="composer-textarea"
                disabled={composerDisabled}
                placeholder={
                  pendingQuestion
                    ? "Reply to SpecGuard's question..."
                    : composerDisabled
                      ? 'Enter a GitHub repository URL above to start this chat...'
                      : `Paste a PR link or diff from ${activeRepo?.fullName || 'this repository'}...`
                }
                value={composerValue}
                onPaste={handlePaste}
                onChange={(e) => {
                  setComposerValue(e.target.value);
                  e.target.style.height = 'auto';
                  e.target.style.height = `${Math.min(e.target.scrollHeight, 180)}px`;
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    sendPrompt(composerValue);
                  }
                }}
              />

              <div className="composer-toolbar">
                <div className="composer-left-tools">
                  <button
                    type="button"
                    className="icon-btn icon-btn-sm"
                    disabled={composerDisabled || Boolean(pendingQuestion)}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <ImagePlus size={14} />
                    <span>Attach Image</span>
                  </button>
                  <span className="composer-hint">Paste or drop images · Enter to send</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  {isStreaming && (
                    <button
                      type="button"
                      className="sg-btn-secondary sg-btn-sm"
                      onClick={handleStopStreaming}
                    >
                      <Square size={12} />
                      <span>Stop</span>
                    </button>
                  )}
                  {(pendingQuestion || !isStreaming) && (
                    <button
                      type="button"
                      className="sg-btn-primary sg-btn-sm"
                      disabled={
                        composerDisabled ||
                        isSubmittingAnswer ||
                        (Boolean(pendingQuestion) && !composerValue.trim())
                      }
                      onClick={() => sendPrompt(composerValue)}
                    >
                      <span>
                        {pendingQuestion
                          ? isSubmittingAnswer
                            ? 'Sending...'
                            : 'Send Reply'
                          : 'Send'}
                      </span>
                      <ArrowUp size={13} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
