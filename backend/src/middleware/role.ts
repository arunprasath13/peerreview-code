import { RequestHandler } from "express";
import type { UserRole } from "../models/User";
import type { AuthenticatedRequest } from "./auth";

const role = (requiredRole: UserRole): RequestHandler => {
  return (req, res, next): void => {
    const authReq = req as AuthenticatedRequest;

    if (authReq.user?.role !== requiredRole) {
      res.status(403).json({
        msg: "Access denied: insufficient permissions"
      });
      return;
    }

    next();
  };
};

export default role;
