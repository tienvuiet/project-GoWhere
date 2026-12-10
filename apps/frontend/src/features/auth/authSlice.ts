import { createSlice } from '@reduxjs/toolkit'
import type { PayloadAction } from '@reduxjs/toolkit'

interface AuthState {
  accessToken: string | null
}

const initialState: AuthState = { accessToken: null }

const auth = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    sessionStarted(state, action: PayloadAction<string>) {
      state.accessToken = action.payload
    },
    sessionEnded(state) {
      state.accessToken = null
    },
  },
})

export const { sessionStarted, sessionEnded } = auth.actions
export const authReducer = auth.reducer
export const selectAccessToken = (state: { auth: AuthState }) => state.auth.accessToken
