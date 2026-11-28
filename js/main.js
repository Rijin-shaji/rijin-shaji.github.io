/* =========================================================
   Portfolio script
   - loads data/*.json (written by the GitHub Action)
   - renders heatmap, LeetCode donut, project cards, tech chips
   ========================================================= */

/* ---------- Tech map: GitHub topic -> display name + Simple Icons slug ---------- */
const TECH = {
  "python":                { name: "Python",                icon: "python" },
  "fastapi":               { name: "FastAPI",               icon: "fastapi" },
  "docker":                { name: "Docker",                icon: "docker" },
  "kubernetes":            { name: "Kubernetes",            icon: "kubernetes" },
  "streamlit":             { name: "Streamlit",             icon: "streamlit" },
  "mysql":                 { name: "MySQL",                 icon: "mysql" },
  "tensorflow":            { name: "TensorFlow",            icon: "tensorflow" },
  "keras":                 { name: "Keras",                 icon: "keras" },
  "opencv":                { name: "OpenCV",                icon: "opencv" },
  "pytorch":               { name: "PyTorch",               icon: "pytorch" },
  "huggingface":           { name: "Hugging Face",          icon: "huggingface" },
  "langchain":             { name: "LangChain",             icon: "langchain" },
  "langgraph":             { name: "LangGraph",             icon: null },
  "llama":                 { name: "LLaMA",                 icon: "meta" },
  "groq":                  { name: "Groq",                  icon: null },
  "claude":                { name: "Claude API",            icon: "anthropic" },
  "google-adk":            { name: "Google ADK",            icon: "google" },
  "vertex-ai":             { name: "Vertex AI",             icon: "googlecloud" },
  "sagemaker":             { name: "SageMaker",             icon: null },
  "faiss":                 { name: "FAISS",                 icon: null },
  "sentence-transformers": { name: "Sentence Transformers", icon: null },
  "nodejs":                { name: "Node.js",               icon: "nodedotjs" },
  "typescript":            { name: "TypeScript",            icon: "typescript" },
  "javascript":            { name: "JavaScript",            icon: "javascript" },
};

/* ---------- Small helpers ---------- */
const $ = (id) => document.getElementById(id);

function esc(str) {
  return String(str ?? "").replace(/[&<>"']/g, (c) => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
  ));
}

