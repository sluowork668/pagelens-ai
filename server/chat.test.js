import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { ask, buildIndex, insufficient, splitPdf } from "./chat.js";
import { createApp } from "./api.js";

// A generated two-page fixture keeps tests independent of user uploads.
function pdf(city) {
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R 5 0 R] /Count 2 >>",
  ];
  for (const text of ["Office handbook", "Office location is " + city]) {
    const stream = "BT /F1 14 Tf 40 600 Td (" + text + ") Tj ET";
    objects.push(
      "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 500 700] " +
        "/Resources << /Font << /F1 7 0 R >> >> /Contents " +
        (objects.length + 2) +
        " 0 R >>",
      "<< /Length " + stream.length + " >>\nstream\n" + stream + "\nendstream",
    );
  }
  objects.push("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
  let body = "%PDF-1.4\n";
  let offsets = "0000000000 65535 f \n";
  objects.forEach((obj, i) => {
    offsets += String(body.length).padStart(10, "0") + " 00000 n \n";
    body += i + 1 + " 0 obj\n" + obj + "\nendobj\n";
  });
  return new Blob(
    [
      body +
        "xref\n0 8\n" +
        offsets +
        "trailer\n<< /Size 8 /Root 1 0 R >>\nstartxref\n" +
        body.length +
        "\n%%EOF\n",
    ],
    { type: "application/pdf" },
  );
}

const embed = (text) => (text.includes("location") ? [1, 0] : [0, 1]);
const build = (chunks) =>
  buildIndex(chunks, {
    embedDocuments: async (texts) => texts.map(embed),
    embedQuery: async (text) => embed(text),
  });
const answer = (index, question) =>
  ask(index, question, async (_, passages) => ({
    answer: passages[0].text,
    ids: [1, 1],
  }));

test("PDF page metadata survives splitting, cosine retrieval and citation deduplication", async () => {
  const index = await build(await splitPdf(pdf("Boston")));
  const result = await answer(index, "location");
  assert.deepEqual(result.sources, [
    { id: 1, page: 2, text: "Office location is Boston" },
  ]);
});

test("missing or fabricated evidence triggers abstention", async () => {
  const index = await build(await splitPdf(pdf("Boston")));
  for (const ids of [[], [0], [1, 9], ["1"]]) {
    const result = await ask(index, "unknown", async () => ({
      answer: "Guess",
      ids,
    }));
    assert.equal(result.answer, insufficient);
    assert.deepEqual(result.sources, []);
  }
});

test("same filenames stay isolated, concurrent questions share an index, eviction is explicit", async (t) => {
  let builds = 0;
  const app = createApp({
    build: (chunks) => {
      builds++;
      return build(chunks);
    },
    answer,
    capacity: 2,
  });
  const server = app.listen(0, "127.0.0.1");
  t.after(() => server.close());
  await once(server, "listening");
  const base = "http://127.0.0.1:" + server.address().port;
  async function upload(city) {
    const body = new FormData();
    body.append("file", pdf(city), "sample.pdf");
    const response = await fetch(base + "/upload", { method: "POST", body });
    assert.equal(response.status, 200);
    return (await response.json()).documentId;
  }
  const query = (documentId) =>
    fetch(base + "/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ documentId, question: "location" }),
    });
  const a = await upload("Boston"),
    b = await upload("Paris");
  assert.equal(builds, 0);
  const results = await Promise.all(
    [a, b, a].map(async (id) => (await (await query(id)).json()).answer),
  );
  assert.deepEqual(
    results,
    ["Boston", "Paris", "Boston"].map((x) => "Office location is " + x),
  );
  assert.equal(builds, 2);
  await upload("London");
  assert.equal((await query(a)).status, 404);
});

test("a compound question with missing evidence abstains", async () => {
  const index = await build(await splitPdf(pdf("Boston")));
  const result = await ask(index, "location and what time?", async (q) =>
    q.includes("time")
      ? { answer: "", ids: [] }
      : { answer: "Boston", ids: [1] },
  );
  assert.deepEqual(result.sources, []);
  assert.equal(result.answer, insufficient);
});

test("retrieved but uncited passages stay distinct", async () => {
  const result = await answer(
    await build(await splitPdf(pdf("Boston"))),
    "location",
  );
  assert.equal(result.retrieval.length, 2);
  assert.equal(result.retrieval[0].score, 1);
  assert.equal(result.sources.length, 1);
});
