/**
 * Test mode: today's prompts can be played again without limit, and progress is
 * saved apart from the real daily result. It is on in `next dev`, and anywhere
 * with `?test` in the URL (e.g. https://…/?test on a phone).
 *
 * Client-only: the game never renders on the server.
 */
export function isTestMode(): boolean {
  if (process.env.NODE_ENV === "development") return true;
  return new URLSearchParams(window.location.search).has("test");
}
