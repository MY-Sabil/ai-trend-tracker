// Each slot keeps its color as its topic changes rank.
const initialRace = [
  "3D graphics",
  "Local AI",
  "AI skills",
  "Codex",
  "Video generation",
  null,
];
let lineup = [...initialRace],
  raceSpeed = 1;
const raceColors = [
  "#b096ff",
  "#40ddc2",
  "#ffb363",
  "#62aeff",
  "#ff81ad",
  "#d0ed6b",
];
function addRacer(name) {
  if (lineup.includes(name)) return;
  const free = lineup.indexOf(null);
  lineup[free < 0 ? lineup.length - 1 : free] = name;
}
function raceValues(name, weeks) {
  const index = movementIndex();
  const words = name.startsWith("Search · ")
    ? cleanText(name.slice(9)).split(" ")
    : null;
  return weeks.map((d) => {
    const sample = index[reports.indexOf(d)];
    const rows = words
      ? [...sample.text]
          .filter(([, s]) => words.every((w) => s.includes(w)))
          .map(([r]) => r)
      : sample.rows.get(name);
    return byStars ? sum(rows) : rows.length;
  });
}
function drawRace(weeks, pos) {
  const host = $("#race");
  const racers = lineup.flatMap((name, id) =>
    name
      ? [{ id, name, values: raceValues(name, weeks), color: raceColors[id] }]
      : [],
  );
  const order = (i) =>
    [...racers].sort((a, b) => b.values[i] - a.values[i] || a.id - b.id);
  const now = order(pos),
    prev = order(Math.max(0, pos - 1));
  const unit = byStars ? "stars" : "repos";
  const max = Math.max(1, ...racers.flatMap((r) => r.values));
  const scale = 10 ** Math.floor(Math.log10(max / 4));
  const step = Math.max(1, Math.ceil(max / 4 / scale) * scale);
  const x = (i) => (100 * i) / Math.max(1, weeks.length - 1);
  const y = (v) => 100 - (100 * v) / (4 * step);
  const currentMax = Math.max(1, now[0].values[pos]);
  const width = (r, i) =>
    (100 * r.values[i]) / Math.max(1, ...racers.map((t) => t.values[i]));
  const ticks = Math.min(weeks.length, innerWidth < 600 ? 4 : 6);
  const passed = pos
    ? now.find((r) =>
        prev.some(
          (t) =>
            t.values[pos - 1] > r.values[pos - 1] &&
            t.values[pos] < r.values[pos],
        ),
      )
    : null;
  const overtaken =
    passed &&
    prev.find(
      (t) =>
        t.values[pos - 1] > passed.values[pos - 1] &&
        t.values[pos] < passed.values[pos],
    );
  const lead = passed
    ? esc(passed.name) + " overtook " + esc(overtaken.name)
    : currentMax === 1 && !now[0].values[pos]
      ? "No matches this week"
      : now[0].values[pos] === now[1].values[pos]
        ? "Tie for first place"
        : esc(now[0].name) + " leads";
  const available = themes
    .map(([n]) => n)
    .filter((n) => !lineup.includes(n))
    .sort();
  host.innerHTML = `
 <div class="raceHead"><h2>Trend race</h2>
 <div class="raceLegend">${racers.map((r) => `<button data-remove="${r.id}" style="--rc:${r.color}" ${racers.length === 2 ? "disabled" : ""} aria-label="Remove ${esc(r.name)}"><span>${esc(r.name)}</span>${racers.length > 2 ? " ×" : ""}</button>`).join("")}
 <select id="addTopic" aria-label="Add topic"><option value="">${racers.length === 6 ? "Replace last" : "+ Add topic"}</option>${available.map((n) => `<option>${esc(n)}</option>`).join("")}</select></div>
 <button id="defaultTopics">Reset</button></div>
 <div class="raceBody">
 <div class="racePlot">
 ${Array.from({ length: 5 }, (_, i) => `<div class="raceGrid" style="bottom:${i * 25}%"><small>${compact(i * step)}</small></div>`).join("")}
 <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-label="Weekly ${unit} for the selected topics" role="img">
 ${racers.map((r) => `<polyline points="${r.values.map((v, i) => x(i) + "," + y(v)).join(" ")}" fill="none" stroke="${r.color}" stroke-linejoin="round" vector-effect="non-scaling-stroke" stroke-width="2.5"/>`).join("")}
 </svg>
 <div class="raceCursor" style="left:${x(pos)}%"></div>
 ${racers.map((r) => `<span class="raceDot" data-id="${r.id}" style="left:${x(pos)}%;top:${y(r.values[pos])}%;background:${r.color}"></span>`).join("")}
 ${weeks
   .map((w, i) => {
     const info =
       date(w, true) +
       " · " +
       order(i)
         .map((r) => r.name + " " + num(r.values[i]))
         .join(" · ");
     return `<button data-week="${i}" style="left:${x(i)}%;width:${100 / Math.max(1, weeks.length - 1)}%" aria-label="${esc(info)}" data-tip="${esc(info)}"></button>`;
   })
   .join("")}
 ${Array.from({ length: ticks }, (_, j) => {
   const i = Math.round((j * (weeks.length - 1)) / Math.max(1, ticks - 1));
   return `<small class="raceDate" style="left:${x(i)}%">${date(weeks[i])}</small>`;
 }).join("")}
 </div>
 <div class="leaderboard"><div class="row"><b>${date(weeks[pos], true)}</b><small>Weekly ${unit}</small></div>
 ${now.map((r, i) => `<div class="runner" data-id="${r.id}" style="--rc:${r.color}"><small>${now.findIndex((t) => t.values[pos] === r.values[pos]) + 1}</small><div><div class="row"><span>${esc(r.name)}</span><b>${num(r.values[pos])}</b></div><div class="lane"><div style="width:${width(r, pos)}%"></div></div></div></div>`).join("")}
 </div></div>
 <div class="raceFoot"><span>${lead}</span><label for="seek">Week ${pos + 1} of ${weeks.length}</label><input type="range" id="seek" aria-label="Race week" min="0" max="${weeks.length - 1}" value="${pos}"><select id="speed" aria-label="Playback speed">${[0.5, 1, 2, 4].map((n) => `<option value="${n}" ${raceSpeed === n ? "selected" : ""}>${n}×</option>`).join("")}</select></div>
 <p>Weekly totals for matching projects. Topics can overlap. Select a week to compare the projects below.</p>`;
  const svg = host.querySelector("svg");
  const crop = (i) => "inset(-5px " + (100 - x(i)) + "% -5px -5px)";
  svg.style.clipPath = crop(pos);
  if (
    replay &&
    pos > 0 &&
    !matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    const transition = {
      duration: Math.min(950, 1600 / raceSpeed),
      easing: "ease-in-out",
    };
    svg.animate(
      [{ clipPath: crop(pos - 1) }, { clipPath: crop(pos) }],
      transition,
    );
    const move = { left: x(pos - 1) + "%" },
      end = { left: x(pos) + "%" };
    host.querySelector(".raceCursor").animate([move, end], transition);
    for (const r of racers) {
      host.querySelector(`.raceDot[data-id="${r.id}"]`).animate(
        [
          { ...move, top: y(r.values[pos - 1]) + "%" },
          { ...end, top: y(r.values[pos]) + "%" },
        ],
        transition,
      );
      const row = host.querySelector(`.runner[data-id="${r.id}"]`);
      const shift = (prev.indexOf(r) - now.indexOf(r)) * row.offsetHeight;
      row.animate(
        [
          { transform: "translateY(" + shift + "px)" },
          { transform: "translateY(0)" },
        ],
        transition,
      );
      row
        .querySelector(".lane div")
        .animate(
          [{ width: width(r, pos - 1) + "%" }, { width: width(r, pos) + "%" }],
          transition,
        );
    }
  }
  const refresh = () => {
    stopReplay();
    drawRace(weeks, pos);
  };
  host.querySelectorAll("[data-remove]").forEach(
    (b) =>
      (b.onclick = () => {
        lineup[b.dataset.remove] = null;
        refresh();
      }),
  );
  $("#defaultTopics").onclick = () => {
    lineup = [...initialRace];
    refresh();
  };
  $("#addTopic").onchange = (e) => {
    if (e.target.value) addRacer(e.target.value);
    refresh();
  };
  $("#seek").onpointerdown = stopReplay;
  $("#seek").oninput = (e) => {
    stopReplay();
    host.querySelector("label").textContent = date(
      weeks[+e.target.value],
      true,
    );
  };
  $("#seek").onchange = (e) => {
    stopReplay();
    stepTo(weeks[+e.target.value]);
    $("#seek").focus({ preventScroll: true });
  };
  $("#speed").onchange = (e) => {
    raceSpeed = +e.target.value;
    if (replay) {
      stopReplay();
      playWeeks();
    }
  };
}
