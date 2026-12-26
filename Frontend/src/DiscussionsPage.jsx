import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUp,
  CheckCircle2,
  Hash,
  MessageSquare,
  Plus,
  Reply,
  Search,
  Send,
  Trash2,
  X,
} from "lucide-react";
import { CHAT_ROOMS } from "./data/chatRooms";
import { apiRequest } from "./lib/api";

const CATEGORIES = [
  "Hammasi",
  "Dasturlash",
  "Matematika",
  "Digital SAT",
  "IELTS",
  "Universitetlar",
  "Umumiy",
];

function normalizeRoomMessage(message) {
  const reply = message.replyToMessage;
  return {
    ...message,
    senderId: message.senderId ?? message.authorId,
    senderName: message.senderName || message.authorName || "",
    senderUsername: message.senderUsername || message.authorUsername || "",
    senderRole: message.senderRole || message.authorRole || "student",
    replyToPreview:
      message.replyToPreview ||
      (reply ? `${reply.authorName || "Foydalanuvchi"}: ${reply.body || ""}` : ""),
  };
}

function normalizeDiscussion(post) {
  return {
    ...post,
    isUpvoted: Boolean(post.isUpvoted),
    upvotesCount: Number(post.upvotesCount) || 0,
    replies: Array.isArray(post.replies)
      ? post.replies.map((reply) => ({ ...reply, authorRole: reply.authorRole || "student" }))
      : [],
  };
}

