import express from "express";
import multer from "multer";
import { requireAuth } from "../middleware/auth.js";
import {
  analyzeResumeAts,
  extractResumeTextFromFile,
} from "../utils/resumeAnalyzer.js";

const router = express.Router();
router.use(requireAuth);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB max
  },
});

function handleUpload(req, res, next) {
  upload.single("resume")(req, res, (err) => {
    if (!err) return next();
    if (err instanceof multer.MulterError && err.code === "LIMIT_FILE_SIZE") {
      return res
        .status(400)
        .json({ error: "Resume file must be 5 MB or smaller." });
    }
    return res
      .status(400)
      .json({ error: err.message || "Invalid resume file upload." });
  });
}

router.post("/analyze", handleUpload, async (req, res, next) => {
  try {
    let resumeText =
      typeof req.body?.resumeText === "string" ? req.body.resumeText : "";
    let fileName = null;

    if (req.file) {
      fileName = req.file.originalname;
      resumeText = await extractResumeTextFromFile(req.file);
    }

    const jobDescription =
      typeof req.body?.jobDescription === "string"
        ? req.body.jobDescription
        : "";
    const targetRole =
      typeof req.body?.targetRole === "string" ? req.body.targetRole : "";

    const analysis = analyzeResumeAts({
      resumeText,
      jobDescription,
      targetRole,
    });

    return res.json({
      fileName,
      extractedLength: resumeText.length,
      analysis,
    });
  } catch (err) {
    if (err?.statusCode) {
      return res.status(err.statusCode).json({ error: err.message });
    }
    return next(err);
  }
});

export default router;
