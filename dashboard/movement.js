// Track stable queries across samples even when cluster titles change.
const themes = [
  [
    "Desktop automation",
    /\b(skydive|computer use|desktop automation|screen agent|gui agents?|computer control|desktop agents?)\b/,
  ],
  ["AI agents", /\b(agentic|agents?)\b/],
  ["Automation", /\b(automat(e|ed|es|ing|ion|ions)|workflows?)\b/],
  ["TikTok", /\btik ?tok\b/],
  [
    "TikTok automation",
    /\btik ?tok\b/,
    /\b(automat\w*|bots?|agents?|scheduler|auto post\w*)\b/,
  ],
  [
    "Video generation",
    /\b(video|videos|shorts)\b/,
    /\b(generat\w*|text to video|image to video|ai video)\b/,
  ],
  [
    "Video editing",
    /\b(video|videos|shorts)\b/,
    /\b(edit\w*|capcut|clips?|clipping|captions?)\b/,
  ],
  ["Audio plugins", /\b(vst\d?|audio plugins?|daw|midi)\b/],
  ["Trading", /\b(trading|trader|quant|forex)\b/],
  ["3D graphics", /\b(3d|blender|ray tracing|3dgs)\b/],
  ["Claude Code", /\bclaude code\b/],
  ["Codex", /\bcodex\b/],
  ["LLMs", /\b(llms?|large language models?)\b/],
  [
    "Local AI",
    /\b(local|offline|on device|self hosted)\b/,
    /\b(ai|llms?|inference|ollama|models?)\b/,
  ],
  [
    "Image generation",
    /\b(image|images|photo)\b/,
    /\b(generat\w*|diffusion|text to image)\b/,
  ],
  ["Voice & speech", /\b(voice|speech|tts|transcription)\b/],
  ["Robotics", /\b(robots?|robotics|humanoid)\b/],
  ["OCR", /\b(ocr|optical character recognition)\b/],
  ["Research", /\bresearch\w*\b/],
  [
    "Coding agents",
    /\b(agentic|agents?)\b/,
    /\b(coding|developer|code|programming)\b/,
  ],
  [
    "Browser automation",
    /\b(browser|playwright|puppeteer)\b/,
    /\b(automat\w*|agents?|bots?)\b/,
  ],
  [
    "Game development",
    /\b(game dev\w*|game engines?|godot|unity|unreal engine)\b/,
  ],
  ["MCP", /\b(mcp|model context protocol)\b/],
  ["RAG", /\b(rag|retrieval augmented)\b/],
  ["Model training", /\b(fine tun\w*|finetun\w*|training|lora)\b/],
  ["AI skills", /\bskills?\b/, /\b(ai|agents?|claude|codex)\b/],
  ["Emulators", /\bemulat\w*\b/],
  [
    "Music production",
    /\b(music production|audio production|synthesizers?|daw)\b/,
  ],
  ["AI search", /\bsearch\b/, /\b(ai|agents?|llms?|semantic)\b/],
  ["YouTube", /\byoutube\b/],
  ["Telegram", /\btelegram\b/],
  ["Discord", /\bdiscord\b/],
];
let focusTopic = "",
  custom = "",
  movementFilter = "All",
  byStars = true,
  replay = null,
  byTag = false;
