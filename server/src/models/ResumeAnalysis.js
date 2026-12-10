import mongoose from "mongoose";

const resumeAnalysisSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    fileName: {
      type: String,
      trim: true,
      default: "Uploaded Resume",
      maxlength: 255,
    },
    fileSize: {
      type: Number,
      default: 0,
      min: 0,
    },
    mimeType: {
      type: String,
      trim: true,
      default: "application/octet-stream",
    },
    fileData: {
      type: Buffer,
      default: null,
      select: false,
    },
    extractedText: {
      type: String,
      default: "",
      select: false,
    },
    targetRole: {
      type: String,
      trim: true,
      default: "",
      maxlength: 160,
    },
    jobDescription: {
      type: String,
      trim: true,
      default: "",
      maxlength: 20000,
    },
    extractedLength: {
      type: Number,
      default: 0,
      min: 0,
    },
    score: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    grade: {
      type: String,
      required: true,
      trim: true,
    },
    analysis: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

resumeAnalysisSchema.index({ userId: 1, createdAt: -1 });

resumeAnalysisSchema.set("toJSON", {
  transform(_doc, ret) {
    delete ret.fileData;
    delete ret.extractedText;
    delete ret.__v;
    return ret;
  },
});

export const ResumeAnalysis = mongoose.model(
  "ResumeAnalysis",
  resumeAnalysisSchema
);
