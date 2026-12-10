import { apiRequest } from "./client.js";

export function fetchApplications(filters = {}) {
  const params = new URLSearchParams();
  if (filters.search?.trim()) params.set("search", filters.search.trim());
  if (filters.status) params.set("status", filters.status);
  if (filters.location?.trim()) params.set("location", filters.location.trim());
  if (filters.jobType) params.set("jobType", filters.jobType);

  const query = params.toString();
  return apiRequest(`/api/applications${query ? `?${query}` : ""}`);
}

export function fetchApplication(id) {
  return apiRequest(`/api/applications/${id}`);
}

export function createApplication(payload) {
  return apiRequest("/api/applications", {
    method: "POST",
    body: payload,
  });
}

export function updateApplication(id, payload) {
  return apiRequest(`/api/applications/${id}`, {
    method: "PATCH",
    body: payload,
  });
}

export function deleteApplication(id) {
  return apiRequest(`/api/applications/${id}`, {
    method: "DELETE",
  });
}

export function createEvent(applicationId, payload) {
  return apiRequest(`/api/applications/${applicationId}/events`, {
    method: "POST",
    body: payload,
  });
}

export function updateEvent(applicationId, eventId, payload) {
  return apiRequest(`/api/applications/${applicationId}/events/${eventId}`, {
    method: "PATCH",
    body: payload,
  });
}

export function deleteEvent(applicationId, eventId) {
  return apiRequest(`/api/applications/${applicationId}/events/${eventId}`, {
    method: "DELETE",
  });
}
