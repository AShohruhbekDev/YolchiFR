import { useEffect, useMemo, useRef, useState } from "react";
import { AtSign, Search, Send } from "lucide-react";
import { apiRequest } from "./lib/api";

function normalizeDirectoryUser(user) {
  return {
    ...user,
    fullName: user.fullName || user.username || "",
    specialization: user.specialization || user.headline || "",
    interestField: user.interestField || "",
  };
}

function normalizeMessage(message) {
  return {
    ...message,
    recipientId: message.recipientId ?? message.receiverId,
  };
}

export default function MessagesPage({
  token,
  user,
  initialPeerId,
  messages,
  onMessagesChanged,
}) {
  const [directory, setDirectory] = useState([]);
  const [directoryError, setDirectoryError] = useState("");
  const [peerSearch, setPeerSearch] = useState("");
  const [usernameLookup, setUsernameLookup] = useState("");
  const [lookupError, setLookupError] = useState("");
  const [selectedPeerId, setSelectedPeerId] = useState(null);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    setDirectoryError("");
    apiRequest("/api/auth/directory", {}, token)
      .then((data) => {
        if (!cancelled) {
          const list = Array.isArray(data?.users) ? data.users : [];
          setDirectory(list.filter((peer) => String(peer.id) !== String(user.id)).map(normalizeDirectoryUser));
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setDirectoryError(err instanceof Error ? err.message : "Foydalanuvchilar ro'yxati yuklanmadi.");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [token, user.id]);

  const activePeerId =
    selectedPeerId ||
    initialPeerId ||
    directory.find((peer) => messages.some((message) => message.senderId === peer.id || message.recipientId === peer.id))
      ?.id ||
    directory[0]?.id ||
    null;

  useEffect(() => {
    if (!activePeerId) return;
    const hasUnread = messages.some(
      (m) => m.senderId === activePeerId && m.recipientId === user.id && !m.read
    );
    if (hasUnread) {
      apiRequest(`/api/messages/${activePeerId}/read`, { method: "POST" }, token)
        .then(() => {
          onMessagesChanged((current) =>
            current.map((m) =>
              m.senderId === activePeerId && m.recipientId === user.id ? { ...m, read: true } : m
            )
          );
        })
        .catch((err) => setError(err instanceof Error ? err.message : "Xabarni o'qilgan deb belgilab bo'lmadi."));
    }
  }, [activePeerId, messages, token, user.id, onMessagesChanged]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activePeerId, messages.length]);

  const filteredDirectory = useMemo(() => {
    const q = peerSearch.trim().toLowerCase();
    return directory
      .filter(
        (u) =>
          !q ||
          u.fullName.toLowerCase().includes(q) ||
          u.username.toLowerCase().includes(q) ||
          (u.specialization || "").toLowerCase().includes(q) ||
          (u.interestField || "").toLowerCase().includes(q)
      )
      .sort((a, b) => {
        const aLast =
          messages.filter((m) => m.senderId === a.id || m.recipientId === a.id).slice(-1)[0]?.createdAt || "";
        const bLast =
          messages.filter((m) => m.senderId === b.id || m.recipientId === b.id).slice(-1)[0]?.createdAt || "";
        return bLast.localeCompare(aLast);
      });
  }, [directory, peerSearch, messages]);

  const activePeer = directory.find((u) => u.id === activePeerId) || null;
  const thread = useMemo(
    () =>
      messages
        .filter(
          (m) =>
            (m.senderId === user.id && m.recipientId === activePeerId) ||
            (m.senderId === activePeerId && m.recipientId === user.id)
        )
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    [messages, user.id, activePeerId]
  );

  const handleLookup = async (e) => {
    e.preventDefault();
    const clean = usernameLookup.trim().replace(/^@/, "");
    if (!clean) return;
    setLookupError("");
    try {
      const response = await apiRequest(
        `/api/auth/users/${encodeURIComponent(clean)}`,
        {},
        token
      );
      const found = normalizeDirectoryUser(response.user);
      setDirectory((prev) => (prev.some((u) => u.id === found.id) ? prev : [found, ...prev]));
      setSelectedPeerId(found.id);
      setUsernameLookup("");
    } catch (err) {
      setLookupError(err instanceof Error ? err.message : "Foydalanuvchi topilmadi.");
    }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    const clean = draft.trim();
    if (!clean || !activePeerId) return;
    setError("");
    setSending(true);
    try {
      const sent = await apiRequest(
        "/api/messages",
        {
          method: "POST",
          body: JSON.stringify({ receiverId: activePeerId, body: clean }),
        },
        token
      );
      const message = normalizeMessage(sent.message);
      if (!messages.some((m) => m.id === message.id)) {
        onMessagesChanged([...messages, message]);
      }
      setDraft("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Xabar yuborilmadi.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="animate-fade-up flex flex-col gap-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium text-[#10B981]">Shaxsiy yozishmalar · Avto-yangilanish</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Xabarlar</h1>
        </div>

        <form onSubmit={handleLookup} className="flex items-center gap-2">
          <div className="relative">
            <AtSign className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6B768E]" />
            <input
              aria-label="Foydalanuvchi nomi bo'yicha chat boshlash"
              value={usernameLookup}
              onChange={(e) => setUsernameLookup(e.target.value)}
              placeholder="login bilan topish"
              className="w-48 rounded-[10px] border border-[#232B3E] bg-[#121722] py-2 pl-8 pr-3 text-xs text-[#EDF0F7] placeholder-[#6B768E] outline-none focus:border-[#5B6CFA]"
            />
          </div>
          <button
            type="submit"
            className="rounded-[10px] border border-[#2D374E] bg-[#181F2E] px-3 py-2 text-xs font-semibold text-[#EDF0F7] whitespace-nowrap hover:border-[#5B6CFA]"
          >
            Ochish
          </button>
        </form>
      </div>

      {lookupError && (
        <p className="rounded-[10px] border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-xs text-rose-300" role="alert">
          {lookupError}
        </p>
      )}
      {directoryError && (
        <p className="rounded-[10px] border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-xs text-rose-300" role="alert">
          {directoryError}
        </p>
      )}

      <div className="grid min-h-[540px] overflow-hidden rounded-[16px] border border-[#232B3E] bg-[#121722] md:grid-cols-[280px_1fr]">
        <div className="flex flex-col border-b border-[#232B3E] md:border-b-0 md:border-r">
          <div className="border-b border-[#232B3E] p-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6B768E]" />
              <input
                aria-label="Foydalanuvchi qidirish"
                value={peerSearch}
                onChange={(e) => setPeerSearch(e.target.value)}
                placeholder="Ustoz yoki o'quvchi..."
                className="w-full rounded-[8px] border border-[#232B3E] bg-[#0B0E14] py-2 pl-8 pr-3 text-xs text-[#EDF0F7] placeholder-[#6B768E] outline-none focus:border-[#5B6CFA]"
              />
            </div>
          </div>

          <div className="flex-1 divide-y divide-[#232B3E] overflow-y-auto">
            {filteredDirectory.map((peer) => {
              const peerMsgs = messages.filter((m) => m.senderId === peer.id || m.recipientId === peer.id);
              const last = peerMsgs[peerMsgs.length - 1];
              const unread = peerMsgs.filter((m) => m.senderId === peer.id && m.recipientId === user.id && !m.read).length;
              const isSelected = activePeerId === peer.id;
              return (
                <button
                  key={peer.id}
                  type="button"
                  onClick={() => setSelectedPeerId(peer.id)}
                  className={`flex w-full items-start justify-between gap-2 px-4 py-3 text-left transition-colors ${
                    isSelected ? "bg-[#5B6CFA]/15" : "hover:bg-[#161C2A]"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-[#EDF0F7]">{peer.fullName}</div>
                    <div className="text-[11px] text-[#8F9BB3]">
                      {peer.role === "teacher" ? "Ustoz" : "O'quvchi"} · @{peer.username}
                    </div>
                    {last && <div className="mt-1 truncate text-xs text-[#6B768E]">{last.body}</div>}
                  </div>
                  {unread > 0 && (
                    <span className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-[#10B981]">
                      {unread}
                    </span>
                  )}
                </button>
              );
            })}
            {filteredDirectory.length === 0 && (
              <div className="p-5 text-xs text-[#8F9BB3]">
                {directory.length === 0 ? "Hozircha yozish mumkin bo'lgan boshqa foydalanuvchi yo'q." : "Foydalanuvchi topilmadi."}
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-col">
          {activePeer ? (
            <>
              <div className="border-b border-[#232B3E] px-5 py-3.5">
                <div className="flex items-center gap-2 text-sm font-bold text-[#EDF0F7]">
                  <span>{activePeer.fullName}</span>
                </div>
                <div className="text-xs text-[#8F9BB3]">
                  {activePeer.role === "teacher" ? "Ustoz" : "O'quvchi"} · @{activePeer.username}
                  {activePeer.specialization
                    ? ` · ${activePeer.specialization}`
                    : activePeer.interestField
                    ? ` · ${activePeer.interestField}`
                    : ""}
                </div>
              </div>

              <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-5">
                {thread.length === 0 ? (
                  <div className="my-auto text-center text-sm text-[#8F9BB3]">
                    Suhbatni boshlash uchun quyida xabar yozing.
                  </div>
                ) : (
                  thread.map((m) => {
                    const mine = m.senderId === user.id;
                    return (
                      <div
                        key={m.id}
                        className={`max-w-[78%] rounded-[14px] px-4 py-2.5 text-sm leading-relaxed ${
                          mine ? "self-end bg-[#5B6CFA] text-white" : "self-start bg-[#1B2334] text-[#EDF0F7]"
                        }`}
                      >
                        <div>{m.body}</div>
                        <div
                          className={`mt-1 font-mono text-[10px] tabular-nums ${
                            mine ? "text-indigo-200" : "text-[#8F9BB3]"
                          }`}
                        >
                          {new Date(m.createdAt).toLocaleTimeString("uz-UZ", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                          {mine && m.read ? " · O'qildi" : ""}
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={bottomRef} />
              </div>

              {error && (
                <div className="px-5 pb-2 text-xs text-rose-300" role="alert">
                  {error}
                </div>
              )}

              <form onSubmit={handleSend} className="flex gap-2 border-t border-[#232B3E] p-4">
                <input
                  aria-label="Xabar matni"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Xabar yozing..."
                  className="flex-1 rounded-[10px] border border-[#232B3E] bg-[#0B0E14] px-4 py-2.5 text-sm text-[#EDF0F7] placeholder-[#6B768E] outline-none focus:border-[#5B6CFA]"
                />
                <button
                  type="submit"
                  disabled={sending || !draft.trim()}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-[10px] bg-[#5B6CFA] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#4A5BE8] disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                  <span>Yuborish</span>
                </button>
              </form>
            </>
          ) : (
            <div className="flex flex-1 items-center justify-center p-8 text-sm text-[#8F9BB3]">
              Chap tomondan suhbatdoshni tanlang.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}