import express, { type Express, type Request, type Response } from "express";
import cors from "cors";
import authRoutes from "./routes/authRoutes";
import submissionRoutes from "./routes/submissionRoutes";

const app: Express = express();

app.use(cors());
app.use(express.json());

app.get("/", (req: Request, res: Response) => {
  res.send("API running");
});

app.get("/health", (req: Request, res: Response) => {
  res.status(200).json({ status: "ok" });
});

app.use("/api/auth", authRoutes);
app.use("/api/submissions", submissionRoutes);

export default app;
