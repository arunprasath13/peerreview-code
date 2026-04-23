import mongoose, { Schema } from "mongoose";

export interface ISubmissionVersion {
  submissionId: mongoose.Types.ObjectId;
  versionNumber: number;
  code: string;
  baseCode?: string;
  language: string;
  editedBy: mongoose.Types.ObjectId;
  editedByName: string;
}

const submissionVersionSchema = new Schema<ISubmissionVersion>(
  {
    submissionId: { type: Schema.Types.ObjectId, ref: "Submission", index: true },
    versionNumber: { type: Number, required: true },
    code: { type: String, required: true },
    baseCode: { type: String, default: "" },
    language: { type: String, required: true },
    editedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    editedByName: { type: String, required: true }
  },
  { timestamps: true }
);

submissionVersionSchema.index({ submissionId: 1, versionNumber: 1 }, { unique: true });

export default mongoose.model<ISubmissionVersion>("SubmissionVersion", submissionVersionSchema);
