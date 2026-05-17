import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { requestMatchChatReply } from '../utils/matchChatClient';

function introCopy(dog) {
  return `Ask anything about ${dog.name} (${dog.breed})—exercise, grooming, time alone, or the first weeks home. Replies are for education only, not veterinary advice.`;
}

/**
 * @param {{ dog: object, user: object, rationaleBullets?: string[] }} props
 */
export default function MatchChat({ dog, user, rationaleBullets = [] }) {
  const headingId = useId();
  const listRef = useRef(null);
  const inputRef = useRef(null);
  const [messages, setMessages] = useState(() => [
    { role: 'assistant', content: introCopy(dog) },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [sourceBanner, setSourceBanner] = useState(null);

  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [messages, loading]);

  const send = useCallback(async () => {
    const trimmed = input.trim();
    if (!trimmed || loading) return;

    const nextThread = [...messages, { role: 'user', content: trimmed }];
    setMessages(nextThread);
    setInput('');
    setLoading(true);
    setSourceBanner(null);

    try {
      const { reply, source } = await requestMatchChatReply({
        dog,
        user,
        rationaleBullets,
        messages: [...nextThread],
      });
      setMessages((prev) => [...prev, { role: 'assistant', content: reply }]);
      setSourceBanner(source === 'ai' ? 'live' : 'fallback');
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  }, [dog, input, loading, messages, rationaleBullets, user]);

  return (
    <section className="match-chat" aria-labelledby={headingId}>
      <div className="match-chat-header">
        <h2 id={headingId}>Chat about your match</h2>
        <p className="match-chat-sub">
          Optional assistant uses your quiz answers and this demo profile to stay on topic.
        </p>
        {sourceBanner === 'fallback' && (
          <p className="match-chat-banner" role="status">
            Using the built-in helper (add <code>OPENAI_API_KEY</code> for full AI in{' '}
            <code>npm run dev</code>).
          </p>
        )}
      </div>

      <div className="match-chat-body" ref={listRef} tabIndex={-1} aria-label="Chat messages">
        {messages.map((m, i) => (
          <div key={i} className={`match-chat-bubble match-chat-bubble--${m.role}`}>
            <span className="match-chat-bubble-label">{m.role === 'user' ? 'You' : 'Assistant'}</span>
            <p className="match-chat-bubble-text">{m.content}</p>
          </div>
        ))}
        {loading && (
          <div className="match-chat-bubble match-chat-bubble--assistant match-chat-bubble--typing">
            <span className="match-chat-bubble-label">Assistant</span>
            <p className="match-chat-bubble-text">Thinking…</p>
          </div>
        )}
      </div>

      <div className="match-chat-composer">
        <label htmlFor="match-chat-input" className="visually-hidden">
          Message to assistant
        </label>
        <textarea
          id="match-chat-input"
          ref={inputRef}
          className="match-chat-input"
          rows={2}
          value={input}
          disabled={loading}
          placeholder="e.g. How much exercise for a typical week?"
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              send();
            }
          }}
        />
        <button type="button" className="btn btn-primary match-chat-send" disabled={loading || !input.trim()} onClick={send}>
          Send
        </button>
      </div>
    </section>
  );
}
