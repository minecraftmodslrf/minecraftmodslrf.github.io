const VIDEO_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;
const initialVideoId = new URLSearchParams(location.search).get("video") || "Mcxnl_91ayE";
const videoInput = document.querySelector("#video-id");
const status = document.querySelector("#status");
const controls = document.querySelector("#controls");
const about = document.querySelector("#about");
const embedUrl = document.querySelector("#embed-url");
const settingsDialog = document.querySelector("#settings-dialog");
const controlsToggle = document.querySelector("#show-controls");
const aboutToggle = document.querySelector("#show-about");
let player;

videoInput.value = initialVideoId;

function setStatus(message, isError = false) {
  status.textContent = message;
  status.dataset.error = String(isError);
}

function setVideoId(videoId) {
  videoInput.value = videoId;
  embedUrl.textContent = `Embed URL: https://www.youtube-nocookie.com/embed/${videoId}`;
  const url = new URL(location.href);
  url.searchParams.set("video", videoId);
  history.replaceState(null, "", url);
}

function applySettings() {
  controls.hidden = !controlsToggle.checked;
  about.hidden = !aboutToggle.checked;
  try {
    localStorage.setItem("youtube-player-settings", JSON.stringify({
      controls: controlsToggle.checked,
      about: aboutToggle.checked
    }));
  } catch {
    setStatus("Settings apply for this visit, but this browser did not allow saving them.");
  }
}

try {
  const saved = JSON.parse(localStorage.getItem("youtube-player-settings") || "{}");
  controlsToggle.checked = saved.controls !== false;
  aboutToggle.checked = saved.about !== false;
} catch {
  controlsToggle.checked = true;
  aboutToggle.checked = true;
}
applySettings();

document.querySelector("#settings-button").addEventListener("click", () => settingsDialog.showModal());
controlsToggle.addEventListener("change", applySettings);
aboutToggle.addEventListener("change", applySettings);

function parseVideoId(value) {
  const candidate = value.trim();
  if (VIDEO_ID_PATTERN.test(candidate)) return candidate;

  try {
    const url = new URL(candidate);
    const host = url.hostname.toLowerCase().replace(/^www\./, "");
    let videoId = "";
    if (host === "youtu.be") {
      videoId = url.pathname.split("/").filter(Boolean)[0] || "";
    } else if (host === "youtube.com" || host === "youtube-nocookie.com" || host.endsWith(".youtube.com")) {
      videoId = url.pathname === "/watch"
        ? url.searchParams.get("v") || ""
        : url.pathname.split("/").filter(Boolean)[1] || "";
    }
    return VIDEO_ID_PATTERN.test(videoId) ? videoId : undefined;
  } catch {
    return undefined;
  }
}

document.querySelector("#video-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const videoId = parseVideoId(videoInput.value);
  if (!videoId) {
    setStatus("Enter an 11-character YouTube video ID or a supported YouTube URL.", true);
    return;
  }

  setVideoId(videoId);
  if (!player) {
    setStatus("YouTube player is still loading. Try again in a moment.");
    return;
  }
  player.loadVideoById(videoId);
  setStatus(`Loaded video ${videoId}.`);
});

controls.addEventListener("click", (event) => {
  const action = event.target.closest("button")?.dataset.action;
  if (!action) return;
  if (!player) {
    setStatus("YouTube player is still loading. Try again in a moment.");
    return;
  }

  const currentTime = player.getCurrentTime() || 0;
  switch (action) {
    case "play":
      player.playVideo();
      break;
    case "pause":
      player.pauseVideo();
      break;
    case "restart":
      player.seekTo(0, true);
      player.playVideo();
      break;
    case "stop":
      player.stopVideo();
      break;
    case "back":
      player.seekTo(Math.max(0, currentTime - 10), true);
      break;
    case "forward":
      player.seekTo(currentTime + 10, true);
      break;
  }
});

window.onYouTubeIframeAPIReady = () => {
  player = new YT.Player("player", {
    host: "https://www.youtube-nocookie.com",
    videoId: VIDEO_ID_PATTERN.test(initialVideoId) ? initialVideoId : "Mcxnl_91ayE",
    playerVars: {
      autoplay: 0,
      controls: 0,
      enablejsapi: 1,
      playsinline: 1,
      rel: 0,
      origin: location.origin
    },
    events: {
      onReady() {
        const videoId = VIDEO_ID_PATTERN.test(initialVideoId) ? initialVideoId : "Mcxnl_91ayE";
        setVideoId(videoId);
        setStatus(`Ready to play video ${videoId}.`);
      },
      onError(event) {
        const messages = {
          2: "The video ID is invalid.",
          5: "The video cannot be played in the HTML5 player.",
          100: "The video was not found or is private.",
          101: "The video owner does not allow embedding.",
          150: "The video owner does not allow embedding."
        };
        setStatus(messages[event.data] || `YouTube player error (${event.data}).`, true);
      }
    }
  });
};

const iframeApiScript = document.createElement("script");
iframeApiScript.src = "https://www.youtube.com/iframe_api";
iframeApiScript.async = true;
iframeApiScript.onerror = () => setStatus("Could not load the YouTube IFrame API. Check your internet connection.", true);
document.head.append(iframeApiScript);
