import "dotenv/config";
import { createApp } from "./api.js";
import { engine } from "./engine.js";

if (!process.env.OPENAI_API_KEY && process.env.REACT_APP_OPENAI_API_KEY) {
  process.env.OPENAI_API_KEY = process.env.REACT_APP_OPENAI_API_KEY;
}
const port = Number(process.env.PORT || 5001);
const settings = engine(process.env.PAGELENS_PROVIDER);
createApp(settings).listen(port, "127.0.0.1", () =>
  console.log("PageLens AI listening on 127.0.0.1", port, settings.provider),
);
