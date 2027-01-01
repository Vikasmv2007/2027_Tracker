const assert = require("node:assert/strict");
const { mergeLeet, report } = require("../dsa");
const api = require("../api/sync");
const row = {
  slug: "0001-two-sum",
  tags: ["Array", "Hash Table"],
  dates: ["2027-01-01T11:00Z", "2027-01-01T12:00Z", "2027-01-02T11:00Z"],
  difficulty: "easy",
  version: "v1",
};
const data = {
  daily: { "2027-01-01": { 2: true } },
  logs: [{ date: "2027-01-01", name: "Two Sum", type: "New" }],
};
mergeLeet(data, [row]);
mergeLeet(data, [row]);
assert.equal(data.logs.length, 2);
assert.equal(data.logs[1].type, "Revision");
assert(data.daily["2027-01-01"][0] && data.daily["2027-01-01"][2]);
const r = report(data.logs, "2027-01-03");
assert.deepEqual(
  [r.annual, r.streak, r.longest, r.due.length, r.topics.length],
  [1, 2, 2, 0, 2],
);
assert.equal(report(data.logs, "2027-01-04").due[0].next, "2027-01-04");
assert.equal(report(data.logs, "2027-01-04").prior.length, 2);
async function test() {
  process.env.LEET_SESSION_KEY = require("crypto")
    .randomBytes(32)
    .toString("hex");
  const file = (str) => ({ content: Buffer.from(str).toString("base64") });
  global.fetch = async (url) => ({
    ok: true,
    json: () =>
      url.includes("stats.json")
        ? file(
            JSON.stringify({
              leetcode: { shas: { [row.slug]: { difficulty: "easy" } } },
            }),
          )
        : url.includes("README")
          ? file("## Array\n| [0001-two-sum] |")
          : [
              {
                commit: {
                  author: { date: row.dates[0] },
                  message: "Time: ... - LeetHub",
                },
              },
            ],
  });
  async function call(
    body,
    cookie = "",
    origin = "https://2027tracker.vercel.app",
  ) {
    const res = {
      code: 200,
      setHeader(n, v) {
        if (n === "Set-Cookie") this.cookie = v;
      },
      status(code) {
        this.code = code;
        return this;
      },
      json(data) {
        this.data = data;
      },
    };
    await api(
      {
        method: "POST",
        body,
        headers: { origin, cookie, "x-mission": "sync" },
      },
      res,
    );
    return res;
  }
  const token = "github_pat_" + "a".repeat(50);
  assert.equal((await call({})).code, 401);
  assert.equal((await call({ token }, "", "https://example.org")).code, 403);
  const first = await call({ token });
  assert(first.cookie.includes("HttpOnly") && !first.cookie.includes(token));
  assert.equal(first.data.entries.length, 1);
  const second = await call(
    { known: { [row.slug]: first.data.entries[0].version } },
    first.cookie,
  );
  assert.equal(second.data.entries.length, 0);
  assert.equal((await call({}, first.cookie.replace("=", "=bad"))).code, 401);
  assert((await call({ disconnect: true })).cookie.includes("Max-Age=0"));
  console.log("Session, metadata, streaks, merge and reminders passed");
}
test();
