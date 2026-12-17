import { buildIndex, ask } from "./chat.js";
import { localEmbeddings, localAnswer, hybrid } from "./local.js";
import { OpenAIEmbeddings } from "langchain/embeddings/openai";

export function engine(provider = "local") {
  if (!["local", "openai"].includes(provider))
    throw Error("Unknown PAGELENS_PROVIDER");
  const local = provider === "local";
  return {
    provider,
    build: async (chunks) =>
      local
        ? hybrid(await buildIndex(chunks, localEmbeddings), chunks.length)
        : buildIndex(
            chunks,
            new OpenAIEmbeddings({
              modelName: "text-embedding-3-small",
              maxRetries: 1,
            }),
          ),
    answer: (index, question) =>
      ask(index, question, local ? localAnswer : undefined),
  };
}