function titleCase(slug) {
  return slug.replace(/[-_]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

// "LangChain" -> LC, "TensorFlow" -> TF, "Claude API" -> CA, "FAISS" -> FA
function initials(name) {
  const parts = name.split(/\s+/);
  if (parts.length > 1) return (parts[0][0] + parts[1][0]).toUpperCase();
  const caps = name.match(/[A-Z]/g) || [];
  const allCaps = name === name.toUpperCase();
  if (caps.length >= 2 && !allCaps) return caps[0] + caps[1];
  return name.slice(0, 2).toUpperCase();
}

function daysAgo(iso) {
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  if (d <= 0) return "today";
  if (d === 1) return "yesterday";
  if (d < 30) return d + " days ago";
  if (d < 365) return Math.floor(d / 30) + " mo ago";
  return Math.floor(d / 365) + " yr ago";
}

async function getJSON(path) {
  try {
    const res = await fetch(path, { cache: "no-cache" });
    if (!res.ok) throw new Error(res.status);
    return await res.json();
  } catch (err) {
    console.warn("Could not load", path, err);
    return null;
  }
}

/* ---------- Tech chips (logo with initials fallback) ---------- */
function makeChip(key) {
  const info = TECH[key.toLowerCase()] || { name: titleCase(key), icon: null };

  const chip = document.createElement("span");
  chip.className = "chip";

  const badge = document.createElement("span");
  badge.className = "badge";

  if (info.icon) {
    const img = new Image();
    img.src = `https://cdn.simpleicons.org/${info.icon}/ffffff`;
    img.alt = "";
    img.onerror = () => { img.remove(); badge.textContent = initials(info.name); };
    badge.appendChild(img);
  } else {
    badge.textContent = initials(info.name);
  }

  chip.append(badge, info.name);
  return chip;
}

function fillChips(el, keys) {
  keys.forEach((k) => el.appendChild(makeChip(k.trim())));
}

/* ---------- GitHub heatmap ---------- */
function renderGithub(gh) {
  if (!gh) return;
  const map = $("heatmap");
  map.innerHTML = "";
  gh.days.forEach((d) => {
    const cell = document.createElement("div");
    cell.className = "cell lvl" + d.level;
    cell.title = `${d.count} contributions on ${d.date}`;
    map.appendChild(cell);
  });
  $("gh-total").textContent = gh.total;
  $("gh-repos").textContent = gh.repos;
  $("gh-streak").textContent = gh.streak;
  $("gh-tag").textContent = gh.sample ? "sample data" : "live · github";
}

/* ---------- LeetCode donut ---------- */
function renderLeetcode(lc) {
  if (!lc) return;
  const C = 339.292; // circumference of r = 54
  const total = lc.easy + lc.medium + lc.hard || 1;
  let offset = 0;

  ["easy", "medium", "hard"].forEach((level) => {
    const len = (lc[level] / total) * C;
    const arc = $("arc-" + level);
    arc.setAttribute("stroke-dasharray", `${len} ${C}`);
    arc.setAttribute("stroke-dashoffset", -offset);
    offset += len;
    $("lc-" + level).textContent = lc[level];
  });

  $("lc-total").textContent = lc.solved;
  $("lc-streak").textContent = lc.streak;
  $("lc-tag").textContent = lc.sample ? "sample data" : "live · leetcode";
}

/* ---------- Project cards ---------- */
function makeCover(p, i) {
  const cover = document.createElement("div");
  cover.className = "cover cv" + (i % 5);
  cover.textContent = initials(p.title).toUpperCase();

  // 1) cover.png in the repo  2) GitHub's auto-generated preview  3) coloured block
  const img = new Image();
  img.alt = `Cover image for ${p.title}`;
  img.loading = "lazy";
  const repoPath = p.url.replace("https://github.com/", "");
  img.src = `https://raw.githubusercontent.com/${repoPath}/HEAD/cover.png`;
  img.onerror = () => {
    img.onerror = () => img.remove();
    img.src = `https://opengraph.githubassets.com/1/${repoPath}`;
  };
  cover.appendChild(img);
  return cover;
}

function projectCard(p, i, extraClass) {
  const card = document.createElement("article");
  card.className = "tile project " + (extraClass || "");

  const links = [];
  if (p.homepage) links.push(`<a href="${esc(p.homepage)}" target="_blank" rel="noopener">Live demo →</a>`);
  links.push(`<a href="${esc(p.url)}" target="_blank" rel="noopener">GitHub</a>`);

  card.innerHTML = `
    ${p.category ? `<span class="cat">${esc(p.category)}</span>` : ""}
    <h3>${esc(p.title)}</h3>
    <p>${esc(p.description || "")}</p>
    <div class="chips"></div>
    <div class="links">${links.join("")}</div>`;

  card.prepend(makeCover(p, i));
  fillChips(card.querySelector(".chips"), (p.topics || []).slice(0, 5));
  return card;
}

/* ---------- Home page ---------- */
function renderFlagship(projects) {
  const box = $("flagship");
  if (!box) return;

  const flagged = projects.filter((p) => p.flagship);
  const rest = projects.filter((p) => !p.flagship);
  const picks = flagged.concat(rest).slice(0, 3);
  if (!picks.length) return;

  box.appendChild(projectCard(picks[0], 0, "big"));
  const side = document.createElement("div");
  side.className = "side";
  picks.slice(1).forEach((p, i) => side.appendChild(projectCard(p, i + 1)));
  box.appendChild(side);
}

function renderPushes(projects) {
  const list = $("pushes");
  if (!list) return;
  projects
    .slice()
    .sort((a, b) => new Date(b.pushed) - new Date(a.pushed))
    .slice(0, 4)
    .forEach((p) => {
      const li = document.createElement("li");
      li.innerHTML = `<a href="${esc(p.url)}" target="_blank" rel="noopener">${esc(p.name)}</a>
        <span>${esc(p.language || "")}${p.language ? " · " : ""}pushed ${daysAgo(p.pushed)}</span>`;
      list.appendChild(li);
    });
}

/* ---------- Projects page ---------- */
function renderProjectsPage(projects) {
  const grid = $("project-grid");
  const bar = $("filters");
  if (!grid) return;

  const cats = ["All", ...new Set(projects.map((p) => p.category).filter(Boolean))];
  let active = "All";

  function draw() {
    grid.innerHTML = "";
    const shown = projects.filter((p) => active === "All" || p.category === active);
    if (!shown.length) {
      grid.innerHTML = '<p class="empty">No projects here yet.</p>';
      return;
    }
    shown.forEach((p, i) => grid.appendChild(projectCard(p, i, "card")));
    initReveal();
  }

  cats.forEach((c) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "filter" + (c === active ? " on" : "");
    btn.textContent = c;
    btn.addEventListener("click", () => {
      active = c;
      bar.querySelectorAll(".filter").forEach((b) => b.classList.toggle("on", b === btn));
      draw();
    });
    bar.appendChild(btn);
  });

  draw();
}

/* ---------- Scroll reveal ---------- */
let observer;
function initReveal() {
  if (!("IntersectionObserver" in window)) return;
  observer = observer || new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("in"); observer.unobserve(e.target); }
    });
  }, { threshold: 0.08 });

  document.querySelectorAll(".tile:not(.reveal)").forEach((t) => {
    t.classList.add("reveal");
    observer.observe(t);
  });
}

/* ---------- Init ---------- */
async function init() {
  document.querySelectorAll(".chips[data-tech]").forEach((el) => fillChips(el, el.dataset.tech.split(",")));

  const page = document.body.dataset.page;
  const projectsData = await getJSON("data/projects.json");
  const projects = projectsData ? projectsData.projects : [];

  if (page === "home") {
    const [gh, lc] = await Promise.all([getJSON("data/github.json"), getJSON("data/leetcode.json")]);
    renderGithub(gh);
    renderLeetcode(lc);
    renderFlagship(projects);
    renderPushes(projects);
  } else if (page === "projects") {
    renderProjectsPage(projects);
  }

  initReveal();
}

init();
