import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { Provider } from 'react-redux'
import { createAppStore } from '../../app/store'
import { Component, userNavigation } from './AdminUsers'
import { day, expire, initialRecord, moderate, moderationReducer } from './userModeration'

afterEach(cleanup)
beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute('open', '')
  }
  HTMLDialogElement.prototype.close = function () {
    this.removeAttribute('open')
  }
})

function renderUsers() {
  render(
    <Provider store={createAppStore()}>
      <MemoryRouter initialEntries={['/admin/users']}>
        <Component />
      </MemoryRouter>
    </Provider>
  )
}

it('uses the shared admin menu and highlights only the users page', () => {
  renderUsers()
  const menu = screen.getByRole('navigation', { name: 'Điều hướng quản trị' })
  expect(Array.from(menu.children, (item) => item.textContent)).toEqual(userNavigation.map((item) => item.label))
  expect(within(menu).getByRole('link', { current: 'page' }).getAttribute('href')).toBe('/admin/users')
})

it('paginates the user list, including the partially filled last page', () => {
  renderUsers()
  expect(screen.getAllByRole('rowheader')).toHaveLength(8)
  const nav = within(screen.getByRole('navigation', { name: 'Phân trang người dùng' }))
  fireEvent.click(nav.getByLabelText('Trang 16054'))
  expect(screen.getAllByRole('rowheader')).toHaveLength(6)
  expect(nav.getByLabelText('Trang sau').hasAttribute('disabled')).toBe(true)
  fireEvent.change(screen.getByLabelText('Số người dùng mỗi trang'), { target: { value: '16' } })
  expect(screen.getAllByRole('rowheader')).toHaveLength(16)
  expect(nav.getByLabelText('Trang 1').getAttribute('aria-current')).toBe('page')
})

it('combines user search with warning and report filters, and resets the table', async () => {
  renderUsers()
  const search = screen.getByLabelText('Tìm tên, email hoặc mã người dùng')
  fireEvent.change(search, { target: { value: 'tran minh khoa' } })
  expect(await screen.findByText('Hiển thị 1 – 1 trong 1 người dùng')).toBeTruthy()
  fireEvent.change(screen.getByLabelText('Cảnh báo'), { target: { value: '2' } })
  fireEvent.change(screen.getByLabelText('Báo cáo'), { target: { value: 'no' } })
  expect(await screen.findByText(/Không tìm thấy người dùng/)).toBeTruthy()
  fireEvent.change(screen.getByLabelText('Báo cáo'), { target: { value: 'yes' } })
  expect(await screen.findByText('Trần Minh Khoa')).toBeTruthy()
  fireEvent.click(screen.getByLabelText('Đặt lại bộ lọc'))
  expect(await screen.findByText('Hiển thị 1 – 8 trong 128.430 người dùng')).toBeTruthy()
})

const dialog = (name: string) => within(screen.getByRole('dialog', { name }))
function openProfile() {
  renderUsers()
  fireEvent.click(screen.getByText('thaovy.ng@example.com'))
  return dialog('Chi tiết người dùng')
}

it('updates the warning template and logs a personalized in-app warning without leaving the list', () => {
  const drawer = openProfile()
  fireEvent.click(drawer.getByText('Gửi cảnh báo'))
  const modal = dialog('Gửi cảnh báo')
  fireEvent.change(modal.getByLabelText('Lý do cảnh báo'), { target: { value: 'Quấy rối' } })
  const message = modal.getByLabelText('Nội dung cảnh báo') as HTMLTextAreaElement
  expect(message.value).toContain('quấy rối')
  fireEvent.change(message, { target: { value: 'Vui lòng dừng bình luận quấy rối.' } })
  fireEvent.click(modal.getByRole('button', { name: 'Gửi cảnh báo' }))
  expect(drawer.getByRole('status').textContent).toContain('Đã gửi cảnh báo')
  expect(screen.getAllByRole('rowheader')[0]?.parentElement?.children[4]?.textContent).toBe('1')
  fireEvent.click(drawer.getByText('Xem lịch sử'))
  expect(drawer.getByText('Quấy rối')).toBeTruthy()
  expect(drawer.getByText('Vui lòng dừng bình luận quấy rối.')).toBeTruthy()
})

