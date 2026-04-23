export type UserRole = "user" | "reviewer";

export type SubmissionStatus = "pending" | "approved" | "rejected";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface Submission {
  _id: string;
  authorId?: string;
  code: string;
  baseCode?: string;
  language: string;
  status: SubmissionStatus;
  currentVersion?: number;
  authorName: string;
  reviewerName?: string;
  createdAt?: string;
}

export interface Comment {
  _id: string;
  submissionId: string;
  authorName: string;
  lineNumber?: number;
  body: string;
  createdAt?: string;
}

export interface SubmissionVersion {
  _id: string;
  submissionId: string;
  versionNumber: number;
  code: string;
  baseCode?: string;
  language: string;
  editedByName: string;
  createdAt?: string;
}
