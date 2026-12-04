import { useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { setChatOpen } from '../../features/ui/uiSlice';
import { useSendChatMessageMutation } from '../../services/api';
import { formatPKR, hasProductPrice } from '../../utils/currency';

const QUICK_PROMPTS = [
  'What stoneware products do you offer?',
  'How do I book a studio meeting?',
  'Tell me about your CEO & story',
  'Are glazes dishwasher safe?',
];

/**
 * Local fallback assistant used if the Node.js backend is offline.
 */
function buildLocalChatFallback(input, products, settings) {
  const q = input.toLowerCase();
  if (q.includes('meeting') || q.includes('book')) {
    return {
      reply: `You can schedule a showroom or virtual consultation on our Book a Meeting page. Hours: ${settings.hours}.`,
      suggestedRoutes: ['/book-meeting'],
    };
  }
  if (q.includes('ceo') || q.includes('story') || q.includes('about')) {
    return {
      reply: `${settings.companyName} was founded by ${settings.ceoName}. Watch her studio introduction video on our About page!`,
      suggestedRoutes: ['/about'],
    };
  }
  if (q.includes('care') || q.includes('dishwasher') || q.includes('glaze')) {
    return {
      reply:
        'Our tableware is kiln-fired at 1220°C with lead-free mineral glazes and is dishwasher & microwave safe.',
      suggestedRoutes: ['/products'],
    };
  }
  const match = products.find((p) =>
    (p.name || '')
      .toLowerCase()
      .split(/\s+/)
      .some((w) => w.length > 3 && q.includes(w))
  );
  if (match) {
    const priceLabel = hasProductPrice(match.price) ? ` (${formatPKR(match.price)})` : '';
    return {
      reply: `${match.name}${priceLabel} — ${match.description}`,
      suggestedRoutes: [`/products/${match.id}`],
    };
  }
  return {
    reply: `We currently feature ${products.length} handcrafted ceramic collections including vases, tableware, teaware, and planters.`,
    suggestedRoutes: ['/products', '/book-meeting'],
  };
}

export default function ChatbotWidget() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const isOpen = useSelector((state) => state.ui.isChatOpen);
  const products = useSelector((state) => state.products.items);
  const settings = useSelector((state) => state.ui.siteSettings);
  const [sendChatMessage, { isLoading }] = useSendChatMessageMutation();
  const nextIdRef = useRef(1);

  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([]);

  const welcomeMessage = {
    id: 'welcome',
    role: 'assistant',
    text: `Hello! I'm the ${settings.companyName} AI Studio Guide. Ask me about our ceramic collections, glazes, pricing, or booking a consultation.`,
    routes: ['/products', '/book-meeting'],
  };
  const visibleMessages = [welcomeMessage, ...messages];

  const handleSend = async (rawText) => {
    const text = (rawText ?? input).trim();
    if (!text) return;

    const userId = `u-${nextIdRef.current++}`;
    const userMsg = { id: userId, role: 'user', text };
    setMessages((prev) => [...prev, userMsg]);
    if (rawText === undefined) setInput('');

    try {
      const res = await sendChatMessage(text).unwrap();
      const payload = res?.data;
      const replyId = `a-${nextIdRef.current++}`;
      setMessages((prev) => [
        ...prev,
        {
          id: replyId,
          role: 'assistant',
          text: payload?.reply || `How can I assist you with ${settings.companyName} today?`,
          routes: payload?.suggestedRoutes || [],
        },
      ]);
    } catch {
      const fallback = buildLocalChatFallback(text, products, settings);
      const replyId = `a-${nextIdRef.current++}`;
      setMessages((prev) => [
        ...prev,
        {
          id: replyId,
          role: 'assistant',
          text: fallback.reply,
          routes: fallback.suggestedRoutes,
        },
      ]);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-label={`${settings.companyName} AI Guide`}
      className="fixed inset-x-4 top-[76px] z-50 flex h-[430px] max-h-[calc(100vh-96px)] flex-col overflow-hidden rounded-2xl border border-oak bg-oatmeal-light shadow-2xl sm:left-auto sm:right-6 sm:top-[80px] sm:w-[370px] lg:right-8"
    >
      <div className="flex items-center justify-between bg-terracotta px-4 py-3 text-oatmeal-light">
        <div>
          <p className="font-serif text-lg font-semibold leading-tight">
            {settings.companyName} AI Guide
          </p>
          <p className="text-[11px] text-oatmeal-light/85">Ceramic Concierge · Online</p>
        </div>
        <button
          type="button"
          onClick={() => dispatch(setChatOpen(false))}
          className="rounded-lg p-1 text-oatmeal-light/85 hover:bg-oatmeal-light/15 hover:text-oatmeal-light"
          aria-label="Close AI Chatbot"
        >
          ✕
        </button>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto p-4 text-sm">
        {visibleMessages.map((msg) => (
          <div key={msg.id} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
            <div
              className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-terracotta text-oatmeal-light'
                  : 'border border-oak bg-oatmeal text-espresso'
              }`}
            >
              {msg.text}
            </div>
            {msg.routes?.length > 0 && (
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {msg.routes.map((route) => (
                  <button
                    key={route}
                    type="button"
                    onClick={() => {
                      navigate(route);
                      dispatch(setChatOpen(false));
                    }}
                    className="rounded-full border border-oak bg-oatmeal-light px-2.5 py-0.5 text-[11px] font-medium text-terracotta transition hover:bg-terracotta hover:text-oatmeal-light"
                  >
                    Go to {route === '/products' ? 'Products' : route === '/book-meeting' ? 'Book Meeting' : route === '/about' ? 'Company Story' : 'Page'} →
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
        {isLoading && (
          <div className="inline-block rounded-2xl border border-oak bg-oatmeal px-3.5 py-2 text-xs text-espresso-muted">
            Thinking...
          </div>
        )}
      </div>

      <div className="flex gap-1.5 overflow-x-auto border-t border-oak/60 bg-oatmeal/70 px-3 py-2">
        {QUICK_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            onClick={() => handleSend(prompt)}
            className="shrink-0 rounded-full border border-oak bg-oatmeal-light px-2.5 py-1 text-[11px] text-espresso-soft transition hover:border-terracotta hover:text-terracotta"
          >
            {prompt}
          </button>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="flex items-center gap-2 border-t border-oak bg-oatmeal-light p-3"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about ceramics, glazes..."
          className="flex-1 rounded-full border border-oak bg-oatmeal px-3.5 py-2 text-sm text-espresso outline-none focus:border-terracotta"
        />
        <button
          type="submit"
          disabled={isLoading}
          className="rounded-full bg-terracotta px-4 py-2 text-xs font-semibold text-oatmeal-light transition hover:bg-terracotta-hover disabled:opacity-60"
        >
          Send
        </button>
      </form>
    </div>
  );
}
