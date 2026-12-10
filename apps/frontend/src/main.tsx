import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import { RouterProvider } from 'react-router/dom'
import { router } from './app/router/router'
import { startSessionLifecycle, store } from './app/store'

const root = document.getElementById('root')
if (!root) throw new Error('Missing root element')

const stopLifecycle = startSessionLifecycle()
if (import.meta.hot) import.meta.hot.dispose(stopLifecycle)

createRoot(root).render(
  <StrictMode>
    <Provider store={store}>
      <RouterProvider router={router} />
    </Provider>
  </StrictMode>,
)
