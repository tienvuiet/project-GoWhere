import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { Component } from './AdminPlaces'
import { root } from './model'
import { hoursError } from './Editors'

vi.mock('./LocationMap', () => ({ LocationMap: () => null }))

beforeEach(() => {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute('open', '')
  }
  HTMLDialogElement.prototype.close = function () {
    this.removeAttribute('open')
  }
})
afterEach(cleanup)
function show(path = '') {
  render(
    <RouterProvider
      router={createMemoryRouter([{ path: root + '/*', Component }], { initialEntries: [root + path] })}
    />
  )
}
const button = (name: string) => screen.getByRole('button', { name })
const click = (name: string) => fireEvent.click(button(name))
const type = (name: string, value: string) => fireEvent.change(screen.getByLabelText(name), { target: { value } })

it('counts unresolved places once, combines Vietnamese search with filters and resets the list', async () => {
  show()
  expect(button('Tổng địa điểm 1.248')).toBeTruthy()
  expect(button('Đang hiển thị 1.180')).toBeTruthy()
  expect(button('Đang ẩn 45')).toBeTruthy()
  click('Cần kiểm tra 23')
  expect(await screen.findByText(/trong 23 địa điểm/)).toBeTruthy()
  type('Tìm kiếm tên hoặc địa chỉ địa điểm', 'bep nha')
  expect(await screen.findByText('Không tìm thấy địa điểm phù hợp.')).toBeTruthy()
  click('Đặt lại bộ lọc')
  expect(await screen.findByText('Bếp Nhà')).toBeTruthy()
  type('Tìm kiếm tên hoặc địa chỉ địa điểm', 'may coffee')
  expect(await screen.findByText(/trong 1 địa điểm/)).toBeTruthy()
  expect(screen.getAllByRole('rowheader')).toHaveLength(1)
})
it('requires a reason to hide or restore a place, keeps its business status and records both actions', async () => {
  show()
  for (const action of ['Ẩn địa điểm', 'Khôi phục địa điểm']) {
    click('Thao tác với Mây Coffee')
    click(action)
    expect(button('Xác nhận').hasAttribute('disabled')).toBe(true)
    type('Lý do thay đổi *', 'Kiểm tra thông tin')
    click('Xác nhận')
    const row = screen.getByText('Mây Coffee').closest('tr')!
    expect(within(row).getByText('Đang hoạt động')).toBeTruthy()
    expect(within(row).getByText(action === 'Ẩn địa điểm' ? 'Đang ẩn' : 'Đang hiển thị')).toBeTruthy()
  }
  fireEvent.click(screen.getByText('Mây Coffee'))
  fireEvent.click(await screen.findByRole('link', { name: 'Lịch sử thay đổi' }))
  expect(await screen.findByText('Đang hiển thị → Đang ẩn')).toBeTruthy()
  expect(screen.getByText('Đang ẩn → Đang hiển thị')).toBeTruthy()
})
it('requires a resolution note before closing a report and updates the pending place count', async () => {
  show('/reports')
  click('Xem báo cáo 1041')
  click('Đánh dấu đã xử lý')
  expect(screen.getByRole('alert')).toBeTruthy()
  type('Ghi chú xử lý *', 'Đã đối chiếu')
  click('Đánh dấu đã xử lý')
  expect(screen.getByRole('status').textContent).toContain('Trần Hoàng Nam')
  fireEvent.click(screen.getByRole('link', { name: 'Danh sách địa điểm' }))
  expect(await screen.findByRole('button', { name: 'Cần kiểm tra 22' })).toBeTruthy()
})
it('keeps edits behind a confirmation when leaving and supports saving an incomplete draft', async () => {
  show('/new')
  type('Tên địa điểm *', 'Cà phê Hoa')
  fireEvent.click(screen.getByRole('link', { name: 'Hủy' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Tiếp tục chỉnh sửa' }))
  click('Lưu bản nháp')
  expect(await screen.findByRole('heading', { name: 'Cà phê Hoa' })).toBeTruthy()
  expect(screen.getByText('Bản nháp')).toBeTruthy()
})
it('detects overlapping time intervals while allowing split opening hours', () => {
  expect(
    hoursError({
      mode: 'open',
      slots: [
        ['07:00', '11:30'],
        ['11:00', '22:00'],
      ],
    })
  ).toBeTruthy()
  expect(
    hoursError({
      mode: 'open',
      slots: [
        ['07:00', '11:30'],
        ['13:00', '22:00'],
      ],
    })
  ).toBe('')
})