it('requires selected permissions, records their expiry and lets the administrator lift restrictions', () => {
  const drawer = openProfile()
  fireEvent.click(drawer.getByText('Hạn chế quyền'))
  const modal = dialog('Hạn chế quyền')
  const submit = modal.getByRole('button', { name: 'Hạn chế quyền' })
  fireEvent.click(submit)
  expect(modal.getByRole('alert').textContent).toContain('ít nhất một quyền')
  fireEvent.click(modal.getByLabelText('Đăng đánh giá'))
  fireEvent.change(modal.getByLabelText('Lý do xử lý'), { target: { value: 'Nội dung trùng nhau' } })
  fireEvent.click(submit)
  expect(drawer.getByText(/Hạn chế quyền đến/)).toBeTruthy()
  fireEvent.click(drawer.getByText('Gỡ hạn chế'))
  const lift = dialog('Gỡ hạn chế')
  fireEvent.change(lift.getByLabelText('Lý do xử lý'), { target: { value: 'Đã kiểm tra' } })
  fireEvent.click(lift.getByRole('button', { name: 'Gỡ hạn chế' }))
  expect(drawer.getByText('Đang hoạt động')).toBeTruthy()
})

it('requires explicit confirmation and a reason for a permanent ban', () => {
  const drawer = openProfile()
  fireEvent.click(drawer.getByText('Cấm vĩnh viễn'))
  const modal = dialog('Cấm vĩnh viễn')
  const submit = modal.getByText('Xác nhận cấm vĩnh viễn')
  expect(submit.hasAttribute('disabled')).toBe(true)
  fireEvent.change(modal.getByLabelText('Lý do cấm chi tiết'), {
    target: { value: 'Mạo danh nhiều lần sau khi được nhắc nhở.' },
  })
  expect(submit.hasAttribute('disabled')).toBe(true)
  fireEvent.click(modal.getByRole('checkbox'))
  fireEvent.click(submit)
  expect(drawer.getByText('Khôi phục tài khoản')).toBeTruthy()
})

it('can restore permissions on appeal and updates the list and audit trail', async () => {
  renderUsers()
  fireEvent.click(screen.getByRole('link', { name: /Khiếu nại/ }))
  fireEvent.click(await screen.findByText('Trần Minh Khoa'))
  const drawer = dialog('Chi tiết người dùng')
  fireEvent.click(drawer.getByText('Chấp nhận khiếu nại'))
  const modal = dialog('Chấp nhận khiếu nại')
  fireEvent.click(modal.getByRole('checkbox'))
  fireEvent.change(modal.getByLabelText('Lý do quyết định'), { target: { value: 'Đã xóa bản trùng' } })
  fireEvent.click(modal.getByRole('button', { name: 'Chấp nhận khiếu nại' }))
  expect(drawer.getByText('Đã chấp nhận')).toBeTruthy()
  expect(drawer.getByText('Đang hoạt động')).toBeTruthy()
  fireEvent.click(drawer.getByText('Lịch sử xử lý'))
  expect(drawer.getByText('Đã xóa bản trùng')).toBeTruthy()
})

it('rejects sensitive moderator actions and expires temporary suspensions with a system record', () => {
  const time = Date.now()
  const initial = initialRecord(128429, 'active', 0)
  const request = {
    id: 128429,
    role: 'MODERATOR' as const,
    time,
    action: 'suspended' as const,
    reason: 'Kiểm tra',
    until: time + day,
  }
  expect(moderationReducer({}, moderate({ initial, request }))).toEqual({})
  const result = moderationReducer({}, moderate({ initial, request: { ...request, role: 'ADMIN' } }))
  expect(result[128429]?.status).toBe('suspended')
  const restored = moderationReducer(result, expire(time + day))
  expect(restored[128429]?.status).toBe('active')
  expect(restored[128429]?.history[0]?.actor).toBe('Hệ thống')
})
