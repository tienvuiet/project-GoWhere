export type Role = 'USER' | 'MODERATOR' | 'ADMIN'

export function landingPage(roles: Role[]) {
  if (!Array.isArray(roles)) return null
  if (roles.includes('ADMIN')) return '/admin'
  if (roles.includes('MODERATOR')) return '/moderator'
  return roles.includes('USER') ? '/' : null
}

export interface CurrentUser {
  subject: string
  displayName?: string
  username?: string
  email?: string
  avatarUrl?: string
  bio?: string
  location?: string
  createdAt?: string
  roles: Role[]
}
