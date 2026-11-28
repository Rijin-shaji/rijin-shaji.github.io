# Portfolio setup

## 1. Put the files in your repo
Copy everything in this folder into your `rijin-shaji.github.io` repo (replace the old files), then:

```bash
git add .
git commit -m "New portfolio"
git push
```

GitHub Pages: repo Settings -> Pages -> Source = `main` branch, `/ (root)`.

## 2. Things to personalise (search for "TODO" and "example.com")
- `index.html`: the one-line pitch, your email (2 places, also in `projects.html`)
- Put your CV at `assets/Rijin_Shaji_CV.pdf`
- Put your photo at `assets/photo.jpg` (the placeholder disappears when it exists)

## 3. Turn on auto-updating
**GitHub projects**
For every repo you want on the site, add these topics (repo page -> the gear next to "About"):
- `portfolio`  -> shows the repo on the site (required)
- `flagship`   -> eligible for the 3 big cards on the home page
- `cat-rag`, `cat-agents`, `cat-vision`, `cat-infra` -> category filter on the Projects page
- tech topics, lowercase: `python`, `fastapi`, `faiss`, `langgraph`, `docker` ... -> become logo chips

Cover image: add a `cover.png` (a screenshot) to the repo root. Without it, GitHub's auto-generated preview card is used.

**LeetCode**
Repo -> Settings -> Secrets and variables -> Actions -> **Variables** tab -> New variable
Name `LEETCODE_USER`, value = your LeetCode username.

**First run**
Repo -> Actions -> "Update portfolio data" -> Run workflow. After that it runs every 6 hours by itself.
It rewrites `data/projects.json`, `data/github.json`, `data/leetcode.json` and commits them; the site reads those files.

Until it has run, the site shows the sample data that ships in `data/`.

## 4. Preview locally
Browsers block `fetch` on `file://`, so use a tiny server:

```bash
python -m http.server 8000
```
Then open http://localhost:8000

## 5. Adding a technology logo
Add one line to the `TECH` map at the top of `js/main.js`:
```js
"redis": { name: "Redis", icon: "redis" },   // icon = slug from simpleicons.org, or null
```
If no logo loads, a two-letter badge is shown instead.
