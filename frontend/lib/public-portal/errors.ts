export function formatIntakeError(message: string, fieldErrors?: Record<string, string>) {
  return [message, ...Object.entries(fieldErrors || {}).map(([field, detail]) => `${field}: ${detail}`)].join(' · ');
}
