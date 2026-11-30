export {}

declare global {
  namespace Express {
    interface Request {
      clubId?: string
      userId?: string
      role?: 'trainer' | 'member'
    }
  }
}
