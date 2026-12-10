import mongoose from "mongoose";
import {
  APPLICATION_STATUSES,
  EVENT_TYPES,
  JOB_TYPES,
} from "../utils/constants.js";

const eventSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: EVENT_TYPES,
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    scheduledAt: {
      type: Date,
      required: true,
    },
    notes: {
      type: String,
      trim: true,
      default: "",
      maxlength: 2000,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  { _id: true }
);

const statusHistorySchema = new mongoose.Schema(
  {
    previousStatus: {
      type: String,
      enum: [...APPLICATION_STATUSES, null],
      default: null,
    },
    newStatus: {
      type: String,
      enum: APPLICATION_STATUSES,
      required: true,
    },
    changedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
  },
  { _id: true }
);

const applicationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    company: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    role: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    location: {
      type: String,
      trim: true,
      default: "",
      maxlength: 160,
    },
    jobType: {
      type: String,
      enum: JOB_TYPES,
      default: "Full-time",
    },
    jobUrl: {
      type: String,
      trim: true,
      default: "",
      maxlength: 2048,
    },
    // Date-only string YYYY-MM-DD (or null) so deadlines never shift across timezones
    deadline: {
      type: String,
      default: null,
    },
    status: {
      type: String,
      enum: APPLICATION_STATUSES,
      default: "Saved",
    },
    appliedAt: {
      type: Date,
      default: null,
    },
    notes: {
      type: String,
      trim: true,
      default: "",
      maxlength: 5000,
    },
    jobDescriptionSnapshot: {
      type: String,
      trim: true,
      default: "",
      maxlength: 20000,
    },
    events: {
      type: [eventSchema],
      default: [],
    },
    statusHistory: {
      type: [statusHistorySchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

applicationSchema.index({ userId: 1, status: 1 });
applicationSchema.index({ userId: 1, updatedAt: -1 });

applicationSchema.set("toJSON", {
  transform(_doc, ret) {
    delete ret.__v;
    return ret;
  },
});

export const Application = mongoose.model("Application", applicationSchema);
