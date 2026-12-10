import { apiRequest } from "./client.js";

export function fetchDashboard() {
  const tzOffset = new Date().getTimezoneOffset();
  return apiRequest(`/api/dashboard?tzOffset=${tzOffset}`);
}
