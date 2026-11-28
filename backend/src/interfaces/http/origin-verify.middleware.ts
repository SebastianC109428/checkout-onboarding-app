import type { NextFunction, Request, Response } from 'express';

export const ORIGIN_VERIFY_HEADER = 'x-origin-verify';

/**
 * CloudFront agrega un header secreto a cada petición hacia la API. Si la URL
 * de la Lambda se llama directamente (sin pasar por CloudFront), se rechaza.
 * Sin secreto configurado (desarrollo local) no hace nada.
 */
export const originVerifyMiddleware =
  (secret?: string) => (req: Request, res: Response, next: NextFunction) => {
    if (!secret || req.headers[ORIGIN_VERIFY_HEADER] === secret) return next();
    res.status(403).json({ statusCode: 403, message: 'Forbidden' });
  };
