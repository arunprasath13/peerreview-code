import { RequestHandler } from "express";
import mongoose from "mongoose";
import Comment from "../models/Comment";
import Submission from "../models/Submission";
import type { AuthenticatedRequest } from "../middleware/auth";

interface CreateCommentBody {
  body: string;
  lineNumber?: number;
}

const isPositiveInteger = (value: unknown) =>
  typeof value === "number" && Number.isInteger(value) && value > 0;

export const getComments: RequestHandler<{ id: string }> = async (req, res) => {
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

    const comments = await Comment.find({
      submissionId: new mongoose.Types.ObjectId(req.params.id)
    }).sort({ createdAt: 1 });

    res.json(comments);
  } catch {
    res.status(500).json({ msg: "Error loading comments" });
  }
};

export const addComment: RequestHandler<{ id: string }, unknown, CreateCommentBody> = async (
  req,
  res
): Promise<void> => {
  try {
    const authReq = req as AuthenticatedRequest;
    const user = authReq.user;

    if (!user) {
      res.status(401).json({ msg: "Unauthorized" });
      return;
    }

    const { body, lineNumber } = req.body;
    const submission = await Submission.findById(req.params.id);

    if (!submission) {
      res.status(404).json({ msg: "Submission not found" });
      return;
    }

    if (!body || !body.trim()) {
      res.status(400).json({ msg: "Comment body is required" });
      return;
    }

    if (lineNumber !== undefined && !isPositiveInteger(lineNumber)) {
      res.status(400).json({ msg: "Line number must be a positive integer" });
      return;
    }

    const comment = await Comment.create({
      submissionId: submission._id,
      authorId: new mongoose.Types.ObjectId(user.id),
      authorName: user.name,
      lineNumber,
      body: body.trim()
    });

    res.status(201).json(comment);
  } catch {
    res.status(500).json({ msg: "Error creating comment" });
  }
};
