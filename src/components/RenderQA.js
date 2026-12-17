import React from "react";
import { SoundOutlined } from "@ant-design/icons";
export default function RenderQA({ conversation }) {
  function speak(answer) {
    window.speechSynthesis.cancel();
    const voice = window.speechSynthesis
      .getVoices()
      .find((v) => v.localService && v.lang.startsWith("en"));
    if (!voice) {
      window.alert("No local English voice is available.");
      return;
    }
    const speech = new SpeechSynthesisUtterance(answer);
    speech.voice = voice;
    window.speechSynthesis.speak(speech);
  }
  return conversation.map(
    ({ question, answer, sources, retrieval, cached, indexMs, totalMs }, i) => (
      <article key={i} className="turn">
        <p className="question">{question}</p>
        <div className="eyebrow">
          ✳ PageLens AI{" "}
          {window.speechSynthesis && (
            <button
              title="Read aloud"
              aria-label="Read aloud"
              onClick={() => speak(answer)}
            >
              <SoundOutlined />
            </button>
          )}
        </div>
        <p className="answer">{answer}</p>
        {sources.map((s) => (
          <details key={s.id} className="citation">
            <summary>Page {s.page} · View passage</summary>
            <blockquote>{s.text}</blockquote>
          </details>
        ))}
        {retrieval && (
          <details className="trace">
            <summary>
              Retrieval details · {cached ? "Cached index" : "New index"} ·{" "}
              {(totalMs / 1000).toFixed(1)} s
            </summary>
            <small>
              Index wait {indexMs} ms · Cosine similarity measures relevance,
              not accuracy.
            </small>
            {retrieval.map((hit) => (
              <article key={hit.id}>
                <b>
                  #{hit.id} · Page {hit.page} · {hit.score.toFixed(3)}{" "}
                  {sources.some((s) => s.id === hit.id) ? "· Cited" : ""}
                </b>
                <p>{hit.text}</p>
              </article>
            ))}
          </details>
        )}
      </article>
    ),
  );
}
