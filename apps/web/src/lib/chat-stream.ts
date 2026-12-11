import { type AnswerMode, apiErrorSchema, type ChatEvent, type LanguageCode } from "@viq/shared";
import { ApiError } from "./api";
import { publicEnv } from "./public-env";

/**
 * POSTs a question and reads the Server-Sent Events reply. Errors before the stream opens
 * (validation, 404, rate limit) arrive as normal JSON and are thrown as ApiError.
 */
export async function streamQuestion(
  conversationId: string,
  question: string,
  onEvent: (event: ChatEvent) => void,
  options: { mode?: AnswerMode; language?: LanguageCode } = {},
  signal?: AbortSignal,
) {
  let res: Response;
  try {
    res = await fetch(`${publicEnv.apiUrl}/api/chat/conversations/${conversationId}/messages`, {
      method: "POST",
      credentials: "include",
      headers: { "content-type": "application/json", accept: "text/event-stream" },
      body: JSON.stringify({ question, ...options }),
      signal,
    });
  } catch {
    throw new ApiError(
      0,
      "offline",
      "We couldn't reach the server. Check your connection and try again.",
    );
  }
  if (!res.ok || !res.body) {
    const parsed = apiErrorSchema.safeParse(await res.json().catch(() => null));
    throw new ApiError(
      res.status,
      parsed.success ? parsed.data.error.code : "unknown",
      parsed.success ? parsed.data.error.message : "Something went wrong. Please try again.",
    );
  }

  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += value;
    let cut = buffer.indexOf("\n\n");
    while (cut !== -1) {
      const frame = buffer.slice(0, cut);
      buffer = buffer.slice(cut + 2);
      for (const line of frame.split("\n")) {
        if (line.startsWith("data: ")) onEvent(JSON.parse(line.slice(6)) as ChatEvent);
      }
      cut = buffer.indexOf("\n\n");
    }
  }
}
