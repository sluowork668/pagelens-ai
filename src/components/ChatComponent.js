import React, { useState, useRef, useEffect } from "react";
import { ArrowUpOutlined, AudioOutlined } from "@ant-design/icons";
export default function ChatComponent({ disabled, onAsk }) {
  const [text, setText] = useState("");
  const [recording, setRecording] = useState(false);
  const [notice, setNotice] = useState("");
  const rec = useRef();
  const Recognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;
  useEffect(
    () => () => {
      rec.current?.abort();
      window.speechSynthesis?.cancel();
    },
    [],
  );
  function dictate() {
    if (recording) {
      rec.current.stop();
      return;
    }
    if (
      !window.confirm(
        "Browser dictation may send audio to your browser provider. Start dictation?",
      )
    )
      return;
    setNotice("");
    const r = new Recognition();
    rec.current = r;
    r.onresult = (e) => setText(e.results[0][0].transcript);
    r.onerror = () =>
      setNotice("Dictation unavailable. Type your question instead.");
    r.onend = () => setRecording(false);
    r.start();
    setRecording(true);
  }
  return (
    <footer>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!disabled && text.trim()) {
            onAsk(text.trim());
            setText("");
          }
        }}
      >
        <input
          aria-label="Question"
          maxLength={2000}
          disabled={disabled}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={recording ? "Listening…" : "Ask about your PDF…"}
        />
        {Recognition && (
          <button
            type="button"
            disabled={disabled}
            aria-label="Dictate"
            aria-pressed={recording}
            onClick={dictate}
          >
            <AudioOutlined />
          </button>
        )}
        <button
          className="send"
          aria-label="Send"
          disabled={disabled || !text.trim() || recording}
        >
          <ArrowUpOutlined />
        </button>
      </form>
      <small>
        {notice || "Answers can be incomplete. Check the source passages."}
      </small>
    </footer>
  );
}
