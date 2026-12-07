function safeDiagnosticMessage(error: unknown): string {
  const message = error instanceof Error ? `${error.name}: ${error.message}` : String(error ?? "Unknown error");
  return message
    .replace(/Bearer\s+\S+/gi, "Bearer [redacted]")
    .replace(/AIza[0-9A-Za-z_-]{20,}/g, "[redacted API key]")
    .replace(/eyJ[A-Za-z0-9_-]{20,}/g, "[redacted token]")
    .replace(/(password|secret|api[_-]?key)\s*[:=]\s*\S+/gi, "$1=[redacted]");
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[char]!);
}

export function renderErrorPage(error?: unknown): string {
  const diagnostic = error === undefined ? "Unknown server error" : safeDiagnosticMessage(error);
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>This page didn't load</title>
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <style>
      body { font: 15px/1.5 system-ui, -apple-system, sans-serif; background: #fafafa; color: #111; display: grid; place-items: center; min-height: 100vh; margin: 0; padding: 1.5rem; }
      .card { max-width: 28rem; width: 100%; text-align: center; padding: 2rem; }
      h1 { font-size: 1.25rem; margin: 0 0 0.5rem; }
      p { color: #4b5563; margin: 0 0 1.5rem; }
      .actions { display: flex; gap: 0.5rem; justify-content: center; flex-wrap: wrap; }
      a, button { padding: 0.5rem 1rem; border-radius: 0.375rem; font: inherit; cursor: pointer; text-decoration: none; border: 1px solid transparent; }
      .primary { background: #111; color: #fff; }
      .secondary { background: #fff; color: #111; border-color: #d1d5db; }
      #diagnostic { display: none; margin-top: 1rem; padding: .75rem; text-align: left; white-space: pre-wrap; overflow-wrap: anywhere; background: #fee; color: #900; border-radius: .375rem; font: 12px/1.5 monospace; }
    </style>
  </head>
  <body>
    <div class="card">
      <h1>This page didn't load</h1>
      <p>Something went wrong on our end. You can try refreshing or head back home.</p>
      <pre id="diagnostic">${escapeHtml(diagnostic)}</pre>
      <div class="actions">
        <button class="primary" onclick="location.reload()">Try again</button>
        <a class="secondary" href="/">Go home</a>
      </div>
    </div>
    <script>
      if (new URLSearchParams(location.search).get("debug") === "1") {
        document.getElementById("diagnostic").style.display = "block";
      }
    </script>
  </body>
</html>`;
}
