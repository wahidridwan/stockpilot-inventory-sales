const API_BASE_URL = "../backend/api";

async function apiRequest(endpoint, options = {}) {
  const config = {
    method: options.method || "GET",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    credentials: "include",
  };

  if (options.body !== undefined) {
    config.body = typeof options.body === "string" ? options.body : JSON.stringify(options.body);
  }

  const response = await fetch(`${API_BASE_URL}/${endpoint}`, config);
  const body = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(body.message || `Request failed (${response.status})`);
  }

  return body;
}

function apiGet(endpoint) {
  return apiRequest(endpoint, { method: "GET" });
}

function apiPost(endpoint, data) {
  return apiRequest(endpoint, { method: "POST", body: data });
}

function apiPut(endpoint, data) {
  return apiRequest(endpoint, { method: "PUT", body: data });
}

function apiDelete(endpoint) {
  return apiRequest(endpoint, { method: "DELETE" });
}