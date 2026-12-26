import type { Role } from '@prisma/client';

// Tells TypeScript that Express requests can carry the logged-in user,
// so middleware and controllers that read req.user are ordinary Express handlers.
declare global {
  namespace Express {
    interface Request {
      /** Set by authenticateUser for requests with a valid access token */
      user?: {
        id: number;
        email: string;
        role: Role;
        mustChangePassword?: boolean;
      };
    }
  }
}

export {};
