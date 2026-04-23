import mongoose, { Schema } from "mongoose";

export type SubmissionStatus = "pending" | "approved" | "rejected";

export interface ISubmission {
  code: string;
  baseCode?: string;
  language: string;
  status: SubmissionStatus;
  currentVersion: number;
  authorId: mongoose.Types.ObjectId;
  authorName: string;
  reviewerId?: mongoose.Types.ObjectId;
  reviewerName?: string;
  reviewedAt?: Date;
}

const submissionSchema = new Schema<ISubmission>(
  {
    code: String,
    baseCode: { type: String, default: "" },
    language: String,
    currentVersion: { type: Number, default: 1 },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending"
    },
    authorId: { type: Schema.Types.ObjectId, ref: "User" },
    authorName: String,
    reviewerId: { type: Schema.Types.ObjectId, ref: "User" },
    reviewerName: String,
    reviewedAt: Date
  },
  { timestamps: true }
);

export default mongoose.model<ISubmission>("Submission", submissionSchema);
