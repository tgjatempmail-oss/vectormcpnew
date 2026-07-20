import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Code2,
  Bot,
  Play,
  Square,
  Save,
  Trash2,
  RefreshCw,
  PlayCircle,
  StopCircle,
  FileCode,
  Terminal,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { bridge, type ScriptMeta, type AiInfo } from "../lib/bridge";

export const Route = createFileRoute("/")({
  component: Index,
});

const tabs = [
  { id: "editor", label: "Editor", icon: <Code2 className="h-4 w-4" /> },
  { id: "ai", label: "For AI", icon: <Bot className="h-4 w-4" /> },
];

type Toast = { msg: string; err: boolean } | null;

function Index() {
  const [activeTab, setActiveTab] = useState("editor");
  const [connected, setConnected] = useState(false);
  const [tick, setTick] = useState(0);
  const [toast, setToast] = useState<Toast>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const showToast = useCallback((msg: string, err = false) => {
    setToast({ msg, err });
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2500);
  }, []);

  useEffect(() => {
    let alive = true;
    const poll = async () => {
      try {
        const h = await bridge.health();
        if (!alive) return;
        setConnected(!!h.vector_connected);
        setTick(h.tick || 0);
      } catch {
        if (alive) setConnected(false);
      }
    };
    poll();
    const iv = setInterval(poll, 2000);
    return () => {
      alive = false;
      clearInterval(iv);
    };
  }, []);

  return (
    <main className="relative min-h-screen overflow-x-hidden">
      <nav className="sticky top-0 z-50 border-b border-border/40 bg-background/60 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <a href="/" className="flex items-center">
            <img src="/logo.png" alt="Vector MCP" className="h-8 w-auto" />
          </a>
          <div className="flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-sm">
            <span
              className={`inline-block h-2.5 w-2.5 rounded-full ${
                connected ? "bg-emerald-400 shadow-[0_0_8px] shadow-emerald-400" : "bg-red-500"
              }`}
            />
            <span className="font-medium text-muted-foreground">
              {connected ? `Connected · Tick ${tick}` : "Disconnected"}
            </span>
          </div>
        </div>
      </nav>

      <div className="mx-auto max-w-7xl px-6 pt-10">
        <div className="text-center">
          <h1 className="text-4xl font-bold tracking-tight md:text-5xl">
Vector <span className="text-gradient-brand">MCP</span>
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
            Full AI control of Vector. Write, run, and manage scripts from one clean dashboard.
          </p>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`inline-flex items-center gap-2 rounded-full border px-5 py-2.5 text-sm font-semibold transition-all ${
                activeTab === t.id
                  ? "border-transparent bg-primary text-primary-foreground"
                  : "border-border bg-card text-muted-foreground hover:text-foreground"
              }`}
            >
              {t.icon}
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <section className="px-6 py-10">
        <div className="mx-auto max-w-7xl">
          {activeTab === "editor" && <EditorTab showToast={showToast} />}
          {activeTab === "ai" && <AiTab connected={connected} />}
        </div>
      </section>

      <footer className="border-t border-border px-6 py-8">
        <div className="mx-auto flex max-w-7xl items-center justify-center">
          <img src="/logo.png" alt="Vector MCP" className="h-6 w-auto" />
        </div>
      </footer>

      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-[999] flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold shadow-lg ${
            toast.err ? "bg-red-500 text-white" : "bg-emerald-500 text-black"
          }`}
        >
          {toast.err ? <XCircle className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
          {toast.msg}
        </div>
      )}
    </main>
  );
}

function EditorTab({ showToast }: { showToast: (m: string, e?: boolean) => void }) {
  const [scripts, setScripts] = useState<ScriptMeta[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [status, setStatus] = useState("");

  const refresh = useCallback(async () => {
    try {
      const d = await bridge.listScripts();
      setScripts(d.scripts || []);
    } catch {
      showToast("Bridge offline", true);
    }
  }, [showToast]);

  useEffect(() => {
    refresh();
    const iv = setInterval(refresh, 4000);
    return () => clearInterval(iv);
  }, [refresh]);

  const load = async (n: string) => {
    setSelected(n);
    setName(n);
    try {
      const d = await bridge.getScript(n);
      if (d.code != null) {
        setCode(d.code);
        setStatus(`${d.size} bytes`);
      }
    } catch {
      showToast("Failed to load", true);
    }
  };

  const save = async () => {
    if (!name.trim() || !code) return showToast("Name and code required", true);
    const d = await bridge.saveScript(name.trim(), code);
    showToast(d.ok ? "Saved" : d.error || "Error", !d.ok);
    refresh();
  };

  const saveAndRun = async () => {
    if (!name.trim() || !code) return showToast("Name and code required", true);
    await bridge.saveScript(name.trim(), code);
    const d = await bridge.runScript(name.trim());
    showToast(d.ok ? "Running: " + name : "Error", !d.ok);
    refresh();
  };

  const run = async () => {
    if (!name.trim()) return showToast("Enter a name", true);
    const d = await bridge.runScript(name.trim());
    showToast(d.ok ? "Running: " + name : d.error || "Error", !d.ok);
    refresh();
  };

  const stop = async () => {
    if (!name.trim()) return showToast("Enter a name", true);
    const d = await bridge.stopScript(name.trim());
    showToast(d.ok ? "Stopped: " + name : "Error", !d.ok);
    refresh();
  };

  const del = async (n: string) => {
    if (!confirm(`Delete "${n}"?`)) return;
    const d = await bridge.deleteScript(n);
    showToast(d.ok ? "Deleted: " + n : d.error || "Error", !d.ok);
    if (selected === n) {
      setSelected(null);
      setName("");
      setCode("");
    }
    refresh();
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[300px_1fr]">
      <aside className="card-surface flex flex-col rounded-2xl p-4">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            Scripts
          </h3>
          <button
            onClick={refresh}
            className="rounded-lg border border-border p-1.5 text-muted-foreground transition-colors hover:text-foreground"
            title="Refresh"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="flex-1 space-y-1.5 overflow-y-auto">
          {scripts.length === 0 && (
            <div className="py-6 text-center text-xs text-muted-foreground">No scripts</div>
          )}
          {scripts.map((s) => (
            <div
              key={s.name}
              onClick={() => load(s.name)}
              className={`group flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors ${
                selected === s.name
                  ? "border-primary/50 bg-primary/10 text-foreground"
                  : "border-transparent text-muted-foreground hover:bg-accent/40 hover:text-foreground"
              }`}
            >
              <FileCode className="h-4 w-4 shrink-0 opacity-70" />
              <span className="flex-1 truncate">{s.name}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                  s.running ? "bg-emerald-500 text-black" : "bg-muted text-muted-foreground"
                }`}
              >
                {s.running ? "ON" : "OFF"}
              </span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  del(s.name);
                }}
                className="text-red-400 opacity-0 transition-opacity hover:text-red-300 group-hover:opacity-100"
                title="Delete"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2">
          <button
            onClick={async () => {
              const d = await bridge.runAll();
              showToast(d.ok ? "Running all" : "Error", !d.ok);
              refresh();
            }}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-500/50 py-2 text-xs font-semibold text-emerald-400 transition-colors hover:bg-emerald-500/10"
          >
            <PlayCircle className="h-3.5 w-3.5" /> Run All
          </button>
          <button
            onClick={async () => {
              const d = await bridge.stopAll();
              showToast(d.ok ? "Stopped all" : "Error", !d.ok);
              refresh();
            }}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-red-500/50 py-2 text-xs font-semibold text-red-400 transition-colors hover:bg-red-500/10"
          >
            <StopCircle className="h-3.5 w-3.5" /> Stop All
          </button>
        </div>
      </aside>

      <div className="card-surface flex flex-col rounded-2xl p-5">
        <div className="mb-3 flex items-center gap-2">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="script name"
            className="w-56 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
          />
          <span className="text-sm text-muted-foreground">.lua</span>
        </div>

        <textarea
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="-- write lua code here..."
          spellCheck={false}
          className="min-h-[420px] flex-1 resize-none rounded-xl border border-border bg-background p-4 font-mono text-sm leading-relaxed outline-none focus:border-primary"
        />

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            onClick={saveAndRun}
            className="btn-primary inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm"
          >
            <Play className="h-4 w-4" /> Save &amp; Run
          </button>
          <button
            onClick={save}
            className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-2 text-sm font-semibold transition-colors hover:bg-accent"
          >
            <Save className="h-4 w-4" /> Save
          </button>
          <button
            onClick={run}
            className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-2 text-sm font-semibold transition-colors hover:bg-accent"
          >
            <Play className="h-4 w-4" /> Run
          </button>
          <button
            onClick={stop}
            className="inline-flex items-center gap-2 rounded-lg border border-red-500/50 px-4 py-2 text-sm font-semibold text-red-400 transition-colors hover:bg-red-500/10"
          >
            <Square className="h-4 w-4" /> Stop
          </button>
          <span className="ml-auto text-xs text-muted-foreground">{status}</span>
        </div>
      </div>
    </div>
  );
}

