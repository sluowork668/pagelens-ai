import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";

function run(input) {
  return new Promise((resolve, reject) => {
    const child = execFile(
      fileURLToPath(new URL("./local-ai", import.meta.url)),
      [],
      { timeout: 60000, maxBuffer: 24 * 1024 * 1024 },
      (error, stdout) => {
        if (error) return reject(error);
        try {
          resolve(JSON.parse(stdout));
        } catch (e) {
          reject(e);
        }
      },
    );
    child.stdin.on("error", reject);
    child.stdin.end(JSON.stringify(input));
  });
}

export const localEmbeddings = {
  embedDocuments: (texts) => run({ texts }),
  embedQuery: async (text) => (await run({ texts: [text] }))[0],
};
// Give the on-device model sentence-sized evidence and map selections back to chunks.
const stop = new Set(
  "the of what where how why when which does do can is are it on to i a an for and much many in my me this at per with".split(
    " ",
  ),
);
function terms(s) {
  return [...new Set(s.toLowerCase().match(/[a-z0-9]+/g) || [])]
    .filter((w) => w.length > 1 && !stop.has(w))
    .map((w) => w.replace(/(ing|ement|ship|ed|e|s)$/, ""));
}
export async function localAnswer(question, passages) {
  const words = terms(question);
  const options = [];
  for (const p of passages) {
    for (const text of p.text.replace(/\s+/g, " ").split(/(?<=[.!?])\s+/)) {
      if (text.length < 12 || options.some((x) => x.text === text)) continue;
      const tokens = terms(text);
      options.push({
        text,
        parent: p.id,
        rank: words.filter((t) => tokens.includes(t)).length,
      });
    }
  }
  const price = /\b(how much|price|costs?|fees?|penalty)\b/i.test(question);
  const phone = /\b(phone number|telephone|hotline)\b/i.test(question);
  const pool = options.filter(
    (s) =>
      (!price ||
        /[$€£]|\b(dollars?|cents?|free|euros?|pounds?)\b/i.test(s.text)) &&
      (!phone || /\d[\d() .+-]{5,}\d/.test(s.text)),
  );
  const best = Math.max(...pool.map((x) => x.rank));
  // For yes/no questions, the subject and its qualifying condition can be in different sentences.
  const binary = /^(can|may|is|are|does|do|will|could)\b/i.test(
    question.trim(),
  );
  const evidence = pool
    .filter((x) => x.rank >= (binary ? Math.max(0, best - 1) : best))
    .sort((a, b) => b.rank - a.rank)
    .slice(0, 5);
  if (!evidence.length) return { answer: "", ids: [] };
  const output = await run({
    question,
    passages: evidence.map(({ text }, i) => ({ text, id: i + 1 })),
  });
  const selected = output.ids?.map((id) => evidence[id - 1]);
  if (!selected?.length || selected.some((s) => !s) || !output.answer?.trim())
    return { answer: "", ids: [] };
  const facts = selected.map((s) => s.text).join(" ");
  if (
    (output.answer.match(/\d+(?:\.\d+)?/g) || []).some(
      (n) => !(facts.match(/\d+(?:\.\d+)?/g) || []).includes(n),
    )
  )
    return { answer: "", ids: [] };
  // Restore context for terse extracts, e.g. an isolated name or date.
  const fragment = output.answer
    .trim()
    .replace(/[.!?]$/, "")
    .toLowerCase();
  const sentence = selected.find(
    (x) =>
      x.text.toLowerCase().includes(fragment) &&
      x.text.length <= 240 &&
      /[.!?]$/.test(x.text),
  );
  const answer =
    selected.length === 1 &&
    fragment.length > 0 &&
    fragment.split(/\s+/).length <= 3 &&
    sentence
      ? sentence.text
      : output.answer;
  return { answer, ids: selected.map((s) => s.parent) };
}

// Combine semantic and lexical relevance for exact names and short factual queries.
// The score shown in the inspector remains the original cosine similarity.
export function hybrid(index, count) {
  const search = index.similaritySearchWithScore.bind(index);
  index.similaritySearchWithScore = async (question, k = 4) => {
    const words = terms(question);
    const matches = await search(question, count);
    return matches
      .map(([doc, score]) => {
        const tokens = new Set(terms(doc.pageContent));
        const overlap =
          words.filter((t) => tokens.has(t)).length / Math.max(1, words.length);
        return { doc, score, rank: score + 0.65 * overlap };
      })
      .sort((a, b) => b.rank - a.rank)
      .slice(0, k)
      .map(({ doc, score }) => [doc, score]);
  };
  return index;
}
