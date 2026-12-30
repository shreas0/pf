import React, { useState, useEffect, useRef } from 'react';

const STORAGE_KEY = 'persona_inbox_messages';

const INITIAL_MESSAGES = [
  {
    id: 'msg-welcome',
    sender: 'bot',
    text: "Hi! I'm Persona. Ask me anything about Shreshtha's skills, projects, or background.",
    time: 'Now',
    isTyping: false
  }
];

const SUGGESTIONS = [
  'Tell me about Shreshtha',
  'What are your top skills?',
  'What projects have you built?',
  'How to contact you?'
];

function formatTime() {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function toHref(url) {
  if (!url) return '';
  const trimmed = url.trim();
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

// Parses email addresses and URLs into clickable links
function parseLinksAndEmails(str, keyPrefix) {
  if (!str) return null;

  const linkRegex = /([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})|((?:https?:\/\/|www\.)[^\s)]+|(?:[a-zA-Z0-9-]+\.)+(?:com|org|io|dev|app|net|in|me|ai)(?:\/[^\s)]*)?)/gi;
  const parts = [];
  let last = 0;
  let match;
  let counter = 0;

  while ((match = linkRegex.exec(str)) !== null) {
    if (match.index > last) {
      parts.push(str.slice(last, match.index));
    }

    const matchedStr = match[0];
    const key = `${keyPrefix}-l-${counter++}`;

    if (match[1]) {
      // Clickable Email link
      parts.push(
        <a
          key={key}
          href={`mailto:${matchedStr}`}
          style={{
            color: 'var(--accent, #c8a55c)',
            textDecoration: 'underline',
            textUnderlineOffset: '3px',
            fontWeight: '600',
            wordBreak: 'break-all',
            cursor: 'pointer'
          }}
        >
          {matchedStr}
        </a>
      );
    } else if (match[2]) {
      // Clickable URL link (strip trailing punctuation like . or ,)
      const rawUrl = match[2];
      const cleanUrl = rawUrl.replace(/[.,;:!?]+$/, '');
      const trailing = rawUrl.slice(cleanUrl.length);

      parts.push(
        <a
          key={key}
          href={toHref(cleanUrl)}
          target="_blank"
          rel="noreferrer"
          style={{
            color: 'var(--accent, #c8a55c)',
            textDecoration: 'underline',
            textUnderlineOffset: '3px',
            fontWeight: '600',
            wordBreak: 'break-all',
            cursor: 'pointer'
          }}
        >
          {cleanUrl}
        </a>
      );

      if (trailing) {
        parts.push(trailing);
      }
    }

    last = linkRegex.lastIndex;
  }

  if (last < str.length) {
    parts.push(str.slice(last));
  }

  return parts.length > 0 ? parts : str;
}

