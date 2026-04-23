import { Request, RequestHandler } from "express";
import jwt from "jsonwebtoken";
export interface AuthTokenPayload {
  id: string;
  role: "user" | "reviewer";
  name: string;
  email: string;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthTokenPayload;
}

const auth: RequestHandler = (req, res, next): void => {
  const token = req.headers.authorization?.split(" ")[1];

  if (!token) {
    res.status(401).json({ msg: "No token" });
    return;
  }

  try {
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET as string
    ) as AuthTokenPayload;
    (req as AuthenticatedRequest).user = decoded;
    next();
  } catch {
    res.status(401).json({ msg: "Invalid token" });
  }
};

export default auth;
