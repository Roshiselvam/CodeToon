
import { API_BASE } from "./apiConfig.js";
import { getAccessToken } from "./authToken.js";

export async function requestStory({
  language,
  storyLanguage = "english",
  code,
  output,
  timeline,
}) {
  const token = await getAccessToken();

  if (!token) {
    throw new Error("Please log in again.");
  }

  const response = await fetch(`${API_BASE}/api/story`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      language,
      storyLanguage,
      code,
      output,
      timeline,
    }),
  });

  let body = null;

  try {
    body = await response.json();
  } catch {
    // Handle invalid server responses below.
  }

  if (!response.ok || !body || !body.success) {
    throw new Error(
      body?.message || "Could not create the story. Please try again."
    );
  }

  return body;
}
