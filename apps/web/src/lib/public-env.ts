/** Values the browser may see. Only NEXT_PUBLIC_* variables belong here. */
export const publicEnv = {
  apiUrl: process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000",
} as const;
