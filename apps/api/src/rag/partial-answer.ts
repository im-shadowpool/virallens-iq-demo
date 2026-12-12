/**
 * Reads the "status" and "answer" fields out of a structured-output JSON reply that is still
 * arriving, so the answer text can be shown while it is written. The schema puts "status"
 * first and "answer" second, and the model writes keys in schema order.
 */
export function readPartialAnswer(json: string): { status: string | null; answer: string } {
  const status = /"status"\s*:\s*"([a-z]+)"/.exec(json)?.[1] ?? null;
  const key = /"answer"\s*:\s*"/.exec(json);
  if (!key) return { status, answer: "" };
  let raw = "";
  let i = key.index + key[0].length;
  while (i < json.length) {
    const c = json[i];
    if (c === "\\") {
      // Wait for the whole escape before using it.
      const width = json[i + 1] === "u" ? 6 : 2;
      if (i + width > json.length) break;
      raw += json.slice(i, i + width);
      i += width;
      continue;
    }
    if (c === '"') break;
    raw += c;
    i++;
  }
  try {
    return { status, answer: JSON.parse(`"${raw}"`) as string };
  } catch {
    return { status, answer: "" };
  }
}
