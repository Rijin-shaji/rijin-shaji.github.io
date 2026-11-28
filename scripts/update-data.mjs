// Fetches fresh data and writes it to data/*.json.
// Run by the GitHub Action (Node 20+). Safe to run locally: node scripts/update-data.mjs

import { readFile, writeFile } from "node:fs/promises";

const GITHUB_USER = process.env.GITHUB_USER || "Rijin-shaji";
const LEETCODE_USER = process.env.LEETCODE_USER || "";
const TOKEN = process.env.GH_TOKEN || process.env.GITHUB_TOKEN || "";

const gh = (path) => new URL(path, "https://api.github.com");
const headers = {
  Accept: "application/vnd.github+json",
  "User-Agent": "portfolio-updater",
  ...(TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {}),
};

async function save(file, obj) {
  const next = JSON.stringify(obj, null, 2) + "\n";
  let prev = "";
  try { prev = await readFile(file, "utf8"); } catch {}
  if (prev !== next) {
    await writeFile(file, next);
    console.log("updated", file);
  } else {
    console.log("unchanged", file);
  }
}

// "cat-rag" -> "RAG", "cat-vision" -> "Vision" (short names are treated as acronyms)
function prettyCategory(slug) {
  return slug.length <= 3 ? slug.toUpperCase() : slug.charAt(0).toUpperCase() + slug.slice(1);
}

/* ---------------- Projects (repos tagged "portfolio") ---------------- */
async function updateProjects() {
  const res = await fetch(gh(`/users/${GITHUB_USER}/repos?per_page=100&sort=pushed`), { headers });
  if (!res.ok) throw new Error("repos: " + res.status);
  const repos = await res.json();

  const projects = repos
    .filter((r) => !r.fork && (r.topics || []).includes("portfolio"))
    .map((r) => {
      const topics = r.topics || [];
      const cat = topics.find((t) => t.startsWith("cat-"));
      return {
        name: r.name,
        title: r.name.replace(/[-_]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
        description: r.description || "",
        url: r.html_url,
        homepage: r.homepage || "",
        language: r.language || "",
        category: cat ? prettyCategory(cat.slice(4)) : "",
        flagship: topics.includes("flagship"),
        topics: topics.filter((t) => t !== "portfolio" && t !== "flagship" && !t.startsWith("cat-")),
        pushed: r.pushed_at,
      };
    });

  if (!projects.length) {
    console.log("No repos with the 'portfolio' topic yet. Keeping existing projects.json.");
    return;
  }
  await save("data/projects.json", { projects });
}

/* ---------------- GitHub contributions ---------------- */
async function updateGithub() {
  if (!TOKEN) { console.log("No token: skipping github.json"); return; }

  const query = `query($login:String!){
    user(login:$login){
      repositories(privacy:PUBLIC){ totalCount }
      contributionsCollection{ contributionCalendar{ totalContributions
        weeks{ contributionDays{ date contributionCount contributionLevel } } } }
    }}`;

  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { ...headers, "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables: { login: GITHUB_USER } }),
  });
  if (!res.ok) throw new Error("graphql: " + res.status);
  const json = await res.json();
  const user = json.data && json.data.user;
  if (!user) throw new Error("graphql: no user data " + JSON.stringify(json.errors || {}));

  const LEVEL = { NONE: 0, FIRST_QUARTILE: 1, SECOND_QUARTILE: 2, THIRD_QUARTILE: 3, FOURTH_QUARTILE: 4 };
  const cal = user.contributionsCollection.contributionCalendar;
  const weeks = cal.weeks.slice(-40);
  const days = weeks.flatMap((w) =>
    w.contributionDays.map((d) => ({ date: d.date, count: d.contributionCount, level: LEVEL[d.contributionLevel] ?? 0 }))
  );

  // current streak: walk back from today (allow today to still be empty)
  const all = cal.weeks.flatMap((w) => w.contributionDays);
  let streak = 0;
  for (let i = all.length - 1; i >= 0; i--) {
    if (all[i].contributionCount > 0) streak++;
    else if (i === all.length - 1) continue;
    else break;
  }

  await save("data/github.json", {
    sample: false,
    total: cal.totalContributions,
    repos: user.repositories.totalCount,
    streak,
    days,
  });
}

/* ---------------- LeetCode (unofficial public GraphQL) ---------------- */
async function updateLeetcode() {
  if (!LEETCODE_USER) { console.log("LEETCODE_USER not set: skipping leetcode.json"); return; }

  const query = `query($u:String!){
    matchedUser(username:$u){
      submitStats{ acSubmissionNum{ difficulty count } }
      userCalendar{ streak }
    }}`;

  const res = await fetch("https://leetcode.com/graphql", {
    method: "POST",
    headers: { "Content-Type": "application/json", Referer: "https://leetcode.com", "User-Agent": "Mozilla/5.0" },
    body: JSON.stringify({ query, variables: { u: LEETCODE_USER } }),
  });
  if (!res.ok) throw new Error("leetcode: " + res.status);
  const json = await res.json();
  const u = json.data && json.data.matchedUser;
  if (!u) throw new Error("leetcode: user not found");

  const n = (d) => (u.submitStats.acSubmissionNum.find((x) => x.difficulty === d) || { count: 0 }).count;
  await save("data/leetcode.json", {
    sample: false,
    solved: n("All"),
    easy: n("Easy"),
    medium: n("Medium"),
    hard: n("Hard"),
    streak: u.userCalendar ? u.userCalendar.streak : 0,
  });
}

/* Run each part on its own so one failure (e.g. LeetCode) never blocks the rest */
for (const [name, fn] of [["projects", updateProjects], ["github", updateGithub], ["leetcode", updateLeetcode]]) {
  try { await fn(); } catch (err) { console.error(`${name} failed:`, err.message); }
}
