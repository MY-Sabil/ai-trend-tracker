const $ = (s) => document.querySelector(s);
const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const num = (n) => n.toLocaleString("en-US");
const compact = (n) =>
  n >= 1000000
    ? +(n / 1e6).toFixed(2) + "M"
    : n >= 1000
      ? +(n / 1000).toFixed(1) + "k"
      : num(n);
const date = (d, year = false) =>
  new Date(d.time).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: year ? "numeric" : undefined,
    timeZone: "UTC",
  });
const palette = [
  "#a18aff",
  "#45d6cb",
  "#ffb668",
  "#6ba8ff",
  "#f082bb",
  "#abe57e",
  "#df89ff",
  "#ef7676",
];
const color = (i) => palette[i] || "hsl(" + i * 137.5 + " 75% 70%)";
const paths = {
  star: "M12 2l3 6.5 7 1-5 5 1 7-6-3.5-6 3.5 1-7-5-5 7-1Z",
  repo: "M5 19V5a2 2 0 012-2h12v18H7a2 2 0 010-4h12M9 7v5",
  nodes:
    "M9 5a3 3 0 106 0 3 3 0 10-6 0M2 18a3 3 0 106 0 3 3 0 10-6 0M16 18a3 3 0 106 0 3 3 0 10-6 0M10 8l-4 7m8-7 4 7M8 18h8",
  code: "M7 7l-5 5 5 5m10-10 5 5-5 5M14 3l-4 18",
  calendar: "M3 5h18v16H3zM7 3v4m10-4v4M3 10h18",
  grid: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  report: "M5 3h10l4 4v14H5zM9 11h6m-6 5h6",
  up: "M4 17l6-6 4 4 7-9m-6 0h6v6",
};
const icon = (k) =>
  '<svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="' +
  paths[k] +
  '"/></svg>';
const tabs = {
  overview: [
    "Overview",
    "grid",
    "What changed this week?",
    "Play the weekly race to see which topics traded places. Choose your own lineup or track a keyword.",
  ],
  clusters: [
    "Clusters",
    "nodes",
    "Cluster explorer",
    "Select a cluster to see its repositories and language mix.",
  ],
  repositories: [
    "Repositories",
    "repo",
    "Repository explorer",
    "Search every sampled repository, including unclustered projects.",
  ],
  reports: [
    "Reports",
    "report",
    "Weekly reports",
    "Explore the archive and read the digest for any snapshot.",
  ],
};
const sum = (rows) => rows.reduce((n, r) => n + r.stars, 0);
function languages(rows) {
  const counts = new Map();
  for (const r of rows) counts.set(r.lang, (counts.get(r.lang) || 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1]);
}
for (const d of reports) {
  d.langs = languages(d.repos);
  d.stars = sum(d.repos);
  d.mapped = d.repos.filter((r) => r.xy);
  d.metrics = [
    d.stars,
    d.mapped.length,
    d.groups.length,
    d.langs.filter(([l]) => l != "Unknown").length,
  ];
  d.day = d.time.slice(0, 10);
  d.baseline = Date.parse(d.time) - Date.parse(d.start) > 14 * 86400000;
}
let current = reports.length - 1,
  range = 12,
  metric = 0,
  group = -2,
  lang = "",
  query = "",
  sort = "stars",
  limit = 25,
  all = false;
const report = () => reports[current];
function historyRows() {
  const d = report();
  return [
    ...new Map(
      reports
        .slice(0, current + 1)
        .filter((r) => r.baseline === d.baseline)
        .map((r) => [r.day, r]),
    ).values(),
  ];
}
const previous = () => historyRows().at(-2);
const tab = () =>
  Object.hasOwn(tabs, location.hash.slice(1))
    ? location.hash.slice(1)
    : "overview";
