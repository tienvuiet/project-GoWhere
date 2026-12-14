import type { ReactNode } from 'react'

const icons = {
  mail: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m4 7 8 6 8-6" /></>,
  lock: <><rect x="5" y="10" width="14" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3" /></>,
  user: <><circle cx="12" cy="7" r="3.5" /><path d="M5 21v-2a7 7 0 0 1 14 0v2" /></>,
  eye: <><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z" /><circle cx="12" cy="12" r="2.5" /></>,
  eyeOff: <><path d="m3 3 18 18M10.6 6.1 12 6c6.5 0 10 6 10 6a15 15 0 0 1-3.2 3.6M6.2 7.7A15 15 0 0 0 2 12s3.5 6 10 6a10 10 0 0 0 4.2-.9M9.9 10a3 3 0 0 0 4.1 4.1" /></>,
  arrow: <path d="M3 12h17m-6-6 6 6-6 6" />,
  group: <><path fill="currentColor" stroke="none" d="M12 11a3.4 3.4 0 1 0 0-6.8 3.4 3.4 0 0 0 0 6.8ZM5 10.8a2.6 2.6 0 1 0 0-5.2 2.6 2.6 0 0 0 0 5.2Zm14 0a2.6 2.6 0 1 0 0-5.2 2.6 2.6 0 0 0 0 5.2ZM12 12.5c-3.6 0-6 2.1-6 5V20h12v-2.5c0-2.9-2.4-5-6-5ZM5 12c-2.8 0-4.5 1.7-4.5 4v2H4v-.5c0-2 .8-3.7 2.2-5.2A6 6 0 0 0 5 12Zm14 0c-.4 0-.8 0-1.2.3a7 7 0 0 1 2.2 5.2v.5h3.5v-2c0-2.3-1.7-4-4.5-4Z" /></>,
  check: <><circle cx="12" cy="12" r="10" fill="currentColor" stroke="none" /><path d="m7.5 12.1 3 3 6-6" stroke="white" strokeWidth="2" /></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M7 3v4m10-4v4M3 10h18m-13 4h1m6 0h1m-8 3h1m6 0h1" /></>,
  pin: <path fill="currentColor" stroke="none" fillRule="evenodd" d="M12 1.5a8.5 8.5 0 0 0-8.5 8.5c0 5.6 8.5 12.5 8.5 12.5s8.5-6.9 8.5-12.5A8.5 8.5 0 0 0 12 1.5Zm0 5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z" />,
  vote: <><rect x="3" y="13" width="4" height="8" rx="1" fill="currentColor" stroke="none" /><rect x="10" y="3" width="4" height="18" rx="1" fill="currentColor" stroke="none" /><rect x="17" y="9" width="4" height="12" rx="1" fill="currentColor" stroke="none" /></>,
  heart: <path fill="currentColor" stroke="none" d="M12 21S2 15.1 2 8.7A5.2 5.2 0 0 1 12 6.8a5.2 5.2 0 0 1 10 1.9C22 15.1 12 21 12 21Z" />,
} satisfies Record<string, ReactNode>

export type IconName = keyof typeof icons

export function AuthIcon({ name }: { name: IconName }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">{icons[name]}</svg>
}

export function Wordmark() {
  return <span className="auth-wordmark">
    <svg aria-hidden="true" viewBox="0 0 38 44" fill="none">
      <path d="M19 0a18 18 0 0 0-18 18c0 10 18 25 18 25s18-15 18-25A18 18 0 0 0 19 0Z" fill="#0ca965" />
      <path d="M19 0A18 18 0 0 0 3.6 8.7l9.6 11.7 11-10.6L19 0Z" fill="#38df9b" />
      <path d="M19 0a18 18 0 0 1 14.4 7.2l-8.3 9.5-5.8-4.8L19 0Z" fill="#20c984" />
      <path d="m3.6 8.7 12.6 15.2-5.5 8A31 31 0 0 1 1 18a18 18 0 0 1 2.6-9.3Z" fill="#02ad73" />
      <path d="M10.7 31.9 19 43l8.7-9.1-9.4-11.5-7.6 9.5Z" fill="#006943" />
      <path d="m19 9 9.5 8.8-9.5 11-9.4-11L19 9Z" fill="white" />
      <path d="M37 18c0 5.2-4.7 11.2-9.3 15.9l-5.2-6.3L36 12a17 17 0 0 1 1 6Z" fill="#00985b" />
    </svg>
    <span>GoWhere</span>
  </span>
}

