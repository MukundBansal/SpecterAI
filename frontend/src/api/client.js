/**
 * SpecterAI API client — handles all backend communication.
 * Includes JWT auth token management and typed API methods.
 */

import { signOutFirebase } from "../lib/firebase";

const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

// ---------- Token management ----------

let _token = localStorage.getItem("specterai_token") || null;

export function setToken(token) {
  _token = token;
  if (token) {
    localStorage.setItem("specterai_token", token);
  } else {
    localStorage.removeItem("specterai_token");
  }
}

export function getToken() {
  return _token;
}

export function clearToken() {
  _token = null;
  localStorage.removeItem("specterai_token");
  localStorage.removeItem("specterai_user");
}

export function setUser(user) {
  localStorage.setItem("specterai_user", JSON.stringify(user));
}

export function getUser() {
  const raw = localStorage.getItem("specterai_user");
  return raw ? JSON.parse(raw) : null;
}

export function isAuthenticated() {
  return !!_token;
}

// ---------- Base fetch helpers ----------

function authHeaders() {
  const headers = {};
  if (_token) {
    headers["Authorization"] = `Bearer ${_token}`;
  }
  return headers;
}

export async function apiGet(path) {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: authHeaders(),
  });
  if (res.status === 401) {
    clearToken();
    window.location.href = "/";
    throw new Error("Session expired");
  }
  if (!res.ok) throw new Error(`GET ${path} failed: ${res.status}`);
  return res.json();
}

export async function apiPost(path, body, signal = null) {
  const res = await fetch(`${BASE_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify(body),
    signal,
  });
  if (res.status === 401 && !path.startsWith("/api/auth/")) {
    clearToken();
    window.location.href = "/";
    throw new Error("Session expired");
  }
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody.detail || `POST ${path} failed: ${res.status}`);
  }
  return res.json();
}

export async function apiPatch(path, body) {
  const res = await fetch(`${BASE_URL}${path}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify(body),
  });
  if (res.status === 401) {
    clearToken();
    window.location.href = "/";
    throw new Error("Session expired");
  }
  if (!res.ok) throw new Error(`PATCH ${path} failed: ${res.status}`);
  return res.json();
}

export async function apiDelete(path) {
  const res = await fetch(`${BASE_URL}${path}`, {
    method: "DELETE",
    headers: authHeaders(),
  });
  if (res.status === 401) {
    clearToken();
    window.location.href = "/";
    throw new Error("Session expired");
  }
  if (!res.ok) throw new Error(`DELETE ${path} failed: ${res.status}`);
  // 204 No Content
  if (res.status === 204) return null;
  return res.json();
}

export async function apiUpload(path, file) {
  const formData = new FormData();
  formData.append("file", file);
  const res = await fetch(`${BASE_URL}${path}`, {
    method: "POST",
    headers: authHeaders(),
    body: formData,
  });
  if (res.status === 401) {
    clearToken();
    window.location.href = "/";
    throw new Error("Session expired");
  }
  if (!res.ok) throw new Error(`UPLOAD ${path} failed: ${res.status}`);
  return res.json();
}

// ---------- Auth API ----------

export async function register(email, password, name, workspaceName) {
  const data = await apiPost("/api/auth/register", {
    email,
    password,
    name,
    workspace_name: workspaceName,
  });
  setToken(data.access_token);
  setUser(data.user);
  return data;
}

export async function login(email, password) {
  const data = await apiPost("/api/auth/login", { email, password });
  setToken(data.access_token);
  setUser(data.user);
  return data;
}

export async function loginWithFirebase(idToken, workspaceName = "My Workspace") {
  const data = await apiPost("/api/auth/firebase", {
    id_token: idToken,
    workspace_name: workspaceName,
  });
  setToken(data.access_token);
  setUser(data.user);
  return data;
}

export async function getMe() {
  return apiGet("/api/auth/me");
}

export function logout() {
  signOutFirebase().catch(() => {});
  clearToken();
  window.location.href = "/";
}

// ---------- Vault API ----------

