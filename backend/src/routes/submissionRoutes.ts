import express, { type Router } from "express";
import auth from "../middleware/auth";
import role from "../middleware/role";
import {
  createSubmission,
  getAllSubmissions,
  getSubmissionById,
  getMySubmissions,
  getSubmissionVersions,
  updateSubmission,
  updateStatus
} from "../controllers/submissionController";
import { addComment, getComments } from "../controllers/commentController";

const router: Router = express.Router();

router.post("/", auth, createSubmission);
router.get("/", auth, role("reviewer"), getAllSubmissions);
router.get("/my", auth, getMySubmissions);
router.put("/:id", auth, updateSubmission);
router.get("/:id/versions", auth, getSubmissionVersions);
router.get("/:id/comments", auth, getComments);
router.get("/:id", auth, getSubmissionById);
router.put("/:id/status", auth, role("reviewer"), updateStatus);
router.post("/:id/comments", auth, role("reviewer"), addComment);

export default router;
