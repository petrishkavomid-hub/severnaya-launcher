const CURRENT_VERSION = "1.0.7";
const SERVER_IP = "5.182.4.101";
const SERVER_PORT = "3165";

const TG_URL = "https://t." + "me/SevernayaRussiaMobile";
const REPO_PATH = "petrishkavomid-hub/" + "severnaya-launcher";
const VERSION_URL = "https://raw.githubusercontent." + "com/" + REPO_PATH + "/main/version.json";
const APK_URL = "https://github." + "com/" + REPO_PATH + "/releases/latest/download/SevernayaRussia.apk";

const canvas = document.getElementById("snowCanvas");
const ctx = canvas.getContext("2d");
let w = (canvas.width = window.innerWidth);
let h = (canvas.height = window.innerHeight);
window.addEventListener("resize", () => {
  w = canvas.width = window.innerWidth;
  h = canvas.height = window.innerHeight;
});

let snowOn = true;
const toggleSnow = document.getElementById("toggle-snow");
if (toggleSnow) toggleSnow.onchange = (e) => { snowOn = e.target.checked; };

const flakes = Array.from({ length: 55 }, () => ({
  x: Math.random() * w,
  y: Math.random() * h,
  r: Math.random() * 2.2 + 1,
  s: Math.random() * 1.1 + 0.4
}));

function drawSnow() {
  ctx.clearRect(0, 0, w, h);
  if (snowOn) {
    ctx.fillStyle = "rgba(186, 230, 253, 0.6)";
    for (const f of flakes) {
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
      f.y += f.s;
      f.x += Math.sin(f.y * 0.02) * 0.35;
      if (f.y > h) { f.y = -5; f.x = Math.random() * w; }
    }
  }
  requestAnimationFrame(drawSnow);
}
drawSnow();

try {
  document.getElementById("link-tg").href = TG_URL;
  document.getElementById("link-news-tg").href = TG_URL;
  document.getElementById("link-donate").href = TG_URL;
} catch (e) {}

let latestApkUrl = APK_URL;

async function checkForceUpdate() {
  try {
    const res = await fetch(VERSION_URL + "?t=" + Date.now());
    if (!res.ok) return;
    const data = await res.json();
    if (data.version && data.version !== CURRENT_VERSION) {
      latestApkUrl = (data.url && data.url.endsWith(".apk")) ? data.url : APK_URL;
      document.getElementById("upd-title").textContent = "Версия " + data.version;
      document.getElementById("upd-notes").textContent = data.notes || "Доступно обновление лаунчера.";
      document.getElementById("force-update-modal").classList.remove("hidden");
    }
  } catch (e) {}
}
checkForceUpdate();

window.onApkDownloadProgress = function(pct) {
  const box = document.getElementById("upd-progress-box");
  if (box) box.classList.remove("hidden");
  const pctEl = document.getElementById("upd-pct");
  const fillEl = document.getElementById("upd-fill");
  const stEl = document.getElementById("upd-status-text");
  if (pctEl) pctEl.textContent = pct + "%";
  if (fillEl) fillEl.style.width = pct + "%";
  if (stEl) stEl.textContent = pct >= 100 ? "Запуск установки..." : "Скачивание обновления...";
};

const btnUpdate = document.getElementById("btn-force-update");
if (btnUpdate) {
  btnUpdate.onclick = (e) => {
    e.preventDefault();
    btnUpdate.style.pointerEvents = "none";
    btnUpdate.style.opacity = "0.6";
    btnUpdate.textContent = "ЗАГРУЗКА...";
    if (window.SevernayaBridge && window.SevernayaBridge.downloadAndInstall) {
      window.SevernayaBridge.downloadAndInstall(latestApkUrl);
    } else {
      window.location.href = latestApkUrl;
    }
  };
}

const nickInput = document.getElementById("nick-input");
const nickStatus = document.getElementById("nick-status");
nickInput.value = localStorage.getItem("sr_nickname") || "";

