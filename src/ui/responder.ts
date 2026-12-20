export function responderUrl(value?: string): string | null {
  if (!value) return null
  const short = /^https:\/\/forms\.gle\/[a-zA-Z0-9_-]+$/
  const full = /^https:\/\/docs\.google\.com\/forms\/d\/(?:e\/)?[a-zA-Z0-9_-]+\/viewform(?:\?usp=(?:sharing|sf_link|dialog|header|send_form))?$/
  return short.test(value) || full.test(value) ? value : null
}