const cleanText = (s) =>
  s
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
let indexed;
function movementIndex() {
  if (indexed) return indexed;
  indexed = reports.map((d) => {
    const rows = new Map(themes.map(([name]) => [name, []])),
      tags = new Map(),
      text = new Map();
    for (const r of d.repos) {
      const s = cleanText(
        [r.name.split("/").at(-1), r.desc, ...r.tags].join(" "),
      );
      text.set(r, s);
      for (const [name, ...patterns] of themes)
        if (patterns.every((re) => re.test(s))) rows.get(name).push(r);
      for (const tag of new Set(r.tags)) {
        if (!tags.has(tag)) tags.set(tag, []);
        tags.get(tag).push(r);
      }
    }
    return { rows, tags, text };
  });
  return indexed;
}
function timeline() {
  const days = new Map(
    reports.filter((d) => !d.baseline).map((d) => [d.day, d]),
  );
  if (!report().baseline) days.set(report().day, report());
  return [...days.values()];
}
function stopReplay() {
  clearInterval(replay);
  replay = null;
  const b = $("#playWeeks");
  if (b) b.textContent = "▶ Play weeks";
}
let lastRows = new Map();
function stepTo(d) {
  lastRows = new Map(
    [...document.querySelectorAll(".moveRow[data-topic-id]")].map((b) => [
      b.querySelector(".topicName").firstChild.textContent,
      b.getBoundingClientRect().top,
    ]),
  );
  current = reports.indexOf(d);
  reset();
  render();
}
function playWeeks() {
  const weeks = timeline();
  if (replay) {
    stopReplay();
    return;
  }
  movementFilter = "All";
  if (report() === weeks.at(-1)) stepTo(weeks[0]);
  replay = setInterval(() => {
    const next = weeks[weeks.indexOf(report()) + 1];
    if (next) stepTo(next);
    if (!next || next === weeks.at(-1)) stopReplay();
  }, 2000 / raceSpeed);
  drawMovement();
}
function movementData(weeks, pos) {
  const index = movementIndex(),
    data = weeks.map((d) => index[reports.indexOf(d)]);
  const words = cleanText(custom).split(" ");
  const names = byTag
    ? [
        ...new Set(
          data
            .slice(Math.max(0, pos - 1), pos + 1)
            .flatMap((x) => [...x.tags.keys()]),
        ),
      ]
    : themes.map(([name]) => name);
  if (byTag && focusTopic && !names.includes(focusTopic))
    names.push(focusTopic);
  if (custom) names.unshift("Search · " + custom);
  return names
    .map((name, j) => {
      const matches = data.map((x) =>
        custom && j === 0
          ? [...x.text]
              .filter(([, s]) => words.every((w) => s.includes(w)))
              .map(([r]) => r)
          : (byTag ? x.tags : x.rows).get(name) || [],
      );
      const values = matches.map((rows) => (byStars ? sum(rows) : rows.length));
      const now = values[pos],
        before = values[pos - 1],
        diff = now - (before ?? 0);
      const has = matches[pos].length,
        had = matches[pos - 1]?.length;
      const state = !pos
        ? "First sample"
        : !has
          ? had
            ? "Gone"
            : "Absent"
          : !had
            ? matches.slice(0, pos - 1).some((r) => r.length)
              ? "Returned"
              : "New"
            : diff > 0
              ? "Rising"
              : diff < 0
                ? "Falling"
                : "Steady";
      return { name, matches, values, now, before, diff, state };
    })
    .sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff) || b.now - a.now);
}
const signed = (v) => (v > 0 ? "+" : v < 0 ? "−" : "") + compact(Math.abs(v));
function topicEvidence(t, weeks, pos) {
  const unit = byStars ? "stars" : "repos",
    peak = Math.max(1, ...t.values),
    first = t.matches.findIndex((a) => a.length);
  const x = (i) =>
    weeks.length === 1 ? 50 : 3 + (94 * i) / (weeks.length - 1);
  const y = (v) => 95 - (86 * v) / peak;
  const points = t.values.map((v, i) => [x(i), y(v)]);
  const prior = t.matches.slice(0, pos).findLastIndex((a) => a.length);
  const note =
    t.state === "New"
      ? "First match in the weekly archive."
      : t.state === "Returned"
        ? "Last seen " + date(weeks[prior]) + "."
        : t.state === "Gone"
          ? "No matches in this sample."
          : t.state === "Absent"
            ? prior >= 0
              ? "Last seen " + date(weeks[prior]) + "."
              : first < 0
                ? "No matches across the weekly archive."
                : "First match on " + date(weeks[first]) + "."
            : "";
  const projects = (i) => {
    if (i < 0) return "";
    const list = [...t.matches[i]].sort((a, b) => b.stars - a.stars);
    return (
      '<div class="evidence"><div class="row"><b>' +
      date(weeks[i]) +
      "</b><small>" +
      list.length +
      " repos · " +
      num(sum(list)) +
      ' stars</small></div><div class="evidenceRows">' +
      (list
        .map(
          (r) =>
            '<a target="_blank" rel="noopener" href="https://github.com/' +
            r.name.split("/").map(encodeURIComponent).join("/") +
            '" data-tip="' +
            esc(r.desc || r.tags.join(", ") || r.name) +
            '"><span>' +
            esc(r.name) +
            "</span><small>☆ " +
            compact(r.stars) +
            "</small></a>",
        )
        .join("") || "<small>No matching repositories</small>") +
      "</div></div>"
    );
  };
  return (
    '<div class="row"><h2>' +
    esc(t.name) +
    '</h2><span class="badge ' +
    t.state.split(" ")[0] +
    '">' +
    t.state +
    "</span></div>" +
    '<div class="topicTotal">' +
    (pos ? "<span>" + num(t.before) + " → </span>" : "") +
    num(t.now) +
    " " +
    unit +
    "</div><p>" +
    (note || "Weekly totals for matching repositories.") +
    "</p>" +
    '<div class="historyPlot"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><polygon fill="#9475ff21" points="3,95 ' +
    points.join(" ") +
    ' 97,95"/><polyline fill="none" stroke="#ad94ff" stroke-width="2.5" vector-effect="non-scaling-stroke" points="' +
    points.join(" ") +
    '"/></svg>' +
    points
      .map(
        ([a, b], i) =>
          '<button class="' +
          (i === pos ? "cursor" : "") +
          '" style="left:' +
          a +
          "%;--y:" +
          b +
          "%;width:" +
          Math.min(10, 94 / Math.max(1, weeks.length - 1)) +
          '%" data-week="' +
          i +
          '" aria-label="' +
          date(weeks[i]) +
          " " +
          num(t.values[i]) +
          " " +
          unit +
          '" data-tip="' +
          date(weeks[i]) +
          " · " +
          num(t.values[i]) +
          " " +
          unit +
          " · " +
          t.matches[i].length +
          ' projects"><span class="' +
          (t.matches[i].length ? "hit" : "miss") +
          '"></span></button>',
      )
      .join("") +
    "</div>" +
    '<div class="row"><small>' +
    date(weeks[0]) +
    "</small><small>Peak " +
    compact(Math.max(...t.values)) +
    " " +
    unit +
    "</small><small>" +
    date(weeks.at(-1)) +
    "</small></div>" +
    projects(pos) +
    projects(pos - 1)
  );
}

