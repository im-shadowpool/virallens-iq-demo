/**
 * Downloads the embedding model during the build, so the deployed API starts with it on disk
 * instead of fetching ~35 MB from Hugging Face on every cold start.
 */
import { embedQuery } from "../src/services/ai/embeddings";

await embedQuery("warm up");
console.log("Embedding model cached.");
process.exit(0);