export default function DiscussionsPage({
  token,
  user,
  onMessageUser,
  activeRoomId,
  onSelectRoom,
  roomMessages,
  onRoomMessagesChange,
}) {
  const [mode, setMode] = useState("rooms");
  const [roomDraft, setRoomDraft] = useState("");
  const [replyTo, setReplyTo] = useState(null);
  const [loadedRoomId, setLoadedRoomId] = useState(null);
  const [roomError, setRoomError] = useState("");
  const roomBottomRef = useRef(null);

  const [posts, setPosts] = useState([]);
  const [category, setCategory] = useState("Hammasi");
  const [search, setSearch] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newBody, setNewBody] = useState("");
  const [newCategory, setNewCategory] = useState("Umumiy");
  const [replyDrafts, setReplyDrafts] = useState({});
  const [expandedId, setExpandedId] = useState(null);
  const [error, setError] = useState("");
  const [loadedPostsToken, setLoadedPostsToken] = useState(null);

  const activeRoom = CHAT_ROOMS.find((r) => r.id === activeRoomId) || CHAT_ROOMS[0];
  const roomLoading = loadedRoomId !== activeRoomId;
  const loading = loadedPostsToken !== token;

  useEffect(() => {
    let cancelled = false;
    apiRequest(`/api/chat/rooms/${activeRoomId}/messages`, {}, token)
      .then((data) => {
        if (!cancelled) {
          const list = Array.isArray(data?.messages) ? data.messages : [];
          onRoomMessagesChange(list.map(normalizeRoomMessage));
          setRoomError("");
          setLoadedRoomId(activeRoomId);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setRoomError(err instanceof Error ? err.message : "Xona xabarlari yuklanmadi.");
          setLoadedRoomId(activeRoomId);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [activeRoomId, token, onRoomMessagesChange]);

  useEffect(() => {
    if (mode !== "rooms") return;
    const timer = window.setInterval(() => {
      apiRequest(`/api/chat/rooms/${activeRoomId}/messages`, {}, token)
        .then((data) => {
          const list = Array.isArray(data?.messages) ? data.messages : [];
          onRoomMessagesChange(list.map(normalizeRoomMessage));
        })
        .catch((err) => {
          setRoomError(err instanceof Error ? err.message : "Xona xabarlari yangilanmadi.");
        });
    }, 8000);
    return () => window.clearInterval(timer);
  }, [mode, activeRoomId, token, onRoomMessagesChange]);

  useEffect(() => {
    if (mode === "rooms") {
      roomBottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [roomMessages.length, activeRoomId, mode]);

  useEffect(() => {
    apiRequest("/api/discussions", {}, token)
      .then((data) => {
        const list = Array.isArray(data?.discussions) ? data.discussions : [];
        const normalized = list.map(normalizeDiscussion);
        setPosts(normalized);
        if (normalized[0]) setExpandedId(normalized[0].id);
        setLoadedPostsToken(token);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Yuklab bo'lmadi.");
        setLoadedPostsToken(token);
      });
  }, [token]);

  const handleRoomSend = async (e) => {
    e.preventDefault();
    const clean = roomDraft.trim();
    if (!clean) return;
    setRoomError("");
    try {
      const created = await apiRequest(
        `/api/chat/rooms/${activeRoomId}/messages`,
        {
          method: "POST",
          body: JSON.stringify({ body: clean, replyTo: replyTo?.id || null }),
        },
        token
      );
      const message = normalizeRoomMessage(created.message);
      if (!roomMessages.some((m) => m.id === message.id)) {
        onRoomMessagesChange([...roomMessages, message]);
      }
      setRoomDraft("");
      setReplyTo(null);
    } catch (err) {
      setRoomError(err instanceof Error ? err.message : "Xabar yuborilmadi.");
    }
  };

  const handleDeleteRoomMsg = async (msgId) => {
    try {
      await apiRequest(`/api/chat/rooms/${activeRoomId}/messages/${msgId}`, { method: "DELETE" }, token);
      onRoomMessagesChange(roomMessages.filter((m) => m.id !== msgId));
    } catch (err) {
      setRoomError(err instanceof Error ? err.message : "Xabarni o'chirib bo'lmadi.");
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return posts.filter((p) => {
      if (category !== "Hammasi" && p.category !== category) return false;
      if (
        q &&
        !p.title.toLowerCase().includes(q) &&
        !p.body.toLowerCase().includes(q) &&
        !p.authorName.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [posts, category, search]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const created = await apiRequest(
        "/api/discussions",
        {
          method: "POST",
          body: JSON.stringify({
            category: newCategory,
            title: newTitle.trim(),
            body: newBody.trim(),
          }),
        },
        token
      );
      const post = normalizeDiscussion(created.discussion);
      setPosts((prev) => [post, ...prev]);
      setExpandedId(post.id);
      setShowNew(false);
      setNewTitle("");
      setNewBody("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Savol yuborilmadi.");
    }
  };

  const handleUpvote = async (postId) => {
    try {
      const data = await apiRequest(`/api/discussions/${postId}/upvote`, { method: "POST" }, token);
      const updated = normalizeDiscussion(data.discussion);
      setPosts((prev) => prev.map((p) => (p.id === postId ? updated : p)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ovoz berib bo'lmadi.");
    }
  };

  const handleReply = async (e, postId) => {
    e.preventDefault();
    const body = (replyDrafts[postId] || "").trim();
    if (!body) return;
    try {
      const response = await apiRequest(
        `/api/discussions/${postId}/reply`,
        { method: "POST", body: JSON.stringify({ body }) },
        token
      );
      const updated = normalizeDiscussion(response.discussion);
      setPosts((prev) => prev.map((p) => (p.id === postId ? updated : p)));
      setReplyDrafts((prev) => ({ ...prev, [postId]: "" }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Javob yuborilmadi.");
    }
  };

  const handleToggleSolve = async (postId) => {
    try {
      const data = await apiRequest(`/api/discussions/${postId}/solve`, { method: "POST" }, token);
      const updated = normalizeDiscussion(data.discussion);
      setPosts((prev) => prev.map((p) => (p.id === postId ? updated : p)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Savol holatini yangilab bo'lmadi.");
    }
  };

  const handleDelete = async (postId) => {
    try {
      await apiRequest(`/api/discussions/${postId}`, { method: "DELETE" }, token);
      setPosts((prev) => prev.filter((p) => p.id !== postId));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Savolni o'chirib bo'lmadi.");
    }
  };

  return (
    <div className="animate-fade-up flex flex-col gap-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium text-[#5B6CFA]">O&apos;quvchilar va ustozlar hamjamiyati</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Muhokama</h1>
          <p className="mt-1.5 text-sm text-[#98A4BC]">Fan xonalarida yozishing yoki savol-javobda masala yeching.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-[10px] bg-[#121722] p-1">
            <button
              type="button"
              onClick={() => setMode("rooms")}
              className={`rounded-[7px] px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition-colors ${
                mode === "rooms" ? "bg-[#5B6CFA] text-white" : "text-[#98A4BC] hover:text-white"
              }`}
            >
              Jonli xonalar
            </button>
            <button
              type="button"
              onClick={() => setMode("forum")}
              className={`rounded-[7px] px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition-colors ${
                mode === "forum" ? "bg-[#5B6CFA] text-white" : "text-[#98A4BC] hover:text-white"
              }`}
            >
              Savol-javob
            </button>
          </div>

          {mode === "forum" && (
            <button
              type="button"
              onClick={() => setShowNew(true)}
              className="inline-flex w-fit items-center gap-2 rounded-[10px] bg-[#10B981] px-4 py-2 text-xs font-semibold text-[#052E20] whitespace-nowrap hover:bg-[#0FA976]"
            >
              <Plus className="h-4 w-4" />
              <span>Savol berish</span>
            </button>
          )}
        </div>
      </div>

      {mode === "rooms" ? (
        <div className="grid min-h-[560px] overflow-hidden rounded-[16px] border border-[#232B3E] bg-[#121722] md:grid-cols-[260px_1fr]">
          <aside className="flex flex-col border-b border-[#232B3E] md:border-b-0 md:border-r">
            <div className="flex items-center justify-between border-b border-[#232B3E] px-4 py-3 text-xs">
              <span className="font-semibold text-[#EDF0F7]">Fan xonalari</span>
              <span className="text-[#10B981]">Avto-yangilanish</span>
            </div>
            <div className="flex gap-1 overflow-x-auto p-2 md:flex-1 md:flex-col md:overflow-y-auto">
              {CHAT_ROOMS.map((room) => {
                const isActive = room.id === activeRoom.id;
                return (
                  <button
                    key={room.id}
                    type="button"
                    onClick={() => {
                      setReplyTo(null);
                      setRoomError("");
                      onSelectRoom(room.id);
                    }}
                    className={`flex shrink-0 items-center justify-between gap-2 rounded-[10px] px-3 py-2.5 text-left text-xs transition-colors md:w-full ${
                      isActive
                        ? "bg-[#5B6CFA]/15 text-[#EDF0F7]"
                        : "text-[#98A4BC] hover:bg-[#181F2E] hover:text-[#EDF0F7]"
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <Hash className={`h-3.5 w-3.5 shrink-0 ${isActive ? "text-[#5B6CFA]" : "text-[#6B768E]"}`} />
                      <span className="truncate font-semibold">{room.name}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </aside>

          <div className="flex flex-col">
            <div className="flex items-start justify-between gap-3 border-b border-[#232B3E] px-5 py-3.5">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-bold text-[#EDF0F7]">{activeRoom.name}</h2>
                  <span className="font-mono text-xs text-[#5B6CFA]">{activeRoom.topicTag}</span>
                </div>
                <p className="mt-0.5 text-xs text-[#8F9BB3]">{activeRoom.description}</p>
              </div>
            </div>

            <div className="flex max-h-[420px] min-h-[340px] flex-1 flex-col gap-3 overflow-y-auto p-5">
              {roomLoading ? (
                <div className="my-auto text-center text-xs text-[#8F9BB3]">Yuklanmoqda...</div>
              ) : roomMessages.length === 0 ? (
                <div className="my-auto text-center text-sm text-[#8F9BB3]">
                  Bu xonada hali xabar yo&apos;q. Birinchi bo&apos;lib yozing!
                </div>
              ) : (
                roomMessages.map((msg) => {
                  const mine = msg.senderId === user.id;
                  return (
                    <div key={msg.id} className={`group flex flex-col gap-1 ${mine ? "items-end" : "items-start"}`}>
                      <div className="flex items-center gap-2 text-[11px] text-[#8F9BB3]">
                        <span className="font-semibold text-[#C2CBE0]">{msg.senderName}</span>
                        {!mine ? (
                          <button
                            type="button"
                            onClick={() => onMessageUser(msg.senderId)}
                            className="font-mono text-[#5B6CFA] hover:underline"
                          >
                            @{msg.senderUsername}
                          </button>
                        ) : (
                          <span className="font-mono text-[#6B768E]">@{msg.senderUsername}</span>
                        )}
                        <span>· {msg.senderRole === "teacher" ? "Ustoz" : "O'quvchi"}</span>
                        <span className="font-mono tabular-nums">
                          {new Date(msg.createdAt).toLocaleTimeString("uz-UZ", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>

                      <div
                        className={`max-w-[82%] rounded-[14px] px-4 py-2.5 text-sm leading-relaxed ${
                          mine ? "bg-[#5B6CFA] text-white" : "bg-[#181F2E] text-[#EDF0F7]"
                        }`}
                      >
                        {msg.replyToPreview && (
                          <div
                            className={`mb-1.5 rounded-[8px] px-2.5 py-1 text-xs ${
                              mine ? "bg-white/15 text-indigo-50" : "bg-[#0B0E14]/70 text-[#98A4BC]"
                            }`}
                          >
                            {msg.replyToPreview}
                          </div>
                        )}
                        <div className="whitespace-pre-wrap break-words">{msg.body}</div>
                      </div>

                      <div className="flex items-center gap-3 px-1 text-[11px] text-[#6B768E]">
                        <button
                          type="button"
                          onClick={() => setReplyTo(msg)}
                          className="inline-flex items-center gap-1 hover:text-[#EDF0F7]"
                        >
                          <Reply className="h-3 w-3" /> Javob berish
                        </button>
                        {mine && (
                          <button
                            type="button"
                            onClick={() => handleDeleteRoomMsg(msg.id)}
                            className="inline-flex items-center gap-1 hover:text-rose-400"
                          >
                            <Trash2 className="h-3 w-3" /> O&apos;chirish
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={roomBottomRef} />
            </div>

            {roomError && (
              <div className="px-5 pb-2 text-xs text-rose-300" role="alert">
                {roomError}
              </div>
            )}

            {replyTo && (
              <div className="flex items-center justify-between gap-2 border-t border-[#232B3E] bg-[#0E121A] px-5 py-2 text-xs text-[#98A4BC]">
                <span className="truncate">
                  Javob: <strong className="text-[#EDF0F7]">{replyTo.senderName}</strong> — {replyTo.body.slice(0, 70)}
                </span>
                <button
                  type="button"
                  aria-label="Javobni bekor qilish"
                  onClick={() => setReplyTo(null)}
                  className="text-[#8F9BB3] hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            <form onSubmit={handleRoomSend} className="flex gap-2 border-t border-[#232B3E] p-4">
              <input
                aria-label="Xona xabar matni"
                value={roomDraft}
                onChange={(e) => setRoomDraft(e.target.value)}
                placeholder={`${activeRoom.topicTag} xonasiga xabar yozing...`}
                className="flex-1 rounded-[10px] border border-[#232B3E] bg-[#0B0E14] px-4 py-2.5 text-sm text-[#EDF0F7] placeholder-[#6B768E] outline-none focus:border-[#5B6CFA]"
              />
              <button
                type="submit"
                disabled={!roomDraft.trim()}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-[10px] bg-[#5B6CFA] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#4A5BE8] disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
                <span className="hidden sm:inline">Yuborish</span>
              </button>
            </form>
          </div>
        </div>
      ) : (
        <>
          {error && (
            <p className="rounded-[10px] border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300" role="alert">
              {error}
            </p>
          )}

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-1.5">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`rounded-[8px] px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${
                    category === cat ? "bg-[#5B6CFA] text-white" : "bg-[#121722] text-[#98A4BC] hover:text-white"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B768E]" />
              <input
                aria-label="Muhokama qidirish"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Savol qidirish..."
                className="w-full rounded-[10px] border border-[#232B3E] bg-[#121722] py-2 pl-9 pr-3 text-xs text-[#EDF0F7] placeholder-[#6B768E] outline-none focus:border-[#5B6CFA]"
              />
            </div>
          </div>

          {loading ? (
            <div className="rounded-[16px] border border-[#232B3E] bg-[#121722] p-8 text-sm text-[#8F9BB3]">
              Muhokamalar yuklanmoqda...
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-[16px] border border-[#232B3E] bg-[#121722] px-6 py-12 text-center text-sm text-[#8F9BB3]">
              Bu bo&apos;limda hali savollar yo&apos;q. Birinchi bo&apos;lib yozing!
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {filtered.map((post) => {
                const upvoted = post.isUpvoted;
                const isAuthor = post.authorId === user.id;
                const expanded = expandedId === post.id;
                return (
                  <article key={post.id} className="rounded-[16px] border border-[#232B3E] bg-[#121722] p-5 sm:p-6">
                    <div className="flex items-start gap-4">
                      <button
                        type="button"
                        aria-label={`"${post.title}" ga ovoz berish`}
                        onClick={() => handleUpvote(post.id)}
                        className={`flex w-11 shrink-0 flex-col items-center rounded-[10px] border py-2 text-xs font-mono font-semibold tabular-nums transition-colors ${
                          upvoted
                            ? "border-[#5B6CFA] bg-[#5B6CFA]/15 text-[#9EA8FF]"
                            : "border-[#232B3E] bg-[#0E121A] text-[#98A4BC] hover:border-[#3A4663]"
                        }`}
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                        <span>{post.upvotesCount}</span>
                      </button>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#8F9BB3]">
                          <span className="font-medium text-[#EDF0F7]">{post.authorName}</span>
                          <span aria-hidden="true">·</span>
                          <span>{post.authorRole === "teacher" ? "Ustoz" : "O'quvchi"}</span>
                          <span aria-hidden="true">·</span>
                          <span>{post.category}</span>
                          {post.solved && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-1 font-medium text-[#10B981]">
                                <CheckCircle2 className="h-3.5 w-3.5" /> Yechim topildi
                              </span>
                            </>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => setExpandedId(expanded ? null : post.id)}
                          className="mt-1.5 text-left text-base font-bold leading-snug text-[#EDF0F7] hover:text-[#9EA8FF]"
                        >
                          {post.title}
                        </button>
                        <p className="mt-2 text-sm leading-relaxed text-[#98A4BC]">{post.body}</p>

                        <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-[#8F9BB3]">
                          <button
                            type="button"
                            onClick={() => setExpandedId(expanded ? null : post.id)}
                            className="font-medium hover:text-[#EDF0F7]"
                          >
                            {post.replies.length} ta javob {expanded ? "yashirish" : "ko'rish"}
                          </button>

                          {!isAuthor && (
                            <button
                              type="button"
                              onClick={() => onMessageUser(post.authorId)}
                              className="inline-flex items-center gap-1 hover:text-[#5B6CFA]"
                            >
                              <MessageSquare className="h-3.5 w-3.5" /> Xabar yozish
                            </button>
                          )}

                          {isAuthor && (
                            <>
                              <button type="button" onClick={() => handleToggleSolve(post.id)} className="hover:text-[#10B981]">
                                {post.solved ? "Ochiq deb belgilash" : "Yechim topildi"}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDelete(post.id)}
                                className="inline-flex items-center gap-1 hover:text-rose-400"
                              >
                                <Trash2 className="h-3.5 w-3.5" /> O&apos;chirish
                              </button>
                            </>
                          )}
                        </div>

                        {expanded && (
                          <div className="mt-5 border-t border-[#232B3E] pt-4">
                            <div className="flex flex-col gap-3">
                              {post.replies.map((rep) => (
                                <div key={rep.id} className="rounded-[12px] bg-[#0E121A] px-4 py-3">
                                  <div className="flex items-center justify-between gap-2 text-xs">
                                    <span className="font-semibold text-[#EDF0F7]">
                                      {rep.authorName}{" "}
                                      <span className="font-normal text-[#8F9BB3]">
                                        · {rep.authorRole === "teacher" ? "Ustoz" : "O'quvchi"}
                                      </span>
                                    </span>
                                    {rep.authorId !== user.id && (
                                      <button
                                        type="button"
                                        onClick={() => onMessageUser(rep.authorId)}
                                        className="text-[#5B6CFA] hover:underline"
                                      >
                                        Yozish
                                      </button>
                                    )}
                                  </div>
                                  <p className="mt-1.5 text-sm leading-relaxed text-[#C2CBE0]">{rep.body}</p>
                                </div>
                              ))}
                            </div>

                            <form onSubmit={(e) => handleReply(e, post.id)} className="mt-3 flex gap-2">
                              <input
                                aria-label="Javob yozish"
                                value={replyDrafts[post.id] || ""}
                                onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))}
                                placeholder="Maslahat yoki yechimingizni yozing..."
                                className="flex-1 rounded-[10px] border border-[#232B3E] bg-[#0B0E14] px-3.5 py-2 text-sm text-[#EDF0F7] placeholder-[#6B768E] outline-none focus:border-[#5B6CFA]"
                              />
                              <button
                                type="submit"
                                className="inline-flex shrink-0 items-center gap-1.5 rounded-[10px] bg-[#5B6CFA] px-4 py-2 text-xs font-semibold text-white hover:bg-[#4A5BE8]"
                              >
                                <Send className="h-3.5 w-3.5" />
                                <span>Yuborish</span>
                              </button>
                            </form>
                          </div>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {showNew && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
              <div className="w-full max-w-lg rounded-[18px] border border-[#232B3E] bg-[#121722] p-6">
                <div className="flex items-start justify-between">
                  <h2 className="text-lg font-bold text-[#EDF0F7]">Yangi savol yoki mavzu</h2>
                  <button
                    type="button"
                    aria-label="Modalni yopish"
                    onClick={() => setShowNew(false)}
                    className="rounded-[6px] p-1 text-[#8F9BB3] hover:bg-[#181F2E] hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <form onSubmit={handleCreate} className="mt-5 flex flex-col gap-4">
                  <div>
                    <label htmlFor="dsc-cat" className="mb-1.5 block text-xs font-medium text-[#98A4BC]">
                      Bo&apos;lim
                    </label>
                    <select
                      id="dsc-cat"
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value)}
                      className="w-full rounded-[10px] border border-[#232B3E] bg-[#0B0E14] px-3.5 py-2.5 text-sm text-[#EDF0F7] outline-none focus:border-[#5B6CFA]"
                    >
                      {CATEGORIES.filter((c) => c !== "Hammasi").map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="dsc-title" className="mb-1.5 block text-xs font-medium text-[#98A4BC]">
                      Sarlavha
                    </label>
                    <input
                      id="dsc-title"
                      required
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                      placeholder="Masalan: Integral bo'yicha ushbu masalani qanday yechish mumkin?"
                      className="w-full rounded-[10px] border border-[#232B3E] bg-[#0B0E14] px-3.5 py-2.5 text-sm text-[#EDF0F7] placeholder-[#6B768E] outline-none focus:border-[#5B6CFA]"
                    />
                  </div>
                  <div>
                    <label htmlFor="dsc-body" className="mb-1.5 block text-xs font-medium text-[#98A4BC]">
                      Batafsil
                    </label>
                    <textarea
                      id="dsc-body"
                      required
                      rows={4}
                      value={newBody}
                      onChange={(e) => setNewBody(e.target.value)}
                      placeholder="Muammo, urinishlaringiz yoki savolingizni aniq yozing..."
                      className="w-full rounded-[10px] border border-[#232B3E] bg-[#0B0E14] px-3.5 py-2.5 text-sm text-[#EDF0F7] placeholder-[#6B768E] outline-none focus:border-[#5B6CFA]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="rounded-[10px] bg-[#5B6CFA] py-2.5 text-sm font-semibold text-white hover:bg-[#4A5BE8]"
                  >
                    Muhokamaga joylash
                  </button>
                </form>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}