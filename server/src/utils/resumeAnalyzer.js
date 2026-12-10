import path from "node:path";
import mammoth from "mammoth";
import { PDFParse } from "pdf-parse";

const ALLOWED_EXTENSIONS = new Set([".pdf", ".docx", ".txt", ".md"]);

const SECTION_PATTERNS = [
  {
    key: "summary",
    label: "Summary / Objective",
    points: 3,
    regex: /^\s*(professional\s+summary|summary|career\s+objective|objective|profile|about\s+me)\s*:?\s*$/im,
    inlineRegex: /\b(summary|objective|profile)\b/i,
  },
  {
    key: "education",
    label: "Education",
    points: 6,
    regex: /^\s*(education|academic\s+background|academics|qualifications)\s*:?\s*$/im,
    inlineRegex: /\b(education|university|college|b\.?tech|b\.?e\.?|bachelor|master|cgpa|gpa)\b/i,
  },
  {
    key: "skills",
    label: "Skills",
    points: 6,
    regex: /^\s*(technical\s+skills|skills|core\s+competencies|technologies|tech\s+stack)\s*:?\s*$/im,
    inlineRegex: /\b(skills|technologies|tech\s+stack)\b/i,
  },
  {
    key: "experience",
    label: "Experience / Internships",
    points: 5,
    regex: /^\s*(experience|work\s+experience|internships?|employment(\s+history)?)\s*:?\s*$/im,
    inlineRegex: /\b(experience|internship|intern|worked\s+at|software\s+engineer)\b/i,
  },
  {
    key: "projects",
    label: "Projects",
    points: 5,
    regex: /^\s*(projects?|academic\s+projects?|personal\s+projects?|key\s+projects?)\s*:?\s*$/im,
    inlineRegex: /\b(projects?|built|developed)\b/i,
  },
];

const ACTION_VERBS = [
  "architected",
  "automated",
  "built",
  "collaborated",
  "configured",
  "created",
  "debugged",
  "delivered",
  "deployed",
  "designed",
  "developed",
  "engineered",
  "enhanced",
  "implemented",
  "improved",
  "increased",
  "integrated",
  "launched",
  "led",
  "managed",
  "migrated",
  "optimized",
  "reduced",
  "refactored",
  "resolved",
  "scaled",
  "streamlined",
  "tested",
];

const KNOWN_SKILLS = [
  "javascript",
  "typescript",
  "react",
  "node.js",
  "nodejs",
  "express",
  "mongodb",
  "mongoose",
  "sql",
  "postgresql",
  "mysql",
  "python",
  "java",
  "c++",
  "c#",
  "go",
  "html",
  "css",
  "tailwind",
  "next.js",
  "redux",
  "git",
  "github",
  "docker",
  "kubernetes",
  "aws",
  "azure",
  "gcp",
  "rest api",
  "restful",
  "graphql",
  "linux",
  "ci/cd",
  "jest",
  "vitest",
  "cypress",
  "redis",
  "dsa",
  "data structures",
  "algorithms",
  "system design",
  "oop",
  "agile",
  "machine learning",
  "pandas",
  "numpy",
  "spring boot",
  "django",
  "flask",
];

