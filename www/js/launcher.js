const CURRENT_VERSION = "1.0.0";
const VERSION_URL = "https://githubusercontent.com" + "/petrishkavomid-hub/severnaya-launcher/main/version.json";
// Проверка обновлений лаунчера
async function checkUpdates() {
  try {
    const res = await fetch(VERSION_URL + "?t=" + Date.now());
    if (!res.ok) return;
    const data = await res.json();
    if (data.version && data.version !== CURRENT_VERSION) {
      document.getElementById("update-title").textContent = `Версия ${data.version}`;
      document.getElementById("update-notes").textContent = data.notes || "Доступно обновление лаунчера!";
      document.getElementById("btn-download-update").href = data.url;
      document.getElementById("update-modal").classList.add("active");
    }
  } catch (e) {}
}
checkUpdates();

document.getElementById("btn-skip-update").onclick = () => {
  document.getElementById("update-modal").classList.remove("active");
};

// Сохранение и проверка игрового ника (Имя_Фамилия)
const nickInput = document.getElementById("nick-input");
const nickHint = document.getElementById("nick-hint");
nickInput.value = localStorage.getItem("sr_nickname") || "";

nickInput.addEventListener("input", () => {
  const val = nickInput.value.trim();
  localStorage.setItem("sr_nickname", val);
  if (/^[A-Za-z]+_[A-Za-z]+$/.test(val)) {
    nickHint.textContent = "✅ Отличный RP-никнейм!";
    nickHint.style.color = "#4ade80";
  } else {
    nickHint.textContent = "Формат: Имя_Фамилия на латинице";
    nickHint.style.color = "#64748b";
  }
});

// Копирование промокода #SEVER2027 в один тап
document.getElementById("btn-copy-promo").onclick = () => {
  navigator.clipboard?.writeText("#SEVER2027");
  const st = document.getElementById("promo-status");
  st.textContent = "✅ Промокод скопирован!";
  setTimeout(() => { st.textContent = "Нажми, чтобы скопировать"; }, 2000);
};

// Настройки лаунчера
document.getElementById("btn-settings").onclick = () => {
  document.getElementById("settings-modal").classList.add("active");
};
document.getElementById("btn-close-settings").onclick = () => {
  document.getElementById("settings-modal").classList.remove("active");
};

// Имитация проверки/загрузки кэша и запуск
const statusText = document.getElementById("status-text");
const progressPct = document.getElementById("progress-pct");
const progressFill = document.getElementById("progress-fill");
let isBusy = false;

function runFileCheck(onDone) {
  if (isBusy) return;
  isBusy = true;
  let pct = 0;
  statusText.textContent = "Проверка игрового кэша Северная Россия...";
  const timer = setInterval(() => {
    pct += Math.floor(Math.random() * 14) + 8;
    if (pct >= 100) {
      pct = 100;
      clearInterval(timer);
      isBusy = false;
      statusText.textContent = "Кэш проверен • Сервер #1 готов";
      progressPct.textContent = "100%";
      progressFill.style.width = "100%";
      if (onDone) onDone();
    } else {
      progressPct.textContent = `${pct}%`;
      progressFill.style.width = `${pct}%`;
    }
  }, 140);
}

document.getElementById("btn-check-cache").onclick = () => {
  document.getElementById("settings-modal").classList.remove("active");
  runFileCheck();
};

document.getElementById("btn-play").onclick = () => {
  const nick = nickInput.value.trim();
  if (!/^[A-Za-z]+_[A-Za-z]+$/.test(nick)) {
    nickInput.focus();
    nickHint.textContent = "⚠️ Введи ник в формате Имя_Фамилия!";
    nickHint.style.color = "#f43f5e";
    return;
  }
  runFileCheck(() => {
    statusText.textContent = `Подключение к Север #1 под ником ${nick}...`;
    // Сюда подключим запуск клиента CRMP после заливки мода на Maze-Host
    setTimeout(() => {
      alert(`Лаунчер готов!\nНик: ${nick}\nСледующий шаг: запускаем сервер на Maze-Host и привязываем игровой клиент.`);
    }, 300);
  });
};

// Живой снег на фоне
const canvas = document.getElementById("snowCanvas");
const ctx = canvas.getContext("2d");
let w = (canvas.width = window.innerWidth);
let h = (canvas.height = window.innerHeight);
window.addEventListener("resize", () => { w = canvas.width = window.innerWidth; h = canvas.height = window.innerHeight; });

let snowEnabled = true;
document.getElementById("toggle-snow").onchange = (e) => { snowEnabled = e.target.checked; };

const flakes = Array.from({ length: 65 }, () => ({
  x: Math.random() * w, y: Math.random() * h,
  r: Math.random() * 2.5 + 1, s: Math.random() * 1.2 + 0.4
}));

function drawSnow() {
  ctx.clearRect(0, 0, w, h);
  if (snowEnabled) {
    ctx.fillStyle = "rgba(186, 230, 253, 0.65)";
    for (const f of flakes) {
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
      f.y += f.s;
      f.x += Math.sin(f.y * 0.02) * 0.4;
      if (f.y > h) { f.y = -5; f.x = Math.random() * w; }
    }
  }
  requestAnimationFrame(drawSnow);
}
drawSnow();
