import type { Request, Response, NextFunction } from 'express'

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.session.userId || !req.session.clubId || !req.session.role) {
    res.status(401).json({ error: 'not_authenticated' })
    return
  }
  req.userId = req.session.userId
  req.clubId = req.session.clubId
  req.role = req.session.role
  next()
}
