import { apiErrorSchema } from "@viq/shared";
import { publicEnv } from "./public-env";

/** An error from our API, with the server's friendly message. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function toApiError(res: Response): Promise<ApiError> {
  const body: unknown = await res.json().catch(() => null);
  const parsed = apiErrorSchema.safeParse(body);
  if (parsed.success)
    return new ApiError(res.status, parsed.data.error.code, parsed.data.error.message);
  return new ApiError(res.status, "unknown", "Something went wrong. Please try again.");
}

/** fetch for our API: sends the session cookie and turns error JSON into ApiError. */
export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${publicEnv.apiUrl}${path}`, {
      ...init,
      credentials: "include",
      headers: {
        ...(init?.body && !(init.body instanceof FormData)
          ? { "content-type": "application/json" }
          : {}),
        ...init?.headers,
      },
    });
  } catch {
    throw new ApiError(
      0,
      "offline",
      "We couldn't reach the server. Check your connection and try again.",
    );
  }
  if (!res.ok) throw await toApiError(res);
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

/** Multipart upload with progress (fetch can't report upload progress yet). */
export function uploadWithProgress<T>(
  path: string,
  form: FormData,
  onProgress: (fraction: number) => void,
): Promise<T> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${publicEnv.apiUrl}${path}`);
    xhr.withCredentials = true;
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(e.loaded / e.total);
    };
    xhr.onerror = () =>
      reject(
        new ApiError(
          0,
          "offline",
          "The upload was interrupted. Check your connection and try again.",
        ),
      );
    xhr.onload = () => {
      let body: unknown = null;
      try {
        body = JSON.parse(xhr.responseText);
      } catch {}
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(body as T);
        return;
      }
      const parsed = apiErrorSchema.safeParse(body);
      reject(
        new ApiError(
          xhr.status,
          parsed.success ? parsed.data.error.code : "unknown",
          parsed.success ? parsed.data.error.message : "The upload failed. Please try again.",
        ),
      );
    };
    xhr.send(form);
  });
}
