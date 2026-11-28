import { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useSearchParams, Link } from 'react-router-dom';
import {
  fetchConversations,
  fetchMessages,
  markConversationRead,
  setActiveConversation,
  sendMessageRest,
} from '../features/chat/chatSlice';
import { getSocket } from '../api/socket';

const formatTime = (d) => new Date(d).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });

const Messages = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const conversationIdFromUrl = searchParams.get('c');
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const { conversations, conversationsStatus, activeConversationId, messagesByConversation } = useSelector(
    (state) => state.chat
  );
  const [draft, setDraft] = useState('');
  const bottomRef = useRef(null);

  const activeMessages = messagesByConversation[activeConversationId] || [];
  const activeConversation = conversations.find((c) => c._id === activeConversationId);

  useEffect(() => {
    dispatch(fetchConversations());
  }, [dispatch]);

  // Selecting a conversation joins its socket room, loads history, and marks it read.
  useEffect(() => {
    const idToOpen = conversationIdFromUrl || conversations[0]?._id;
    if (!idToOpen || idToOpen === activeConversationId) return;

    dispatch(setActiveConversation(idToOpen));
    dispatch(fetchMessages(idToOpen));
    dispatch(markConversationRead(idToOpen));
    getSocket()?.emit('joinConversation', idToOpen);
  }, [conversationIdFromUrl, conversations, dispatch, activeConversationId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeMessages.length]);

  const handleSelectConversation = (id) => {
    if (activeConversationId) getSocket()?.emit('leaveConversation', activeConversationId);
    setSearchParams({ c: id });
  };

  const handleSend = (e) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || !activeConversationId) return;
    setDraft('');

    const socket = getSocket();
    if (socket?.connected) {
      socket.emit('sendMessage', { conversationId: activeConversationId, text });
    } else {
      dispatch(sendMessageRest({ conversationId: activeConversationId, text }));
    }
  };

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 2xl:px-10 py-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Messages</h1>

      <div className="flex border border-gray-200 rounded-lg overflow-hidden bg-white" style={{ height: '65vh' }}>
        <div className="w-72 border-r border-gray-200 overflow-y-auto shrink-0">
          {conversationsStatus === 'loading' && <p className="p-4 text-sm text-gray-500">Loading...</p>}
          {conversationsStatus === 'succeeded' && conversations.length === 0 && (
            <p className="p-4 text-sm text-gray-500">No conversations yet. Message an owner from an item page.</p>
          )}
          {conversations.map((conv) => {
            const other = conv.participants.find((p) => p._id !== user.id);
            return (
              <button
                key={conv._id}
                onClick={() => handleSelectConversation(conv._id)}
                className={`w-full text-left px-4 py-3 border-b border-gray-100 hover:bg-gray-50 ${
                  conv._id === activeConversationId ? 'bg-brand-50' : ''
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-medium text-sm text-gray-900">{other?.name}</span>
                  {conv.unreadCount > 0 && (
                    <span className="text-xs bg-brand-600 text-white rounded-full w-5 h-5 flex items-center justify-center">
                      {conv.unreadCount}
                    </span>
                  )}
                </div>
                {conv.item && <p className="text-xs text-gray-400 truncate">{conv.item.title}</p>}
                <p className="text-xs text-gray-500 truncate mt-0.5">{conv.lastMessage || 'No messages yet'}</p>
              </button>
            );
          })}
        </div>

        <div className="flex-1 flex flex-col min-w-0">
          {!activeConversation ? (
            <div className="flex-1 flex items-center justify-center text-gray-400 text-sm">
              Select a conversation
            </div>
          ) : (
            <>
              <div className="px-4 py-3 border-b border-gray-200">
                <p className="font-medium text-gray-900">
                  {activeConversation.participants.find((p) => p._id !== user.id)?.name}
                </p>
                {activeConversation.item && (
                  <Link to={`/items/${activeConversation.item._id}`} className="text-xs text-brand-600 hover:underline">
                    Re: {activeConversation.item.title}
                  </Link>
                )}
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-2">
                {activeMessages.map((msg) => {
                  const isMine = msg.sender._id === user.id;
                  return (
                    <div key={msg._id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                      <div
                        className={`max-w-xs px-3 py-2 rounded-lg text-sm ${
                          isMine ? 'bg-brand-600 text-white' : 'bg-gray-100 text-gray-900'
                        }`}
                      >
                        <p>{msg.text}</p>
                        <p className={`text-xs mt-1 ${isMine ? 'text-brand-200' : 'text-gray-400'}`}>
                          {formatTime(msg.createdAt)}
                        </p>
                      </div>
                    </div>
                  );
                })}
                <div ref={bottomRef} />
              </div>

              <form onSubmit={handleSend} className="p-3 border-t border-gray-200 flex gap-2">
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Type a message..."
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-md text-sm font-medium"
                >
                  Send
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default Messages;