function reset() {
  group = -2;
  lang = query = "";
  all = false;
  limit = 25;
}
function choose(i) {
  current = +i;
  reset();
  render();
  scrollTo(0, 0);
}
function compare(a, b) {
  if (b == null || !b) return "<small>No prior sample</small>";
  const change = (a / b - 1) * 100;
  return `<span class="delta ${change < 0 ? "down" : ""}">${change > 0 ? "↗" : change < 0 ? "↘" : "–"} ${Math.abs(change).toFixed(1)}%</span> <small>vs prior</small>`;
}
function line(values, w, h) {
  const max = Math.max(...values),
    min = Math.min(...values);
  return values.map((v, i) => [
    (i * w) / Math.max(1, values.length - 1),
    h - ((v - min) * h) / (max - min || 1),
  ]);
}
const names = [
  "Total stars",
  "Clustered repos",
  "Active clusters",
  "Languages",
];
function cards() {
  const rows = historyRows().slice(-12);
  return (
    '<div class="cards">' +
    names
      .map((n, i) => {
        const pts = line(
          rows.map((r) => r.metrics[i]),
          92,
          36,
        );
        return `<button class="card" data-metric="${i}" style="--c:${color(i)}">
 <span class="label">${icon(["star", "repo", "nodes", "code"][i])}${n}</span>
 <strong>${num(report().metrics[i])}</strong>
 ${compare(report().metrics[i], previous()?.metrics[i])}
 ${pts.length > 1 ? `<svg class="spark" viewBox="0 -2 92 44"><defs><linearGradient id="s${i}" x2="0" y2="1"><stop stop-color="var(--c)" stop-opacity=".3"/><stop offset="1" stop-color="var(--c)" stop-opacity="0"/></linearGradient></defs><polygon points="0,42 ${pts.join(" ")} 92,42" fill="url(#s${i})"/><polyline points="${pts.join(" ")}" fill="none" stroke="var(--c)" stroke-width="2" stroke-linejoin="round"/></svg>` : ""}</button>`;
      })
      .join("") +
    "</div>"
  );
}
function chart() {
  const rows = historyRows().slice(-range);
  const vals = rows.map((r) => r.metrics[metric]);
  const max = Math.max(...vals, 1);
  const power = 10 ** Math.floor(Math.log10(max / 4));
  const step = Math.ceil(max / 4 / power) * power;
  const pts = vals.map((v, i) => [
    (i * 700) / Math.max(1, vals.length - 1),
    215 - (v * 215) / (step * 4),
  ]);
  const c = color(metric);
  return `<section class="chart"><div class="row"><h2>${["Star activity", "Clustered repositories", "Cluster activity", "Language diversity"][metric]}</h2>
 <div class="switch">${[6, 12, 0].map((n) => `<button data-range="${n}" class="${range === n ? "active" : ""}">${n ? n + "W" : "All"}</button>`).join("")}</div></div>
 <p><i style="--c:${c}"></i>${names[metric]} per ${report().baseline ? "baseline" : "weekly sample"}</p>
 <div class="plot">
 ${[0, 1, 2, 3, 4].map((i) => `<div class="tick" style="top:${i * 25}%"><span>${compact((4 - i) * step)}</span></div>`).join("")}
 <svg width="100%" height="100%" viewBox="0 0 700 215" preserveAspectRatio="none">
 <defs><linearGradient id="area" x2="0" y2="1"><stop stop-color="${c}" stop-opacity=".42"/><stop offset="1" stop-color="${c}" stop-opacity=".02"/></linearGradient></defs>
 <polygon points="0,215 ${pts.join(" ")} ${pts.at(-1)[0]},215" fill="url(#area)"/>
 <polyline points="${pts.join(" ")}" fill="none" stroke="${c}" stroke-width="3" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>
 ${pts.map(([x, y], i) => `<button class="point" style="left:${x / 7}%;top:${y / 2.15}%;--c:${c}" data-date="${reports.indexOf(rows[i])}" data-tip="${date(rows[i])} · ${num(vals[i])} ${names[metric].toLowerCase()}" aria-label="Open ${date(rows[i])}, ${num(vals[i])}"></button>`).join("")}
 ${[...new Set(Array.from({ length: innerWidth < 650 ? 4 : 6 }, (_, i) => Math.round((i * (rows.length - 1)) / (innerWidth < 650 ? 3 : 5))))].map((i) => `<small style="left:${pts[i][0] / 7}%">${date(rows[i])}</small>`).join("")}
 </div></section>`;
}
function clusters(full = false) {
  const d = report();
  return `<section><div class="row"><h2>${full ? "All clusters" : "Top clusters"}</h2>${full ? `<button data-group="-2">Clear selection</button>` : '<a href="#clusters">View all →</a>'}</div><p>Ranked by total stars</p><div class="ranks ${full ? "scroll" : ""}">${
    d.groups
      .slice(0, full ? undefined : 5)
      .map(
        (g, i) => `
 <button class="rank ${full && group === i ? "selected" : ""}" style="--c:${color(i)}" data-group="${i}"><span class="row"><span>${esc(g.label)}</span><b>${icon("star")}${compact(g.aggregate_stars)}</b></span><span class="track"><span style="width:${(100 * g.aggregate_stars) / (d.groups[0].aggregate_stars || 1)}%"></span></span></button>`,
      )
      .join("") || "No clusters detected."
  }</div></section>`;
}
function mapPanel() {
  const rows = report().mapped;
  const scale = (axis) => {
    const vals = rows.map((r) => r.xy[axis]),
      min = Math.min(...vals),
      max = Math.max(...vals);
    return (r) => 5 + (90 * (r.xy[axis] - min)) / (max - min || 1);
  };
  const x = scale(0),
    y = scale(1);
  return `<section><div class="row"><h2>Cluster map</h2>${tab() === "overview" ? '<a href="#clusters">Explore →</a>' : num(rows.length) + " points"}</div><p>Each dot represents one repository in the t-SNE projection.</p>
 <div class="map">${rows.map((r) => `<button class="dot ${group >= 0 && group !== r.group ? "dim" : ""}" data-group="${r.group}" aria-label="${esc(r.name)}" data-tip="${esc(r.name)} · ${esc(report().groups[r.group].label)}" style="--c:${color(r.group)};left:${x(r)}%;top:${100 - y(r)}%;width:${7 + Math.min(10, Math.sqrt(r.stars) / 12)}px"></button>`).join("")}</div></section>`;
}
function languagePanel() {
  const d = report(),
    prev = previous();
  const rows = group >= 0 ? d.repos.filter((r) => r.group === group) : d.repos;
  const langs = languages(rows);
  const old = new Map(prev?.langs);
  return `<section><div class="row"><h2>Language mix</h2><small>${group >= 0 ? "Selected cluster" : "All repos"}</small></div><p>${group < 0 && prev ? "Share change in percentage points" : "Share of repositories"}</p>
 <div class="stack">${langs.map(([l, n], i) => `<span style="background:${color(i)};width:${(n / rows.length) * 100}%" data-tip="${esc(l)} · ${n}"></span>`).join("")}</div>
 <div class="langlist">${langs
   .map(([l, n], i) => {
     const pct = (100 * n) / rows.length,
       diff = prev ? pct - ((old.get(l) || 0) * 100) / prev.repos.length : 0;
     return `<button data-lang="${esc(l)}"><span><i style="--c:${color(i)}"></i>${esc(l)}</span><b>${n}</b><span>${pct.toFixed(1)}%</span>${group < 0 && prev ? `<span class="change ${diff < 0 ? "down" : ""}">${diff > 0 ? "+" : ""}${diff.toFixed(1)} pp</span>` : ""}</button>`;
   })
   .join("")}</div></section>`;
}

