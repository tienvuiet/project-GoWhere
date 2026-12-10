import { expect, test } from 'vitest'
import { authReducer, selectAccessToken, sessionEnded, sessionStarted } from './authSlice'

test('keeps the current access token in memory until logout', () => {
  const auth = authReducer(undefined, sessionStarted('test-access-token'))
  expect(selectAccessToken({ auth })).toBe('test-access-token')
  expect(selectAccessToken({ auth: authReducer(auth, sessionEnded()) })).toBeNull()
})
