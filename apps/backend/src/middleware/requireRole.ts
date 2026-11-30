import type { Request, Response, NextFunction } from 'express'

/** Muss nach requireAuth laufen, setzt sich auf req.role fort. */
export function requireRole(role: 'trainer' | 'member') {
  return (req: Request, res: Response, next: NextFunction) => {
    if (req.role !== role) {
      res.status(403).json({ error: 'forbidden' })
      return
    }
    next()
  }
}