function tagHighlights(weeks, pos) {
  if (!pos) return "";
  const data = weeks
    .slice(0, pos + 1)
    .map((d) => movementIndex()[reports.indexOf(d)].tags);
  const now = data.at(-1),
    prev = data.at(-2),
    old = new Set(data.slice(0, -2).flatMap((m) => [...m.keys()]));
  const picks = new Map();
  for (const name of new Set([...now.keys(), ...prev.keys()])) {
    if (now.has(name) && prev.has(name)) continue;
    const state = prev.has(name) ? "Gone" : old.has(name) ? "Returned" : "New";
    const rows = now.get(name) || prev.get(name);
    const value = byStars ? sum(rows) : rows.length;
    if (!picks.has(state) || value > picks.get(state).value)
      picks.set(state, { name, value });
  }
  return (
    '<div class="highlights">' +
    ["New", "Returned", "Gone"]
      .map((state) => {
        const pick = picks.get(state);
        if (!pick) return "";
        const v = compact(pick.value);
        return (
          '<button data-pick="' +
          esc(pick.name) +
          '"><b class="' +
          state +
          '">' +
          state +
          " tag</b><span>" +
          esc(pick.name) +
          "</span><small>" +
          (state === "Gone" ? v + " → 0" : "0 → " + v) +
          (byStars ? " stars" : " repos") +
          "</small></button>"
        );
      })
      .join("") +
    "</div>"
  );
}
function drawMovement() {
  const host = $("#movement");
  if (!host) return;
  if (report().baseline) {
    host.innerHTML =
      '<section><h2>Year-to-date baseline</h2><p>This initial report covers several months. <button data-week="0">Start weekly comparisons →</button></p></section>';
    return;
  }
  const weeks = timeline(),
    pos = weeks.indexOf(report()),
    prev = weeks[pos - 1];
  const topics = movementData(weeks, pos);
  const shown = topics.filter(
    (t) =>
      (t.now ||
        t.before ||
        t.matches[pos].length ||
        t.matches[pos - 1]?.length ||
        (custom && t.name === "Search · " + custom) ||
        (!byTag && movementFilter === "All")) &&
      (movementFilter === "All" || movementFilter === t.state),
  );
  const selected =
    (movementFilter === "All" ? topics : shown).find(
      (t) => t.name === focusTopic,
    ) || shown[0];
  if (custom && movementFilter === "All")
    shown.sort(
      (a, b) =>
        Number(b.name === "Search · " + custom) -
        Number(a.name === "Search · " + custom),
    );
  if (selected && !shown.includes(selected) && movementFilter === "All")
    shown.unshift(selected);
  const max = Math.max(1, ...shown.map((t) => Math.max(t.now, t.before || 0)));
  const unit = byStars ? "stars" : "repos";
  const previousLabel = prev ? date(prev) : "—";
  const rows = shown
    .map((t) => {
      const id = topics.indexOf(t);
      return (
        '<button data-topic-id="' +
        id +
        '" class="moveRow ' +
        (selected === t ? "chosen" : "") +
        '"><span class="topicName">' +
        esc(t.name) +
        '<small class="badge ' +
        t.state.split(" ")[0] +
        '">' +
        t.state +
        '</small></span><span class="twobars"><span style="width:' +
        (100 * (t.before || 0)) / max +
        '%"></span><span style="width:' +
        (100 * t.now) / max +
        '%"></span></span><span class="was">' +
        (prev ? compact(t.before) : "—") +
        "</span><b>" +
        compact(t.now) +
        '</b><span class="' +
        (t.diff < 0 ? "loss" : t.diff > 0 ? "gain" : "") +
        '">' +
        (prev ? signed(t.diff) : "—") +
        "</span></button>"
      );
    })
    .join("");
  const stateOptions = ["All", "New", "Returned", "Rising", "Falling", "Gone"];
  const overview = prev
    ? date(prev) + " → " + date(report())
    : date(report()) + " · First weekly sample";
  host.innerHTML =
    '<section class="motion"><div class="motionHead"><h2>' +
    overview +
    '</h2><div class="transport"><button data-week="' +
    (pos - 1) +
    '" aria-label="Previous week" ' +
    (!pos ? "disabled" : "") +
    '>←</button><button id="playWeeks">' +
    (replay ? "Ⅱ Pause" : "▶ Play weeks") +
    '</button><button data-week="' +
    (pos + 1) +
    '" aria-label="Next week" ' +
    (pos === weeks.length - 1 ? "disabled" : "") +
    ">→</button></div>" +
    '<form id="trackForm"><input aria-label="Track keywords" placeholder="Track keywords, e.g. TikTok" maxlength="70" value="' +
    esc(custom) +
    '"><button>Track</button></form>' +
    '<div class="switch"><button data-count="stars" class="' +
    (byStars ? "active" : "") +
    '">Stars</button><button data-count="repos" class="' +
    (!byStars ? "active" : "") +
    '">Repos</button></div></div>' +
    '<div id="race"></div>' +
    tagHighlights(weeks, pos) +
    '<div class="compareGrid"><div class="moving"><div class="moveFilters"><select id="topicMode" aria-label="Topic source"><option>Topics</option><option ' +
    (byTag ? "selected" : "") +
    ">GitHub tags</option></select>" +
    stateOptions
      .map(
        (s) =>
          '<button data-state="' +
          s +
          '" class="' +
          (s === movementFilter ? "on" : "") +
          '">' +
          s +
          "</button>",
      )
      .join("") +
    "</div>" +
    '<div class="moveRow moveLabels"><span>Topic</span><span>By change</span><span>' +
    previousLabel +
    "</span><span>" +
    date(report()) +
    "</span><span>Δ " +
    unit +
    "</span></div>" +
    '<div class="moveRows">' +
    (rows || "<p>No topics in this filter for the selected week.</p>") +
    "</div></div>" +
    '<aside id="topicDetail">' +
    (selected
      ? topicEvidence(selected, weeks, pos)
      : "Select another filter to compare topics.") +
    "</aside></div>" +
    '<div class="explain"><span>New = first weekly match · Returned = back after a gap · Gone = absent this week</span><details><summary>How topics are matched</summary><p>Topics use consistent keyword rules on project names, description excerpts and GitHub tags. Track searches for every word you enter as a substring. GitHub tags compare exact tags. A project can match several topics. Zero means no match in this sample. The graph shows all weekly snapshots, with the selected week highlighted. Star changes compare sample totals across different projects.</p></details></div></section>';
  drawRace(weeks,pos);
  if (replay && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    for (const b of host.querySelectorAll("[data-topic-id]")) {
      const old = lastRows.get(topics[b.dataset.topicId].name);
      if (old != null && b.offsetTop < 1500)
        b.animate(
          [
            {
              transform:
                "translateY(" +
                Math.max(
                  -430,
                  Math.min(430, old - b.getBoundingClientRect().top),
                ) +
                "px)",
            },
            { transform: "translateY(0)" },
          ],
          { duration: 550, easing: "ease-out" },
        );
    }
  }
  host.querySelectorAll("[data-topic-id]").forEach(
    (b) =>
      (b.onclick = () => {
        stopReplay();
        focusTopic = topics[b.dataset.topicId].name;
        host.querySelector(".chosen")?.classList.remove("chosen");
        b.classList.add("chosen");
        $("#topicDetail").innerHTML = topicEvidence(
          topics[b.dataset.topicId],
          weeks,
          pos,
        );
        if (innerWidth < 901)
          $("#topicDetail").scrollIntoView({ block: "nearest" });
      }),
  );
  $("#topicMode").onchange = (e) => {
    stopReplay();
    byTag = !!e.target.selectedIndex;
    custom = focusTopic = "";
    movementFilter = "All";
    drawMovement();
  };
  $("#trackForm").onsubmit = (e) => {
    e.preventDefault();
    stopReplay();
    const input = e.target.querySelector("input").value.trim();
    custom = cleanText(input) ? input : "";
    focusTopic = custom ? "Search · " + custom : "";
    if (custom) addRacer(focusTopic);
    movementFilter = "All";
    drawMovement();
    if (innerWidth < 901)
      $("#race").scrollIntoView({ block: "nearest" });
  };
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("#movement button");
  if (!b) return;
  if (b.id === "playWeeks") return playWeeks();
  const a = b.dataset;
  if (a.pick) {
    stopReplay();
    custom = "";
    byTag = true;
    focusTopic = a.pick;
    movementFilter = "All";
    drawMovement();
    const row = $(".moveRows .chosen");
    if (row)
      $(".moveRows").scrollTop = row.offsetTop - $(".moveRows").offsetTop;
    if (innerWidth < 901)
      $("#topicDetail").scrollIntoView({ block: "nearest" });
    return;
  }
  if (a.week != null) {
    stopReplay();
    stepTo(timeline()[+a.week]);
    return;
  }
  if (a.count || a.state) {
    stopReplay();
    if (a.count) byStars = a.count === "stars";
    if (a.state) {
      movementFilter = a.state;
      focusTopic = "";
    }
    drawMovement();
  }
});
document.addEventListener("focusin", (e) => {
  if (e.target.matches("#trackForm input")) stopReplay();
});
document.addEventListener("change", (e) => {
  if (e.target.id === "date") stopReplay();
});
