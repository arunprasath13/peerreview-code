import mongoose, { Schema } from "mongoose";

export type UserRole = "user" | "reviewer";

export interface IUser {
  name: string;
  email: string;
  password: string;
  role: UserRole;
}

const userSchema = new Schema<IUser>({
  name: String,
  email: { type: String, unique: true },
  password: String,
  role: {
    type: String,
    enum: ["user", "reviewer"],
    default: "user"
  }
});

export default mongoose.model<IUser>("User", userSchema);
