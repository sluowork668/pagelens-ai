import React, { useEffect, useRef, useState } from "react";
import {
  FilePdfOutlined,
  ReadOutlined,
  SearchOutlined,
  BookOutlined,
} from "@ant-design/icons";
import PdfUploader from "./components/PdfUploader";
import ChatComponent from "./components/ChatComponent";
import RenderQA from "./components/RenderQA";
import "./App.css";

export const api = "http://127.0.0.1:5001";
const examples = [
  "When does the studio open on weekdays?",
  "How many people fit in the Cedar meeting room?",
  "Which bus serves the studio?",
];
export default function App() {
  const [provider, setProvider] = useState("");
  const [doc, setDoc] = useState(null);
  const [items, setItems] = useState([]);
  const [pending, setPending] = useState("");
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("");
  const [uploading, setUploading] = useState(false);
  const bottom = useRef();
  useEffect(() => {
    const check = () =>
      fetch(api + "/health")
        .then((r) => r.json())
        .then((r) => setProvider(r.provider))
        .catch(() => setProvider("offline"));
    check();
    const id = setInterval(check, 15000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "nearest" });
  }, [pending, items]);
  const busy = !!pending || uploading;
  async function ask(question) {
    if (!question.trim() || busy || !doc) return;
    setPending(question);
    setError("");
    try {
      const r = await fetch(api + "/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question,
          documentId: doc.documentId,
          provider: doc.provider,
        }),
      });
      const data = await r.json();
      if (!r.ok) throw Error(data.error);
      setItems((old) => [...old, { question, ...data }]);
    } catch (e) {
      setError(e.message);
    } finally {
      setPending("");
    }
  }
  const local = provider === "local";
  return (
    <div className="workspace">
      <header>
        <strong>
          <i>✳</i> PageLens AI
        </strong>
        <span className="divider">Document workspace</span>
        <small className="badge">
          {local
            ? "●  On this Mac"
            : provider === "openai"
              ? "OpenAI · Cloud"
              : provider
                ? "Server offline"
                : "Connecting…"}
        </small>
      </header>
      <div className="desk">
        <aside>
          <h2>
            <BookOutlined /> Library
          </h2>
          <PdfUploader
            api={api}
            disabled={busy || !provider || provider === "offline"}
            setUploading={setUploading}
            onReady={(v) => {
              setDoc(v);
              setItems([]);
              setFilter("");
            }}
            uploading={uploading}
            setError={setError}
          />
          <p className="privacy">
            {local
              ? "English text PDFs work best. Document Q&A runs on this Mac."
              : provider === "openai"
                ? "Cloud mode sends text and questions to OpenAI when you ask. Use non-sensitive files only."
                : "Waiting for the local server."}
          </p>
          {doc && (
            <section className="file">
              <div className="eyebrow">Active document</div>
              <h3>
                <FilePdfOutlined /> {doc.name}
              </h3>
              <small>
                {doc.pages} pages · {doc.chunks} passages
              </small>
              <details>
                <summary>Browse passages</summary>
                <input
                  aria-label="Filter passages"
                  placeholder="Find text…"
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                />
                <div className="passages">
                  {doc.preview.map(
                    (p, i) =>
                      p.text.toLowerCase().includes(filter.toLowerCase()) && (
                        <article key={i}>
                          <b>
                            Page {p.page} · #{i + 1}
                          </b>
                          <p>{p.text}</p>
                        </article>
                      ),
                  )}
                </div>
              </details>
            </section>
          )}
          <div className="footnote">
            Uploads stay in server memory until evicted or restarted. A new
            upload clears the current chat.
          </div>
        </aside>
        <main>
          <div className="bar">
            <span>
              <ReadOutlined /> Reading room
            </span>
            {items.length > 0 && (
              <button disabled={busy} onClick={() => setItems([])}>
                Clear chat
              </button>
            )}
          </div>
          <div className="feed">
            {!items.length && !pending && (
              <section className="intro">
                <div className="illustration">
                  <div />
                  <div />
                  <div>
                    <SearchOutlined />
                  </div>
                </div>
                <div className="eyebrow">
                  {doc ? "Document ready" : "PDF questions & answers"}
                </div>
                <h1>
                  {doc
                    ? "What would you like to know?"
                    : "Read between the lines."}
                </h1>
                <p>
                  {doc
                    ? "Ask a question, then open the cited passages to check the answer."
                    : "Upload a PDF or explore the sample handbook. Follow each answer back to the original page."}
                </p>
                {doc?.sample &&
                  examples.map((q) => (
                    <button
                      className="example"
                      disabled={busy}
                      key={q}
                      onClick={() => ask(q)}
                    >
                      {q} <span>↗</span>
                    </button>
                  ))}
              </section>
            )}
            <RenderQA conversation={items} />
            {pending && (
              <div role="status">
                <p className="question">{pending}</p>
                <p className="working">
                  {items.length
                    ? "Searching the document…"
                    : "Preparing the index and finding evidence…"}
                </p>
              </div>
            )}
            <div ref={bottom} />
          </div>
          {error && <div role="alert">{error}</div>}
          <ChatComponent
            key={doc?.documentId}
            disabled={!doc || busy || provider !== doc.provider}
            onAsk={ask}
          />
        </main>
      </div>
    </div>
  );
}
