import express from "express";
import { Application } from "../models/Application.js";
import { requireAuth } from "../middleware/auth.js";
import {
  APPLICATION_STATUSES,
  EVENT_TYPES,
  JOB_TYPES,
  SUBMITTED_STATUSES,
} from "../utils/constants.js";
import { isValidDateOnly, parseValidDate } from "../utils/dates.js";
import { isValidHttpUrl, isValidObjectId } from "../utils/validators.js";

const router = express.Router();
router.use(requireAuth);

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function validateApplicationPayload(body, { isCreate }) {
  const errors = {};
  const data = {};

  if (isCreate || body.company !== undefined) {
    const company =
      typeof body.company === "string" ? body.company.trim() : "";
    if (!company) {
      errors.company = "Company is required";
    } else if (company.length > 160) {
      errors.company = "Company must be 160 characters or fewer";
    } else {
      data.company = company;
    }
  }

  if (isCreate || body.role !== undefined) {
    const role = typeof body.role === "string" ? body.role.trim() : "";
    if (!role) {
      errors.role = "Role is required";
    } else if (role.length > 160) {
      errors.role = "Role must be 160 characters or fewer";
    } else {
      data.role = role;
    }
  }

  if (body.location !== undefined) {
    if (typeof body.location !== "string") {
      errors.location = "Location must be text";
    } else {
      data.location = body.location.trim();
    }
  } else if (isCreate) {
    data.location = "";
  }

  if (body.jobType !== undefined) {
    if (!JOB_TYPES.includes(body.jobType)) {
      errors.jobType = `Job type must be one of: ${JOB_TYPES.join(", ")}`;
    } else {
      data.jobType = body.jobType;
    }
  } else if (isCreate) {
    data.jobType = "Full-time";
  }

  if (body.jobUrl !== undefined) {
    if (body.jobUrl === null || body.jobUrl === "") {
      data.jobUrl = "";
    } else if (typeof body.jobUrl !== "string") {
      errors.jobUrl = "Posting URL must be text";
    } else {
      const trimmedUrl = body.jobUrl.trim();
      if (trimmedUrl && !isValidHttpUrl(trimmedUrl)) {
        errors.jobUrl = "Posting URL must be a valid http:// or https:// URL";
      } else {
        data.jobUrl = trimmedUrl;
      }
    }
  } else if (isCreate) {
    data.jobUrl = "";
  }

  if (body.deadline !== undefined) {
    if (body.deadline === null || body.deadline === "") {
      data.deadline = null;
    } else if (!isValidDateOnly(body.deadline)) {
      errors.deadline = "Deadline must be a valid YYYY-MM-DD date";
    } else {
      data.deadline = body.deadline;
    }
  } else if (isCreate) {
    data.deadline = null;
  }

  if (body.status !== undefined) {
    if (!APPLICATION_STATUSES.includes(body.status)) {
      errors.status = `Status must be one of: ${APPLICATION_STATUSES.join(", ")}`;
    } else {
      data.status = body.status;
    }
  } else if (isCreate) {
    data.status = "Saved";
  }

  if (body.appliedAt !== undefined) {
    if (body.appliedAt === null || body.appliedAt === "") {
      data.appliedAt = null;
    } else {
      const parsed = parseValidDate(body.appliedAt);
      if (!parsed) {
        errors.appliedAt = "Applied date must be a valid date";
      } else {
        data.appliedAt = parsed;
      }
    }
  }

  if (body.notes !== undefined) {
    if (typeof body.notes !== "string") {
      errors.notes = "Notes must be text";
    } else {
      data.notes = body.notes.trim();
    }
  } else if (isCreate) {
    data.notes = "";
  }

  if (body.jobDescriptionSnapshot !== undefined) {
    if (body.jobDescriptionSnapshot === null) {
      data.jobDescriptionSnapshot = "";
    } else if (typeof body.jobDescriptionSnapshot !== "string") {
      errors.jobDescriptionSnapshot = "Job description snapshot must be text";
    } else {
      const trimmedSnapshot = body.jobDescriptionSnapshot.trim();
      if (trimmedSnapshot.length > 20000) {
        errors.jobDescriptionSnapshot =
          "Job description snapshot must be 20,000 characters or fewer";
      } else {
        data.jobDescriptionSnapshot = trimmedSnapshot;
      }
    }
  } else if (isCreate) {
    data.jobDescriptionSnapshot = "";
  }

  return { errors, data };
}

