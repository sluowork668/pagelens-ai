import { writeFile } from "node:fs/promises";
import { samplePdf } from "./sample.js";
import { engine } from "./engine.js";
import { splitPdf, ask } from "./chat.js";
import { localAnswer, localEmbeddings } from "./local.js";

const cases = [
  ["When does the studio open on weekdays?", [1], ["8 am"]],
  ["What time does the front desk close on Saturday?", [1], ["4 pm"]],
  ["What is the standard monthly membership fee?", [2], ["48"]],
  ["How much does it cost to replace a lost membership card?", [2], ["6"]],
  ["How many people fit in the Cedar meeting room?", [3], ["six|6"]],
  ["How early must I cancel a room reservation?", [3], ["four|4"]],
  ["How long may I keep a borrowed camera?", [4], ["three|3"]],
  ["What is the daily penalty for returning a camera late?", [4], ["5"]],
  ["How much is a color print per page?", [5], ["0.40|40 cents"]],
  ["Where is the print lab?", [5], ["second|2nd"]],
  ["Which bus serves the studio?", [6], ["17"]],
  ["Where can I leave my bicycle?", [6], ["courtyard"]],
  [
    "What does a day pass cost and how many people can Birch seat?",
    [2, 3],
    ["14", "twelve|12"],
  ],
  [
    "What bus stops outside and what time does the studio open on weekdays?",
    [6, 1],
    ["17", "8 am"],
  ],
  ["Who founded Harbor Studio?", [], []],
  ["What is the Wi-Fi password?", [], []],
  ["How much is a coffee at the cafe?", [], []],
  ["What is the studio's phone number?", [], []],
];
const queries = await localEmbeddings.embedDocuments(cases.map((x) => x[0]));
const runs = [];
for (const [size, overlap] of [
  [500, 0],
  [500, 50],
  [1000, 100],
]) {
  const chunks = await splitPdf(new Blob([samplePdf()]), size, overlap);
  const start = performance.now();
  const index = await engine().build(chunks);
  const indexMs = Math.round(performance.now() - start);
  for (const k of [3, 4, 5]) {
    const rows = [];
    for (const [i, [question, expected, patterns]] of cases.entries()) {
      const hits = await index.similaritySearchVectorWithScore(queries[i], k);
      const pages = hits.map(([d]) => d.metadata.loc.pageNumber);
      const row = {
        question,
        expected,
        pages,
        allPages: expected.every((p) => pages.includes(p)),
      };
      if (size === 500 && overlap === 50 && k === 4) {
        const start = performance.now();

        const { answer, sources, retrieval } = await ask(
          index,
          question,
          localAnswer,
        );
        const cited = sources.map((x) => x.page);
        Object.assign(row, {
          answer,
          cited,
          rankedPages: retrieval.map((r) => r.page),
          ms: Math.round(performance.now() - start),
          check: expected.length
            ? patterns.every((p) =>
                new RegExp("\\b(?:" + p + ")\\b", "i").test(answer),
              ) &&
              expected.every((p) => cited.includes(p)) &&
              cited.every((p) => expected.includes(p))
            : !cited.length,
        });
        console.log(i + 1, row.check, answer.slice(0, 120));
      }
      rows.push(row);
    }
    runs.push({
      size,
      overlap,
      k,
      indexMs,
      chunks: chunks.length,
      hits: rows.filter((r) => r.expected.length && r.allPages).length,
      rows,
    });
  }
}
await writeFile(
  new URL("./results.json", import.meta.url),
  JSON.stringify(runs, null, 2) + "\n",
);
console.table(runs.map(({ rows, ...metrics }) => metrics));
