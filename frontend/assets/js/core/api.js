import { APP_CONFIG } from "./config.js";

// The CSRF token for this browser session. It comes from GET /api/session.
let csrfToken = null;

const CHANGING_METHODS = ["POST", "PUT", "DELETE"];

// Sends one request to the PHP API and returns its JSON, e.g. {success: true, data: ...}.
//
//   await apiRequest("/audits");                                        // GET
//   await apiRequest("/audits", { method: "POST", body: { title: "..." } }); // JSON
//   await apiRequest("/account/photo", { method: "POST", body: formData });  // file upload
//
// On failure it throws an Error with:
//   error.message  text to show the user
//   error.status   HTTP status (0 if the server could not be reached)
//   error.errors   form field errors, e.g. { title: "Title is required." }
export async function apiRequest(path, options = {}) {
  const method = (options.method || "GET").toUpperCase();
  const headers = { Accept: "application/json", ...(options.headers || {}) };
  let body = options.body;

  if (body instanceof FormData) {
    // Leave Content-Type out: the browser adds it with the file boundary.
  } else if (body !== undefined && body !== null) {
    if (typeof body !== "string") {
      body = JSON.stringify(body);
    }
    headers["Content-Type"] = "application/json";
  }

  if (CHANGING_METHODS.includes(method)) {
    headers["X-CSRF-Token"] = await getCsrfToken();
  }

  // options first, so our method, headers and body are not replaced by it.
  const payload = await send(path, { ...options, method, headers, body });

  if (path === "/session" && payload.data) {
    csrfToken = payload.data.csrf_token;
  }

  return payload;
}

async function getCsrfToken() {
  if (!csrfToken) {
    const payload = await send("/session", { method: "GET", headers: { Accept: "application/json" } });
    csrfToken = payload.data.csrf_token;
  }
  return csrfToken;
}

async function send(path, init) {
  let response;
  try {
    response = await fetch(`${APP_CONFIG.API_BASE_URL}${path}`, {
      ...init,
      credentials: "same-origin",
    });
  } catch {
    throw makeError("Could not reach the server. Check your connection and try again.", 0);
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    payload = { success: false, message: "Server returned an invalid response." };
  }

  if (!response.ok || payload.success === false) {
    throw makeError(payload.message || "Request failed.", response.status, payload.errors);
  }

  return payload;
}

function makeError(message, status, errors) {
  const error = new Error(message);
  error.status = status;
  error.errors = errors || {};
  return error;
}
