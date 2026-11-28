const heatmap = document.getElementById("heatmap");

function buildHeatmap(levels) {
  heatmap.innerHTML = "";
  levels.forEach((level) => {
    const cell = document.createElement("div");
    cell.className = "cell lvl" + level;
    heatmap.appendChild(cell);
  });
}

// sample data: 40 weeks x 7 days = 280 random-ish levels (0 to 4)
const sample = Array.from({ length: 280 }, () => Math.floor(Math.random() * 5));
buildHeatmap(sample);