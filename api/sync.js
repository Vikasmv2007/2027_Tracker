const crypto = require("node:crypto");
const repo = "https://api.github.com/repos/Vikasmv2007/LeetCode/";
const cookie = "__Secure-mission-leet";
const lifetime = 90 * 86400;
function seal(key, token) {
  const nonce = crypto.randomBytes(12);
  const c = crypto.createCipheriv("aes-256-gcm", key, nonce);
  const data = Buffer.concat([
    c.update(JSON.stringify({ token, until: Date.now() + lifetime * 1000 })),
    c.final(),
  ]);
  return Buffer.concat([nonce, c.getAuthTag(), data]).toString("base64url");
}
function open(key, value) {
  try {
    const b = Buffer.from(value, "base64url");
    const d = crypto.createDecipheriv("aes-256-gcm", key, b.subarray(0, 12));
    d.setAuthTag(b.subarray(12, 28));
    const session = JSON.parse(
      Buffer.concat([d.update(b.subarray(28)), d.final()]).toString(),
    );
    if (session.until > Date.now()) return session.token;
  } catch {}
}
async function collect(get, known = {}) {
  const [stats, readme] = await Promise.all([
    get("contents/stats.json"),
    get("contents/README.md"),
  ]);
  const decode = (file) => Buffer.from(file.content, "base64").toString();
  const shas = JSON.parse(decode(stats)).leetcode.shas;
  const tags = new Map();
  let topic = "";
  for (const line of decode(readme).split("\n")) {
    if (line.startsWith("## ")) topic = line.slice(3).trim();
    const slug = line.match(/\[(\d+-[a-z0-9-]+)\]/i)?.[1];
    if (slug && topic)
      tags.set(slug, [...new Set([...(tags.get(slug) || []), topic])]);
  }
  const entries = [],
    queue = [];
  for (const [slug, files] of Object.entries(shas)) {
    if (!/^\d+-[a-z0-9-]+$/i.test(slug) || !files.difficulty) continue;
    const version = crypto
      .createHash("sha256")
      .update(JSON.stringify(files))
      .digest("hex");
    if (known[slug] !== version)
      queue.push({
        slug,
        version,
        difficulty: files.difficulty,
        tags: tags.get(slug) || [],
      });
  }
  const more = queue.length > 30;
  queue.splice(30);
  async function worker() {
    while (queue.length) {
      const item = queue.shift(),
        dates = [];
      for (let page = 1; ; page++) {
        const commits = await get(
          "commits?path=" + item.slug + "&per_page=100&page=" + page,
        );
        for (const { commit } of commits) {
          if (/^Time:.*LeetHub/i.test(commit.message))
            dates.push(commit.author.date);
        }
        if (commits.length < 100) break;
      }
      if (dates.length) entries.push({ ...item, dates });
      else throw Error("Missing history");
    }
  }
  await Promise.all([worker(), worker(), worker()]);
  return { entries, more };
}
module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "private, no-store");
  const fail = (status, error) => res.status(status).json({ error });
  if (
    req.method !== "POST" ||
    req.headers.origin !== "https://2027tracker.vercel.app" ||
    req.headers["x-mission"] !== "sync"
  )
    return fail(403, "Use the tracker to connect.");
  const set = (value, seconds) =>
    res.setHeader(
      "Set-Cookie",
      cookie +
        "=" +
        value +
        "; Path=/api/sync; Max-Age=" +
        seconds +
        "; HttpOnly; Secure; SameSite=Strict",
    );
  if (req.body?.disconnect) {
    set("", 0);
    return res.json({ ok: true });
  }
  const key = Buffer.from(process.env.LEET_SESSION_KEY || "", "hex");
  if (key.length !== 32) return fail(503, "Sync configuration unavailable.");
  const saved = (req.headers.cookie || "")
    .split("; ")
    .find((x) => x.startsWith(cookie + "="))
    ?.slice(cookie.length + 1);
  const token = req.body?.token || open(key, saved);
  if (typeof token !== "string" || !/^github_pat_[\w]{20,240}$/.test(token))
    return fail(401, "Connect a read-only GitHub token.");
  try {
    const result = await collect(async (path) => {
      const response = await fetch(repo + path, {
        redirect: "error",
        headers: {
          Authorization: "Bearer " + token,
          "User-Agent": "Mission2027",
          Accept: "application/vnd.github+json",
        },
        signal: AbortSignal.timeout(10000),
      });
      if (!response.ok)
        throw Object.assign(Error(), { status: response.status });
      return response.json();
    }, req.body?.known || {});
    if (req.body?.token) set(seal(key, token), lifetime);
    return res.json(result);
  } catch (e) {
    if ([401, 404].includes(e.status))
      return fail(401, "Check token expiry and LeetCode repository access.");
    return fail(502, "GitHub unavailable or rate limited. Retry later.");
  }
};
module.exports.collect = collect;
