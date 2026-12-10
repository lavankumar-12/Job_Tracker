import path from "node:path";
import express from "express";
import multer from "multer";
import { requireAuth } from "../middleware/auth.js";
import { ResumeAnalysis } from "../models/ResumeAnalysis.js";
import {
  analyzeResumeAts,
  extractResumeTextFromFile,
} from "../utils/resumeAnalyzer.js";
import { isValidObjectId } from "../utils/validators.js";

const router = express.Router();
router.use(requireAuth);

const MIME_BY_EXT = {
  ".pdf": "application/pdf",
  ".docx":
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/plain; charset=utf-8",
};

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

router.get("/history", async (req, res, next) => {
  try {
    const history = await ResumeAnalysis.find({ userId: req.user.id })
      .sort({ createdAt: -1 })
      .limit(30);
    return res.json({ history });
  } catch (err) {
    return next(err);
  }
});

router.get("/history/:id/file", async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: "Invalid history item ID" });
    }

    const doc = await ResumeAnalysis.findOne({
      _id: req.params.id,
      userId: req.user.id,
    }).select("+fileData +extractedText fileName mimeType");

    if (!doc) {
      return res.status(404).json({ error: "Resume file not found" });
    }

    const safeName = (doc.fileName || "resume")
      .replace(/["\\\r\n]/g, "_")
      .trim();
    const ext = path.extname(safeName).toLowerCase();
    const disposition = ext === ".docx" ? "attachment" : "inline";

    if (doc.fileData && doc.fileData.length > 0) {
      res.setHeader(
        "Content-Type",
        MIME_BY_EXT[ext] || doc.mimeType || "application/octet-stream"
      );
      res.setHeader(
        "Content-Disposition",
        `${disposition}; filename="${safeName}"`
      );
      return res.send(doc.fileData);
    }

    if (doc.extractedText) {
      res.setHeader("Content-Type", "text/plain; charset=utf-8");
      res.setHeader(
        "Content-Disposition",
        `inline; filename="${safeName}.txt"`
      );
      return res.send(doc.extractedText);
    }

    return res.status(404).json({ error: "Stored resume file unavailable" });
  } catch (err) {
    return next(err);
  }
});

router.post("/analyze", handleUpload, async (req, res, next) => {
  try {
    let resumeText =
      typeof req.body?.resumeText === "string" ? req.body.resumeText : "";
    let fileName = "Pasted Resume";
    let fileSize = 0;
    let mimeType = "text/plain; charset=utf-8";
    let fileData = null;

    if (req.file) {
      fileName = req.file.originalname || "Uploaded Resume";
      fileSize = req.file.size || 0;
      const ext = path.extname(fileName).toLowerCase();
      mimeType =
        MIME_BY_EXT[ext] || req.file.mimetype || "application/octet-stream";
      fileData = req.file.buffer;
      resumeText = await extractResumeTextFromFile(req.file);
    }

    const jobDescription =
      typeof req.body?.jobDescription === "string"
        ? req.body.jobDescription.trim()
        : "";
    const targetRole =
      typeof req.body?.targetRole === "string"
        ? req.body.targetRole.trim()
        : "";

    const analysis = analyzeResumeAts({
      resumeText,
      jobDescription,
      targetRole,
    });

    const saved = await ResumeAnalysis.create({
      userId: req.user.id,
      fileName,
      fileSize,
      mimeType,
      fileData,
      extractedText: resumeText.slice(0, 50000),
      targetRole: targetRole.slice(0, 160),
      jobDescription: jobDescription.slice(0, 20000),
      extractedLength: resumeText.length,
      score: analysis.score,
      grade: analysis.grade,
      analysis,
    });

    return res.json({
      id: saved._id,
      fileName: req.file ? fileName : null,
      extractedLength: resumeText.length,
      createdAt: saved.createdAt,
      analysis,
      historyItem: saved.toJSON(),
    });
  } catch (err) {
    if (err?.statusCode) {
      return res.status(err.statusCode).json({ error: err.message });
    }
    return next(err);
  }
});

router.delete("/history/:id", async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: "Invalid history item ID" });
    }

    const deleted = await ResumeAnalysis.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.id,
    });

    if (!deleted) {
      return res.status(404).json({ error: "Resume analysis not found" });
    }

    return res.json({
      message: "Resume analysis deleted",
      id: req.params.id,
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
