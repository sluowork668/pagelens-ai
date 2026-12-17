# PageLens AI · Checking the answer behind a citation

## A correct page can still support the wrong answer

In a fictional studio handbook, the standard monthly subscription and the replacement card charge appear on the same page. My first local model returned the replacement charge. A page retrieval test alone would have counted that as a success.

The [recorded demo](demo.mp4) shows the revised flow. The reader checks the $48 answer against the page, asks a second question, and then requests a fact the document does not contain.

## What changed

I started from a course application that uploaded a PDF and used retrieval-augmented generation. Its single shared path could mix uploads, and each question rebuilt the document vectors.

| Decision | Benefit | Trade-off |
| --- | --- | --- |
| Random upload IDs and lazy, shared index construction | Separates documents and avoids duplicate builds | An ID is not access control. Restarting loses the cache. |
| 512-dimensional sentence vectors and keyword overlap | Favors exact names and stronger semantic matches | Lexical filtering can discard paraphrases. |
| Numbered evidence and original page excerpts | Makes it possible to check the answer at its source | A valid page number cannot guarantee the claim. |
| Local Swift helper for Apple models | No external model key for typed local questions | Requires a compatible Mac and adds process startup time. |

![Local architecture](architecture.svg)

## What I tested

I compared nine combinations of passage length, overlap and candidate count. For 14 answerable questions, raw cosine search with 500-character chunks and four candidates recovered all required pages in 13 cases. Four more questions checked refusal behavior. After I changed retrieval, split selected compound questions, and added sentence and number checks, all 18 development checks passed. [Read the full results](../EVALUATION.md).

The next validation step is a new labeled corpus with human review of each claim. A hosted version would also need authentication or a restricted sample, server-side quotas, and an explicit data retention policy.
