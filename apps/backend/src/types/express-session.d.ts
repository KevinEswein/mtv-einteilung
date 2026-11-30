import 'express-session'

declare module 'express-session' {
  interface SessionData {
    userId: string
    clubId: string
    role: 'trainer' | 'member'
  }
}
