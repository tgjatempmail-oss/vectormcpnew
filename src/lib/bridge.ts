export const BRIDGE_URL =
  (typeof window !== "undefined" && (window as any).__BRIDGE_URL__) ||
  "http://127.0.0.1:8080";

export async function api<T = any>(
  method: string,
  path: string,
  body?: unknown,
): Promise<T> {
  const opts: RequestInit = {
    method,
    headers: { "Content-Type": "application/json" },
  };
  if (body) opts.body = JSON.stringify(body);
  const r = await fetch(BRIDGE_URL + path, opts);
  return r.json();
}

export interface ScriptMeta {
  name: string;
  size: number;
  modified: number;
  running: boolean;
}

export interface ScriptData {
  name: string;
  code: string;
  size: number;
  running?: boolean;
}

export interface AiInfo {
  bridge?: {
    host?: string;
    port?: number;
    base_url?: string;
    connected_to_vector?: boolean;
    tick?: number;
    fps?: number;
  };
  how_to_connect?: string[];
  capabilities?: Record<string, unknown>;
  lua_api_summary?: Record<string, unknown>;
}

export const bridge = {
  listScripts: () => api<{ scripts: ScriptMeta[] }>("GET", "/scripts"),
  getScript: (name: string) =>
    api<ScriptData>("GET", "/scripts/" + encodeURIComponent(name)),
  saveScript: (name: string, code: string) =>
    api<{ ok: boolean; error?: string }>("POST", "/scripts", { name, code }),
  runScript: (name: string) =>
    api<{ ok: boolean; error?: string }>("POST", "/scripts/run", { name }),
  stopScript: (name: string) =>
    api<{ ok: boolean; error?: string }>("POST", "/scripts/stop", { name }),
  deleteScript: (name: string) =>
    api<{ ok: boolean; error?: string }>(
      "DELETE",
      "/scripts/" + encodeURIComponent(name),
    ),
  runAll: () => api<{ ok: boolean }>("POST", "/scripts/run_all"),
  stopAll: () => api<{ ok: boolean }>("POST", "/scripts/stop_all"),
  execute: (code: string) =>
    api<{ ok: boolean; command_id?: number }>("POST", "/execute", { code }),
  health: () =>
    api<{ vector_connected: boolean; tick: number }>("GET", "/health"),
  ai: () => api<AiInfo>("GET", "/ai"),
};
