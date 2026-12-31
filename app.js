(() => {
  const UNLOCK_KEY = "on9_unlock";
  const UNLOCK_TOKEN = "on9-d8c7fe";
  const STRIPE = "https://buy.stripe.com/6oU8wQ9T71Pi1hAcxsefC0k";
  const SUSPICIOUS = ["nmap", "powershell", "mimikatz", "cmd", "netcat"];

  const STAGES = [
    { id: "briefing", title: "0 · Briefing", free: true },
    { id: "triage", title: "1 · Triage", free: true },
    { id: "hunt", title: "2 · Hunt", free: false },
    { id: "decode", title: "3 · Decode payload", free: false },
    { id: "correlate", title: "4 · Correlate", free: false },
    { id: "report", title: "5 · Damage report", free: false },
    { id: "console", title: "6 · Sentinel console", free: false },
    { id: "challenge", title: "7 · Cybercrime challenge", free: false },
    { id: "notes", title: "8 · Field notes", free: false },
  ];

  const state = {
    unlocked: false,
    stage: "briefing",
    process: [],
    network: [],
    merged: [],
    cyber: [],
    uploaded: null,
    uploadedName: "",
  };

  function applyUnlockFromUrl() {
    const params = new URLSearchParams(location.search);
    if (params.get("unlock") === UNLOCK_TOKEN) {
      localStorage.setItem(UNLOCK_KEY, "1");
      const clean = location.pathname + location.hash;
      history.replaceState({}, "", clean);
    }
    state.unlocked = localStorage.getItem(UNLOCK_KEY) === "1";
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function rand() {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function choiceWeighted(rand, items, weights) {
    const r = rand();
    let acc = 0;
    for (let i = 0; i < items.length; i++) {
      acc += weights[i];
      if (r <= acc) return items[i];
    }
    return items[items.length - 1];
  }

  function pad(n, w) {
    return String(n).padStart(w, "0");
  }

  function fmtTs(d) {
    return (
      d.getUTCFullYear() +
      "-" +
      pad(d.getUTCMonth() + 1, 2) +
      "-" +
      pad(d.getUTCDate(), 2) +
      " " +
      pad(d.getUTCHours(), 2) +
      ":" +
      pad(d.getUTCMinutes(), 2) +
      ":" +
      pad(d.getUTCSeconds(), 2)
    );
  }

  function generateEvidence() {
    const rand = mulberry32(42);
    const processes = ["svchost.exe", "explorer.exe", "chrome.exe", "excel.exe", "teams.exe", "onedrive.exe"];
    const weights = [0.3, 0.1, 0.3, 0.15, 0.1, 0.05];
    const start = Date.UTC(2024, 4, 12, 8, 0, 0);
    const process = [];
    for (let i = 0; i < 2000; i++) {
      const name = choiceWeighted(rand, processes, weights);
      process.push({
        Timestamp: fmtTs(new Date(start + i * 15000)),
        Process_Name: name,
        PID: 1000 + Math.floor(rand() * 8999),
        User: name === "svchost.exe" ? "SYSTEM" : "Alice_Finance",
        CommandLine: "-",
        Memory_MB: Math.round((10 + rand() * 490) * 10) / 10,
      });
    }

    process[100] = {
      ...process[100],
      Process_Name: "nmap.exe",
      User: "Bob_Dev",
      PID: 9999,
      CommandLine: "nmap -sV 192.168.1.0/24",
    };

    const encoded = btoa("ping -c 4 185.10.10.99");
    process[500] = {
      ...process[500],
      Process_Name: "PowerShell.exe ",
      User: "Alice_Finance",
      PID: 6660,
      CommandLine: "-enc " + encoded,
    };
    process[1200] = {
      ...process[1200],
      Process_Name: "mimikatz.exe",
      User: "SYSTEM",
      PID: 1337,
    };

    const netStart = Date.UTC(2024, 4, 12, 9, 0, 0);
    const dests = ["8.8.8.8", "10.0.0.5", "172.16.254.1", "104.21.5.2"];
    const ports = [443, 80, 53, 445];
    const network = [];
    const pids = process.map((r) => r.PID);
    for (let i = 0; i < 500; i++) {
      network.push({
        Time: fmtTs(new Date(netStart + i * 60000)),
        Source_IP: "192.168.1.105",
        Destination_IP: dests[Math.floor(rand() * dests.length)],
        Destination_Port: ports[Math.floor(rand() * ports.length)],
        Bytes_Sent: 100 + Math.floor(rand() * 4900),
        Protocol: "TCP",
        PID: pids[Math.floor(rand() * pids.length)],
      });
    }

    const scanStart = Date.UTC(2024, 4, 12, 14, 0, 0);
    for (let x = 0; x < 100; x++) {
      const t = new Date(scanStart + x * 10);
      network.push({
        Time: fmtTs(t) + "." + pad(t.getUTCMilliseconds(), 3),
        Source_IP: "192.168.1.105",
        Destination_IP: "192.168.1." + x,
        Destination_Port: 80,
        Bytes_Sent: 64,
        Protocol: "TCP",
        PID: 9999,
      });
    }

    network[100] = {
      ...network[100],
      Destination_IP: "185.10.10.99",
      Destination_Port: 8080,
      Bytes_Sent: 1500000,
      PID: 6660,
    };
    network[300] = {
      ...network[300],
      Destination_IP: "185.10.10.99",
      Destination_Port: 4444,
      Bytes_Sent: 5000000,
      PID: 6660,
    };

    const byPid = new Map();
    process.forEach((r) => {
      if (!byPid.has(r.PID)) byPid.set(r.PID, r);
    });
    const merged = network.map((n) => {
      const p = byPid.get(n.PID) || {};
      return { ...n, Process_Name: p.Process_Name || "", User: p.User || "" };
    });

    state.process = process;
    state.network = network;
    state.merged = merged;
    document.getElementById("extract-status").textContent =
      "Evidence extracted: process_log.csv (" + process.length + " rows), network_log.csv (" + network.length + " rows). Simulated.";
  }

  function parseCsv(text) {
    const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/).filter((l) => l.length);
    if (!lines.length) return [];
    const headers = splitCsvLine(lines[0]);
    return lines.slice(1).map((line) => {
      const cols = splitCsvLine(line);
      const row = {};
      headers.forEach((h, i) => {
        row[h] = cols[i] == null ? "" : cols[i];
      });
      return row;
    });
  }

  function splitCsvLine(line) {
    const out = [];
    let cur = "";
    let q = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (q && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else q = !q;
      } else if (ch === "," && !q) {
        out.push(cur);
        cur = "";
      } else cur += ch;
    }
    out.push(cur);
    return out;
  }

  function toCsv(rows) {
    if (!rows.length) return "";
    const headers = Object.keys(rows[0]);
    const esc = (v) => {
      const s = v == null ? "" : String(v);
      return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    return [headers.join(","), ...rows.map((r) => headers.map((h) => esc(r[h])).join(","))].join("\n");
  }

  function download(name, rows) {
    const blob = new Blob([toCsv(rows)], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  function valueCounts(rows, col) {
    const map = new Map();
    rows.forEach((r) => {
      const k = r[col] == null || r[col] === "" ? "(blank)" : String(r[col]);
      map.set(k, (map.get(k) || 0) + 1);
    });
    return [...map.entries()].sort((a, b) => b[1] - a[1]);
  }

  function numericCols(rows) {
    if (!rows.length) return [];
    return Object.keys(rows[0]).filter((c) => rows.slice(0, 40).every((r) => r[c] === "" || !isNaN(Number(r[c]))));
  }

  function tableHtml(rows, limit) {
    if (!rows.length) return "<p class='hint'>No rows.</p>";
    const cols = Object.keys(rows[0]);
    const show = rows.slice(0, limit || 25);
    return (
      "<div class='table-wrap'><table><thead><tr>" +
      cols.map((c) => "<th>" + escapeHtml(c) + "</th>").join("") +
      "</tr></thead><tbody>" +
      show
        .map(
          (r) =>
            "<tr>" +
            cols.map((c) => "<td>" + escapeHtml(r[c]) + "</td>").join("") +
            "</tr>"
        )
        .join("") +
      "</tbody></table></div><p class='hint'>Showing " +
      show.length +
      " of " +
      rows.length +
      " rows.</p>"
    );
  }

  function countsTable(pairs) {
    return tableHtml(
      pairs.map(([k, v]) => ({ value: k, count: v })),
      20
    );
  }

  function escapeHtml(v) {
    return String(v == null ? "" : v)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function needEvidence() {
    if (!state.process.length) generateEvidence();
  }

  function canOpen(stage) {
    const meta = STAGES.find((s) => s.id === stage);
    return meta.free || state.unlocked;
  }

  function renderNav() {
    const nav = document.getElementById("stage-nav");
    nav.innerHTML = STAGES.map((s) => {
      const locked = !s.free && !state.unlocked;
      return (
        "<li><button type='button' data-stage='" +
        s.id +
        "' class='" +
        (state.stage === s.id ? "active " : "") +
        (locked ? "locked" : "") +
        "'>" +
        escapeHtml(s.title) +
        (locked ? " · locked" : "") +
        "</button></li>"
      );
    }).join("");
    nav.querySelectorAll("button").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.stage = btn.dataset.stage;
        render();
      });
    });
  }

  function quiz(id, prompt, answers, onRight) {
    return (
      "<div class='quiz'><label>" +
      prompt +
      "<input type='text' id='" +
      id +
      "'></label><button type='button' class='btn teal' data-quiz='" +
      id +
      "'>Check answer</button><p class='hint' id='" +
      id +
      "-out'></p></div>"
    );
  }

  function bindQuiz(id, answers, onRight) {
    const btn = document.querySelector("[data-quiz='" + id + "']");
    if (!btn) return;
    btn.addEventListener("click", () => {
      const val = document.getElementById(id).value.trim().toLowerCase();
      const ok = answers.some((a) => val === String(a).toLowerCase());
      const out = document.getElementById(id + "-out");
      out.textContent = ok ? "Match. Continue when ready." : "Not yet. Recheck the evidence table.";
      out.style.color = ok ? "#166534" : "#9f1239";
      if (ok && onRight) onRight();
    });
  }

  function renderBriefing() {
    return (
      "<section class='card'><h2>Mission objectives</h2>" +
      "<p>You are the Senior Forensic Analyst. Use the same investigation path as the original Pandas workshop:</p>" +
      "<ol><li><strong>Triage:</strong> load the system logs and establish a baseline.</li>" +
      "<li><strong>Hunt:</strong> filter the noise to find Patient Zero.</li>" +
      "<li><strong>Decrypt:</strong> decode the attacker command line.</li>" +
      "<li><strong>Correlate:</strong> connect process execution to network traffic.</li>" +
      "<li><strong>Visualize:</strong> open the Sentinel threat console.</li></ol>" +
      "<p>The original course used Jupyter, Pandas, Matplotlib, Streamlit, and Plotly. This page ports that logic to plain JavaScript so it runs as a static site.</p>" +
      "<div class='alert info'>Free preview: briefing and Stage 1 triage. Remaining stages unlock after purchase.</div>" +
      "<div class='row'><button class='btn primary' id='start-triage'>Start Stage 1 triage</button></div></section>"
    );
  }

  function renderTriage() {
    needEvidence();
    const rows = state.process;
    const counts = valueCounts(rows, "Process_Name");
    return (
      "<section class='card'><h2>Stage 1 · Triage</h2>" +
      "<p>Load <code>process_log.csv</code>. The haystack is ordinary workstation noise: svchost, Chrome, Excel, Teams. Use counts to see what is running most.</p>" +
      "<p class='plain'>Sample/simulated data generated in this browser from the course notebook rules (2,000 process rows, seed-stable).</p>" +
      "<div class='metrics'>" +
      "<div class='metric'><span>Total Events</span><strong>" +
      rows.length +
      "</strong></div>" +
      "<div class='metric'><span>Unique Processes</span><strong>" +
      new Set(rows.map((r) => r.Process_Name)).size +
      "</strong></div>" +
      "<div class='metric'><span>Time window</span><strong>12 May 2024</strong></div></div>" +
      "<h3>First glance (head)</h3>" +
      tableHtml(rows, 8) +
      "<h3>Last glance (tail)</h3>" +
      tableHtml(rows.slice(-5), 5) +
      "<h3>Process_Name value counts</h3>" +
      countsTable(counts) +
      "<p>Analyst note from the field guide: check the Timestamp on the first and last rows. This extract covers 12 May 2024 from 08:00 onward.</p>" +
      quiz("q-top", "Which process name is most common in the raw Process_Name column?", [counts[0][0], counts[0][0].replace(".exe", "")]) +
      "<div class='row'><button class='btn ghost' id='dl-process'>Download process_log.csv</button></div>" +
      "<p class='hint'>Free preview ends here. The hunt, including dirty-data cleaning, is in the full version.</p></section>"
    );
  }

  function renderHunt() {
    needEvidence();
    const naive = state.process.filter((r) => r.Process_Name === "powershell.exe");
    const cleaned = state.process.filter((r) => String(r.Process_Name).toLowerCase().trim() === "powershell.exe");
    const nmap = state.process.filter((r) => String(r.Process_Name).toLowerCase().includes("nmap"));
    const mimi = state.process.filter((r) => String(r.Process_Name).toLowerCase().includes("mimikatz"));
    return (
      "<section class='card'><h2>Stage 2 · Hunt</h2>" +
      "<p>Alice denies running malicious scripts. Filter for <code>powershell.exe</code>. The attacker hid in dirty data.</p>" +
      "<div class='alert bad'>Naive filter Process_Name == \"powershell.exe\" returned " +
      naive.length +
      " rows.</div>" +
      "<p>Clean with lower-case + strip, matching <code>.str.lower().str.strip()</code> from the notebook.</p>" +
      tableHtml(cleaned, 10) +
      "<h3>Red herring</h3><p>Bob_Dev ran nmap. That is noisy, and it is not Patient Zero.</p>" +
      tableHtml(nmap, 5) +
      "<h3>Also present</h3>" +
      tableHtml(mimi, 5) +
      quiz("q-pid", "What is the malicious PowerShell PID?", ["6660"]) +
      "</section>"
    );
  }

  function renderDecode() {
    needEvidence();
    const row = state.process.find((r) => r.PID === 6660);
    const encoded = (row.CommandLine || "").replace("-enc ", "").trim();
    let decoded = "";
    try {
      decoded = atob(encoded);
    } catch (e) {
      decoded = "(decode failed)";
    }
    return (
      "<section class='card'><h2>Stage 3 · Decode payload</h2>" +
      "<p>The notebook stores the command as Base64 after <code>-enc</code>.</p>" +
      "<p>CommandLine: <code>" +
      escapeHtml(row.CommandLine) +
      "</code></p>" +
      "<p>Encoded string: <code>" +
      escapeHtml(encoded) +
      "</code></p>" +
      "<div class='row'><button class='btn teal' id='btn-decode'>Decode Base64 on this device</button></div>" +
      "<p id='decode-out' class='hint'>Decoded payload appears here. This is a local decoder, not a live AI model.</p>" +
      "<p class='plain'>Course check string: the original recap cell decoded <code>cGluZyAtYyA0IDE4NS4xMC4xMC45OQ==</code>.</p>" +
      quiz("q-c2", "Which IP does the decoded command ping?", ["185.10.10.99"]) +
      "<p class='hint' hidden id='decoded-secret'>" +
      escapeHtml(decoded) +
      "</p></section>"
    );
  }

  function renderCorrelate() {
    needEvidence();
    const hits = state.merged.filter((r) => Number(r.PID) === 6660);
    return (
      "<section class='card'><h2>Stage 4 · Correlate</h2>" +
      "<p>Merge network logs with process logs on PID, matching <code>pd.merge(..., on='PID')</code>.</p>" +
      "<p>Network rows: " +
      state.network.length +
      ". Rows tied to PID 6660:</p>" +
      tableHtml(hits, 20) +
      "<p>Post-class recap in the original course: the smoking gun is a connection to the C2 IP on port 4444 transferring 5MB, plus the earlier 8080 transfer.</p>" +
      quiz("q-port", "Which destination port carried the 5,000,000-byte transfer?", ["4444"]) +
      "<div class='row'><button class='btn ghost' id='dl-net'>Download network_log.csv</button></div></section>"
    );
  }

  function renderReport() {
    needEvidence();
    const sums = new Map();
    state.network.forEach((r) => {
      sums.set(r.Destination_IP, (sums.get(r.Destination_IP) || 0) + Number(r.Bytes_Sent));
    });
    const ranked = [...sums.entries()].sort((a, b) => b[1] - a[1]);
    const report = ranked.map(([ip, bytes]) => ({ Destination_IP: ip, Bytes_Sent: bytes }));
    const c2 = sums.get("185.10.10.99") || 0;
    return (
      "<section class='card'><h2>Stage 5 · Damage report</h2>" +
      "<p>Group by Destination_IP and sum Bytes_Sent, matching the lesson task <code>groupby('Destination_IP')['Bytes']</code>.</p>" +
      tableHtml(report, 20) +
      "<div class='metric'><span>Bytes to 185.10.10.99</span><strong>" +
      c2.toLocaleString() +
      "</strong></div>" +
      quiz("q-bytes", "How many bytes were sent to 185.10.10.99? (include the two injected C2 rows)", [String(c2)]) +
      "<div class='row'><button class='btn ghost' id='dl-report'>Download final_report.csv</button></div></section>"
    );
  }

  function currentFrame() {
    if (state.uploaded) return state.uploaded;
    if (state.merged.length) return state.merged;
    return [];
  }

  function renderConsole() {
    needEvidence();
    const df = currentFrame();
    const cols = df.length ? Object.keys(df[0]) : [];
    const timeCol = cols.find((c) => /time/i.test(c));
    const numeric = numericCols(df);
    return (
      "<section class='card'><h2>Stage 6 · Sentinel Threat Console</h2>" +
      "<p>This is the in-browser port of <code>app.py</code>: upload a CSV, auto-triage, then plot attack vectors. Charts are drawn locally on canvas. There is no Plotly server and no live model.</p>" +
      "<p class='plain'>Plain replacement: the original “AI Bridge” notes are shown as fixed analyst cues from the course, not generated by an LLM.</p>" +
      "<label>Upload Network/Process Logs (CSV)<input type='file' id='csv-file' accept='.csv'></label>" +
      "<div class='row'>" +
      "<button class='btn ghost' id='load-process'>Load generated process_log.csv</button>" +
      "<button class='btn ghost' id='load-network'>Load generated network_log.csv</button>" +
      "<button class='btn ghost' id='load-merged'>Load merged evidence</button>" +
      "<button class='btn ghost' id='load-cyber'>Load sample cybercrime dataset</button>" +
      "</div>" +
      "<div id='console-status' class='alert info'>" +
      (df.length
        ? "Evidence loaded: " + (state.uploadedName || "merged evidence") + " (" + df.length + " rows)"
        : "Welcome to Sentinel. Upload process_log.csv or network_log.csv, or load a generated file.") +
      "</div>" +
      "<div id='triage-box'></div>" +
      (cols.length
        ? "<h3>Threat Hunting Console</h3><div class='controls'>" +
          "<label>X-Axis<select id='axis-x'>" +
          cols.map((c) => "<option" + (c === (timeCol || cols[0]) ? " selected" : "") + ">" + escapeHtml(c) + "</option>").join("") +
          "</select></label>" +
          "<label>Y-Axis<select id='axis-y'>" +
          cols
            .map((c) => {
              const def = cols.includes("Destination_Port") ? "Destination_Port" : numeric[0] || cols[1];
              return "<option" + (c === def ? " selected" : "") + ">" + escapeHtml(c) + "</option>";
            })
            .join("") +
          "</select></label>" +
          "<label>Color By<select id='axis-c'>" +
          cols
            .map((c) => {
              const def = cols.includes("Protocol") ? "Protocol" : cols.includes("Process_Name") ? "Process_Name" : cols[0];
              return "<option" + (c === def ? " selected" : "") + ">" + escapeHtml(c) + "</option>";
            })
            .join("") +
          "</select></label></div>" +
          "<label><input type='checkbox' id='use-3d'> Show 3D-style scatter (X vs Y vs Color)</label>" +
          "<div class='chart-box'><canvas id='scatter' width='900' height='420'></canvas></div>" +
          "<div class='alert info'><strong>Pattern notes (precomputed course cues):</strong> Vertical lines often indicate scanning (same time, many ports). Dense clusters often indicate brute force or exfiltration. On this simulated extract, Bob’s nmap block sits at 14:00 on port 80 across 192.168.1.0–99, and the large Bytes_Sent points are the C2 transfers.</div>"
        : "") +
      "</section>"
    );
  }

  function triageHtml(df) {
    if (!df.length) return "";
    const cols = Object.keys(df[0]);
    let html =
      "<div class='metrics'><div class='metric'><span>Total Events</span><strong>" +
      df.length +
      "</strong></div>";
    if (cols.includes("Process_Name")) {
      const uniq = new Set(df.map((r) => r.Process_Name)).size;
      const hits = df.filter((r) => {
        const clean = String(r.Process_Name || "")
          .toLowerCase()
          .trim();
        return SUSPICIOUS.some((s) => clean.includes(s));
      });
      html +=
        "<div class='metric'><span>Unique Processes</span><strong>" +
        uniq +
        "</strong></div>" +
        "<div class='metric'><span>" +
        (hits.length ? "Threat Hits" : "Threat Hits") +
        "</span><strong>" +
        hits.length +
        "</strong></div></div>";
      if (hits.length) {
        const names = [...new Set(hits.map((r) => String(r.Process_Name).toLowerCase().trim()))];
        html +=
          "<div class='alert bad'>DETECTED SUSPICIOUS PROCESSES: " +
          escapeHtml(names.join(", ")) +
          "</div>" +
          tableHtml(hits, 10);
      } else {
        html += "<div class='alert info'>No known bad binaries detected in top-level triage.</div>";
      }
    } else if (cols.includes("Destination_Port")) {
      const ips = new Set(df.map((r) => r.Destination_IP)).size;
      const high = df.filter((r) => Number(r.Destination_Port) > 1024).length;
      html +=
        "<div class='metric'><span>Unique Destination IPs</span><strong>" +
        ips +
        "</strong></div>" +
        "<div class='metric'><span>High Port Traffic</span><strong>" +
        high +
        "</strong></div></div>";
    } else {
      html += "</div>";
    }
    if (!cols.some((c) => /time/i.test(c))) {
      html += "<div class='alert info'>No Timestamp column found. Timeline analysis disabled.</div>";
    }
    return html;
  }

  function drawScatter() {
    const canvas = document.getElementById("scatter");
    if (!canvas) return;
    const df = currentFrame();
    if (!df.length) return;
    const xCol = document.getElementById("axis-x").value;
    const yCol = document.getElementById("axis-y").value;
    const cCol = document.getElementById("axis-c").value;
    const use3d = document.getElementById("use-3d").checked;
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, w, h);

    const cats = [...new Set(df.map((r) => String(r[cCol])))];
    const palette = ["#1f3a5f", "#0f6e6b", "#b45309", "#9f1239", "#3f6212", "#6d28d9", "#0369a1", "#be185d"];
    const colorOf = (v) => palette[Math.abs(hash(String(v))) % palette.length];

    const xs = df.map((r) => toNum(r[xCol], xCol));
    const ys = df.map((r) => toNum(r[yCol], yCol));
    const zs = df.map((r) => toNum(r[cCol], cCol));
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const minZ = Math.min(...zs);
    const maxZ = Math.max(...zs);
    const padL = 54;
    const padB = 36;
    const padT = 16;
    const padR = 16;

    ctx.strokeStyle = "#d9d1c3";
    ctx.beginPath();
    ctx.moveTo(padL, padT);
    ctx.lineTo(padL, h - padB);
    ctx.lineTo(w - padR, h - padB);
    ctx.stroke();
    ctx.fillStyle = "#5b6573";
    ctx.font = "12px sans-serif";
    ctx.fillText(xCol, w / 2 - 20, h - 10);
    ctx.save();
    ctx.translate(14, h / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(yCol, 0, 0);
    ctx.restore();

    df.forEach((r, i) => {
      const nx = (xs[i] - minX) / (maxX - minX || 1);
      const ny = (ys[i] - minY) / (maxY - minY || 1);
      let px = padL + nx * (w - padL - padR);
      let py = h - padB - ny * (h - padT - padB);
      if (use3d) {
        const nz = (zs[i] - minZ) / (maxZ - minZ || 1);
        px += nz * 28;
        py -= nz * 28;
      }
      ctx.fillStyle = colorOf(r[cCol]);
      ctx.globalAlpha = 0.7;
      ctx.beginPath();
      ctx.arc(px, py, 3.2, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
    cats.slice(0, 8).forEach((c, i) => {
      ctx.fillStyle = colorOf(c);
      ctx.fillRect(padL + i * 110, 8, 10, 10);
      ctx.fillStyle = "#1c2430";
      ctx.fillText(c.slice(0, 14), padL + 14 + i * 110, 17);
    });
  }

  function hash(s) {
    let h = 0;
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
    return h;
  }

  function toNum(v, col) {
    if (v == null || v === "") return 0;
    if (/time/i.test(col)) {
      const t = Date.parse(String(v).replace(" ", "T") + "Z");
      return isNaN(t) ? 0 : t;
    }
    const n = Number(v);
    if (!isNaN(n)) return n;
    return hash(String(v));
  }

  function renderChallenge() {
    const rows = state.cyber;
    if (!rows.length) {
      return (
        "<section class='card'><h2>Stage 7 · Independent challenge</h2>" +
        "<p>Load the bundled Cybercrime Forensic Dataset. The Kaggle card and the local README both describe it as <strong>simulated</strong> cyber activity (7,400 observations). License: MIT. See DATA-LICENSE.txt.</p>" +
        "<p class='plain'>Sample/simulated data. The original post-class sheet called the file <code>cybercrime_files.csv</code>; the repository file is <code>cybercrime_forensic_dataset.csv</code>.</p>" +
        "<button class='btn primary' id='load-cyber-stage'>Load sample dataset</button></section>"
      );
    }
    const exfil = rows
      .filter((r) => r.Anomaly_Type === "Data_Exfil")
      .slice()
      .sort((a, b) => Number(b.File_Size || 0) - Number(a.File_Size || 0));
    const activity = valueCounts(rows, "Activity_Type");
    const remote = rows.filter((r) => r.Activity_Type === "Remote_Login").length;
    const deletions = rows.filter((r) => r.Activity_Type === "File_Deletion").length;
    const resources = valueCounts(rows, "Resource_Accessed");
    const hours = Array.from({ length: 24 }, (_, h) => [String(h), 0]);
    rows.forEach((r) => {
      const hr = Number(String(r.Timestamp).slice(11, 13));
      if (hr >= 0 && hr < 24) hours[hr][1]++;
    });
    return (
      "<section class='card'><h2>Stage 7 · Independent challenge</h2>" +
      "<p class='plain'>Sample/simulated Cybercrime Forensic Dataset, MIT licensed, 7,400 rows. Not a live corporate dump.</p>" +
      "<div class='metrics'>" +
      "<div class='metric'><span>Remote Logins</span><strong>" +
      remote +
      "</strong></div>" +
      "<div class='metric'><span>File Deletion</span><strong>" +
      deletions +
      "</strong></div>" +
      "<div class='metric'><span>Most attacked resource</span><strong style='font-size:0.95rem'>" +
      escapeHtml(resources[0][0]) +
      "</strong></div></div>" +
      "<h3>Data_Exfil rows, sorted by File_Size</h3>" +
      tableHtml(exfil, 12) +
      "<h3>Activity_Type value counts</h3>" +
      countsTable(activity) +
      "<h3>Events by hour</h3>" +
      countsTable(hours) +
      quiz("q-remote", "How many Remote_Login rows are in this sample file?", [String(remote)]) +
      "</section>"
    );
  }

  function renderNotes() {
    return (
      "<section class='card'><h2>Stage 8 · Field notes</h2>" +
      "<h3>The human eye</h3>" +
      "<p>From the bonus field guide: trust, but verify. Check head and tail timestamps, look for machined repetition, bursts, voids, and dirty data such as trailing spaces.</p>" +
      "<ul><li>Normal traffic looks varied. Attack traffic often looks repetitive.</li>" +
      "<li>A burst at an odd hour is a question, not a verdict.</li>" +
      "<li>A gap in logs can mean the logging service was stopped.</li>" +
      "<li>Dirty process names were the fingerprint in this case: <code>PowerShell.exe </code> with a trailing space.</li></ul>" +
      "<h3>Pandas field manual (from the syntax notebook)</h3>" +
      "<p>A DataFrame is a labelled table. Use label selection, boolean filters, sort, and apply. The original fruit-inventory and score-rank drills stay as practice: quantity × price, low stock under 50, Math rank, Pass if Math ≥ 60.</p>" +
      "<h3>Grid vision</h3>" +
      "<p>The original future-vision note proposed a later Global Sentinel Grid with anonymous vector sharing. That grid is <strong>not running</strong> in this static rewrite. The petition form on this page only records a local acknowledgement.</p>" +
      "<p>Mission complete path from the notebook: report submitted after triage, hunt, decode, correlate, and visualize.</p></section>"
    );
  }

  function renderLocked(title) {
    return (
      "<section class='card locked-panel'><h2>" +
      escapeHtml(title) +
      "</h2><p>This stage is part of the full version. The free preview includes the briefing and Stage 1 triage.</p>" +
      "<a class='btn primary' href='" +
      STRIPE +
      "'>Unlock full version — US$9</a></section>"
    );
  }

  function bindStage() {
    const start = document.getElementById("start-triage");
    if (start) start.addEventListener("click", () => { state.stage = "triage"; render(); });
    const dlP = document.getElementById("dl-process");
    if (dlP) dlP.addEventListener("click", () => download("process_log.csv", state.process));
    const dlN = document.getElementById("dl-net");
    if (dlN) dlN.addEventListener("click", () => download("network_log.csv", state.network));
    const dlR = document.getElementById("dl-report");
    if (dlR) {
      dlR.addEventListener("click", () => {
        const sums = new Map();
        state.network.forEach((r) => sums.set(r.Destination_IP, (sums.get(r.Destination_IP) || 0) + Number(r.Bytes_Sent)));
        download(
          "final_report.csv",
          [...sums.entries()].sort((a, b) => b[1] - a[1]).map(([Destination_IP, Bytes_Sent]) => ({ Destination_IP, Bytes_Sent }))
        );
      });
    }
    if (state.process.length) {
      const counts = valueCounts(state.process, "Process_Name");
      bindQuiz("q-top", [counts[0][0], counts[0][0].replace(".exe", "")]);
    }
    bindQuiz("q-pid", ["6660"]);
    bindQuiz("q-c2", ["185.10.10.99"]);
    bindQuiz("q-port", ["4444"]);
    if (state.network.length) {
      const c2 = state.network
        .filter((r) => r.Destination_IP === "185.10.10.99")
        .reduce((s, r) => s + Number(r.Bytes_Sent), 0);
      bindQuiz("q-bytes", [String(c2), c2.toLocaleString()]);
    }
    const decodeBtn = document.getElementById("btn-decode");
    if (decodeBtn) {
      decodeBtn.addEventListener("click", () => {
        const row = state.process.find((r) => r.PID === 6660);
        const encoded = (row.CommandLine || "").replace("-enc ", "").trim();
        document.getElementById("decode-out").textContent = "Decoded Payload: " + atob(encoded);
      });
    }
    const file = document.getElementById("csv-file");
    if (file) {
      file.addEventListener("change", async (ev) => {
        const f = ev.target.files[0];
        if (!f) return;
        try {
          const text = await f.text();
          state.uploaded = parseCsv(text);
          state.uploadedName = f.name;
          render();
        } catch (err) {
          document.getElementById("console-status").textContent = "Error parsing file: " + err.message;
        }
      });
    }
    const load = (name, rows) => {
      state.uploaded = rows;
      state.uploadedName = name;
      render();
    };
    const lp = document.getElementById("load-process");
    if (lp) lp.addEventListener("click", () => load("process_log.csv", state.process));
    const ln = document.getElementById("load-network");
    if (ln) ln.addEventListener("click", () => load("network_log.csv", state.network));
    const lm = document.getElementById("load-merged");
    if (lm) lm.addEventListener("click", () => load("merged evidence", state.merged));
    const lc = document.getElementById("load-cyber");
    if (lc) lc.addEventListener("click", () => loadCyber().then(() => load("cybercrime_forensic_dataset.csv (sample/simulated)", state.cyber)));
    const lcs = document.getElementById("load-cyber-stage");
    if (lcs) lcs.addEventListener("click", () => loadCyber().then(render));
    if (state.cyber.length) {
      const remote = state.cyber.filter((r) => r.Activity_Type === "Remote_Login").length;
      bindQuiz("q-remote", [String(remote)]);
    }
    ["axis-x", "axis-y", "axis-c", "use-3d"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener("change", drawScatter);
    });
    const box = document.getElementById("triage-box");
    if (box) box.innerHTML = triageHtml(currentFrame());
    drawScatter();
  }

  async function loadCyber() {
    if (state.cyber.length) return;
    const res = await fetch("data/cybercrime_forensic_dataset.csv");
    if (!res.ok) throw new Error("Could not load sample dataset");
    state.cyber = parseCsv(await res.text());
  }

  function render() {
    renderNav();
    document.getElementById("unlock-banner").hidden = !state.unlocked;
    const root = document.getElementById("stage-root");
    const paywall = document.getElementById("paywall");
    const meta = STAGES.find((s) => s.id === state.stage);
    if (!canOpen(state.stage)) {
      root.innerHTML = renderLocked(meta.title);
      paywall.hidden = false;
      return;
    }
    paywall.hidden = state.unlocked || (state.stage !== "triage" && state.stage !== "briefing");
    if (state.stage === "briefing") root.innerHTML = renderBriefing();
    else if (state.stage === "triage") root.innerHTML = renderTriage();
    else if (state.stage === "hunt") root.innerHTML = renderHunt();
    else if (state.stage === "decode") root.innerHTML = renderDecode();
    else if (state.stage === "correlate") root.innerHTML = renderCorrelate();
    else if (state.stage === "report") root.innerHTML = renderReport();
    else if (state.stage === "console") root.innerHTML = renderConsole();
    else if (state.stage === "challenge") root.innerHTML = renderChallenge();
    else root.innerHTML = renderNotes();
    if (!state.unlocked && (state.stage === "briefing" || state.stage === "triage")) paywall.hidden = false;
    bindStage();
  }

  document.getElementById("btn-extract").addEventListener("click", () => {
    generateEvidence();
    if (state.stage === "triage") render();
  });
  document.getElementById("btn-petition").addEventListener("click", () => {
    const repo = document.getElementById("repo-url").value.trim();
    const asset = document.getElementById("asset-path").value.trim();
    const out = document.getElementById("petition-status");
    if (repo && asset) {
      out.textContent =
        "Contribution registered locally. Acknowledgement: you validated using Sentinel and pledged your analysis. Nothing was transmitted; this static page has no grid backend.";
    } else {
      out.textContent = "Please provide both Repo URL and Asset Path.";
    }
  });

  applyUnlockFromUrl();
  generateEvidence();
  render();
})();
