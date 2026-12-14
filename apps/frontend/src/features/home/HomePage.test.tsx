import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { Provider } from 'react-redux'
import { MemoryRouter } from 'react-router'
import { afterEach, expect, test, vi } from 'vitest'
import { createAppStore } from '../../app/store'
import { Component as HomePage } from './HomePage'

function renderHome() {
  render(<Provider store={createAppStore()}>
    <MemoryRouter><HomePage /></MemoryRouter>
  </Provider>)
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

test('shows the four hot plans and expands and collapses the full list', () => {
  renderHome()
  const section = within(screen.getByRole('region', { name: 'Kế hoạch đang thịnh hành' }))
  expect(section.getAllByRole('article')).toHaveLength(4)
  expect(section.getAllByText('Hot')).toHaveLength(4)
  fireEvent.click(section.getByRole('button', { name: 'Xem tất cả kế hoạch' }))
  expect(section.getAllByRole('article')).toHaveLength(8)
  fireEvent.click(section.getByRole('button', { name: 'Thu gọn' }))
  expect(section.getAllByRole('article')).toHaveLength(4)
})

test('shows the back-to-top button after scrolling and returns immediately', () => {
  const scrollTo = vi.fn()
  vi.stubGlobal('scrollTo', scrollTo)
  renderHome()
  const backToTop = () => screen.queryByRole('button', { name: 'Về đầu trang' })
  expect(backToTop()).toBeNull()
  vi.stubGlobal('scrollY', 350)
  fireEvent.scroll(window)
  fireEvent.click(screen.getByRole('button', { name: 'Về đầu trang' }))
  expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'instant' })
  expect(document.activeElement?.id).toBe('trang-chu')
  vi.stubGlobal('scrollY', 0)
  fireEvent.scroll(window)
  expect(backToTop()).toBeNull()
})