function digest() {
  const d = report(),
    prev = previous(),
    top = d.groups[0];
  const leader = d.langs.find(([l]) => l !== "Unknown");
  const biggest = [...d.groups].sort((a, b) => b.repo_count - a.repo_count)[0];
  const best = [...d.repos].sort((a, b) => b.stars - a.stars)[0];
  const count =
    leader && biggest
      ? d.repos.filter(
          (r) => r.lang === leader[0] && r.group === d.groups.indexOf(biggest),
        ).length
      : 0;
  return `<section class="digest"><h2>${icon("report")} Weekly digest · ${date(d)}</h2>
 <p>${d.repos.length} sampled projects had <b>${num(d.stars)} stars</b>${prev ? ", " + num(Math.abs(d.stars - prev.stars)) + (d.stars >= prev.stars ? " more" : " fewer") + " than the previous sample" : ""}. ${best ? esc(best.name) + " ranked first with " + num(best.stars) + "." : ""}
 ${top ? `<b>${esc(top.label)}</b> led the clusters with ${num(top.aggregate_stars)} stars across ${top.repo_count} projects.` : ""}
 ${leader ? `${esc(leader[0])} led with ${leader[1]} repositories${prev ? " (previously " + (new Map(prev.langs).get(leader[0]) || 0) + ")" : ""}.` : ""}
 ${biggest && biggest.repo_count > d.repos.length / 2 ? `The model grouped ${biggest.repo_count} projects${count ? ", including " + count + " in " + esc(leader[0]) : ""}, under “${esc(biggest.label)}”. Inspect the members before interpreting such a broad label.` : ""}</p></section>`;
}
function signals() {
  const rows = historyRows();
  const topics = [
    ["Agents", /\bagents?\b/i],
    ["Automation", /\bautomat(e|ion|ed|ing)\b/i],
    ["Video", /\bvideo\b/i],
    ["3D", /\b3d\b/i],
    ["LLMs", /\bllms?\b/i],
    ["Coding", /\bcoding\b/i],
    ["Research", /\bresearch\b/i],
  ];
  return `<section><h2>Topic momentum</h2><p>Repositories mentioning each term in the name or archived description excerpt, from ${date(rows[0])} to ${date(report())}. Topics can overlap.</p>
 ${topics
   .map(([name, re], i) => {
     const values = rows.map(
       (d) => d.repos.filter((r) => re.test(r.name + " " + r.desc)).length,
     );
     const diff = values.at(-1) - values.at(-2);
     return `<div class="signal"><b>${name}</b><div>${values.map((n, j) => `<button data-date="${reports.indexOf(rows[j])}" aria-label="${date(rows[j])} · ${n}" data-tip="${date(rows[j])} · ${n} repos" style="background:${color(i)};opacity:${0.15 + (0.85 * n) / Math.max(1, ...values)}"></button>`).join("")}</div><b>${values.at(-1)}</b><span class="change ${diff < 0 ? "down" : ""}">${isNaN(diff) ? "" : (diff > 0 ? "+" : "") + diff}</span></div>`;
   })
   .join(
     "",
   )}<p>Color intensity is relative to each row’s peak. Numbers show current volume and change from the prior sample.</p></section>`;
}
function repoList(short = false) {
  const d = report();
  const pool = all ? reports.flatMap((r) => r.repos) : d.repos;
  const options = [...new Set(pool.map((r) => r.lang))].sort();
  return `<section class="list"><div class="row"><h2>${short ? "Top repositories" : group >= 0 ? esc(d.groups[group].label) : "Repositories"}</h2>${short ? '<a href="#repositories">View all →</a>' : '<small id="count"></small>'}</div>
 ${
   short
     ? ""
     : `<div class="filters"><input id="search" type="search" placeholder="Search name or description" aria-label="Search repositories" value="${esc(query)}">
 ${tab() === "repositories" ? `<select id="scope" aria-label="Sample"><option>Selected report</option><option ${all ? "selected" : ""}>All reports</option></select>` : ""}
 <select id="language" aria-label="Language"><option value="">All languages</option>${options.map((l) => `<option ${l === lang ? "selected" : ""}>${esc(l)}</option>`).join("")}</select>
 ${all ? "" : `<select id="category" aria-label="Cluster"><option value="-2">All clusters</option><option value="-1" ${group === -1 ? "selected" : ""}>Unclustered</option>${d.groups.map((g, i) => `<option value="${i}" ${i === group ? "selected" : ""}>${esc(g.label)}</option>`).join("")}</select>`}
 <select id="sort" aria-label="Sort"><option value="stars">Most stars</option><option value="created" ${sort === "created" ? "selected" : ""}>Newest</option></select></div>`
 }
 <div id="results"></div></section>`;
}
function results() {
  const short = tab() === "overview";
  const rows = (all ? reports : [report()]).flatMap((d) =>
    d.repos
      .filter(
        (r) =>
          short ||
          ((group === -2 || r.group === group) &&
            (!lang || r.lang === lang) &&
            (r.name + " " + r.desc)
              .toLowerCase()
              .includes(query.toLowerCase())),
      )
      .map((r) => ({ r, d })),
  );
  rows.sort((a, b) =>
    !short && sort === "created"
      ? b.r.created.localeCompare(a.r.created)
      : b.r.stars - a.r.stars,
  );
  if (!short)
    $("#count").textContent =
      rows.length + (rows.length === 1 ? " observation" : " observations");
  const max = short ? 5 : limit;
  $("#results").innerHTML =
    rows
      .slice(0, max)
      .map(
        ({
          r,
          d,
        }) => `<article><div><a target="_blank" rel="noopener" href="https://github.com/${r.name.split("/").map(encodeURIComponent).join("/")}">${esc(r.name)} ↗</a><p>${esc(r.desc)}</p>
 <small>${all ? date(d, true) + " · " : ""}${esc(r.lang)} · ${esc(d.groups[r.group]?.label || "Unclustered")} · Created ${esc(r.created)}</small></div><b>${icon("star")}${num(r.stars)}</b></article>`,
      )
      .join("") +
    (!rows.length
      ? "<p>No matches. Try another search or filter.</p>"
      : !short && rows.length > max
        ? '<button id="more">Show more ↓</button>'
        : "");
}
function stackHistory() {
  const rows = historyRows();
  const top = languages(rows.flatMap((d) => d.repos))
    .filter(([l]) => l !== "Unknown")
    .slice(0, 5)
    .map(([l]) => l);
  const keys = [...top, "Other", "Unknown"];
  return `<section><h2>Language shifts</h2><p>Share of each sample by primary language. Select a week to inspect its report.</p>
 <div class="keys">${keys.map((l, i) => `<span><i style="--c:${color(i)}"></i>${esc(l)}</span>`).join("")}</div>
 <div class="columns">${rows
   .map((d) => {
     const counts = new Map(d.langs);
     counts.set(
       "Other",
       d.langs.reduce((n, [l, k]) => (keys.includes(l) ? n : n + k), 0),
     );
     return `<button data-date="${reports.indexOf(d)}" aria-label="Open ${date(d)}">${keys
       .map((l, i) => {
         const pct = (100 * (counts.get(l) || 0)) / d.repos.length;
         return `<span style="height:${pct}%;background:${color(i)}" data-tip="${date(d)} · ${esc(l)} · ${pct.toFixed(1)}%"></span>`;
       })
       .join("")}</button>`;
   })
   .join(
     "",
   )}</div><div class="row"><small>${date(rows[0])}</small><small>${date(report())}</small></div></section>`;
}
function archive() {
  return (
    digest() +
    signals() +
    `<section class="method"><h2>How to read the data</h2><p>The tracker searches GitHub by creation date and ranks results by stars, across all topics. Each report is a snapshot. Star differences compare sample totals, not stars earned by the same projects. Counts include repeat observations. Unknown languages are excluded from the language count.</p>
 <p>OpenAI embeddings, UMAP and HDBSCAN group similar projects. Model-generated titles can be imprecise. The map projects the clustered subset using t-SNE, with positions recomputed each run. Cluster colors and positions apply only within a report. Most groups have no continuing repository IDs across samples.</p>
 <p>The July 13 baseline covers projects created since January and is separate from weekly charts. For repeated dates, charts use the latest UTC run through the selected report.</p></section>
 <section><h2>Report archive</h2>${reports
   .map(
     (d, i) =>
       `<div class="row archive"><button data-date="${i}">${date(d, true)} · ${d.time.slice(11, 16)} UTC</button><small>${d.baseline ? "Baseline · " : ""}${d.repos.length} repos · ${d.groups.length} clusters</small><a href="https://github.com/MY-Sabil/ai-trend-tracker/blob/master/trends/${encodeURIComponent(d.file)}">JSON ↗</a></div>`,
   )
   .reverse()
   .join("")}</section>`
  );
}
function render() {
  const page = tab(),
    d = report();
  $("#tip").hidden = true;
  $("nav").innerHTML = Object.entries(tabs)
    .map(
      ([key, [title, id]]) =>
        `<a href="#${key}" class="${page === key ? "active" : ""}">${icon(id)}${title}</a>`,
    )
    .join("");
  $("#heading").innerHTML =
    `<div><h1>${tabs[page][2]}</h1><p>${tabs[page][3]}</p></div>
 <div class="controls"><span class="status">${current === reports.length - 1 ? "Latest snapshot" : "Archived"}</span>
 <label>${icon("calendar")}<select id="date" aria-label="Report date">${reports
   .map(
     (r, i) =>
       `<option value="${i}" ${i === current ? "selected" : ""}>${date(r, true)}${reports.filter((t) => t.day === r.day).length > 1 ? " · " + r.time.slice(11, 16) + " UTC" : ""}</option>`,
   )
   .reverse()
   .join("")}</select></label></div>`;
  $("#content").innerHTML =
    page === "overview"
      ? '<div id="movement"></div><h2>Snapshot totals</h2>' + cards() +
        '<div class="grid">' +
        chart() +
        clusters() +
        mapPanel() +
        languagePanel() +
        "</div>" +
        digest() +
        repoList(true)
      : page === "clusters"
        ? '<div class="grid">' +
          mapPanel() +
          clusters(true) +
          "</div>" +
          languagePanel() +
          repoList()
        : page === "repositories"
          ? repoList()
          : stackHistory() + archive();
  if (page === "overview") drawMovement();
  if ($("#results")) results();
}
document.addEventListener("input", (e) => {
  if (e.target.id === "search") {
    query = e.target.value;
    limit = 25;
    results();
  }
});
document.addEventListener("change", (e) => {
  const t = e.target;
  limit = 25;
  switch (t.id) {
    case "date":
      return choose(t.value);
    case "scope":
      reset();
      all = t.selectedIndex === 1;
      break;
    case "language":
      lang = t.value;
      break;
    case "category":
      group = +t.value;
      break;
    case "sort":
      sort = t.value;
      break;
    default:
      return;
  }
  render();
});
document.addEventListener("click", (e) => {
  // Movement controls can redraw their own section before this listener runs.
  if (e.composedPath().some((node) => node.id === "movement")) return;
  stopReplay();
  if (e.target.closest("nav a")) reset();
  const b = e.target.closest("button");
  if (!b) return;
  const a = b.dataset;
  if (b.id === "more") {
    limit += 50;
    results();
    return;
  }
  if (a.date != null) return choose(a.date);
  if (a.metric != null) metric = +a.metric;
  if (a.range != null) range = +a.range;
  if (a.group != null) {
    reset();
    group = +a.group;
    if (tab() !== "clusters") {
      location.hash = "clusters";
      return;
    }
  }
  if (a.lang) {
    lang = a.lang;
    query = "";
    limit = 25;
    location.hash = "repositories";
    return;
  }
  render();
  if (a.group != null) $(".list").scrollIntoView({ block: "start" });
  if (a.metric != null && innerWidth < 750) $(".chart").scrollIntoView();
});
for (const event of ["pointerover", "focusin"])
  document.addEventListener(event, (e) => {
    const t = e.target.closest("[data-tip]"),
      tip = $("#tip");
    tip.hidden = !t;
    if (!t) return;
    tip.textContent = t.dataset.tip;
    const box = t.getBoundingClientRect();
    tip.style.left =
      Math.max(
        6,
        Math.min(
          box.left - tip.offsetWidth / 2,
          innerWidth - tip.offsetWidth - 8,
        ),
      ) + "px";
    tip.style.top = Math.max(5, box.top - tip.offsetHeight - 9) + "px";
  });
addEventListener("scroll", () => ($("#tip").hidden = true), true);
addEventListener("hashchange", () => {
  stopReplay();
  if (tab() !== "repositories" && (tab() !== "clusters" || all)) reset();
  render();
  scrollTo(0, 0);
});
render();
