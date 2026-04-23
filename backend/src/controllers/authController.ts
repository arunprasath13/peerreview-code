import { RequestHandler } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User, { type IUser, type UserRole } from "../models/User";
import type { AuthTokenPayload } from "../middleware/auth";
import type { Request } from "express";

interface AuthUserResponse {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

interface RegisterBody {
  name: string;
  email: string;
  password: string;
  role?: UserRole;
}

interface LoginBody {
  email: string;
  password: string;
}

const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

const serializeUser = (user: IUser & { _id: unknown }): AuthUserResponse => ({
  id: String(user._id),
  name: user.name,
  email: user.email,
  role: user.role
});

export const register: RequestHandler<{}, unknown, RegisterBody> = async (
  req,
  res
): Promise<void> => {
  try {
    const { name, email, password, role } = req.body;

    if (!name?.trim()) {
      res.status(400).json({ msg: "Name is required" });
      return;
    }

    if (!isEmail(email)) {
      res.status(400).json({ msg: "Valid email is required" });
      return;
    }

    if (!password || password.length < 8) {
      res.status(400).json({ msg: "Password must be at least 8 characters" });
      return;
    }

    if (role && role !== "user" && role !== "reviewer") {
      res.status(400).json({ msg: "Invalid role" });
      return;
    }

    const existingUser = await User.findOne({ email });

    if (existingUser) {
      res.status(409).json({ msg: "Email is already registered" });
      return;
    }

    const hashed = await bcrypt.hash(password, 10);

    const user = await User.create({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password: hashed,
      role: role || "user"
    });

    res.status(201).json({ user: serializeUser(user) });
  } catch {
    res.status(500).json({ msg: "Error registering user" });
  }
};

export const login: RequestHandler<{}, unknown, LoginBody> = async (
  req,
  res
): Promise<void> => {
  try {
    const { email, password } = req.body;

    if (!isEmail(email)) {
      res.status(400).json({ msg: "Valid email is required" });
      return;
    }

    if (!password) {
      res.status(400).json({ msg: "Password is required" });
      return;
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() });

    if (!user) {
      res.status(400).json({ msg: "User not found" });
      return;
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      res.status(400).json({ msg: "Invalid password" });
      return;
    }

    const authUser = serializeUser(user);
    const tokenPayload: AuthTokenPayload = authUser;

    const token = jwt.sign(
      tokenPayload,
      process.env.JWT_SECRET as string,
      { expiresIn: "1d" }
    );

    res.json({ token, user: authUser });
  } catch {
    res.status(500).json({ msg: "Login error" });
  }
};

export const getMe = async (req: Request, res: Parameters<RequestHandler>[1]): Promise<void> => {
  try {
    const token = req.headers.authorization?.split(" ")[1];

    if (!token) {
      res.status(401).json({ msg: "Unauthorized" });
      return;
    }

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET as string
    ) as AuthTokenPayload;
    const user = await User.findById(decoded.id);

    if (!user) {
      res.status(404).json({ msg: "User not found" });
      return;
    }

    res.json(serializeUser(user));
  } catch {
    res.status(401).json({ msg: "Unauthorized" });
  }
};
