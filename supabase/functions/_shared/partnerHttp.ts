/** Shared partner throttling response, including queue saturation. Never strips retry headers. */
export function respostaLimite(segundos: number, message: string, headers: Record<string, string> = {}, error = 'RATE_LIMITED') {
  const retry_after = Number.isFinite(segundos) ? Math.max(1, Math.ceil(segundos)) : 60
  return new Response(JSON.stringify({ success: false, error, message, retry_after }), {
    status: 429,
    headers: { ...headers, 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'Retry-After': String(retry_after), 'Access-Control-Expose-Headers': 'Retry-After' },
  })
}