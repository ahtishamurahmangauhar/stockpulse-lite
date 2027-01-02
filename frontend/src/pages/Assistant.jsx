import { useEffect, useRef, useState } from "react";
import { postJson } from "../api.js";
import { Send } from "../Component/icons.jsx";
import Layout from "../Component/Layout.jsx";

const QUICK_QUESTIONS = [
  "What are the top products?",
  "What is the total revenue and AOV?",
  "What is ABC classification?",
  "How should I handle slow-moving stock?",
];

export default function Assistant({ header, chat, setChat }) {
  const [question, setQuestion] = useState("");
  const log = useRef(null);
  const waiting = chat.some((m) => m.pending);

  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight });
  }, [chat]);

  const ask = async (text) => {
    const q = text.trim();
    if (!q || waiting) return;
    setQuestion("");
    setChat((prev) => [...prev, { q, pending: true }]);
    let reply;
    try {
      reply = await postJson("/api/chat", { question: q });
    } catch {
      reply = { answer: "The assistant could not be reached. Check that the backend is running, then ask again.", sources: [] };
    }
    setChat((prev) => prev.map((m) => (m.pending ? { q, ...reply } : m)));
  };

  return (
    <Layout header={header}>
      <div className="split chat-split">
        <section>
          <h1>Ask about your stock</h1>
          <p className="lead">Get sales figures from your data, or advice from the inventory guides.</p>
          <ul className="suggestions">
            {QUICK_QUESTIONS.map((q) => (
              <li key={q}><button type="button" disabled={waiting} onClick={() => ask(q)}>{q}</button></li>
            ))}
          </ul>
        </section>
        <section className="chat card" aria-label="Conversation">
          <div className="chat-log" ref={log} role="log" tabIndex={0}>
            {!chat.length && <p className="empty">Choose a question, or type your own below.</p>}
            {chat.map((m, i) => (
              <div key={i} className="exchange">
                <p className="asked">{m.q}</p>
                {m.pending ? <p className="answer waiting">Looking it up</p> : (
                  <div className="answer">
                    <p>{m.answer}</p>
                    {m.sources?.length > 0 && <p className="sources">From {[...new Set(m.sources.map((s) => s.title))].join(", ")}</p>}
                  </div>
                )}
              </div>
            ))}
          </div>
          <form className="ask" onSubmit={(e) => { e.preventDefault(); ask(question); }}>
            <input aria-label="Your question" placeholder="Ask about sales or inventory" value={question} onChange={(e) => setQuestion(e.target.value)} />
            <button type="submit" aria-label="Ask" title="Ask" disabled={waiting || !question.trim()}><Send /></button>
          </form>
        </section>
      </div>
    </Layout>
  );
}
