import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { messageApi } from '../../api/message.api';
import { useAuth } from '../../hooks/useAuth';
import Button from '../../components/common/Button';
import Loader from '../../components/common/Loader';
import { formatDateTime } from '../../utils/formatDate';

const initials = (user) =>
  `${user?.firstName?.[0] || ''}${user?.lastName?.[0] || ''}`.trim() || 'U';

const Avatar = ({ user, size = 'w-9 h-9' }) =>
  user?.avatar ? (
    <img
      src={user.avatar}
      alt={user.firstName || 'User'}
      className={`${size} rounded-full object-cover border border-slate-200`}
    />
  ) : (
    <div
      className={`${size} rounded-full bg-brand-50 text-brand-700 font-bold flex items-center justify-center text-xs border border-brand-100`}
    >
      {initials(user)}
    </div>
  );

const Messages = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [searchParams] = useSearchParams();

  const [conversations, setConversations] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [readOnly, setReadOnly] = useState(false);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const endRef = useRef(null);

  const selectedConversation = conversations.find((c) => c.id === selectedId);

  const loadConversations = async (preferredId = null) => {
    try {
      const res = await messageApi.getConversations();
      if (res.success) {
        const list = res.data || [];
        setConversations(list);
        setSelectedId((current) => {
          const wanted = preferredId || current || searchParams.get('c');
          if (wanted && list.some((c) => c.id === wanted)) return wanted;
          return list[0]?.id || null;
        });
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load conversations.');
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    loadConversations();
    const timer = setInterval(() => loadConversations(), 8000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!selectedId) {
      setMessages([]);
      return undefined;
    }

    let active = true;
    const loadMessages = async () => {
      try {
        const res = await messageApi.getMessages(selectedId);
        if (active && res.success) {
          setMessages(res.data.messages || []);
          setReadOnly(Boolean(res.data.readOnly));
          setConversations((prev) =>
            prev.map((c) => (c.id === selectedId ? { ...c, unreadCount: 0 } : c))
          );
        }
      } catch (err) {
        if (active) {
          setError(err.response?.data?.message || 'Unable to load this conversation.');
        }
      } finally {
        if (active) setLoadingMessages(false);
      }
    };

    setLoadingMessages(true);
    loadMessages();
    const timer = setInterval(loadMessages, 5000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [selectedId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'nearest' });
  }, [messages.length]);

  const handleSend = async (event) => {
    event?.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || sending || !selectedId) return;

    setSending(true);
    setError('');
    try {
      const res = await messageApi.sendMessage(selectedId, trimmed);
      if (res.success) {
        setText('');
        setMessages((prev) => [...prev, res.data]);
        setConversations((prev) =>
          prev.map((c) =>
            c.id === selectedId
              ? {
                  ...c,
                  lastMessageText: trimmed.slice(0, 200),
                  lastMessageAt: res.data.createdAt,
                }
              : c
          )
        );
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Message could not be sent.');
    } finally {
      setSending(false);
    }
  };

  const conversationName = (conversation) => {
    if (isAdmin) {
      return `${conversation.learner?.firstName || 'Learner'} ↔ ${conversation.mentor?.firstName || 'Mentor'}`;
    }
    return `${conversation.otherUser?.firstName || ''} ${conversation.otherUser?.lastName || ''}`.trim() || 'Conversation';
  };

  const conversationSubtitle = (conversation) => {
    if (isAdmin) {
      return `Learner ${conversation.learner?.firstName || ''} · Mentor ${conversation.mentor?.firstName || ''}`;
    }
    return conversation.otherUser?.role === 'mentor' ? 'Mentor' : 'Learner';
  };

  const headerPerson = selectedConversation?.otherUser;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Messages</h1>
        <p className="text-xs text-slate-500 mt-1">
          {isAdmin
            ? 'Oversight view of every learner ↔ mentor conversation on the platform. Admin access is read-only.'
            : 'Private 1-to-1 chat between you and your mentorship partner.'}
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
          {error}
        </div>
      )}

      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden grid grid-cols-1 md:grid-cols-[320px_1fr] min-h-[600px]">
        <aside className="border-b md:border-b-0 md:border-r border-slate-100 flex flex-col">
          <div className="px-4 py-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">Conversations</h2>
            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
              {conversations.length}
            </span>
          </div>

          {loadingList ? (
            <div className="p-4">
              <Loader text="Loading conversations..." />
            </div>
          ) : conversations.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500 leading-relaxed">
              {isAdmin
                ? 'No learner ↔ mentor conversations yet.'
                : user?.role === 'mentor'
                  ? 'Learners who book a session with you will appear here.'
                  : 'Start a chat from a mentor profile or from one of your bookings.'}
            </div>
          ) : (
            <div className="max-h-[420px] md:max-h-[560px] overflow-y-auto divide-y divide-slate-100">
              {conversations.map((conversation) => (
                <button
                  key={conversation.id}
                  type="button"
                  onClick={() => setSelectedId(conversation.id)}
                  className={`w-full text-left px-4 py-3.5 transition flex items-start space-x-3 ${
                    selectedId === conversation.id ? 'bg-brand-50/70' : 'hover:bg-slate-50'
                  }`}
                >
                  {isAdmin ? (
                    <div className="w-9 h-9 rounded-full bg-slate-100 text-slate-600 font-bold flex items-center justify-center text-xs flex-shrink-0">
                      {initials(conversation.learner)}
                      {initials(conversation.mentor)}
                    </div>
                  ) : (
                    <Avatar user={conversation.otherUser} />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-bold text-slate-800 truncate">
                        {conversationName(conversation)}
                      </p>
                      {conversation.unreadCount > 0 && (
                        <span className="text-[10px] font-black px-1.5 py-0.5 rounded-full bg-brand-600 text-white flex-shrink-0">
                          {conversation.unreadCount}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 truncate mt-0.5">
                      {conversation.lastMessageText || 'No messages yet'}
                    </p>
                    <p className="text-[10px] text-slate-400 mt-1">
                      {conversationSubtitle(conversation)}
                      {conversation.lastMessageAt ? ` · ${formatDateTime(conversation.lastMessageAt)}` : ''}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </aside>

        <section className="flex flex-col min-h-[420px]">
          {!selectedConversation ? (
            <div className="flex-1 flex items-center justify-center p-10 text-center">
              <div>
                <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center text-2xl mx-auto">
                  ✉
                </div>
                <p className="text-sm font-bold text-slate-700 mt-3">Select a conversation</p>
                <p className="text-xs text-slate-500 mt-1">Your messages will appear here.</p>
              </div>
            </div>
          ) : (
            <>
              <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-3">
                <div className="flex items-center space-x-3">
                  {isAdmin ? (
                    <div className="w-10 h-10 rounded-full bg-slate-100 text-slate-600 font-bold flex items-center justify-center text-xs">
                      {initials(selectedConversation.learner)}
                    </div>
                  ) : (
                    <Avatar user={headerPerson} size="w-10 h-10" />
                  )}
                  <div>
                    <p className="text-sm font-bold text-slate-900">{conversationName(selectedConversation)}</p>
                    <p className="text-[11px] text-slate-500">
                      {isAdmin
                        ? `Learner: ${selectedConversation.learner?.firstName || ''} · Mentor: ${selectedConversation.mentor?.firstName || ''}`
                        : conversationSubtitle(selectedConversation)}
                    </p>
                  </div>
                </div>
                {isAdmin && (
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                    Read-only
                  </span>
                )}
              </div>

              <div className="flex-1 bg-slate-50/60 px-4 py-4 overflow-y-auto max-h-[420px] space-y-3">
                {loadingMessages && messages.length === 0 ? (
                  <Loader text="Loading messages..." />
                ) : messages.length === 0 ? (
                  <div className="text-center text-xs text-slate-500 py-12">
                    No messages yet. Say hello 👋
                  </div>
                ) : (
                  messages.map((message) => {
                    const senderId = message.sender?._id || message.sender;
                    const isMine = String(senderId) === String(user?.id || user?._id);
                    return (
                      <div key={message._id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                        <div className="max-w-[75%]">
                          {!isMine && (
                            <p className="text-[10px] font-bold text-slate-500 mb-1 ml-1">
                              {message.sender?.firstName || 'User'}
                            </p>
                          )}
                          <div
                            className={`px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap rounded-2xl ${
                              isMine
                                ? 'bg-brand-600 text-white rounded-br-md'
                                : 'bg-white text-slate-700 border border-slate-200 rounded-bl-md'
                            }`}
                          >
                            {message.text}
                          </div>
                          <p className={`text-[10px] text-slate-400 mt-1 ${isMine ? 'text-right mr-1' : 'ml-1'}`}>
                            {formatDateTime(message.createdAt)}
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={endRef} />
              </div>

              {isAdmin || readOnly ? (
                <div className="px-4 py-3 border-t border-slate-100 text-center text-[11px] text-slate-500">
                  Admin oversight is read-only. Conversations are private between learner and mentor.
                </div>
              ) : (
                <form onSubmit={handleSend} className="px-4 py-3 border-t border-slate-100 flex items-end gap-2 bg-white">
                  <textarea
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleSend(e);
                      }
                    }}
                    rows={1}
                    maxLength={2000}
                    placeholder="Write a message… (Enter to send, Shift+Enter for a new line)"
                    className="flex-1 resize-none text-xs border border-slate-300 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-brand-500 max-h-28"
                  />
                  <Button type="submit" variant="primary" size="sm" loading={sending} disabled={!text.trim()}>
                    Send
                  </Button>
                </form>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
};

export default Messages;
