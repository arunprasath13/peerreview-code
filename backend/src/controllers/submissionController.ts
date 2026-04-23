import { RequestHandler } from "express";
import mongoose from "mongoose";
import Submission from "../models/Submission";
import SubmissionVersion from "../models/SubmissionVersion";
import User from "../models/User";
import type { AuthenticatedRequest } from "../middleware/auth";

interface CreateSubmissionBody {
  code: string;
  language: string;
  baseCode?: string;
}

interface UpdateSubmissionBody {
  code?: string;
  language?: string;
  baseCode?: string;
}

interface UpdateStatusBody {
  status: "approved" | "rejected";
}

const isNonEmptyString = (value: unknown) =>
  typeof value === "string" && value.trim().length > 0;

export const getSubmissionById: RequestHandler<{ id: string }> = async (
  req,
  res
): Promise<void> => {
  try {
    const authReq = req as AuthenticatedRequest;
    const user = authReq.user;
    const submission = await Submission.findById(req.params.id);

    if (!submission) {
      res.status(404).json({ msg: "Submission not found" });
      return;
    }

    if (!user) {
      res.status(401).json({ msg: "Unauthorized" });
      return;
    }

    const isReviewer = user.role === "reviewer";
    const isAuthor = submission.authorId.toString() === user.id;

    if (!isReviewer && !isAuthor) {
      res.status(403).json({ msg: "Access denied" });
      return;
    }

    res.json(submission);
  } catch {
    res.status(500).json({ msg: "Error loading submission" });
  }
};

export const createSubmission = async (
  req: AuthenticatedRequest & { body: CreateSubmissionBody },
  res: Parameters<RequestHandler>[1]
): Promise<void> => {
  try {
    const { code, language, baseCode } = req.body;

    if (!req.user) {
      res.status(401).json({ msg: "Unauthorized" });
      return;
    }

    const user = await User.findById(req.user.id);

    if (!user) {
      res.status(404).json({ msg: "User not found" });
      return;
    }

    if (!isNonEmptyString(language)) {
      res.status(400).json({ msg: "Language is required" });
      return;
    }

    if (!isNonEmptyString(code)) {
      res.status(400).json({ msg: "Code is required" });
      return;
    }

    const submission = await Submission.create({
      code: code.trimEnd(),
      baseCode: baseCode?.trimEnd() ?? "",
      language: language.trim(),
      currentVersion: 1,
      authorId: new mongoose.Types.ObjectId(req.user.id),
      authorName: user.name
    });

    await SubmissionVersion.create({
      submissionId: submission._id,
      versionNumber: 1,
      code: submission.code,
      baseCode: submission.baseCode ?? "",
      language: submission.language,
      editedBy: new mongoose.Types.ObjectId(req.user.id),
      editedByName: user.name
    });

    res.json(submission);
  } catch {
    res.status(500).json({ msg: "Error creating submission" });
  }
};

export const getAllSubmissions: RequestHandler = async (req, res): Promise<void> => {
  try {
    const data = await Submission.find().sort({ createdAt: -1 });
    res.json(data);
  } catch {
    res.status(500).json({ msg: "Error fetching submissions" });
  }
};

export const getMySubmissions = async (
  req: AuthenticatedRequest,
  res: Parameters<RequestHandler>[1]
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ msg: "Unauthorized" });
      return;
    }

    const data = await Submission.find({
      authorId: new mongoose.Types.ObjectId(req.user.id)
    }).sort({ createdAt: -1 });
    res.json(data);
  } catch {
    res.status(500).json({ msg: "Error fetching user submissions" });
  }
};

export const updateStatus = async (
  req: AuthenticatedRequest & { params: { id: string }; body: UpdateStatusBody },
  res: Parameters<RequestHandler>[1]
): Promise<void> => {
  try {
    const { status } = req.body;

    if (!req.user) {
      res.status(401).json({ msg: "Unauthorized" });
      return;
    }

    const submission = await Submission.findById(req.params.id);

    if (!submission) {
      res.status(404).json({ msg: "Submission not found" });
      return;
    }

    if (req.body.status !== "approved" && req.body.status !== "rejected") {
      res.status(400).json({ msg: "Invalid status" });
      return;
    }

    submission.status = status;
    submission.reviewerId = new mongoose.Types.ObjectId(req.user.id);
    submission.reviewerName = req.user.name;
    submission.reviewedAt = new Date();

    await submission.save();

    res.json(submission);
  } catch {
    res.status(500).json({ msg: "Error updating status" });
  }
};

export const updateSubmission = async (
  req: AuthenticatedRequest & { params: { id: string }; body: UpdateSubmissionBody },
  res: Parameters<RequestHandler>[1]
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ msg: "Unauthorized" });
      return;
    }

    const submission = await Submission.findById(req.params.id);

    if (!submission) {
      res.status(404).json({ msg: "Submission not found" });
      return;
    }

    if (submission.authorId.toString() !== req.user.id) {
      res.status(403).json({ msg: "Access denied" });
      return;
    }

    const { code, language, baseCode } = req.body;
    const hasChange =
      isNonEmptyString(code) || isNonEmptyString(language) || typeof baseCode === "string";

    if (!hasChange) {
      res.status(400).json({ msg: "Provide at least one field to update" });
      return;
    }

    if (typeof code === "string") {
      if (!code.trim()) {
        res.status(400).json({ msg: "Code cannot be empty" });
        return;
      }

      submission.code = code.trimEnd();
    }

    if (typeof language === "string") {
      if (!language.trim()) {
        res.status(400).json({ msg: "Language cannot be empty" });
        return;
      }

      submission.language = language.trim();
    }

    if (typeof baseCode === "string") {
      submission.baseCode = baseCode;
    }

    const nextVersion = (submission.currentVersion ?? 1) + 1;
    submission.status = "pending";
    submission.reviewerId = undefined;
    submission.reviewerName = undefined;
    submission.reviewedAt = undefined;
    submission.currentVersion = nextVersion;

    await submission.save();

    await SubmissionVersion.create({
      submissionId: submission._id,
      versionNumber: nextVersion,
      code: submission.code,
      baseCode: submission.baseCode ?? "",
      language: submission.language,
      editedBy: new mongoose.Types.ObjectId(req.user.id),
      editedByName: req.user.name
    });

    res.json(submission);
  } catch {
    res.status(500).json({ msg: "Error updating submission" });
  }
};

export const getSubmissionVersions: RequestHandler<{ id: string }> = async (req, res) => {
  try {
    const authReq = req as AuthenticatedRequest;
    const user = authReq.user;

    if (!user) {
      res.status(401).json({ msg: "Unauthorized" });
      return;
    }

    const submission = await Submission.findById(req.params.id);

    if (!submission) {
      res.status(404).json({ msg: "Submission not found" });
      return;
    }

    const isReviewer = user.role === "reviewer";
    const isAuthor = submission.authorId.toString() === user.id;

    if (!isReviewer && !isAuthor) {
      res.status(403).json({ msg: "Access denied" });
      return;
    }

    const versions = await SubmissionVersion.find({
      submissionId: submission._id
    }).sort({ versionNumber: 1 });

    res.json(versions);
  } catch {
    res.status(500).json({ msg: "Error loading submission versions" });
  }
};
