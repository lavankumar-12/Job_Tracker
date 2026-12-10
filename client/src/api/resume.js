import { apiRequest } from "./client.js";

export function analyzeResume({
  file,
  targetRole = "",
  jobDescription = "",
}) {
  const formData = new FormData();
  formData.append("resume", file);
  if (targetRole.trim()) formData.append("targetRole", targetRole.trim());
  if (jobDescription.trim()) {
    formData.append("jobDescription", jobDescription.trim());
  }
  return apiRequest("/api/resume/analyze", {
    method: "POST",
    body: formData,
  });
}

export function fetchResumeHistory() {
  return apiRequest("/api/resume/history");
}

export function deleteResumeHistoryItem(id) {
  return apiRequest(`/api/resume/history/${id}`, {
    method: "DELETE",
  });
}
