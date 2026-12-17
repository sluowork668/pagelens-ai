# PageLens AI evaluation · December 17, 2026

## Scope

Local English demo on an Apple Silicon Mac. Natural Language supplied 512-dimensional sentence embeddings. Foundation Models generated structured answers. Cloud verification was not completed. No successful OpenAI inference or remote quality scores are claimed. No user PDF went to the remote service.

The six-page Harbor Studio handbook and 18 questions are synthetic. This is a **development set** used to change the code. It has 12 single-page questions, two requiring two pages, and four with missing facts. Scores cannot predict accuracy on new material.

## Retrieval experiment

For each of the 14 answerable queries, count a hit only when the raw cosine search includes every required page. Reuse query vectors and change the number of candidates. These are plain retrieval measurements before hybrid reranking or decomposition.

| Characters / overlap | Chunks | Top 3 | Top 4 | Top 5 |
|---|---:|---:|---:|---:|
| 500 / 0 | 12 | 11/14 | 13/14 | 13/14 |
| 500 / 50 | 12 | 11/14 | 13/14 | 13/14 |
| 1000 / 100 | 6 | 14/14 | 14/14 | 14/14 |

At 1000 characters every page fits in one passage. Searching five of six passages covers most of the handbook. Page hits alone cannot establish a universal best setting. The application keeps 500/50 with four candidates per search.

## End-to-end checks

Each answerable case requires the expected keywords or numbers and the exact set of cited page numbers. Unanswerable cases must return no citations. This test cannot detect all hallucinations or verify support for every claim.

| Local pipeline | Answer checks | Abstentions | Total |
|---|---:|---:|---:|
| Initial local model with cosine search | 9/14 | 3/4 | 12/18 |
| Hybrid search, sentence filtering, compound questions and short answer expansion | 14/14 | 4/4 | 18/18 |

One early answer confused the $6 replacement fee with the $48 monthly price. Another named a studio instead of its bus route. The revised implementation reranks candidates using term overlap, checks numeric evidence, and can return a full supporting sentence for short extracts. These heuristics may discard useful paraphrases. Answers may include section headings. Complex questions beyond the simple English splitting rule may be incomplete.

Median warm-index answer pipeline time was 434 ms on the final run. Includes query embedding and answer processing, excludes PDF parsing, initial index creation, HTTP and browser rendering. The 500/50 synthetic index took 193 ms. No per-token remote API usage is needed in local mode.

Run the instructions in PAGELENS.md. The initial output is in server/baseline.json. The current run is in server/results.json. In that file, pages and hits refer to raw cosine retrieval. rankedPages, cited and check reflect the full application pipeline at 500/50 and K=4. The initial pipeline is archived as results only. Model outputs and latency can vary.

## Additional local smoke tests

* The original 26-page course PDF yielded 221 chunks. One first request took 5658 ms. A different follow-up question about a pivot took 662 ms and cited page 10. A pool-hours question returned insufficient evidence in 333 ms. Different questions prevent treating this timing as a controlled speedup.
* Four further handbook checks found Willow Square, the two-month membership pause, two hours of parking, and abstained on a missing CEO address. The pause question had exposed a false refusal during tuning.
* Headless Chromium at 1330 × 830 and 390 × 844 loaded the sample, asked two questions, expanded a citation, verified index reuse, cleared chat and filtered passages. No horizontal overflow was detected. Voice input and playback were not exercised.
* Five backend tests, one frontend test and the production build passed. The legacy React test helper and build dependencies emit deprecation or browser-data warnings.

Before citing quality metrics externally, freeze the pipeline and evaluate on an independent labeled corpus with human review of claim-level evidence.
