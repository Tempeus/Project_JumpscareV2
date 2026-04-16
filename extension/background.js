chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.sync.set({
    enabled: true,
    minInterval: 30,
    maxInterval: 120,
    volume: 1.0,
    videos: ["asd.mp4", "explosion.mp4", "mpf.mp4"]
  });
});
