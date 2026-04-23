import express, { type Router } from "express";
import { getMe, login, register } from "../controllers/authController";
import auth from "../middleware/auth";

const router: Router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.get("/me", auth, getMe);

export default router;
