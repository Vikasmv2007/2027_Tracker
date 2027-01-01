const offsetDay = (date, n) =>
  new Date(Date.parse(date) + 86400000 * n).toISOString().slice(0, 10);
function mergeLeet(data, entries) {
  for (const item of entries) {
    if (
      !/^\d+-[a-z0-9-]+$/.test(item.slug) ||
      !Array.isArray(item.tags) ||
      !item.dates.length
    )
      throw Error("Invalid LeetHub history");
    const id = Number(item.slug.split("-")[0]);
    const title = item.slug
      .replace(/^\d+-/, "")
      .replaceAll("-", " ")
      .replace(/\b\w/g, (c) => c.toUpperCase());
    const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
    const matching = data.logs.filter((x) => {
      if (x.leetcode) return x.leetcode === id;
      const n = x.name
        .trim()
        .replace(/^(leetcode|lc)\s*/i, "")
        .replace(/^#/, "");
      return (
        norm(n) === norm(title) ||
        Number(n) === id ||
        norm(n.replace(/^\d+[.\s:-]+/, "")) === norm(title)
      );
    });
    const days = new Set(
      item.dates.map((stamp) => {
        const d = new Date(stamp);
        if (isNaN(+d)) throw Error("Invalid activity date");
        return new Date(+d - d.getTimezoneOffset() * 60000)
          .toISOString()
          .slice(0, 10);
      }),
    );
    for (const date of days) {
      const old = matching.find((x) => x.date === date);
      if (!old) {
        const row = { name: title, date, source: "LeetHub", type: "Revision" };
        matching.push(row);
        data.logs.push(row);
      }
      data.daily[date] ??= {};
      data.daily[date][0] = true;
    }
    matching.sort((a, b) => a.date.localeCompare(b.date));
    for (const [i, x] of matching.entries()) {
      x.leetcode = id;
      x.slug = item.slug;
      x.version = item.version;
      x.tags = item.tags;
      x.topic = x.topic || item.tags.join(", ") || "Other";
      x.difficulty =
        item.difficulty[0].toUpperCase() + item.difficulty.slice(1);
      if (x.type !== (i ? "Revision" : "New")) x.originalType ??= x.type;
      x.type = i ? "Revision" : "New";
    }
  }
  return data;
}
function report(logs, now) {
  const days = new Map(),
    topics = new Map(),
    due = [],
    first = new Map();
  const rows = logs
    .filter(
      (x) =>
        /^\d{4}-\d\d-\d\d$/.test(x.date) && Number.isFinite(Date.parse(x.date)),
    )
    .sort((a, b) => a.date.localeCompare(b.date));
  for (const x of rows) {
    days.set(x.date, (days.get(x.date) || 0) + 1);
    const key = x.leetcode || x.name.trim().toLowerCase();
    if (x.type === "New" && !first.has(key))
      first.set(key, { ...x, last: x.date });
    else if (first.has(key)) first.get(key).last = x.date;
  }
  let previous = "",
    run = 0,
    longest = 0;
  for (const date of days.keys()) {
    run = previous && offsetDay(previous, 1) === date ? run + 1 : 1;
    longest = Math.max(longest, run);
    previous = date;
  }
  const unique = [...first.values()];
  for (const x of unique) {
    for (const tag of Array.isArray(x.tags) && x.tags.length
      ? x.tags
      : [x.topic || "Other"])
      topics.set(tag, (topics.get(tag) || 0) + 1);
    const next = [1, 3, 7, 14]
      .map((n) => offsetDay(x.date, n))
      .find((d) => d > x.last);
    if (next && next <= now) due.push({ ...x, next });
  }
  const monday = offsetDay(now, -((new Date(now).getUTCDay() + 6) % 7));
  const week = (n) =>
    rows.filter(
      (x) =>
        x.date >= offsetDay(monday, n * 7) &&
        x.date < offsetDay(monday, n * 7 + 7),
    );
  return {
    days,
    topics: [...topics].sort((a, b) => b[1] - a[1]),
    due,
    unique,
    longest,
    streak: previous === now || previous === offsetDay(now, -1) ? run : 0,
    annual: unique.filter((x) => x.date.startsWith("2027-")).length,
    week: week(0),
    prior: week(-1),
    rows,
  };
}
if (typeof module !== "undefined") module.exports = { report, mergeLeet };
let syncing = false,
  syncMessage = "";
const connectionKey = "mission2027-leet-connected";
function connected() {
  try {
    return localStorage.getItem(connectionKey) === "yes";
  } catch {
    return false;
  }
}
function drawDSA(r, target) {
  const weekly = (list) =>
    list.filter((x) => x.type === "New").length +
    " new · " +
    list.filter((x) => x.type === "Revision").length +
    " revisions";
  const link = (x) =>
    /^\d+-[a-z0-9-]+$/.test(x.slug)
      ? `<a class="problem" href="https://leetcode.com/problems/${x.slug.replace(/^\d+-/, "")}/" target="_blank" rel="noopener">${esc(x.name)} ↗</a>`
      : esc(x.name);
  const calendar = Array.from({ length: 364 }, (_, i) => {
    const date = offsetDay(today, i - 363),
      count = r.days.get(date) || 0;
    return `<span title="${date} · ${count} sessions" data-level="${Math.min(count, 4)}"></span>`;
  }).join("");
  return (
    header("DSA tracker", "LeetHub activity · Java & Striver A2Z") +
    `
 <div class="panel"><div class="section"><div><h3>LeetCode sync</h3><small id="syncstatus" role="status">${esc(syncMessage || (state.synced ? "Last checked " + new Date(state.synced).toLocaleString() : "Your existing history is saved here."))}</small></div>
 ${connected() ? '<div class="actions"><button class="primary" onclick="syncLeet()">Sync now</button><button onclick="disconnectLeet()">Disconnect</button></div>' : ""}</div>
 <details ${connected() ? "" : "open"}><summary>${connected() ? "Update connection" : "Connect private repository"}</summary>
 <p>On a trusted device, <a class="problem" href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">create a fine-grained GitHub token ↗</a> for Vikasmv2007/LeetCode only. Choose Contents → Read-only. Never use a full-access token.</p>
 <form id="connect" onsubmit="event.preventDefault();syncLeet(this.elements.secret.value.trim());this.reset()"><input aria-label="Read-only GitHub token" name="secret" type="password" autocomplete="off" required placeholder="github_pat_…"><button class="primary">Connect & sync</button></form>
 <small>The server uses an encrypted, HttpOnly cookie for up to 90 days. Progress stays in this browser after disconnect. Activity refreshes on opening and every 15 minutes while visible.</small>
 </details><details><summary>Import private history snapshot</summary><input type="file" accept=".json" onchange="loadSnapshot(this)"></details></div>
 <div class="stats">${stat("Today", r.days.get(today) || 0, "Practice sessions")}${stat("Current streak", r.streak, "Days")}${stat("Best streak", r.longest, "Days")}${stat("All time", r.unique.length, "Unique problems")}${stat("Revisions", r.rows.filter((x) => x.type === "Revision").length, "Repeat sessions")}</div>
 <div class="panel"><div class="section"><h3>2027 target</h3><b>${r.annual} / ${target}</b></div>${progress(r.annual, target)}<small>First solves in 2027 · Edit target in Settings</small></div>
 <div class="grid"><div class="panel"><h3>Difficulty</h3>${[
   "Easy",
   "Medium",
   "Hard",
 ]
   .map((level) => {
     const n = r.unique.filter((x) => x.difficulty === level).length;
     return `<div class="section">${level}<b>${n}</b></div>${progress(n, r.unique.length)}`;
   })
   .join("")}</div>
 <div class="panel"><h3>Weekly report</h3><p>This week · Monday to today</p><b>${weekly(r.week)}</b><p>Previous week</p><b>${weekly(r.prior)}</b></div></div>
 <div class="panel"><h3>Practice days · 52 weeks</h3><div class="heat">${calendar}</div><small>Oldest to today · Brighter squares mean more sessions</small></div>
 <div class="grid"><div class="panel"><h3>Revision queue · ${r.due.length}</h3><small>Days 1, 3, 7 and 14 after your first solve. A new solve clears past reminders.</small><div class="scrollList">${r.due.map((x) => `<div class="listrow">${link(x)} <small>Due ${x.next}</small></div>`).join("") || "<p>All caught up.</p>"}</div></div>
 <div class="panel"><h3>Problems by topic</h3><small>One problem can have multiple topics.</small><div class="scrollList">${r.topics.map(([tag, n]) => `<div class="listrow">${esc(tag)}<b>${n}</b></div>`).join("") || "<p>Waiting for practice data.</p>"}</div></div></div>
 <div class="panel"><h3>Practice history</h3><div class="tablewrap"><table><thead><tr><th>Date</th><th>Problem</th><th>Difficulty</th><th>Topics</th><th>Session</th></tr></thead><tbody>${r.rows
   .slice()
   .reverse()
   .map(
     (x) =>
       `<tr><td>${esc(x.date)}</td><td>${link(x)}</td><td>${esc(x.difficulty)}</td><td>${esc(x.tags?.join?.(", ") || x.topic)}</td><td>${esc(x.type)}</td></tr>`,
   )
   .join("")}</tbody></table></div></div>
 <h2>Concept checklist</h2><div class="grid">${checklist("dsa")}</div>`
  );
}
function statusLeet(text) {
  syncMessage = text;
  if ($("syncstatus")) $("syncstatus").textContent = text;
}
async function requestLeet(payload) {
  const response = await fetch("/api/sync", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Mission": "sync" },
    body: JSON.stringify(payload),
  });
  const result = await response.json();
  if (response.status === 401) localStorage.removeItem(connectionKey);
  if (!response.ok) throw Error(result.error || "Sync failed");
  return result;
}
function applyLeet(entries, live) {
  const data = mergeLeet(structuredClone(state), entries);
  if (live) data.synced = Date.now();
  localStorage.setItem("mission2027", JSON.stringify(data));
  state = data;
}
async function syncLeet(token) {
  if (syncing || (!token && !connected())) return;
  syncing = true;
  statusLeet("Checking GitHub…");
  try {
    let more;
    do {
      const known = Object.fromEntries(
        state.logs
          .filter((x) => x.slug && x.version)
          .map((x) => [x.slug, x.version]),
      );
      const before = localStorage.getItem("mission2027");
      const result = await requestLeet({ token, known });
      if (before !== localStorage.getItem("mission2027"))
        throw Error("Progress changed during sync. Refresh and retry.");
      applyLeet(result.entries, true);
      localStorage.setItem(connectionKey, "yes");
      token = undefined;
      more = result.more;
    } while (more);
    statusLeet("Synced · " + new Date().toLocaleString());
  } catch (e) {
    statusLeet(e.message + " · Existing records retained.");
  } finally {
    syncing = false;
    render();
  }
}
async function disconnectLeet() {
  if (syncing) return;
  try {
    await requestLeet({ disconnect: true });
    localStorage.removeItem(connectionKey);
    statusLeet("Disconnected · History retained");
    render();
  } catch {
    statusLeet("Unable to disconnect. Please retry.");
  }
}
async function loadSnapshot(input) {
  try {
    const { entries } = JSON.parse(await input.files[0].text());
    if (!Array.isArray(entries) || !entries.length) throw Error();
    applyLeet(entries, false);
    statusLeet("Snapshot merged · Connect for automatic updates.");
    render();
  } catch {
    statusLeet("Cannot import this history file.");
  }
}
