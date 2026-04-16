const DEFAULTS = {
  enabled: true,
  minInterval: 30,
  maxInterval: 120,
  volume: 1.0,
  videos: []
};

const $ = (id) => document.getElementById(id);

function renderVideos(videos) {
  const list = $("videoList");
  list.innerHTML = "";
  if (videos.length === 0) {
    const li = document.createElement("li");
    li.textContent = "No videos registered yet.";
    li.style.color = "#666";
    list.appendChild(li);
    return;
  }
  videos.forEach((v) => {
    const li = document.createElement("li");
    li.textContent = v;
    list.appendChild(li);
  });
}

chrome.storage.sync.get(DEFAULTS, (settings) => {
  $("enabled").checked = settings.enabled;
  $("minInterval").value = settings.minInterval;
  $("maxInterval").value = settings.maxInterval;
  $("volume").value = settings.volume;
  $("volumeLabel").textContent = Math.round(settings.volume * 100) + "%";
  renderVideos(settings.videos);
});

$("volume").addEventListener("input", () => {
  $("volumeLabel").textContent = Math.round($("volume").value * 100) + "%";
});

$("save").addEventListener("click", () => {
  const min = parseInt($("minInterval").value, 10);
  const max = parseInt($("maxInterval").value, 10);

  if (min >= max) {
    $("status").textContent = "Min must be less than Max.";
    $("status").style.color = "#ff6666";
    return;
  }

  const updated = {
    enabled: $("enabled").checked,
    minInterval: min,
    maxInterval: max,
    volume: parseFloat($("volume").value)
  };

  chrome.storage.sync.set(updated, () => {
    $("status").textContent = "Saved!";
    $("status").style.color = "#66cc66";
    setTimeout(() => ($("status").textContent = ""), 2000);
  });
});
