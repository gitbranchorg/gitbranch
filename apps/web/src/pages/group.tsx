import React, { useEffect, useRef, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import AppSidebar from "@/components/layout/AppSidebar";

// ── Types ──────────────────────────────────────────────────────────────────────

interface GroupMessage {
  id: string;
  author: string;
  isTeam: boolean;
  content: string;
  pinned: boolean;
  replyToId: string | null;
  createdAt: string;
}

// ── Helpers ────────────────────────────────────────────────────────────────────

function timeAgo(iso: string) {
  const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

async function sha256(str: string): Promise<string> {
  const data = new TextEncoder().encode(str);
  const buf = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function LS(key: string) {
  try { return localStorage.getItem(key) ?? ""; } catch { return ""; }
}
function LSSet(key: string, val: string) {
  try { localStorage.setItem(key, val); } catch { /* noop */ }
}
function LSRemove(key: string) {
  try { localStorage.removeItem(key); } catch { /* noop */ }
}

// ── Icons ──────────────────────────────────────────────────────────────────────

function PinIcon({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M16 12V4h1V2H7v2h1v8l-2 2v2h5.2v6h1.6v-6H18v-2l-2-2z" />
    </svg>
  );
}

function TrashIcon({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="3 6 5 6 21 6" /><path d="M19 6l-1 14H6L5 6" />
      <path d="M10 11v6M14 11v6" /><path d="M9 6V4h6v2" />
    </svg>
  );
}

function XIcon({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

function SendIcon({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="22" y1="2" x2="11" y2="13" /><polygon points="22 2 15 22 11 13 2 9 22 2" />
    </svg>
  );
}

function BellIcon({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.73 21a2 2 0 0 1-3.46 0" />
    </svg>
  );
}

// ── Message bubble ─────────────────────────────────────────────────────────────

function MessageBubble({
  msg,
  replyTarget,
  isMine,
  adminMode,
  adminSecret,
  onReply,
  onPin,
  onDelete,
}: {
  msg: GroupMessage;
  replyTarget?: GroupMessage;
  isMine: boolean;
  adminMode: boolean;
  adminSecret: string;
  onReply: (m: GroupMessage) => void;
  onPin: (m: GroupMessage) => void;
  onDelete: (m: GroupMessage) => void;
}) {
  const isTeam = msg.isTeam;
  const side = isMine ? "items-end" : "items-start";

  const bubbleBg = isMine
    ? "bg-primary text-primary-foreground"
    : isTeam
    ? "bg-primary/8 border border-primary/25 border-l-2 border-l-primary/60 text-foreground"
    : "bg-muted text-foreground";

  const bubbleRound = isMine
    ? "rounded-2xl rounded-br-[4px]"
    : "rounded-2xl rounded-bl-[4px]";

  const replyBorder = isMine ? "border-primary-foreground/30" : "border-primary/40";
  const replyText = isMine ? "text-primary-foreground/70" : "text-muted-foreground";

  return (
    <motion.div
      id={`msg-${msg.id}`}
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18 }}
      className={`flex flex-col ${side}`}
    >
      {/* Author row */}
      <div className={`flex items-center gap-1.5 mb-1 px-1 ${isMine ? "flex-row-reverse" : "flex-row"}`}>
        <span className={`text-[11px] font-semibold ${isTeam ? "text-primary" : "text-foreground/60"}`}>
          {isTeam ? "GitBranch Admin" : msg.author}
        </span>
        {isTeam && (
          <span className="text-[9px] font-bold tracking-widest uppercase px-1.5 py-0.5 rounded-full border border-primary/30 text-primary bg-primary/5">
            Team
          </span>
        )}
        {isMine && !isTeam && (
          <span className="text-[9px] text-muted-foreground/40">you</span>
        )}
        {msg.pinned && <PinIcon className="w-2.5 h-2.5 text-primary opacity-60" />}
        <span className="text-[10px] text-muted-foreground/40">{timeAgo(msg.createdAt)}</span>
      </div>

      {/* Bubble */}
      <div className={`max-w-[78%] px-3.5 py-2.5 ${bubbleBg} ${bubbleRound}`}>
        {replyTarget && (
          <div className={`text-[10px] mb-2 pl-2.5 border-l-2 ${replyBorder} ${replyText} leading-snug`}>
            <span className="font-semibold">{replyTarget.author}</span>
            {" · "}
            <span className="opacity-80">
              {replyTarget.content.slice(0, 65)}{replyTarget.content.length > 65 ? "…" : ""}
            </span>
          </div>
        )}
        <p className="text-[13px] leading-relaxed whitespace-pre-wrap break-words">{msg.content}</p>
      </div>

      {/* Action row */}
      <div className={`flex items-center gap-3 mt-1 px-1 ${isMine ? "flex-row-reverse" : "flex-row"}`}>
        <button
          onClick={() => onReply(msg)}
          className="text-[10px] text-muted-foreground/50 hover:text-primary transition-colors"
        >
          Reply
        </button>
        {adminMode && (
          <>
            <button
              onClick={() => onPin(msg)}
              className={`text-[10px] flex items-center gap-0.5 transition-colors ${msg.pinned ? "text-primary" : "text-muted-foreground/50 hover:text-primary"}`}
            >
              <PinIcon className="w-2.5 h-2.5" />
              {msg.pinned ? "Unpin" : "Pin"}
            </button>
            <button
              onClick={() => onDelete(msg)}
              className="text-[10px] text-muted-foreground/50 hover:text-destructive flex items-center gap-0.5 transition-colors"
            >
              <TrashIcon className="w-2.5 h-2.5" />
              Delete
            </button>
          </>
        )}
      </div>
    </motion.div>
  );
}

// ── Join / change account modal ────────────────────────────────────────────────

function JoinModal({
  show,
  onClose,
  onJoined,
  isChanging,
  onTeamLogin,
}: {
  show: boolean;
  onClose: () => void;
  onJoined: (name: string, token: string) => void;
  isChanging: boolean;
  onTeamLogin?: () => void;
}) {
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!show) { setName(""); setPassword(""); setError(""); }
  }, [show]);

  async function handleJoin() {
    const n = name.trim();
    const p = password.trim();
    if (!n || !p) return;
    setLoading(true);
    setError("");
    try {
      const token = await sha256(`${n}:${p}`);
      const res = await fetch("/api/group/accounts/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ displayName: n, token }),
      });
      const data = await res.json() as { ok: boolean; error?: string; created?: boolean };
      if (!data.ok) {
        setError(data.error ?? "Wrong password for this display name.");
        return;
      }
      onJoined(n, token);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={(e) => { if (e.target === e.currentTarget && isChanging) onClose(); }}
        >
          <motion.div
            initial={{ scale: 0.95, y: 8 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.95, y: 8 }}
            className="bg-background border border-border rounded-2xl p-6 w-full max-w-sm shadow-2xl"
          >
            <h2 className="text-[16px] font-bold text-foreground mb-1">
              {isChanging ? "Switch account" : "Join the group"}
            </h2>
            <p className="text-[12px] text-muted-foreground mb-4">
              Pick a display name and password. Same name + password = same account anytime.
            </p>

            <div className="flex flex-col gap-2.5 mb-3">
              <input
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") handleJoin(); }}
                placeholder="Display name..."
                maxLength={40}
                className="w-full border border-border rounded-lg px-3 py-2 text-[13px] bg-background text-foreground outline-none focus:border-primary transition-colors"
              />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") handleJoin(); }}
                placeholder="Password..."
                className="w-full border border-border rounded-lg px-3 py-2 text-[13px] bg-background text-foreground outline-none focus:border-primary transition-colors"
              />
            </div>

            {error && (
              <p className="text-[12px] text-destructive mb-3">{error}</p>
            )}

            <div className="flex gap-2">
              <button
                onClick={handleJoin}
                disabled={!name.trim() || !password.trim() || loading}
                className="flex-1 py-2 rounded-lg bg-primary text-primary-foreground text-[13px] font-semibold hover:opacity-90 disabled:opacity-40 transition-opacity"
              >
                {loading ? "..." : isChanging ? "Switch" : "Join group"}
              </button>
              {isChanging && (
                <button
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg border border-border text-[13px] text-muted-foreground hover:bg-muted transition-colors"
                >
                  Cancel
                </button>
              )}
            </div>
            {onTeamLogin && (
              <div className="mt-4 text-center">
                <button
                  onClick={onTeamLogin}
                  className="text-[11px] text-muted-foreground/50 hover:text-muted-foreground transition-colors"
                >
                  admin login
                </button>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ── Admin modal ────────────────────────────────────────────────────────────────

function AdminModal({
  show,
  onClose,
  onEnter,
}: {
  show: boolean;
  onClose: () => void;
  onEnter: (secret: string) => void;
}) {
  const [val, setVal] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => { if (!show) { setVal(""); setError(""); } }, [show]);

  async function handleEnter() {
    const secret = val.trim();
    if (!secret) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/group/admin/verify", {
        method: "POST",
        headers: { "x-admin-secret": secret },
      });
      if (res.ok) {
        onEnter(secret);
      } else {
        setError("Wrong password.");
      }
    } catch {
      setError("Network error. Try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
        >
          <motion.div
            initial={{ scale: 0.95, y: 8 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.95, y: 8 }}
            className="bg-background border border-border rounded-2xl p-6 w-full max-w-sm shadow-2xl"
          >
            <h2 className="text-[15px] font-bold text-foreground mb-1">Admin login</h2>
            <p className="text-[12px] text-muted-foreground mb-4">Enter the admin password to continue.</p>
            <input
              autoFocus
              type="password"
              value={val}
              onChange={(e) => { setVal(e.target.value); setError(""); }}
              onKeyDown={(e) => { if (e.key === "Enter") void handleEnter(); }}
              placeholder="Password..."
              className="w-full border border-border rounded-lg px-3 py-2 text-[13px] bg-background text-foreground outline-none focus:border-primary transition-colors mb-2"
            />
            {error && <p className="text-[12px] text-destructive mb-2">{error}</p>}
            <div className="flex gap-2 mt-1">
              <button
                onClick={() => void handleEnter()}
                disabled={!val.trim() || loading}
                className="flex-1 py-2 rounded-lg bg-primary text-primary-foreground text-[13px] font-semibold hover:opacity-90 disabled:opacity-40 transition-opacity"
              >
                {loading ? "..." : "Login"}
              </button>
              <button
                onClick={onClose}
                className="px-4 py-2 rounded-lg border border-border text-[13px] text-muted-foreground hover:bg-muted transition-colors"
              >
                Cancel
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ── Main page ──────────────────────────────────────────────────────────────────

export default function GroupPage() {
  const [messages, setMessages] = useState<GroupMessage[]>([]);
  const [loading, setLoading] = useState(true);

  const [displayName, setDisplayName] = useState(() => LS("gb-group-name"));
  const [token, setToken] = useState(() => LS("gb-group-token"));

  const [adminMode, setAdminMode] = useState(false);
  const [adminSecret, setAdminSecret] = useState(() => LS("gb-group-admin"));

  const [showJoin, setShowJoin] = useState(false);
  const [showAdmin, setShowAdmin] = useState(false);
  const [showReplies, setShowReplies] = useState(false);

  const [content, setContent] = useState("");
  const [replyTo, setReplyTo] = useState<GroupMessage | null>(null);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);

  const [notifPerm, setNotifPerm] = useState<NotificationPermission>("default");
  const [unreadCount, setUnreadCount] = useState(0);
  const [firstUnreadId, setFirstUnreadId] = useState<string | null>(null);

  const feedRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const myMessageIds = useRef<Set<string>>(new Set());

  const isLoggedIn = !!displayName && !!token;

  // ── Load initial messages ──

  useEffect(() => {
    fetch("/api/group/messages")
      .then((r) => r.json())
      .then((data: GroupMessage[]) => {
        setMessages(data);
        if (displayName) {
          data.forEach((m) => { if (m.author === displayName) myMessageIds.current.add(m.id); });
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [displayName]);

  // ── SSE stream ──

  useEffect(() => {
    let es: EventSource;

    function connect() {
      es = new EventSource("/api/group/stream");

      es.onmessage = (e) => {
        try {
          const event = JSON.parse(e.data) as {
            type: string;
            message?: GroupMessage;
            id?: string;
          };

          if (event.type === "new_message" && event.message) {
            const msg = event.message;
            setMessages((prev) => {
              if (prev.some((m) => m.id === msg.id)) return prev;
              return [...prev, msg];
            });

            const isOwnMsg = msg.author === displayName;

            const isReplyToMe =
              msg.replyToId &&
              myMessageIds.current.has(msg.replyToId) &&
              !isOwnMsg;

            if (isReplyToMe) {
              setUnreadCount((c) => c + 1);
              setFirstUnreadId((prev) => prev ?? msg.id);
              showNotification(msg.author, msg.content, msg.id);
            }

            if (msg.isTeam && !isOwnMsg && document.hidden) {
              showNotification("Team", msg.content, msg.id);
            }
          } else if (event.type === "pin_update" && event.message) {
            setMessages((prev) =>
              prev.map((m) => (m.id === event.message!.id ? event.message! : m))
            );
          } else if (event.type === "delete_message" && event.id) {
            setMessages((prev) => prev.filter((m) => m.id !== event.id));
            myMessageIds.current.delete(event.id!);
          }
        } catch {
          // ignore
        }
      };

      es.onerror = () => {
        es.close();
        setTimeout(connect, 3000);
      };
    }

    connect();
    return () => es?.close();
  }, [displayName]);

  // ── Auto-scroll to bottom ──

  useEffect(() => {
    const el = feedRef.current;
    if (!el) return;
    const isNearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 140;
    if (isNearBottom) el.scrollTop = el.scrollHeight;
  }, [messages]);

  // ── Prompt join on first visit ──

  useEffect(() => {
    if (!isLoggedIn && !adminMode) setShowJoin(true);
  }, [isLoggedIn, adminMode]);

  // ── Notification state ──

  useEffect(() => {
    if ("Notification" in window) setNotifPerm(Notification.permission);
  }, []);

  // ── Reset unread count when tab becomes visible ──

  useEffect(() => {
    function onVisibility() {
      if (!document.hidden) {
        setUnreadCount(0);
        setFirstUnreadId(null);
      }
    }
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  // ── Derived ──

  const pinned = messages.filter((m) => m.pinned);
  const msgMap = Object.fromEntries(messages.map((m) => [m.id, m]));

  // Messages that are replies to THIS user's messages (from other people)
  const myReplies = messages.filter(
    (m) => m.replyToId && msgMap[m.replyToId]?.author === displayName && m.author !== displayName
  );

  // ── Notification helper ──

  function showNotification(author: string, body: string, msgId?: string) {
    if (!("Notification" in window) || Notification.permission !== "granted") return;
    try {
      const n = new Notification(`GitBranch Group: ${author}`, {
        body: body.slice(0, 100),
        icon: "/favicon.ico",
        tag: msgId ? `gb-msg-${msgId}` : "gb-group",
      });
      if (msgId) {
        n.onclick = () => {
          window.focus();
          const el = document.getElementById(`msg-${msgId}`);
          if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
        };
      }
    } catch {
      // some browsers block notifications in iframes
    }
  }

  async function requestNotifications() {
    if (!("Notification" in window)) return;
    const perm = await Notification.requestPermission();
    setNotifPerm(perm);
  }

  // ── Handlers ──

  function handleJoined(name: string, tok: string) {
    LSSet("gb-group-name", name);
    LSSet("gb-group-token", tok);
    setDisplayName(name);
    setToken(tok);
    setShowJoin(false);
    requestNotifications();
    setTimeout(() => inputRef.current?.focus(), 100);
  }

  function handleAdminEnter(secret: string) {
    LSSet("gb-group-admin", secret);
    setAdminSecret(secret);
    setAdminMode(true);
    setShowAdmin(false);
  }

  function exitAdmin() {
    setAdminMode(false);
    setAdminSecret("");
    LSRemove("gb-group-admin");
  }

  async function send() {
    if (!content.trim() || (!isLoggedIn && !adminMode) || sending) return;
    setSending(true);
    setSendError(null);
    try {
      if (adminMode) {
        await fetch("/api/group/messages/team", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-admin-secret": adminSecret,
          },
          body: JSON.stringify({
            author: "Team",
            content: content.trim(),
            replyToId: replyTo?.id,
          }),
        });
      } else {
        const res = await fetch("/api/group/messages", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            author: displayName,
            content: content.trim(),
            replyToId: replyTo?.id,
            token,
          }),
        });
        if (res.ok) {
          const msg = await res.json() as GroupMessage;
          myMessageIds.current.add(msg.id);
        } else if (res.status === 400) {
          setSendError("Message not allowed.");
          return;
        }
      }
      setContent("");
      setReplyTo(null);
    } finally {
      setSending(false);
    }
  }

  const handlePin = useCallback(async (msg: GroupMessage) => {
    await fetch(`/api/group/messages/${msg.id}/pin`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", "x-admin-secret": adminSecret },
      body: JSON.stringify({ pinned: !msg.pinned }),
    });
  }, [adminSecret]);

  const handleDelete = useCallback(async (msg: GroupMessage) => {
    if (!confirm("Delete this message?")) return;
    await fetch(`/api/group/messages/${msg.id}`, {
      method: "DELETE",
      headers: { "x-admin-secret": adminSecret },
    });
  }, [adminSecret]);

  function handleKey(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void send();
    }
  }

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <>
      <div className="flex h-screen overflow-hidden bg-background">
        <AppSidebar />

        <main className="flex-1 flex flex-col overflow-hidden md:ml-[48px] pt-14 md:pt-0">

          {/* Page header */}
          <div className="flex-shrink-0 px-5 pt-4 pb-3 border-b border-border">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-[10px] font-bold tracking-widest uppercase text-muted-foreground mb-0.5">Community</p>
                <h1 className="text-[18px] font-bold tracking-tight text-foreground leading-none">GitBranch Group</h1>
              </div>

              <div className="flex items-center gap-3 flex-shrink-0">
                {/* Bell icon  -  opens replies inbox */}
                {isLoggedIn && (
                  <button
                    onClick={() => {
                      setShowReplies(true);
                      setUnreadCount(0);
                      setFirstUnreadId(null);
                    }}
                    title={unreadCount > 0 ? `${unreadCount} new repl${unreadCount > 1 ? "ies" : "y"}` : "Replies"}
                    className={`relative flex items-center justify-center w-8 h-8 rounded-lg transition-colors ${
                      unreadCount > 0
                        ? "text-primary bg-primary/10 hover:bg-primary/20"
                        : "text-muted-foreground/60 hover:text-primary hover:bg-primary/8"
                    }`}
                  >
                    <BellIcon className="w-4 h-4" />
                    {unreadCount > 0 && (
                      <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-primary text-primary-foreground text-[9px] font-bold flex items-center justify-center leading-none">
                        {unreadCount > 99 ? "99+" : unreadCount}
                      </span>
                    )}
                  </button>
                )}

                {adminMode ? (
                  <div className="flex items-center gap-2 text-[12px] text-muted-foreground">
                    <span className="font-semibold text-primary">GitBranch Admin</span>
                    <span className="text-[9px] font-bold tracking-widest uppercase px-1.5 py-0.5 rounded-full border border-primary/30 text-primary bg-primary/5">Team</span>
                  </div>
                ) : isLoggedIn ? (
                  <div className="flex items-center gap-2 text-[12px] text-muted-foreground">
                    <span>
                      <span className="font-semibold text-foreground">{displayName}</span>
                    </span>
                    <button
                      onClick={() => setShowJoin(true)}
                      className="underline hover:text-primary transition-colors text-[11px]"
                    >
                      switch
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setShowJoin(true)}
                    className="px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-[12px] font-semibold hover:opacity-90 transition-opacity"
                  >
                    Join
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Pinned messages */}
          <AnimatePresence>
            {pinned.length > 0 && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="flex-shrink-0 border-b border-primary/15 bg-primary/3 px-5 py-2.5"
              >
                <p className="text-[9px] font-bold tracking-widest uppercase text-primary mb-1.5 flex items-center gap-1">
                  <PinIcon className="w-2.5 h-2.5" /> Pinned
                </p>
                <div className="flex flex-col gap-1">
                  {pinned.map((m) => (
                    <button
                      key={m.id}
                      onClick={() => {
                        const el = feedRef.current?.querySelector(`[data-msg-id="${m.id}"]`);
                        if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
                      }}
                      className="text-[12px] text-foreground leading-snug truncate text-left hover:text-primary transition-colors cursor-pointer"
                    >
                      <span className={`font-semibold ${m.isTeam ? "text-primary" : ""}`}>{m.isTeam ? "GitBranch Admin" : m.author}:</span>
                      {" "}{m.content}
                    </button>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Messages feed  -  only this scrolls */}
          <div
            ref={feedRef}
            className="flex-1 overflow-y-auto min-h-0 px-5 py-4 flex flex-col gap-2.5"
            style={{ scrollbarWidth: "thin" }}
          >
            {loading && (
              <div className="flex items-center justify-center flex-1 text-[13px] text-muted-foreground">
                Loading...
              </div>
            )}
            {!loading && messages.length === 0 && (
              <div className="flex flex-col items-center justify-center flex-1 gap-2 text-muted-foreground">
                <p className="text-[13px]">No messages yet. Be the first to say something.</p>
              </div>
            )}
            {messages.map((msg) => (
              <div key={msg.id} data-msg-id={msg.id}>
                <MessageBubble
                  msg={msg}
                  replyTarget={msg.replyToId ? msgMap[msg.replyToId] : undefined}
                  isMine={adminMode ? msg.isTeam : msg.author === displayName}
                  adminMode={adminMode}
                  adminSecret={adminSecret}
                  onReply={(m) => { setReplyTo(m); inputRef.current?.focus(); }}
                  onPin={handlePin}
                  onDelete={handleDelete}
                />
              </div>
            ))}
          </div>

          {/* Compose  -  always at bottom */}
          <div className="flex-shrink-0 border-t border-border bg-background">
            <AnimatePresence>
              {replyTo && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="px-4 pt-2.5 pb-2 border-b border-border flex items-center gap-2"
                >
                  <div className="flex-1 text-[11px] text-muted-foreground truncate">
                    Replying to <span className="font-semibold">{replyTo.author}</span>
                    {" · "}
                    <span className="opacity-60">{replyTo.content.slice(0, 60)}</span>
                  </div>
                  <button onClick={() => setReplyTo(null)} className="flex-shrink-0 text-muted-foreground hover:text-foreground">
                    <XIcon className="w-3.5 h-3.5" />
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="flex gap-2 px-4 py-3 items-end">
              <textarea
                ref={inputRef}
                value={content}
                onChange={(e) => { setContent(e.target.value); if (sendError) setSendError(null); }}
                onKeyDown={handleKey}
                placeholder={
                  !isLoggedIn
                    ? "Join the group to start chatting..."
                    : adminMode
                    ? "Send as Team... (Enter to send)"
                    : "Message the group... (Enter to send, Shift+Enter for new line)"
                }
                disabled={!isLoggedIn && !adminMode}
                rows={2}
                className="flex-1 resize-none bg-transparent text-[13px] text-foreground placeholder:text-muted-foreground outline-none leading-relaxed disabled:opacity-40 disabled:cursor-not-allowed min-h-[2.5rem] max-h-[8rem]"
              />
              <button
                onClick={() => void send()}
                disabled={!content.trim() || (!isLoggedIn && !adminMode) || sending}
                className="self-end p-2.5 rounded-lg bg-primary text-primary-foreground hover:opacity-90 transition-opacity disabled:opacity-30 disabled:cursor-not-allowed flex-shrink-0"
              >
                <SendIcon className="w-4 h-4" />
              </button>
            </div>
            {sendError && (
              <p className="px-4 pb-2 text-[11px] text-destructive">{sendError}</p>
            )}

            {adminMode && (
              <div className="px-4 pb-2.5 flex items-center gap-2">
                <span className="text-[10px] font-bold tracking-widest uppercase text-primary bg-primary/10 border border-primary/20 px-2 py-0.5 rounded-full">
                  Admin mode
                </span>
                <button onClick={exitAdmin} className="text-[11px] text-muted-foreground hover:text-destructive transition-colors">
                  Exit
                </button>
              </div>
            )}

            {!adminMode && (
              <div className="pb-1 text-center">
                <button
                  onClick={() => setShowAdmin(true)}
                  className="text-[10px] text-muted-foreground/40 hover:text-muted-foreground/70 transition-colors"
                >
                  team
                </button>
              </div>
            )}
          </div>
        </main>
      </div>

      <JoinModal
        show={showJoin}
        isChanging={isLoggedIn}
        onClose={() => setShowJoin(false)}
        onJoined={handleJoined}
        onTeamLogin={() => { setShowJoin(false); setShowAdmin(true); }}
      />

      <AdminModal
        show={showAdmin}
        onClose={() => setShowAdmin(false)}
        onEnter={handleAdminEnter}
      />

      {/* Replies inbox modal */}
      <AnimatePresence>
        {showReplies && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
            onClick={(e) => { if (e.target === e.currentTarget) setShowReplies(false); }}
          >
            <motion.div
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              transition={{ type: "spring", stiffness: 340, damping: 30 }}
              className="bg-background border border-border rounded-t-2xl sm:rounded-2xl w-full sm:max-w-md max-h-[70vh] flex flex-col shadow-2xl"
            >
              {/* Header */}
              <div className="flex items-center justify-between px-5 py-4 border-b border-border flex-shrink-0">
                <div>
                  <p className="text-[10px] font-bold tracking-widest uppercase text-muted-foreground mb-0.5">Inbox</p>
                  <h2 className="text-[15px] font-bold text-foreground leading-none">Replies to you</h2>
                </div>
                <button
                  onClick={() => setShowReplies(false)}
                  className="w-7 h-7 flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                >
                  <XIcon className="w-4 h-4" />
                </button>
              </div>

              {/* Reply list */}
              <div className="flex-1 overflow-y-auto py-2" style={{ scrollbarWidth: "thin" }}>
                {myReplies.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 gap-2 text-muted-foreground">
                    <BellIcon className="w-8 h-8 opacity-20" />
                    <p className="text-[13px]">No replies yet</p>
                  </div>
                ) : (
                  [...myReplies].reverse().map((reply) => {
                    const original = msgMap[reply.replyToId!];
                    return (
                      <button
                        key={reply.id}
                        onClick={() => {
                          setShowReplies(false);
                          setTimeout(() => {
                            const el = document.getElementById(`msg-${reply.id}`);
                            if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
                          }, 120);
                        }}
                        className="w-full text-left px-5 py-3.5 hover:bg-muted/60 transition-colors border-b border-border/40 last:border-0"
                      >
                        <div className="flex items-center gap-1.5 mb-1">
                          <span className={`text-[12px] font-semibold ${reply.isTeam ? "text-primary" : "text-foreground"}`}>
                            {reply.author}
                          </span>
                          {reply.isTeam && (
                            <span className="text-[9px] font-bold tracking-widest uppercase px-1.5 py-0.5 rounded-full border border-primary/30 text-primary bg-primary/5">
                              Team
                            </span>
                          )}
                          <span className="text-[10px] text-muted-foreground/50 ml-auto">{timeAgo(reply.createdAt)}</span>
                        </div>
                        {original && (
                          <p className="text-[11px] text-muted-foreground/60 mb-1.5 pl-2 border-l-2 border-border leading-snug truncate">
                            {original.content.slice(0, 60)}{original.content.length > 60 ? "…" : ""}
                          </p>
                        )}
                        <p className="text-[13px] text-foreground leading-snug line-clamp-2">
                          {reply.content}
                        </p>
                        <p className="text-[10px] text-primary mt-1.5 font-medium">Tap to jump to message</p>
                      </button>
                    );
                  })
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