export const vaultApi = {
  listProjects: () => apiGet("/api/vault/projects"),
  createProject: (name, type = "private") =>
    apiPost("/api/vault/projects", { name, type }),
  getProject: (id) => apiGet(`/api/vault/projects/${id}`),
  deleteProject: (id) => apiDelete(`/api/vault/projects/${id}`),
  listDocuments: (projectId, search = "") =>
    apiGet(`/api/vault/projects/${projectId}/documents${search ? `?search=${encodeURIComponent(search)}` : ""}`),
  listAllDocuments: () => apiGet("/api/vault/all-documents"),
  uploadDocument: (projectId, file) =>
    apiUpload(`/api/vault/projects/${projectId}/documents`, file),
  getDocument: (id) => apiGet(`/api/vault/documents/${id}`),
  deleteDocument: (id) => apiDelete(`/api/vault/documents/${id}`),
};

// ---------- Knowledge API ----------

export const knowledgeApi = {
  listSources: () => apiGet("/api/knowledge/sources"),
  createSource: (title, sourceText, jurisdiction = "India") =>
    apiPost("/api/knowledge/sources", { title, source_text: sourceText, jurisdiction }),
  getSource: (id) => apiGet(`/api/knowledge/sources/${id}`),
  deleteSource: (id) => apiDelete(`/api/knowledge/sources/${id}`),
  query: (queryText, topK = 5) =>
    apiPost("/api/knowledge/query", { query: queryText, top_k: topK }),
  getCorpusStats: () => apiGet("/api/knowledge/corpus/stats"),
};

async function fetchPdfBlob(path, options = {}, fallbackFilename = "specterai_legal_document.pdf") {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: { ...authHeaders(), ...(options.headers || {}) },
  });
  if (res.status === 401) {
    clearToken();
    window.location.href = "/";
    throw new Error("Session expired");
  }
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody.detail || `PDF request failed: ${res.status}`);
  }
  const disposition = res.headers.get("Content-Disposition") || "";
  const match = disposition.match(/filename="?([^"]+)"?/i);
  const filename = match?.[1] || fallbackFilename;
  const rawBlob = await res.blob();
  const blob =
    rawBlob.type === "application/pdf"
      ? rawBlob
      : new Blob([rawBlob], { type: "application/pdf" });
  return { blob, filename };
}

export function triggerBlobDownload(blob, filename = "specterai_legal_document.pdf") {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

// ---------- Chat API ----------

export const chatApi = {
  listThreads: () => apiGet("/api/chat/threads"),
  createThread: (title = null, module = "assistant") =>
    apiPost("/api/chat/threads", { title, module }),
  getThread: (id) => apiGet(`/api/chat/threads/${id}`),
  sendMessage: (
    threadId,
    content,
    signal = null,
    vaultProjectId = null,
    vaultScopeName = null,
    language = "en",
    outputFormat = "text"
  ) =>
    apiPost(
      `/api/chat/threads/${threadId}/messages`,
      {
        content,
        vault_project_id: vaultProjectId,
        vault_scope_name: vaultScopeName,
        language,
        output_format: outputFormat,
      },
      signal
    ),
  fetchMessagePdf: (messageId, fallbackFilename = "specterai_legal_document.pdf") =>
    fetchPdfBlob(`/api/chat/messages/${messageId}/pdf`, {}, fallbackFilename),
  downloadMessagePdf: async (messageId, fallbackFilename = "specterai_legal_document.pdf") => {
    const { blob, filename } = await fetchPdfBlob(
      `/api/chat/messages/${messageId}/pdf`,
      {},
      fallbackFilename
    );
    triggerBlobDownload(blob, filename);
  },
  fetchExportPdf: ({ title = null, content, language = "en" }) =>
    fetchPdfBlob(
      "/api/chat/export-pdf",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, content, language }),
      },
      "specterai_legal_document.pdf"
    ),
  exportPdf: async ({ title = null, content, language = "en" }) => {
    const { blob, filename } = await fetchPdfBlob(
      "/api/chat/export-pdf",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, content, language }),
      },
      "specterai_legal_document.pdf"
    );
    triggerBlobDownload(blob, filename);
  },
  transcribe: async (audioBlob, language = "en") => {
    const formData = new FormData();
    const ext = audioBlob.type?.includes("mp4") ? "mp4" : audioBlob.type?.includes("ogg") ? "ogg" : "webm";
    formData.append("file", audioBlob, `dictation.${ext}`);
    formData.append("language", language === "hi" ? "hi" : "en");
    const res = await fetch(`${BASE_URL}/api/chat/transcribe`, {
      method: "POST",
      headers: authHeaders(),
      body: formData,
    });
    if (res.status === 401) {
      clearToken();
      window.location.href = "/";
      throw new Error("Session expired");
    }
    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      throw new Error(errBody.detail || `Transcribe failed: ${res.status}`);
    }
    return res.json();
  },
};

