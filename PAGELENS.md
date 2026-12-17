# PageLens AI · Local document workspace

PageLens AI extends an instructor-led PDF Q&A project. The original implementation used a shared file path and rebuilt embeddings on every question. This revision has separate per-upload IDs, lazy indexing, a local model option, page citations, a passage inspector, and a small reproducible evaluation.

## Start on this Mac

Run `npm run dev` in this folder. Open http://127.0.0.1:3100 and select **Try sample PDF**. The API listens on 127.0.0.1:5001. For a fresh install use Node 24, run `npm ci` at the root and again inside server. The local backend compiles server/Local.swift with swiftc on first start. It requires macOS 26, a supported Apple Intelligence device with models available, English NLEmbedding, and the Swift toolchain. Stick to English text PDFs for this version. No OCR.

The sample is a fictional six-page handbook created in server/sample.js. Each question is independent. History is displayed for reading, not sent as conversational memory. Browser dictation is optional and may send audio to the browser provider. Read-aloud uses an installed English voice when available.

## Data flow

* Upload parses PDF pages in memory and splits them into at most 500 passages. Defaults are 500 characters and a target overlap of 50. The browser receives a preview. A random document ID identifies each upload. This is a single-machine demo with no account authentication. The server retains at most five documents until eviction or restart. Clearing chat only clears the UI.
* First question builds an in-memory LangChain vector store. Concurrent requests share the build promise. A failed build can retry. New questions still require a query embedding and retrieval.
* Local mode uses Apple Natural Language English sentence vectors and Foundation Models. Hybrid ranking combines cosine similarity and term overlap. The trace shows raw cosine, so results need not be sorted by that number. Top four chunks per search are candidates. Some compound English questions trigger two searches. Local generation uses a narrower sentence selection, validates IDs, and checks numeric tokens. Unsupported answers can still occur. Citations reference PDF page positions, not printed page labels.
* The remote path is optional. Only if you intend to use a paid API, put OPENAI_API_KEY in server/.env and launch with `PAGELENS_PROVIDER=openai npm run dev`. Do not put keys in the React environment. This mode sends document text and questions to OpenAI. It uses text-embedding-3-small and gpt-4o-mini. The legacy cloud adapter is unverified and requires a supported generation model before use. There is no automatic fallback to the network.

## Verification

Run `npm test` inside server for deterministic offline tests. Run `CI=true npm test -- --watchAll=false --runInBand` and `npm run build` at the root. Run `cd server && npm run prestart && node evaluate.js` on this Mac in default mode to refresh results.json. See EVALUATION.md for the scope and limitations.
