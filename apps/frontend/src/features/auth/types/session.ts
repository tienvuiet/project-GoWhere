export type Role = 'USER' | 'ADMIN'

export interface CurrentUser {
  subject: string
  roles: Role[]
}
