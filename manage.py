"""
manage.py — Jumpscare Extension Video Manager

Scans extension/videos/ for supported video files and updates:
  - manifest.json  web_accessible_resources
  - chrome.storage defaults (via a generated init snippet in background.js)

Usage:
  python manage.py          # scan and sync
  python manage.py --list   # just list registered videos
"""

import json
import os
import sys
import shutil

EXTENSION_DIR = os.path.join(os.path.dirname(__file__), "extension")
VIDEOS_DIR = os.path.join(EXTENSION_DIR, "videos")
MANIFEST_PATH = os.path.join(EXTENSION_DIR, "manifest.json")
BACKGROUND_PATH = os.path.join(EXTENSION_DIR, "background.js")

SUPPORTED_EXTENSIONS = {".mp4", ".webm", ".ogg", ".mov"}


def scan_videos():
    if not os.path.isdir(VIDEOS_DIR):
        os.makedirs(VIDEOS_DIR)
        print(f"Created {VIDEOS_DIR}")
    files = []
    for name in sorted(os.listdir(VIDEOS_DIR)):
        ext = os.path.splitext(name)[1].lower()
        if ext in SUPPORTED_EXTENSIONS:
            files.append(name)
    return files


def update_manifest(video_files):
    with open(MANIFEST_PATH, "r", encoding="utf-8") as f:
        manifest = json.load(f)

    resources = [f"videos/{v}" for v in video_files]
    for entry in manifest.get("web_accessible_resources", []):
        if isinstance(entry, dict) and entry.get("resources") is not None:
            if any(r.startswith("videos/") for r in entry["resources"]) or not entry["resources"]:
                entry["resources"] = resources if resources else ["videos/*"]
                break

    with open(MANIFEST_PATH, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)
    print(f"manifest.json updated ({len(video_files)} video(s))")


def update_background(video_files):
    videos_json = json.dumps(video_files)
    content = f"""chrome.runtime.onInstalled.addListener(() => {{
  chrome.storage.sync.set({{
    enabled: true,
    minInterval: 30,
    maxInterval: 120,
    volume: 1.0,
    videos: {videos_json}
  }});
}});
"""
    with open(BACKGROUND_PATH, "w", encoding="utf-8") as f:
        f.write(content)
    print(f"background.js updated with video list")


def add_video(source_path):
    if not os.path.isfile(source_path):
        print(f"Error: file not found: {source_path}")
        sys.exit(1)
    name = os.path.basename(source_path)
    ext = os.path.splitext(name)[1].lower()
    if ext not in SUPPORTED_EXTENSIONS:
        print(f"Error: unsupported format '{ext}'. Supported: {SUPPORTED_EXTENSIONS}")
        sys.exit(1)
    dest = os.path.join(VIDEOS_DIR, name)
    shutil.copy2(source_path, dest)
    print(f"Copied '{name}' to extension/videos/")


def main():
    args = sys.argv[1:]

    if "--add" in args:
        idx = args.index("--add")
        if idx + 1 >= len(args):
            print("Usage: python manage.py --add <path/to/video.mp4>")
            sys.exit(1)
        add_video(args[idx + 1])

    videos = scan_videos()

    if "--list" in args:
        if videos:
            print("Registered videos:")
            for v in videos:
                print(f"  {v}")
        else:
            print("No videos found in extension/videos/")
        return

    if not videos:
        print("Warning: No video files found in extension/videos/")
        print(f"  Add .mp4/.webm/.ogg files there, or use:")
        print(f"  python manage.py --add <path/to/video.mp4>")

    update_manifest(videos)
    update_background(videos)

    print()
    print("Done! Reload the extension in chrome://extensions to apply changes.")
    if videos:
        print(f"  Videos ({len(videos)}): {', '.join(videos)}")


if __name__ == "__main__":
    main()