// Parses markdown formatting: [label](url), emails, URLs, **bold**, `code`, *italic*
function parseInline(str, lineKey) {
  if (!str) return null;

  const tokenRegex = /(\[([^\]]+)\]\(([^)]+)\))|([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})|((?:https?:\/\/|www\.)[^\s)]+|(?:[a-zA-Z0-9-]+\.)+(?:com|org|io|dev|app|net|in|me|ai)(?:\/[^\s)]*)?)|(\*\*([^*]+)\*\*)|(`([^`]+)`)|(\*([^*]+)\*)/g;

  const result = [];
  let lastIndex = 0;
  let match;
  let counter = 0;

  while ((match = tokenRegex.exec(str)) !== null) {
    const matchIndex = match.index;
    if (matchIndex > lastIndex) {
      result.push(str.slice(lastIndex, matchIndex));
    }

    const key = `${lineKey}-${counter++}`;

    if (match[1]) {
      // Markdown link [label](url)
      const label = match[2];
      const rawUrl = match[3];
      const cleanUrl = rawUrl.replace(/[.,;:!?]+$/, '');
      result.push(
        <a
          key={key}
          href={toHref(cleanUrl)}
          target="_blank"
          rel="noreferrer"
          style={{
            color: 'var(--accent, #c8a55c)',
            textDecoration: 'underline',
            textUnderlineOffset: '3px',
            fontWeight: '600',
            wordBreak: 'break-all',
            cursor: 'pointer'
          }}
        >
          {label}
        </a>
      );
    } else if (match[4]) {
      // Direct email
      const email = match[4];
      result.push(
        <a
          key={key}
          href={`mailto:${email}`}
          style={{
            color: 'var(--accent, #c8a55c)',
            textDecoration: 'underline',
            textUnderlineOffset: '3px',
            fontWeight: '600',
            wordBreak: 'break-all',
            cursor: 'pointer'
          }}
        >
          {email}
        </a>
      );
    } else if (match[5]) {
      // Direct raw URL
      const rawUrl = match[5];
      const cleanUrl = rawUrl.replace(/[.,;:!?]+$/, '');
      const trailing = rawUrl.slice(cleanUrl.length);
      result.push(
        <a
          key={key}
          href={toHref(cleanUrl)}
          target="_blank"
          rel="noreferrer"
          style={{
            color: 'var(--accent, #c8a55c)',
            textDecoration: 'underline',
            textUnderlineOffset: '3px',
            fontWeight: '600',
            wordBreak: 'break-all',
            cursor: 'pointer'
          }}
        >
          {cleanUrl}
        </a>
      );
      if (trailing) {
        result.push(trailing);
      }
    } else if (match[6]) {
      // Bold **text** (emails and links inside bold text are also parsed and made clickable)
      const boldText = match[7];
      result.push(
        <strong
          key={key}
          style={{
            fontWeight: '700',
            color: 'var(--ink)'
          }}
        >
          {parseLinksAndEmails(boldText, `${key}-b`)}
        </strong>
      );
    } else if (match[8]) {
      // Inline code `text`
      const codeText = match[9];
      result.push(
        <code
          key={key}
          style={{
            backgroundColor: 'var(--rule-strong, rgba(255, 255, 255, 0.1))',
            padding: '0.12rem 0.35rem',
            borderRadius: '0.25rem',
            fontSize: '0.82em',
            fontFamily: 'monospace',
            color: 'var(--accent, #c8a55c)'
          }}
        >
          {codeText}
        </code>
      );
    } else if (match[10]) {
      // Italic *text* (emails and links inside italic text are also parsed)
      const italicText = match[11];
      result.push(
        <em
          key={key}
          style={{
            fontStyle: 'italic',
            color: 'var(--ink)'
          }}
        >
          {parseLinksAndEmails(italicText, `${key}-i`)}
        </em>
      );
    }

    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < str.length) {
    result.push(str.slice(lastIndex));
  }

  return result.length > 0 ? result : str;
}

// Full message content renderer with line breaks, bullet lists, and numbered lists
function renderMessageContent(text) {
  if (!text) return null;

  const lines = text.split('\n');

  return lines.map((line, idx) => {
    if (!line.trim()) {
      return <div key={`empty-${idx}`} style={{ height: '0.45rem' }} />;
    }

    // Bullet point: "- ", "* ", "• "
    const bulletMatch = line.match(/^(\s*)[-*•]\s+(.*)$/);
    if (bulletMatch) {
      const indent = bulletMatch[1].length > 0 ? '1rem' : '0.35rem';
      const content = bulletMatch[2];
      return (
        <div
          key={`bullet-${idx}`}
          style={{
            display: 'flex',
            alignItems: 'baseline',
            gap: '0.45rem',
            marginLeft: indent,
            lineHeight: 1.5,
            marginTop: '0.15rem'
          }}
        >
          <span style={{ color: 'var(--accent, #c8a55c)', fontSize: '0.75rem', lineHeight: 1 }}>•</span>
          <span style={{ flex: 1 }}>{parseInline(content, `b-${idx}`)}</span>
        </div>
      );
    }

    // Numbered list: "1. ", "2. "
    const numberedMatch = line.match(/^(\s*)(\d+)\.\s+(.*)$/);
    if (numberedMatch) {
      const num = numberedMatch[2];
      const content = numberedMatch[3];
      return (
        <div
          key={`num-${idx}`}
          style={{
            display: 'flex',
            alignItems: 'baseline',
            gap: '0.45rem',
            marginLeft: '0.35rem',
            lineHeight: 1.5,
            marginTop: '0.15rem'
          }}
        >
          <span style={{ color: 'var(--accent, #c8a55c)', fontSize: '0.8rem', fontWeight: '600' }}>{num}.</span>
          <span style={{ flex: 1 }}>{parseInline(content, `n-${idx}`)}</span>
        </div>
      );
    }

    // Regular line
    return (
      <div key={`line-${idx}`} style={{ lineHeight: 1.5, marginTop: idx > 0 ? '0.2rem' : 0 }}>
        {parseInline(line, `l-${idx}`)}
      </div>
    );
  });
}

// Typewriter Component for streaming bot responses smoothly
function TypewriterText({ text, onTick, onDone }) {
  const [displayedLen, setDisplayedLen] = useState(0);

  useEffect(() => {
    if (displayedLen >= text.length) {
      onDone && onDone();
      return;
    }

    // Smooth speed scaling: 1 char for short text, 2-3 for longer text
    const step = text.length > 200 ? 3 : text.length > 80 ? 2 : 1;
    const timer = setTimeout(() => {
      setDisplayedLen((prev) => Math.min(text.length, prev + step));
      onTick && onTick();
    }, 16);

    return () => clearTimeout(timer);
  }, [displayedLen, text, onTick, onDone]);

  const currentText = text.slice(0, displayedLen);

  return (
    <>
      {renderMessageContent(currentText)}
      {displayedLen < text.length && (
        <span
          style={{
            display: 'inline-block',
            width: '2px',
            height: '0.85em',
            backgroundColor: 'var(--accent, #c8a55c)',
            marginLeft: '2px',
            verticalAlign: 'baseline',
            opacity: 0.8
          }}
        />
      )}
    </>
  );
}

function BioBot() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map((m) => ({ ...m, isTyping: false }));
        }
      }
    } catch (e) {
      console.warn(e);
    }
    return INITIAL_MESSAGES;
  });

  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [, setThemeTick] = useState(0);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  // Re-render when Light/Dark mode is toggled from NavBar
  useEffect(() => {
    const observer = new MutationObserver(() => {
      setThemeTick((t) => t + 1);
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['style', 'class'] });
    observer.observe(document.body, { attributes: true, attributeFilter: ['style', 'class'] });
    return () => observer.disconnect();
  }, []);

  // Save conversation messages to localStorage
  useEffect(() => {
    try {
      const sanitized = messages.map((m) => (m.isTyping ? { ...m, isTyping: false } : m));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sanitized));
    } catch (e) {
      console.warn(e);
    }
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
      inputRef.current?.focus();
    }
  }, [isOpen, messages, loading]);

  const handleSend = async (customText) => {
    const textToSend = (customText || prompt).trim();
    if (!textToSend || loading) return;

    const userMsg = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: textToSend,
      time: formatTime(),
      isTyping: false
    };

    setMessages((prev) => [...prev, userMsg]);
    setPrompt('');
    setLoading(true);

    try {
      const res = await fetch('https://siri-like-bot.onrender.com/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: textToSend })
      });

      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();

      setMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now()}`,
          sender: 'bot',
          text: data.response || 'No response received.',
          time: formatTime(),
          isTyping: true // Trigger typewriter animation for new responses
        }
      ]);
    } catch (err) {
      console.error(err);
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          sender: 'bot',
          text: 'Unable to connect right now. Please try again.',
          time: formatTime(),
          isTyping: true
        }
      ]);
    } finally {
      setLoading(false);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  };

  const handleClear = () => {
    const reset = [
      {
        id: `welcome-${Date.now()}`,
        sender: 'bot',
        text: 'Inbox cleared. What would you like to know?',
        time: formatTime(),
        isTyping: false
      }
    ];
    setMessages(reset);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (e) {
      console.warn(e);
    }
  };

  return (
    <div className="persona-root">
      <div
        id="chatbot-block"
        className={`persona-panel ${isOpen ? 'is-open' : 'is-closed'}`}
        role="dialog"
        aria-label="Persona AI Assistant"
        aria-hidden={!isOpen}
      >
        <div className="persona-header">
          <div className="persona-brand">
            <span className="persona-avatar" aria-hidden="true">
              P
            </span>
            <div>
              <div className="persona-title">Persona</div>
              <div className="persona-subtitle">Portfolio Assistant</div>
            </div>
          </div>

          <div className="persona-header-actions">
            <button
              type="button"
              onClick={handleClear}
              title="Clear Inbox"
              className="persona-action-btn"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              title="Close chat"
              aria-label="Close chat"
              className="persona-action-btn"
            >
              Close
            </button>
          </div>
        </div>

        <div className="persona-suggestions">
          {SUGGESTIONS.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => handleSend(item)}
              disabled={loading}
              className="persona-chip"
            >
              {item}
            </button>
          ))}
        </div>

        <div id="result-area" className="persona-messages">
          {messages.map((m) => {
            const isUser = m.sender === 'user';
            return (
              <div
                key={m.id}
                className={`persona-msg-row ${isUser ? 'is-user' : 'is-bot'}`}
              >
                <div
                  id={isUser ? 'user-prompt' : 'bot-ans'}
                  className={`persona-bubble ${isUser ? 'is-user' : 'is-bot'}`}
                >
                  {isUser || !m.isTyping ? (
                    renderMessageContent(m.text)
                  ) : (
                    <TypewriterText
                      text={m.text}
                      onTick={scrollToBottom}
                      onDone={() => {
                        setMessages((curr) =>
                          curr.map((msg) => (msg.id === m.id ? { ...msg, isTyping: false } : msg))
                        );
                      }}
                    />
                  )}
                </div>
                <span className="persona-msg-time">{m.time}</span>
              </div>
            );
          })}

          {loading && (
            <div className="persona-typing">Persona is typing...</div>
          )}

          <div ref={messagesEndRef} />
        </div>

        <div id="input-area" className="persona-input-area">
          <form
            id="prompt-box"
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="persona-form"
          >
            <input
              ref={inputRef}
              id="prompt"
              type="text"
              placeholder="Ask anything..."
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              disabled={loading}
              className="persona-input"
            />
            <button
              id="enter-prompt"
              type="submit"
              disabled={loading || !prompt.trim()}
              className="persona-send"
            >
              Send
            </button>
          </form>
        </div>
      </div>

      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-label={isOpen ? 'Close Persona chat' : 'Open Persona chat'}
        aria-expanded={isOpen}
        className="persona-trigger"
      >
        <span className="persona-trigger-mark" aria-hidden="true">
          P
        </span>
        <span>Persona</span>
        <span
          className={`persona-trigger-chevron${isOpen ? ' is-open' : ''}`}
          aria-hidden="true"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="13"
            height="13"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="m18 15-6-6-6 6" />
          </svg>
        </span>
      </button>
    </div>
  );
}

export default BioBot;