function validateEventPayload(body, { isCreate }) {
  const errors = {};
  const data = {};

  if (isCreate || body.type !== undefined) {
    if (!EVENT_TYPES.includes(body.type)) {
      errors.type = `Event type must be one of: ${EVENT_TYPES.join(", ")}`;
    } else {
      data.type = body.type;
    }
  }

  if (isCreate || body.title !== undefined) {
    const title = typeof body.title === "string" ? body.title.trim() : "";
    if (!title) {
      errors.title = "Event title is required";
    } else if (title.length > 160) {
      errors.title = "Event title must be 160 characters or fewer";
    } else {
      data.title = title;
    }
  }

  if (isCreate || body.scheduledAt !== undefined) {
    const parsed = parseValidDate(body.scheduledAt);
    if (!parsed) {
      errors.scheduledAt = "Valid scheduled date and time is required";
    } else {
      data.scheduledAt = parsed;
    }
  }

  if (body.notes !== undefined) {
    if (typeof body.notes !== "string") {
      errors.notes = "Notes must be text";
    } else {
      data.notes = body.notes.trim();
    }
  } else if (isCreate) {
    data.notes = "";
  }

  if (body.completed !== undefined) {
    if (typeof body.completed !== "boolean") {
      errors.completedAt = "Completed flag must be boolean";
    } else {
      data.completedAt = body.completed ? new Date() : null;
    }
  } else if (body.completedAt !== undefined) {
    if (body.completedAt === null || body.completedAt === "") {
      data.completedAt = null;
    } else {
      const parsed = parseValidDate(body.completedAt);
      if (!parsed) {
        errors.completedAt = "Completed timestamp must be a valid date";
      } else {
        data.completedAt = parsed;
      }
    }
  }

  return { errors, data };
}

router.get("/", async (req, res, next) => {
  try {
    const filter = { userId: req.user.id };

    const { search, status, location, jobType } = req.query;

    if (typeof status === "string" && status.trim() !== "") {
      if (!APPLICATION_STATUSES.includes(status)) {
        return res.status(400).json({ error: "Invalid status filter" });
      }
      filter.status = status;
    }

    if (typeof jobType === "string" && jobType.trim() !== "") {
      if (!JOB_TYPES.includes(jobType)) {
        return res.status(400).json({ error: "Invalid job type filter" });
      }
      filter.jobType = jobType;
    }

    if (typeof location === "string" && location.trim() !== "") {
      filter.location = {
        $regex: escapeRegex(location.trim()),
        $options: "i",
      };
    }

    if (typeof search === "string" && search.trim() !== "") {
      const regex = { $regex: escapeRegex(search.trim()), $options: "i" };
      filter.$or = [{ company: regex }, { role: regex }];
    }

    const applications = await Application.find(filter).sort({ updatedAt: -1 });
    return res.json({ applications });
  } catch (err) {
    return next(err);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const { errors, data } = validateApplicationPayload(req.body || {}, {
      isCreate: true,
    });

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({ error: "Validation failed", errors });
    }

    const now = new Date();
    if (
      data.appliedAt === undefined &&
      SUBMITTED_STATUSES.includes(data.status)
    ) {
      data.appliedAt = now;
    }

    const application = await Application.create({
      ...data,
      userId: req.user.id,
      statusHistory: [
        {
          previousStatus: null,
          newStatus: data.status,
          changedAt: now,
        },
      ],
    });

    return res.status(201).json({ application });
  } catch (err) {
    return next(err);
  }
});

router.get("/:id", async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: "Invalid application ID" });
    }

    const application = await Application.findOne({
      _id: req.params.id,
      userId: req.user.id,
    });

    if (!application) {
      return res.status(404).json({ error: "Application not found" });
    }

    return res.json({ application });
  } catch (err) {
    return next(err);
  }
});