// ---------- Workflows API ----------

export const workflowsApi = {
  listTemplates: () => apiGet("/api/workflows/templates"),
  list: () => apiGet("/api/workflows/"),
  create: (nameOrPayload, category = null, description = null) =>
    typeof nameOrPayload === "object" && nameOrPayload !== null
      ? apiPost("/api/workflows/", nameOrPayload)
      : apiPost("/api/workflows/", { name: nameOrPayload, category, description }),
  get: (id) => apiGet(`/api/workflows/${id}`),
  delete: (id) => apiDelete(`/api/workflows/${id}`),
  addStep: (workflowId, step) =>
    apiPost(`/api/workflows/${workflowId}/steps`, step),
  deleteStep: (workflowId, stepId) =>
    apiDelete(`/api/workflows/${workflowId}/steps/${stepId}`),
  startRun: (workflowId, inputs = {}) =>
    apiPost("/api/workflows/runs", { workflow_id: workflowId, inputs }),
  listRuns: () => apiGet("/api/workflows/runs"),
  listWorkflowRuns: (workflowId) => apiGet(`/api/workflows/${workflowId}/runs`),
  getRun: (id) => apiGet(`/api/workflows/runs/${id}`),
  deleteRun: (id) => apiDelete(`/api/workflows/runs/${id}`),
};

// ---------- Contract Intelligence API ----------

export const contractsApi = {
  listPlaybooks: () => apiGet("/api/contracts/playbooks"),
  createPlaybook: (name, scope = "private") =>
    apiPost("/api/contracts/playbooks", { name, scope }),
  getPlaybook: (id) => apiGet(`/api/contracts/playbooks/${id}`),
  deletePlaybook: (id) => apiDelete(`/api/contracts/playbooks/${id}`),
  addRule: (playbookId, ruleText, verdictLogicPrompt, orderIndex = 0) =>
    apiPost(`/api/contracts/playbooks/${playbookId}/rules`, {
      rule_text: ruleText,
      verdict_logic_prompt: verdictLogicPrompt,
      order_index: orderIndex,
    }),
  deleteRule: (playbookId, ruleId) =>
    apiDelete(`/api/contracts/playbooks/${playbookId}/rules/${ruleId}`),
  runPlaybook: (playbookId, documentId) =>
    apiPost("/api/contracts/run", {
      playbook_id: playbookId,
      document_id: documentId,
    }),
  listRuns: () => apiGet("/api/contracts/runs"),
};

// ---------- Review Tables API ----------

export const reviewTablesApi = {
  list: () => apiGet("/api/review-tables/"),
  create: (name, projectId) =>
    apiPost("/api/review-tables/", { name, project_id: projectId }),
  get: (id) => apiGet(`/api/review-tables/${id}`),
  delete: (id) => apiDelete(`/api/review-tables/${id}`),
  addColumn: (tableId, column) =>
    apiPost(`/api/review-tables/${tableId}/columns`, column),
  populate: (tableId) =>
    apiPost(`/api/review-tables/${tableId}/populate`, {}),
};

// ---------- Dashboard API ----------

export const dashboardApi = {
  getStats: () => apiGet("/api/dashboard/stats"),
  listEvents: (eventType = null, limit = 50) => {
    const params = new URLSearchParams();
    if (eventType) params.set("event_type", eventType);
    params.set("limit", limit.toString());
    return apiGet(`/api/dashboard/events?${params}`);
  },
  logEvent: (eventType, relatedEntityType = null, relatedEntityId = null) =>
    apiPost("/api/dashboard/events", {
      event_type: eventType,
      related_entity_type: relatedEntityType,
      related_entity_id: relatedEntityId,
    }),
};

// ---------- Settings API ----------

export const settingsApi = {
  get: () => apiGet("/api/settings/"),
  updateProfile: (data) => apiPatch("/api/settings/profile", data),
  updateWorkspace: (name) => apiPatch(`/api/settings/workspace?name=${encodeURIComponent(name)}`, {}),
};

// ---------- Contact API ----------

export const contactApi = {
  submit: ({ fullName, company = "", email, message }) =>
    apiPost("/api/contact/", {
      full_name: fullName,
      company,
      email,
      message,
    }),
  list: (limit = 50) => apiGet(`/api/contact/?limit=${limit}`),
};
