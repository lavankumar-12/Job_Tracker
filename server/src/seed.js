import bcrypt from "bcrypt";
import mongoose from "mongoose";
import { env } from "./config/env.js";
import { connectDB } from "./config/db.js";
import { User } from "./models/User.js";
import { Application } from "./models/Application.js";

function daysFromNowDateOnly(days) {
  const d = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  return d.toISOString().slice(0, 10);
}

function hoursFromNow(hours) {
  return new Date(Date.now() + hours * 60 * 60 * 1000);
}

function daysAgo(days) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

async function seed() {
  await connectDB(env.mongoUri);
  console.log("Connected to MongoDB for seeding");

  const demoEmail = "student@example.com";
  let user = await User.findOne({ email: demoEmail });

  if (!user) {
    const passwordHash = await bcrypt.hash("password123", 10);
    user = await User.create({
      name: "Aarav Patel",
      email: demoEmail,
      passwordHash,
    });
    console.log("Created demo user: student@example.com / password123");
  } else {
    console.log("Found existing demo user: student@example.com");
  }

  const existingCount = await Application.countDocuments({ userId: user._id });
  if (existingCount > 0) {
    console.log(
      `Demo user already has ${existingCount} application(s). Skipping sample insert.`
    );
    await mongoose.connection.close();
    return;
  }

  const sampleApps = [
    {
      userId: user._id,
      company: "Northstar Cloud",
      role: "Backend Engineer Intern",
      location: "Bengaluru",
      jobType: "Internship",
      jobUrl: "https://example.com/jobs/northstar-backend-intern",
      deadline: daysFromNowDateOnly(4),
      status: "Saved",
      appliedAt: null,
      notes: "Need to polish REST API project before submitting.",
      jobDescriptionSnapshot:
        "Responsibilities:\n- Build scalable REST APIs with Node.js and Express.\n- Design MongoDB schemas and optimize queries.\nRequirements:\n- Strong JavaScript, Git, and data structures fundamentals.",
      events: [],
      statusHistory: [
        { previousStatus: null, newStatus: "Saved", changedAt: daysAgo(2) },
      ],
    },
    {
      userId: user._id,
      company: "KiteWorks Analytics",
      role: "Junior Full-Stack Developer",
      location: "Hyderabad",
      jobType: "Full-time",
      jobUrl: "https://example.com/jobs/kiteworks-fullstack",
      deadline: daysFromNowDateOnly(10),
      status: "Saved",
      appliedAt: null,
      notes: "Referred by alumni from CS batch.",
      events: [],
      statusHistory: [
        { previousStatus: null, newStatus: "Saved", changedAt: daysAgo(1) },
      ],
    },
    {
      userId: user._id,
      company: "FinLedger Systems",
      role: "Software Engineer Intern",
      location: "Remote",
      jobType: "Internship",
      jobUrl: "https://example.com/jobs/finledger-intern",
      deadline: null,
      status: "Applied",
      appliedAt: daysAgo(1),
      notes: "Submitted tailored resume and GitHub portfolio.",
      events: [
        {
          type: "follow-up",
          title: "Send recruiter follow-up message",
          scheduledAt: hoursFromNow(72),
          notes: "Ping campus recruiter on LinkedIn if no reply.",
        },
      ],
      statusHistory: [
        { previousStatus: null, newStatus: "Saved", changedAt: daysAgo(2) },
        { previousStatus: "Saved", newStatus: "Applied", changedAt: daysAgo(1) },
      ],
    },
    {
      userId: user._id,
      company: "OrbitPay",
      role: "SDE Intern",
      location: "Bengaluru",
      jobType: "Internship",
      jobUrl: "https://example.com/jobs/orbitpay-sde-intern",
      deadline: null,
      status: "Assessment",
      appliedAt: daysAgo(3),
      notes: "Focus on graphs, arrays, and SQL queries.",
      events: [
        {
          type: "assessment",
          title: "Online Coding Assessment",
          scheduledAt: hoursFromNow(28),
          notes: "90-minute HackerRank test.",
        },
      ],
      statusHistory: [
        { previousStatus: null, newStatus: "Saved", changedAt: daysAgo(4) },
        { previousStatus: "Saved", newStatus: "Applied", changedAt: daysAgo(3) },
        {
          previousStatus: "Applied",
          newStatus: "Assessment",
          changedAt: daysAgo(1),
        },
      ],
    },
    {
      userId: user._id,
      company: "Verve Commerce",
      role: "Associate Software Engineer",
      location: "Pune",
      jobType: "Full-time",
      jobUrl: "https://example.com/jobs/verve-ase",
      deadline: null,
      status: "Interview",
      appliedAt: daysAgo(6),
      notes: "Cleared OA with full score.",
      jobDescriptionSnapshot:
        "Role Overview:\n- Develop full-stack web features using React, Tailwind CSS, Node.js, and MongoDB.\n- Write unit and integration tests and collaborate in Agile sprints.",
      events: [
        {
          type: "assessment",
          title: "Initial Screening Test",
          scheduledAt: daysAgo(4),
          completedAt: daysAgo(4),
          notes: "Completed all 3 coding questions.",
        },
        {
          type: "interview",
          title: "Technical Interview Round 1",
          scheduledAt: hoursFromNow(48),
          notes: "DSA + Node.js/React architecture discussion.",
        },
      ],
      statusHistory: [
        { previousStatus: null, newStatus: "Saved", changedAt: daysAgo(7) },
        { previousStatus: "Saved", newStatus: "Applied", changedAt: daysAgo(6) },
        {
          previousStatus: "Applied",
          newStatus: "Assessment",
          changedAt: daysAgo(5),
        },
        {
          previousStatus: "Assessment",
          newStatus: "Interview",
          changedAt: daysAgo(2),
        },
      ],
    },
    {
      userId: user._id,
      company: "BrightScale Labs",
      role: "Frontend Engineer Intern",
      location: "Bengaluru",
      jobType: "Internship",
      jobUrl: "https://example.com/jobs/brightscale-fe",
      deadline: null,
      status: "Offer",
      appliedAt: daysAgo(14),
      notes: "6-month internship with PPO opportunity.",
      events: [],
      statusHistory: [
        { previousStatus: null, newStatus: "Applied", changedAt: daysAgo(14) },
        {
          previousStatus: "Applied",
          newStatus: "Interview",
          changedAt: daysAgo(9),
        },
        {
          previousStatus: "Interview",
          newStatus: "Offer",
          changedAt: daysAgo(2),
        },
      ],
    },
  ];

  await Application.insertMany(sampleApps);
  console.log(`Seeded ${sampleApps.length} sample applications.`);
  await mongoose.connection.close();
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
