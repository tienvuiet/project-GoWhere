function websocketUrl(value: string): string {
  const url = new URL(value, window.location.href)
  if (url.protocol === 'http:') url.protocol = 'ws:'
  if (url.protocol === 'https:') url.protocol = 'wss:'
  if (!['ws:', 'wss:'].includes(url.protocol)) throw new Error('Invalid WebSocket URL')
  return url.toString()
}

export const env = {
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || '/api/v1',
  websocketUrl: websocketUrl(import.meta.env.VITE_WS_URL || '/ws'),
}
