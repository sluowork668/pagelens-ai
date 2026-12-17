import { samplePdf } from "./sample.js";
import express from "express";
import cors from "cors";
import multer from "multer";
import { randomUUID } from "node:crypto";
import { ask, buildIndex, splitPdf } from "./chat.js";

export function createApp({
  build = buildIndex,
  answer = ask,
  capacity = 5,
  provider = "test",
} = {}) {
  const app = express();
  const documents = new Map();
  app.use(cors({ origin: /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/ }));
  app.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    if (
      req.headers.origin &&
      !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.origin)
    ) {
      return res.sendStatus(403);
    }
    next();
  });
  app.get("/health", (_, res) => res.json({ provider }));
  app.get("/sample.pdf", (_, res) => res.type("pdf").send(samplePdf()));
  app.use(express.json({ limit: "16kb" }));
  const upload = multer({ limits: { fileSize: 10 * 1024 * 1024, files: 1 } });

  app.post("/upload", upload.single("file"), async (req, res) => {
    if (req.file?.buffer.toString("ascii", 0, 5) !== "%PDF-") {
      return res.status(400).json({ error: "Select a PDF file." });
    }
    let chunks;
    try {
      chunks = await splitPdf(new Blob([req.file.buffer]));
    } catch {
      return res
        .status(422)
        .json({ error: "Cannot read this PDF. Try an unlocked document." });
    }
    if (!chunks.length || chunks.length > 500) {
      return res
        .status(422)
        .json({
          error: "Choose a shorter PDF with selectable text (1–500 chunks).",
        });
    }
    const documentId = randomUUID();
    documents.set(documentId, { chunks });
    if (documents.size > capacity)
      documents.delete(documents.keys().next().value);
    res.json({
      documentId,
      chunks: chunks.length,
      provider,
      pages: chunks[0].metadata.pdf.totalPages,
      preview: chunks.map((c) => ({
        page: c.metadata.loc.pageNumber,
        text: c.pageContent,
      })),
    });
  });

  app.post("/chat", async (req, res) => {
    const { documentId, question } = req.body || {};
    if (req.body?.provider && req.body.provider !== provider)
      return res.status(409).json({ error: "Model changed. Reload the page." });
    const doc = documents.get(documentId);
    if (!doc)
      return res
        .status(404)
        .json({ error: "Upload the PDF again to continue." });
    if (
      typeof question !== "string" ||
      !question.trim() ||
      question.length > 2000
    ) {
      return res
        .status(400)
        .json({ error: "Ask a question of 1–2000 characters." });
    }
    try {
      const cached = Boolean(doc.index);
      const start = performance.now();
      // Concurrent first questions share one promise. Retry only failed indexing.
      doc.index ??= Promise.resolve()
        .then(() => build(doc.chunks))
        .catch((error) => {
          delete doc.index;
          throw error;
        });
      const index = await doc.index;
      const ready = performance.now();
      const result = await answer(index, question.trim());
      res.json({
        ...result,
        cached,
        indexMs: Math.round(ready - start),
        totalMs: Math.round(performance.now() - start),
      });
    } catch {
      res
        .status(502)
        .json({
          error:
            provider === "local"
              ? "Local inference failed. Check Apple Intelligence availability or try a shorter question in English."
              : "Check your OpenAI API key and network connection.",
        });
    }
  });
  app.use((error, req, res, next) => {
    res
      .status(400)
      .json({ error: "Invalid request. Upload one PDF up to 10 MB." });
  });
  return app;
}