function validateNick() {
  const val = nickInput.value.trim();
  localStorage.setItem("sr_nickname", val);
  if (/^[A-Za-z]+_[A-Za-z]+$/.test(val)) {
    nickStatus.textContent = "OK";
    nickStatus.style.color = "#4ade80";
    return true;
  }
  nickStatus.textContent = "Имя_Фамилия";
  nickStatus.style.color = "#94a3b8";
  return false;
}
nickInput.addEventListener("input", validateNick);
validateNick();

document.getElementById("btn-copy-promo").onclick = () => {
  navigator.clipboard?.writeText("#SEVER2027");
  const hint = document.getElementById("promo-hint");
  hint.textContent = "Скопировано!";
  setTimeout(() => { hint.textContent = "Нажми, чтобы скопировать"; }, 2000);
};

document.getElementById("btn-settings").onclick = () => {
  document.getElementById("settings-modal").classList.remove("hidden");
};
document.getElementById("btn-close-set").onclick = () => {
  document.getElementById("settings-modal").classList.add("hidden");
};

const progWrap = document.getElementById("progress-wrap");
const statusText = document.getElementById("status-text");
const progressPct = document.getElementById("progress-pct");
const progressFill = document.getElementById("progress-fill");
let busy = false;

window.onCacheProgress = function(pct, label) {
  progWrap.classList.remove("hidden");
  progressPct.textContent = pct + "%";
  progressFill.style.width = pct + "%";
  statusText.textContent = label || "Загрузка кэша игры...";
};

window.onCacheReady = function() {
  busy = false;
  progressPct.textContent = "100%";
  progressFill.style.width = "100%";
  statusText.textContent = "Кэш готов (" + SERVER_IP + ":" + SERVER_PORT + ")";
  startBuiltInGame();
};

function startBuiltInGame() {
  const nick = nickInput.value.trim();
  const gameScreen = document.getElementById("game-load-screen");
  const connectBox = document.getElementById("connect-box");
  const authBox = document.getElementById("auth-box");
  const connectLog = document.getElementById("connect-log");
  const gameProgFill = document.getElementById("game-prog-fill");

  gameScreen.classList.remove("hidden");
  connectBox.classList.remove("hidden");
  authBox.classList.add("hidden");
  gameProgFill.style.width = "20%";
  connectLog.textContent = "Подключение к Северная Россия (" + SERVER_IP + ":" + SERVER_PORT + ")...";

  setTimeout(() => {
    gameProgFill.style.width = "70%";
    connectLog.textContent = "Инициализация 3D-мира для " + nick + "...";
  }, 500);

  setTimeout(() => {
    gameProgFill.style.width = "100%";
    connectLog.textContent = "Вход в игру...";
    if (window.SevernayaBridge && window.SevernayaBridge.startIntegrated3D) {
      window.SevernayaBridge.startIntegrated3D(nick);
    }
  }, 1100);
}

document.getElementById("btn-recheck").onclick = () => {
  document.getElementById("settings-modal").classList.add("hidden");
  progWrap.classList.remove("hidden");
  progressPct.textContent = "100%";
  progressFill.style.width = "100%";
  statusText.textContent = "Проверка завершена";
};

document.getElementById("btn-play").onclick = () => {
  if (!validateNick()) {
    nickInput.focus();
    nickStatus.textContent = "Ошибка!";
    nickStatus.style.color = "#f43f5e";
    return;
  }
  if (busy) return;
  busy = true;
  const nick = nickInput.value.trim();
  progWrap.classList.remove("hidden");
  progressPct.textContent = "5%";
  progressFill.style.width = "5%";
  statusText.textContent = "Проверка файлов кэша...";

  if (window.SevernayaBridge && window.SevernayaBridge.prepareCacheAndPlay) {
    window.SevernayaBridge.prepareCacheAndPlay(nick);
  } else {
    startBuiltInGame();
  }
};

document.getElementById("btn-exit-game").onclick = async () => {
  document.getElementById("game-load-screen").classList.add("hidden");
  try { await screen.orientation?.lock("portrait"); } catch (e) {}
};