function AiTab({ connected }: { connected: boolean }) {
  const [info, setInfo] = useState<AiInfo | null>(null);

  useEffect(() => {
    let alive = true;
    const poll = async () => {
      try {
        const d = await bridge.ai();
        if (alive) setInfo(d);
      } catch {
        /* offline */
      }
    };
    poll();
    const iv = setInterval(poll, 2000);
    return () => {
      alive = false;
      clearInterval(iv);
    };
  }, []);

  const b = info?.bridge || {};
  const cards = [
    { label: "Bridge URL", value: b.base_url || "http://127.0.0.1:8080" },
    { label: "Vector Connected", value: connected ? "YES" : "NO", ok: connected, bad: !connected },
    { label: "Tick", value: String(b.tick ?? 0) },
    { label: "FPS", value: String(b.fps ?? 0) },
  ];

  return (
    <div className="space-y-6">
      <div className="card-surface rounded-2xl p-6">
        <h4 className="flex items-center gap-2 text-lg font-bold">
          <Terminal className="h-5 w-5 text-primary" /> AI Connection
        </h4>
        <p className="mt-1 text-sm text-muted-foreground">
          Everything an AI needs to connect to and control Vector through this MCP bridge.
        </p>
        <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
          {cards.map((c) => (
            <div key={c.label} className="rounded-xl border border-border bg-background p-4">
              <div className="text-[11px] uppercase tracking-wide text-muted-foreground">
                {c.label}
              </div>
              <div
                className={`mt-1 truncate text-lg font-bold ${
                  c.ok ? "text-emerald-400" : c.bad ? "text-red-400" : "text-foreground"
                }`}
              >
                {c.value}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="card-surface rounded-2xl p-6">
        <h4 className="text-lg font-bold text-primary">How To Connect</h4>
        <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-sm text-foreground/90">
          {(info?.how_to_connect || [
            "The Vector MCP client must be running inside Vector.",
            "AI sends HTTP requests to http://127.0.0.1:8080 (this bridge).",
            "Commands are queued and executed by Vector on its next poll.",
            "Vector pushes state back via GET /state.",
          ]).map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ol>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="card-surface rounded-2xl p-6">
          <h4 className="text-lg font-bold text-primary">Capabilities</h4>
          <pre className="mt-3 max-h-96 overflow-auto rounded-xl border border-border bg-background p-4 text-xs">
            {JSON.stringify(info?.capabilities || {}, null, 2)}
          </pre>
        </div>
        <div className="card-surface rounded-2xl p-6">
          <h4 className="text-lg font-bold text-primary">Lua API Summary</h4>
          <pre className="mt-3 max-h-96 overflow-auto rounded-xl border border-border bg-background p-4 text-xs">
            {JSON.stringify(info?.lua_api_summary || {}, null, 2)}
          </pre>
        </div>
      </div>
    </div>
  );
}
