const DEFAULT_SETTINGS = {
  enabled: true,
  minInterval: 30,
  maxInterval: 120,
  volume: 1.0,
  videos: []
};

let settings = { ...DEFAULT_SETTINGS };
let nextTimer = null;
let overlayActive = false;

function loadSettings(callback) {
  chrome.storage.sync.get(DEFAULT_SETTINGS, (stored) => {
    settings = stored;
    callback();
  });
}

function scheduleNext() {
  if (nextTimer) clearTimeout(nextTimer);
  if (!settings.enabled || settings.videos.length === 0) return;

  const min = settings.minInterval * 1000;
  const max = settings.maxInterval * 1000;
  const delay = Math.floor(Math.random() * (max - min + 1)) + min;

  nextTimer = setTimeout(playRandomVideo, delay);
}

function playRandomVideo() {
  if (overlayActive || !settings.enabled || settings.videos.length === 0) {
    scheduleNext();
    return;
  }

  const videoName = settings.videos[Math.floor(Math.random() * settings.videos.length)];
  const videoUrl = chrome.runtime.getURL(`videos/${videoName}`);

  overlayActive = true;

  const overlay = document.createElement("div");
  overlay.id = "__jumpscare_overlay__";
  overlay.style.cssText = `
    position: fixed;
    top: 0; left: 0;
    width: 100vw; height: 100vh;
    background: rgba(0,0,0,0.85);
    z-index: 2147483647;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
  `;

  const video = document.createElement("video");
  video.src = videoUrl;
  video.volume = settings.volume;
  video.autoplay = true;
  video.style.cssText = `
    max-width: 90vw;
    max-height: 90vh;
    border-radius: 8px;
    box-shadow: 0 0 40px rgba(255,0,0,0.6);
  `;

  function dismiss() {
    overlay.remove();
    overlayActive = false;
    scheduleNext();
  }

  video.addEventListener("ended", dismiss);
  overlay.addEventListener("click", dismiss);

  document.addEventListener("keydown", function onKey(e) {
    if (e.key === "Escape") {
      dismiss();
      document.removeEventListener("keydown", onKey);
    }
  });

  overlay.appendChild(video);
  document.body.appendChild(overlay);
}

chrome.storage.onChanged.addListener((changes) => {
  loadSettings(() => {
    if (nextTimer) clearTimeout(nextTimer);
    scheduleNext();
  });
});

loadSettings(scheduleNext);
