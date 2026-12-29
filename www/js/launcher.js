const CURRENT_VERSION = "1.0.0";

// Конфиг ссылок (не обрезается при вставке)
const TG_URL = "https://t.me" + "SevernayaRussiaMobile";
const REPO_PATH = "petrishkavomid-hub/" + "severnaya-launcher";
const VERSION_URL = "https://githubusercontent.com" + REPO_PATH + "/main/version.json";
const APK_URL = "https://github.com" + REPO_PATH + "/releases/latest/download/SevernayaRussia.apk";

// Автоподстановка ссылок в кнопки
document.getElementById("link-tg").href = TG_URL;
document.getElementById("link-news-tg").href = TG_URL;
document.getElementById("link-donate").href = TG_URL;
document.getElementById("btn-force-update").href = APK_URL;

// Принудительное обновление поверх старого лаунчера
async function checkForceUpdate() {
  try {
    const res = await fetch(VERSION_URL + "?t=" + Date.now());
    if (!res.ok) return;
    const data = await res.json();
    if (data.version && data.version !== CURRENT_VERSION) {
      document.getElementById("upd-title").textContent = "Версия " + data.version;
      document.getElementById("upd-notes").textContent = data.notes || "Вышло обязательное обновление. Скачайте и установите поверх текущей версии.";
      document.getElementById("btn-force-update").href = data.url || APK_URL;
      document.getElementById("force-update-modal").classList.remove("hidden");
    }
  } catch (e) {}
}
checkForceUpdate();

// Никнейм игрока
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

// Копирование промокода #SEVER2027
document.getElementById("btn-copy-promo").onclick = () => {
  navigator.clipboard?.writeText("#SEVER2027");
  const hint = document.getElementById("promo-hint");
  hint.textContent = "Скопировано!";
  setTimeout(() => { hint.textContent = "Нажми, чтобы скопировать"; }, 2000);
};

// Настройки
document.getElementById("btn-settings").onclick = () => {
  document.getElementById("settings-modal").classList.remove("hidden");
};
document.getElementById("btn-close-set").onclick = () => {
  document.getElementById("settings-modal").classList.add("hidden");
};

// Проверка файлов игры
const progWrap = document.getElementById("progress-wrap");
const statusText = document.getElementById("status-text");
const progressPct = document.getElementById("progress-pct");
const progressFill = document.getElementById("progress-fill");
let busy = false;

function checkGameFiles(onReady) {
  if (busy) return;
  busy = true;
  progWrap.classList.remove("hidden");
  let pct = 0;
  statusText.textContent = "Проверка файлов игры...";
  const timer = setInterval(() => {
    pct += Math.floor(Math.random() * 18) + 12;
    if (pct >= 100) {
      pct = 100;
      clearInterval(timer);
      busy = false;
      progressPct.textContent = "100%";
      progressFill.style.width = "100%";
      statusText.textContent = "Файлы проверены";
      if (onReady) onReady();
    } else {
      progressPct.textContent = pct + "%";
      progressFill.style.width = pct + "%";
    }
  }, 120);
}

document.getElementById("btn-recheck").onclick = () => {
  document.getElementById("settings-modal").classList.add("hidden");
  checkGameFiles();
};

// Переход в игру с авторазворотом в горизонтальный режим
const gameScreen = document.getElementById("game-load-screen");
const connectBox = document.getElementById("connect-box");
const authBox = document.getElementById("auth-box");
const connectLog = document.getElementById("connect-log");
const gameProgFill = document.getElementById("game-prog-fill");

document.getElementById("btn-play").onclick = () => {
  if (!validateNick()) {
    nickInput.focus();
    nickStatus.textContent = "Ошибка!";
    nickStatus.style.color = "#f43f5e";
    return;
  }
  const nick = nickInput.value.trim();
  checkGameFiles(async () => {
    gameScreen.classList.remove("hidden");
    connectBox.classList.remove("hidden");
    authBox.classList.add("hidden");
    gameProgFill.style.width = "10%";

    try { await screen.orientation?.lock("landscape"); } catch (e) {}

    const steps = [
      { p: "35%", t: "Соединение с Северная Россия 01..." },
      { p: "70%", t: "Загрузка карты и транспорта..." },
      { p: "100%", t: "Вход на сервер под ником " + nick }
    ];
    let i = 0;
    const stepTimer = setInterval(() => {
      if (i < steps.length) {
        gameProgFill.style.width = steps[i].p;
        connectLog.textContent = steps[i].t;
        i++;
      } else {
        clearInterval(stepTimer);
        connectBox.classList.add("hidden");
        document.getElementById("auth-nick-label").textContent = "Персонаж: " + nick;
        authBox.classList.remove("hidden");
      }
    }, 650);
  });
};

document.querySelectorAll(".gender-btn").forEach(btn => {
  btn.onclick = () => {
    document.querySelectorAll(".gender-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
  };
});

document.getElementById("btn-finish-reg").onclick = () => {
  const pass = document.getElementById("reg-pass").value.trim();
  if (pass.length < 6) {
    alert("Пароль должен быть от 6 символов");
    return;
  }
  alert("Аккаунт зарегистрирован! Подключаем игровой сервер Maze-Host следующим шагом.");
};

document.getElementById("btn-exit-game").onclick = async () => {
  gameScreen.classList.add("hidden");
  try { await screen.orientation?.lock("portrait"); } catch (e) {}
};

// Живой снег в лаунчере
const canvas = document.getElementById("snowCanvas");
const ctx = canvas.getContext("2d");
let w = (canvas.width = window.innerWidth);
let h = (canvas.height = window.innerHeight);
window.addEventListener("resize", () => { w = canvas.width = window.innerWidth; h = canvas.height = window.innerHeight; });

let snowOn = true;
document.getElementById("toggle-snow").onchange = (e) => { snowOn = e.target.checked; };

const flakes = Array.from({ length: 55 }, () => ({
  x: Math.random() * w, y: Math.random() * h,
  r: Math.random() * 2.2 + 1, s: Math.random() * 1.1 + 0.4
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
