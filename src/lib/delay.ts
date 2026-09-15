export function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function jitter(baseMs: number, spreadMs: number): number {
  return baseMs + Math.random() * spreadMs;
}
