import type { FeatureExtractionPipeline } from "@huggingface/transformers";
import { logger } from "../../lib/logger";

/**
 * Local embeddings with bge-small-en-v1.5 (384 dimensions, ~33M params, int8).
 * Runs on our own server: no per-call cost, and document text isn't sent anywhere to be indexed.
 * bge asks for an instruction prefix on queries only (not on passages).
 */
const MODEL = "Xenova/bge-small-en-v1.5";
const QUERY_PREFIX = "Represent this sentence for searching relevant passages: ";
/**
 * One passage at a time. On a 512 MB, 0.1 CPU host, groups of 16 ran out of memory and held
 * the event loop past Render's 5 s health check. Measured for the model alone: 368 MB at 16,
 * 215 MB at 4, 178 MB at 1, with about 20% more total time at 1.
 */
const BATCH = 1;

let loading: Promise<FeatureExtractionPipeline> | undefined;

function extractor(): Promise<FeatureExtractionPipeline> {
  loading ??= (async () => {
    const started = Date.now();
    const { pipeline } = await import("@huggingface/transformers");
    const pipe = await pipeline("feature-extraction", MODEL, {
      dtype: "q8",
      // ONNX Runtime's memory arena keeps every buffer it ever grew to: embedding 320 passages
      // peaked at 680 MB with it, about 300 MB without (and ~45% slower). The API must fit in
      // 512 MB on the free host, so memory wins.
      // One thread: the host reports more cores than the CPU share it gives us.
      session_options: {
        enableCpuMemArena: false,
        enableMemPattern: false,
        intraOpNumThreads: 1,
        interOpNumThreads: 1,
      },
    });
    logger.info({ ms: Date.now() - started, model: MODEL }, "embedding model loaded");
    return pipe;
  })().catch((error: unknown) => {
    loading = undefined;
    throw error;
  });
  return loading;
}

async function embed(texts: string[]): Promise<number[][]> {
  const pipe = await extractor();
  const out: number[][] = [];
  for (let i = 0; i < texts.length; i += BATCH) {
    const tensor = await pipe(texts.slice(i, i + BATCH), { pooling: "cls", normalize: true });
    out.push(...(tensor.tolist() as number[][]));
    tensor.dispose();
    // Let the event loop breathe between batches so HTTP requests stay responsive.
    await new Promise((r) => setImmediate(r));
  }
  return out;
}

export function embedPassages(texts: string[]) {
  return embed(texts);
}

export async function embedQuery(text: string): Promise<number[]> {
  const [vector] = await embed([QUERY_PREFIX + text]);
  if (!vector) throw new Error("Embedding failed");
  return vector;
}

/** Load the model at boot so the first upload or question isn't slow. */
export function warmEmbeddings() {
  extractor().catch((error: unknown) =>
    logger.error({ err: error }, "embedding model failed to load"),
  );
}