const STOPWORDS = new Set([
  "the",
  "and",
  "for",
  "with",
  "that",
  "this",
  "from",
  "your",
  "you",
  "are",
  "will",
  "have",
  "has",
  "our",
  "about",
  "into",
  "such",
  "work",
  "working",
  "team",
  "role",
  "candidate",
  "looking",
  "seeking",
  "strong",
  "good",
  "knowledge",
  "understanding",
  "ability",
  "required",
  "preferred",
  "plus",
  "years",
  "year",
  "experience",
  "using",
  "build",
  "develop",
  "must",
  "should",
  "would",
  "could",
  "including",
  "across",
  "within",
  "based",
  "well",
  "also",
  "their",
  "they",
  "them",
  "who",
  "what",
  "when",
  "where",
  "how",
  "all",
  "any",
  "can",
  "not",
  "but",
  "per",
  "etc",
  "job",
  "intern",
  "internship",
  "full",
  "time",
  "remote",
  "hybrid",
]);

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function containsTerm(normalizedText, term) {
  if (term === "node.js" || term === "nodejs") {
    return /\bnode(\.js|js)?\b/i.test(normalizedText);
  }
  if (term === "next.js") {
    return /\bnext(\.js|js)?\b/i.test(normalizedText);
  }
  if (term === "c++") {
    return /(?:^|[\s,(/])c\+\+(?:$|[\s,.)/])/i.test(normalizedText);
  }
  if (term === "c#") {
    return /(?:^|[\s,(/])c#(?:$|[\s,.)/])/i.test(normalizedText);
  }
  const pattern = new RegExp(`\\b${escapeRegExp(term)}\\b`, "i");
  return pattern.test(normalizedText);
}

function extractTargetKeywords(jobDescription, targetRole) {
  const combined = `${targetRole || ""}\n${jobDescription || ""}`.trim();
  if (!combined) return [];

  const lower = combined.toLowerCase();
  const keywords = new Set();

  for (const skill of KNOWN_SKILLS) {
    if (containsTerm(lower, skill)) {
      keywords.add(skill === "nodejs" ? "node.js" : skill);
    }
  }

  const tokens = lower
    .replace(/[^a-z0-9+.#/\s-]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length >= 3 && !STOPWORDS.has(t));

  const counts = new Map();
  for (const tok of tokens) {
    if (/^\d+$/.test(tok)) continue;
    counts.set(tok, (counts.get(tok) || 0) + 1);
  }

  const sortedTokens = [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([tok]) => tok);

  for (const tok of sortedTokens) {
    if (keywords.size >= 22) break;
    keywords.add(tok);
  }

  return [...keywords];
}

export async function extractResumeTextFromFile(file) {
  if (!file || !file.buffer) {
    throw new Error("No resume file uploaded");
  }

  const ext = path.extname(file.originalname || "").toLowerCase();
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    const err = new Error(
      "Unsupported file format. Upload a PDF, DOCX, TXT, or MD resume."
    );
    err.statusCode = 400;
    throw err;
  }

  if (ext === ".pdf") {
    const parser = new PDFParse({ data: file.buffer });
    try {
      const result = await parser.getText();
      return (result?.text || "").trim();
    } catch {
      const err = new Error(
        "Could not read text from this PDF. Ensure it is not password-protected or image-only."
      );
      err.statusCode = 400;
      throw err;
    } finally {
      await parser.destroy();
    }
  }

  if (ext === ".docx") {
    try {
      const result = await mammoth.extractRawText({ buffer: file.buffer });
      return (result?.value || "").trim();
    } catch {
      const err = new Error("Could not extract text from this DOCX file.");
      err.statusCode = 400;
      throw err;
    }
  }

  return file.buffer.toString("utf8").trim();
}

export function analyzeResumeAts({
  resumeText,
  jobDescription = "",
  targetRole = "",
}) {
  const text = typeof resumeText === "string" ? resumeText.trim() : "";
  if (!text || text.length < 30) {
    const err = new Error(
      "Resume text is too short or empty. Upload a text-based PDF/DOCX or paste at least 30 characters."
    );
    err.statusCode = 400;
    throw err;
  }

  const normalized = text.replace(/\r\n/g, "\n");
  const lower = normalized.toLowerCase();
  const words = normalized.split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const lines = normalized.split("\n").map((l) => l.trim());

  // 1. Contact & Links Completeness (15 pts)
  const hasEmail = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(
    normalized
  );
  const hasPhone = /(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3,5}\)?[\s.-]?)?\d{3,5}[\s.-]?\d{4}/.test(
    normalized
  );
  const hasLinkedIn = /linkedin\.com\/in\/|linkedin/i.test(normalized);
  const hasGitHub = /github\.com\/|portfolio|gitlab\.com\//i.test(normalized);

  const contactScore =
    (hasEmail ? 5 : 0) +
    (hasPhone ? 4 : 0) +
    (hasLinkedIn ? 3 : 0) +
    (hasGitHub ? 3 : 0);

  // 2. Essential Resume Sections (25 pts)
  let sectionsScore = 0;
  const sectionsFound = [];
  const sectionsMissing = [];

  for (const sec of SECTION_PATTERNS) {
    if (sec.regex.test(normalized)) {
      sectionsScore += sec.points;
      sectionsFound.push(sec.label);
    } else if (sec.inlineRegex.test(normalized)) {
      // Partial credit if content is recognizable without a standalone heading
      sectionsScore += Math.max(1, Math.floor(sec.points * 0.6));
      sectionsFound.push(`${sec.label} (implicit)`);
    } else {
      sectionsMissing.push(sec.label);
    }
  }
  sectionsScore = Math.min(25, sectionsScore);

  // 3. Quantified Impact & Action Verbs (20 pts)
  const actionVerbsFound = ACTION_VERBS.filter((verb) =>
    containsTerm(lower, verb)
  );
  const verbScore = Math.min(
    10,
    Math.round((Math.min(actionVerbsFound.length, 6) / 6) * 10)
  );

  const metricMatches =
    normalized.match(
      /(?:\b\d+(?:\.\d+)?%|\b\d+(?:,\d{3})+\+?|\b\d+\s*(?:ms|s|sec|seconds|users|requests|clients|projects|x)\b|\$\s*\d+(?:,\d{3})*(?:\.\d+)?[kmb]?)/gi
    ) || [];
  const quantifiedAchievementsCount = metricMatches.length;
  const impactScore = Math.min(
    10,
    Math.round((Math.min(quantifiedAchievementsCount, 3) / 3) * 10)
  );
  const impactTotal = verbScore + impactScore;

  // 4. Formatting & ATS Readability (15 pts)
  let lengthScore = 0;
  if (wordCount >= 250 && wordCount <= 900) {
    lengthScore = 7;
  } else if (
    (wordCount >= 150 && wordCount < 250) ||
    (wordCount > 900 && wordCount <= 1200)
  ) {
    lengthScore = 4;
  } else if (wordCount >= 80) {
    lengthScore = 2;
  }

  const bulletCount = lines.filter((line) =>
    /^([-*•▪‣]|\d+[.)])\s+/.test(line)
  ).length;
  const bulletScore = bulletCount >= 5 ? 4 : bulletCount >= 2 ? 2 : 0;

  const hasDatePatterns =
    /(?:20\d{2}|19\d{2})\s*[-–—to]+\s*(?:20\d{2}|present|current)|\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+20\d{2}\b/i.test(
      normalized
    );
  const dateScore = hasDatePatterns ? 4 : 0;
  const formattingScore = Math.min(15, lengthScore + bulletScore + dateScore);

  // 5. Skills & Target Role / JD Alignment (25 pts)
  const detectedSkills = KNOWN_SKILLS.filter(
    (skill) => skill !== "nodejs" && containsTerm(lower, skill)
  );

  const hasJobDescription =
    typeof jobDescription === "string" && jobDescription.trim().length > 0;
  const targetKeywords = extractTargetKeywords(jobDescription, targetRole);
  let keywordScore = 0;
  let keywordMode = "general";
  let matchedKeywords = [];
  let missingKeywords = [];
  let matchPercentage = 0;

  if (hasJobDescription && targetKeywords.length > 0) {
    keywordMode = "job-targeted";
    for (const kw of targetKeywords) {
      if (containsTerm(lower, kw)) {
        matchedKeywords.push(kw);
      } else {
        missingKeywords.push(kw);
      }
    }
    matchPercentage = Math.round(
      (matchedKeywords.length / targetKeywords.length) * 100
    );
    keywordScore = Math.min(
      25,
      Math.round((matchedKeywords.length / targetKeywords.length) * 25)
    );
  } else {
    keywordMode = "general";
    matchedKeywords = detectedSkills;
    matchPercentage = Math.min(
      100,
      Math.round((detectedSkills.length / 8) * 100)
    );
    keywordScore = Math.min(
      25,
      Math.round((Math.min(detectedSkills.length, 8) / 8) * 25)
    );
  }

  const totalScore = Math.min(
    100,
    contactScore + sectionsScore + impactTotal + formattingScore + keywordScore
  );

  const grade =
    totalScore >= 80
      ? "Excellent"
      : totalScore >= 65
        ? "Strong"
        : totalScore >= 50
          ? "Fair"
          : "Needs Work";

  const breakdown = [
    {
      category: "Contact & Links",
      score: contactScore,
      maxScore: 15,
      feedback:
        contactScore === 15
          ? "Email, phone, LinkedIn, and GitHub/portfolio detected."
          : "Include email, phone number, LinkedIn, and GitHub/portfolio links.",
    },
    {
      category: "Standard ATS Sections",
      score: sectionsScore,
      maxScore: 25,
      feedback:
        sectionsMissing.length === 0
          ? "All key student/fresher sections are clearly present."
          : `Add clear headings for: ${sectionsMissing.join(", ")}.`,
    },
    {
      category: "Impact & Action Verbs",
      score: impactTotal,
      maxScore: 20,
      feedback:
        impactTotal >= 16
          ? "Strong action verbs and quantified achievements found."
          : "Start bullets with strong action verbs and add numbers (%, latency, users, scale).",
    },
    {
      category: "Formatting & Length",
      score: formattingScore,
      maxScore: 15,
      feedback:
        formattingScore >= 12
          ? `Good structure (${wordCount} words, ${bulletCount} bullet lines).`
          : `Current length is ${wordCount} words with ${bulletCount} bullets; aim for 250–900 words, bullet points, and clear dates.`,
    },
    {
      category:
        keywordMode === "job-targeted"
          ? "Job Keyword Alignment"
          : "Skills Coverage",
      score: keywordScore,
      maxScore: 25,
      feedback:
        keywordMode === "job-targeted"
          ? `Matched ${matchedKeywords.length} of ${targetKeywords.length} target keywords (${matchPercentage}%).`
          : `Detected ${detectedSkills.length} technical skills. Paste a job description for tailored keyword scoring.`,
    },
  ];

  const recommendations = [];
  if (!hasEmail || !hasPhone) {
    recommendations.push(
      "Ensure both a professional email address and phone number appear at the top as plain text (not inside an image)."
    );
  }
  if (!hasLinkedIn || !hasGitHub) {
    recommendations.push(
      "Add clickable LinkedIn and GitHub/portfolio links so recruiters and ATS parsers can verify your projects."
    );
  }
  if (sectionsMissing.length > 0) {
    recommendations.push(
      `Use standard section headings (${sectionsMissing.join(", ")}) so ATS parsers categorize your background accurately.`
    );
  }
  if (quantifiedAchievementsCount < 3) {
    recommendations.push(
      "Quantify at least 3 achievements with metrics (e.g., 'Reduced API latency by 35%', 'Served 500+ students')."
    );
  }
  if (actionVerbsFound.length < 5) {
    recommendations.push(
      "Begin experience and project bullets with active verbs like Built, Implemented, Optimized, Designed, or Automated."
    );
  }
  if (wordCount < 250) {
    recommendations.push(
      "Expand project descriptions and technical skills to reach 250–650 words for stronger ATS keyword density."
    );
  } else if (wordCount > 900) {
    recommendations.push(
      "Trim older or repetitive bullets to keep your resume concise (ideally 1 page / under 900 words for freshers)."
    );
  }
  if (keywordMode === "job-targeted" && missingKeywords.length > 0) {
    recommendations.push(
      `Incorporate relevant missing keywords from the job description where truthful: ${missingKeywords
        .slice(0, 8)
        .join(", ")}.`
    );
  } else if (keywordMode === "general") {
    recommendations.push(
      "Paste a target Job Description or select a saved application above to measure role-specific ATS keyword match."
    );
  }

  return {
    score: totalScore,
    grade,
    breakdown,
    sectionsFound,
    sectionsMissing,
    contactChecks: {
      hasEmail,
      hasPhone,
      hasLinkedIn,
      hasGitHub,
    },
    metrics: {
      wordCount,
      bulletCount,
      quantifiedAchievementsCount,
      actionVerbsFound: actionVerbsFound.slice(0, 12),
    },
    keywordAnalysis: {
      mode: keywordMode,
      matchPercentage,
      matchedKeywords,
      missingKeywords: missingKeywords.slice(0, 20),
      detectedSkills,
    },
    recommendations,
  };
}
