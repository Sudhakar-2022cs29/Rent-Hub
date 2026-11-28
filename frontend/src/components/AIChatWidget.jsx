import { useEffect, useRef, useState } from 'react';
import { Bot, LoaderCircle, MessageCircle, Send, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  clearAssistantPrefill,
  sendAssistantMessage,
} from '../features/ai/aiSlice';

const GREETING = {
  role: 'assistant',
  content: 'Hi! Ask me about rental listings, prices, or dates. I can point you to the right item page.',
};
const MAX_HISTORY = 12;

const AssistantItemCard = ({ item }) => (
  <Link
    to={`/items/${item._id}`}
    className="flex gap-2 rounded-lg border border-gray-200 p-2 hover:border-brand-600 hover:bg-brand-50 transition-colors"
  >
    <div className="w-12 h-12 shrink-0 rounded-md bg-gray-100 overflow-hidden flex items-center justify-center">
      {item.image ? (
        <img src={item.image} alt="" className="w-full h-full object-contain" />
      ) : (
        <Bot size={20} className="text-gray-300" />
      )}
    </div>
    <div className="min-w-0">
      <p className="text-xs font-semibold text-gray-900 truncate">{item.title}</p>
      <p className="text-xs text-brand-600 font-medium">₹{item.pricePerDay}/day</p>
      <p className="text-[11px] text-gray-500 truncate">{item.location || item.category}</p>
    </div>
  </Link>
);

const AIChatWidget = () => {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const { assistantStatus, assistantError, assistantItems, assistantPrefill } = useSelector((state) => state.ai);
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([GREETING]);
  const [input, setInput] = useState('');
  const endRef = useRef(null);

  useEffect(() => {
    if (!assistantPrefill) return;
    const prefill = assistantPrefill;
    queueMicrotask(() => {
      setOpen(true);
      setInput(prefill);
      dispatch(clearAssistantPrefill());
    });
  }, [assistantPrefill, dispatch]);

  useEffect(() => {
    if (open) endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, assistantStatus, open, assistantItems]);

  if (!user) return null;

  const handleSubmit = async (event) => {
    event.preventDefault();
    const text = input.trim().slice(0, 2000);
    if (!text || assistantStatus === 'loading') return;

    const nextMessages = [...messages, { role: 'user', content: text }].slice(-MAX_HISTORY);
    setMessages(nextMessages);
    setInput('');

    const result = await dispatch(sendAssistantMessage(nextMessages));
    if (sendAssistantMessage.fulfilled.match(result)) {
      setMessages((prev) => [...prev, { role: 'assistant', content: result.payload.reply }].slice(-MAX_HISTORY));
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label={open ? 'Close AI assistant' : 'Open AI assistant'}
        className="fixed bottom-5 right-5 z-40 w-12 h-12 rounded-full bg-brand-600 hover:bg-brand-700 text-white shadow-lg flex items-center justify-center cursor-pointer"
      >
        {open ? <X size={20} /> : <MessageCircle size={20} />}
      </button>

      {open && (
        <div className="fixed bottom-20 right-5 z-40 w-[min(22rem,calc(100vw-2.5rem))] h-[min(32rem,calc(100dvh-7rem))] bg-white rounded-2xl border border-gray-200 shadow-2xl flex flex-col overflow-hidden">
          <div className="flex items-center gap-2 px-4 py-3 bg-ink-900 text-white">
            <Bot size={18} />
            <div>
              <p className="text-sm font-semibold">RentIt assistant</p>
              <p className="text-[11px] text-white/70">Answers from live listings only</p>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-3">
            {messages.map((message, index) => (
              <div
                key={`${message.role}-${index}`}
                className={`max-w-[88%] rounded-xl px-3 py-2 text-sm whitespace-pre-line ${
                  message.role === 'user' ? 'ml-auto bg-brand-600 text-white' : 'bg-gray-100 text-gray-800'
                }`}
              >
                {message.content}
              </div>
            ))}

            {assistantStatus === 'loading' && (
              <div className="flex items-center gap-2 text-xs text-gray-500">
                <LoaderCircle size={14} className="animate-spin" /> Thinking...
              </div>
            )}

            {assistantError && (
              <p role="alert" className="text-xs text-red-600">
                {assistantError}
              </p>
            )}

            {assistantItems.length > 0 && (
              <div className="space-y-2 pt-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500">Suggested listings</p>
                {assistantItems.map((item) => (
                  <AssistantItemCard key={item._id} item={item} />
                ))}
              </div>
            )}

            <div ref={endRef} />
          </div>

          <form onSubmit={handleSubmit} className="flex gap-2 border-t border-gray-100 p-3">
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              maxLength={2000}
              placeholder="Ask about a rental..."
              aria-label="Message the assistant"
              className="flex-1 min-w-0 px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
            <button
              type="submit"
              disabled={!input.trim() || assistantStatus === 'loading'}
              aria-label="Send message"
              className="w-10 h-10 shrink-0 rounded-lg bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white flex items-center justify-center cursor-pointer"
            >
              <Send size={16} />
            </button>
          </form>
        </div>
      )}
    </>
  );
};

export default AIChatWidget;