export const providers = ['Google', 'Facebook', 'Apple'] as const
type Provider = typeof providers[number]

export function ProviderIcon({ name }: { name: Provider }) {
  if (name === 'Google') return <svg aria-hidden="true" viewBox="0 0 48 48">
    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z" />
    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94a11.1 11.1 0 0 1-4.8 7.17l7.73 6C44.38 38 46.98 31.87 46.98 24.55Z" />
    <path fill="#FBBC05" d="M10.53 28.59a14.42 14.42 0 0 1 0-9.18l-7.98-6.19a24 24 0 0 0 0 21.56l7.98-6.19Z" />
    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.91-5.81l-7.73-6c-2.15 1.45-4.92 2.31-8.18 2.31-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z" />
  </svg>
  if (name === 'Facebook') return <svg aria-hidden="true" viewBox="0 0 24 24">
    <circle cx="12" cy="12" r="12" fill="#0866ff" />
    <path fill="white" d="M14 24V14.4h3.1l.5-3.6H14V8.5c0-1 .3-1.7 1.8-1.7h1.9V3.6a24 24 0 0 0-2.8-.2c-2.8 0-4.7 1.7-4.7 4.8v2.6H7v3.6h3.2v9.5a12 12 0 0 0 3.8.1Z" />
  </svg>
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">
    <path d="M17.05 12.54c-.03-3 2.45-4.46 2.57-4.53-1.41-2.06-3.59-2.34-4.35-2.36-1.85-.2-3.63 1.1-4.57 1.1-.96 0-2.4-1.08-3.95-1.05-2.02.03-3.91 1.2-4.95 3.02-2.14 3.7-.54 9.16 1.51 12.16 1.03 1.47 2.23 3.11 3.8 3.05 1.54-.06 2.11-.98 3.97-.98 1.83 0 2.37.98 3.97.94 1.65-.02 2.69-1.47 3.68-2.95a12 12 0 0 0 1.68-3.44c-.04-.02-3.32-1.27-3.35-4.96ZM14.06 3.69A5.38 5.38 0 0 0 15.29 0a5.49 5.49 0 0 0-3.54 1.75c-.78.9-1.47 2.37-1.29 3.74 1.35.1 2.73-.68 3.6-1.8Z" transform="translate(1 0)" />
  </svg>
}

export function FlightPath() {
  return <svg className="auth-flight" aria-hidden="true" viewBox="0 0 136 185" fill="none">
    <path d="M64 46c-24 25 13 42-4 74-11 22-35 10-26-2 10-13 30 8 4 22-8 5-19 5-27 10" stroke="#56d5a6" strokeWidth="1.5" strokeLinecap="round" strokeDasharray="5 6" />
    <path d="m41 29 75-21-22 48-27-15-12 11-3-16-11-4c-2-.6-2-2.4 0-3Z" fill="#93e8c5" />
    <path d="m52 36 64-28-49 33-12 11-3-16Z" fill="#18af75" />
    <path d="m55 52 4-13 8 2-12 11Z" fill="#007d52" />
    <path d="M99 133a15 15 0 0 0-15 15c0 9 15 24 15 24s15-15 15-24a15 15 0 0 0-15-15Zm0 8a7 7 0 1 1 0 14 7 7 0 0 1 0-14Z" fill="#62d58c" fillRule="evenodd" />
  </svg>
}
