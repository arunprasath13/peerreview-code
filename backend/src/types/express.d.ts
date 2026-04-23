import type { UserRole } from "../models/User";

declare module "express-serve-static-core" {
  interface Request {
    user?: {
      id: string;
      role: UserRole;
      name: string;
      email: string;
    };
  }
}

export {};
