import mongoose, { Schema } from "mongoose";

export interface IComment {
  submissionId: mongoose.Types.ObjectId;
  authorId: mongoose.Types.ObjectId;
  authorName: string;
  lineNumber?: number;
  body: string;
}

const commentSchema = new Schema<IComment>(
  {
    submissionId: { type: Schema.Types.ObjectId, ref: "Submission", index: true },
    authorId: { type: Schema.Types.ObjectId, ref: "User" },
    authorName: String,
    lineNumber: Number,
    body: String
  },
  { timestamps: true }
);

export default mongoose.model<IComment>("Comment", commentSchema);