router.patch("/:id", async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: "Invalid application ID" });
    }

    const body = req.body || {};
    const { errors, data } = validateApplicationPayload(body, {
      isCreate: false,
    });

    if (
      body.previousStatus !== undefined &&
      !APPLICATION_STATUSES.includes(body.previousStatus)
    ) {
      errors.previousStatus = "Invalid previousStatus value";
    }

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({ error: "Validation failed", errors });
    }

    const existing = await Application.findOne({
      _id: req.params.id,
      userId: req.user.id,
    });

    if (!existing) {
      return res.status(404).json({ error: "Application not found" });
    }

    if (
      body.previousStatus !== undefined &&
      body.previousStatus !== existing.status
    ) {
      return res.status(409).json({
        error: "Application status changed concurrently. Please refresh.",
      });
    }

    const nextStatus =
      data.status !== undefined ? data.status : existing.status;
    const isStatusChanging =
      data.status !== undefined && data.status !== existing.status;

    // Set appliedAt automatically on first submission transition unless explicitly provided
    if (
      data.appliedAt === undefined &&
      !existing.appliedAt &&
      SUBMITTED_STATUSES.includes(nextStatus)
    ) {
      data.appliedAt = new Date();
    }

    if (isStatusChanging) {
      const updated = await Application.findOneAndUpdate(
        {
          _id: req.params.id,
          userId: req.user.id,
          status: existing.status,
        },
        {
          $set: data,
          $push: {
            statusHistory: {
              previousStatus: existing.status,
              newStatus: nextStatus,
              changedAt: new Date(),
            },
          },
        },
        { new: true, runValidators: true }
      );

      if (!updated) {
        return res.status(409).json({
          error: "Application status changed concurrently. Please refresh.",
        });
      }

      return res.json({ application: updated });
    }

    // Status unchanged (or not provided): never append to statusHistory
    delete data.status;

    if (Object.keys(data).length === 0) {
      return res.json({ application: existing });
    }

    const updated = await Application.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.id },
      { $set: data },
      { new: true, runValidators: true }
    );

    if (!updated) {
      return res.status(404).json({ error: "Application not found" });
    }

    return res.json({ application: updated });
  } catch (err) {
    return next(err);
  }
});

router.delete("/:id", async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: "Invalid application ID" });
    }

    const deleted = await Application.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.id,
    });

    if (!deleted) {
      return res.status(404).json({ error: "Application not found" });
    }

    return res.json({ message: "Application deleted", id: req.params.id });
  } catch (err) {
    return next(err);
  }
});

router.post("/:id/events", async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: "Invalid application ID" });
    }

    const { errors, data } = validateEventPayload(req.body || {}, {
      isCreate: true,
    });

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({ error: "Validation failed", errors });
    }

    const updated = await Application.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.id },
      { $push: { events: data } },
      { new: true, runValidators: true }
    );

    if (!updated) {
      return res.status(404).json({ error: "Application not found" });
    }

    const event = updated.events[updated.events.length - 1];
    return res.status(201).json({ application: updated, event });
  } catch (err) {
    return next(err);
  }
});

router.patch("/:id/events/:eventId", async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: "Invalid application ID" });
    }
    if (!isValidObjectId(req.params.eventId)) {
      return res.status(400).json({ error: "Invalid event ID" });
    }

    const { errors, data } = validateEventPayload(req.body || {}, {
      isCreate: false,
    });

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({ error: "Validation failed", errors });
    }

    const setFields = {};
    for (const [key, value] of Object.entries(data)) {
      setFields[`events.$.${key}`] = value;
    }

    if (Object.keys(setFields).length === 0) {
      const existing = await Application.findOne({
        _id: req.params.id,
        userId: req.user.id,
        "events._id": req.params.eventId,
      });
      if (!existing) {
        return res.status(404).json({ error: "Application or event not found" });
      }
      const event = existing.events.id(req.params.eventId);
      return res.json({ application: existing, event });
    }

    const updated = await Application.findOneAndUpdate(
      {
        _id: req.params.id,
        userId: req.user.id,
        "events._id": req.params.eventId,
      },
      { $set: setFields },
      { new: true, runValidators: true }
    );

    if (!updated) {
      return res.status(404).json({ error: "Application or event not found" });
    }

    const event = updated.events.id(req.params.eventId);
    return res.json({ application: updated, event });
  } catch (err) {
    return next(err);
  }
});

router.delete("/:id/events/:eventId", async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: "Invalid application ID" });
    }
    if (!isValidObjectId(req.params.eventId)) {
      return res.status(400).json({ error: "Invalid event ID" });
    }

    const updated = await Application.findOneAndUpdate(
      {
        _id: req.params.id,
        userId: req.user.id,
        "events._id": req.params.eventId,
      },
      { $pull: { events: { _id: req.params.eventId } } },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ error: "Application or event not found" });
    }

    return res.json({ application: updated });
  } catch (err) {
    return next(err);
  }
});

export default router;
