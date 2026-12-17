# PageLens AI

**Ask an English PDF a question and check the evidence on your Mac.**

A handbook lists a $48 monthly fee and a $6 replacement card. An early version cited the right page and answered $6. That failure shaped PageLens AI. Readers can open the cited text, inspect the other passages the model saw, and see when there is too little evidence to answer.

[Watch the 45-second walkthrough](https://raw.githubusercontent.com/sluowork668/pagelens-ai/main/docs/demo.mp4) · [Case study](docs/case-study.md) · [Evaluation](EVALUATION.md) · [Setup and internals](PAGELENS.md)

[![PageLens AI with a six-page sample handbook and three suggested questions](docs/screenshots/1330-2.png)](docs/demo.mp4)

## Try it on a Mac

Requires macOS 26, Apple Intelligence enabled with its on-device models ready, English Natural Language sentence embeddings, Swift 6.2 command line tools and Node 24 with npm. Tested on Apple Silicon. The first backend start compiles a Swift helper.

```sh
git clone https://github.com/sluowork668/pagelens-ai.git
cd pagelens-ai
npm ci
(cd server && npm ci)
npm run dev
```

Open [the workspace](http://127.0.0.1:3100). The API runs on port 5001. Select **Try sample PDF** to open the fictional Harbor Studio handbook. No key is needed for this local workflow.

1. Ask “What is the standard monthly membership fee?” and expand the passage from page 2.
2. Ask “Which bus serves the studio?” and inspect the cached index and candidates under **Retrieval details**.
3. Ask “Who founded Harbor Studio?” The handbook does not say.

[Desktop answer](docs/screenshots/1330-3.png) · [Mobile workspace](docs/screenshots/390-2.png) · [Mobile citation](docs/screenshots/390-3.png)

## How it works

![Local upload, indexing, retrieval and answer verification](docs/architecture.svg)

React and Express handle reading and upload. LangChain preserves page numbers during splitting. A Swift helper calls Apple Natural Language and Foundation Models. Document embeddings are cached by upload ID. Each new question uses a fresh query vector. The scores shown in the inspector are cosine similarities, while the actual ranking also considers term overlap.

## Project background

This started as a guided PDF Q&A course exercise. The extension adds on-device inference, separate upload IDs, shared in-flight index builds, hybrid ranking, citation checks, a passage inspector and a repeatable evaluation. See the [case study](docs/case-study.md) for decisions and limitations.

## Checks

```sh
(cd server && npm test)
CI=true npm test -- --watchAll=false --runInBand
npm run build
(cd server && npm run prestart && node evaluate.js)
```

The first three commands use deterministic tests or a frontend build. The last runs actual on-device inference and rewrites server/results.json. The local baseline passed 12/18 development checks and the revised pipeline passed 18/18 on those same questions. These are in-sample checks, not a general accuracy estimate.

## Scope and privacy

Local single-machine prototype. Use trusted, non-sensitive text PDFs only. No user authentication, durable storage or OCR. The server retains up to five uploads until eviction or restart. Clearing chat only clears the visible history. Typed local Q&A does not send the PDF to a cloud model. Optional browser dictation may use a browser service. An experimental OpenAI adapter is present but unverified and disabled by default. No cloud deployment is included.

## Roadmap

The local macOS app is the current release. The following items are planned. No hosted service is live.

1. **Cloud demo** — Let visitors ask their own questions about a pre-indexed sample handbook without installing the app. Validate a supported cloud model and embedding provider against the local baseline. Keep local mode as the default.
2. **Usage and privacy controls** — Keep credentials on the server, cap requests and spending, and define retention rules before accepting public uploads.
3. **Independent evaluation** — Freeze the retrieval settings, test on unseen PDFs, and review whether each cited passage actually supports the answer. Compare latency and per-query cost across modes.
4. **PDF navigation and OCR** — Open the cited page with the supporting text highlighted, then add support for scanned documents.
