const screens = {
  welcome: document.getElementById("welcome"),
  entry: document.getElementById("entry"),
  secrets: document.getElementById("secrets"),
  showcase: document.getElementById("showcase"),
  memories: document.getElementById("memories"),
  letter: document.getElementById("letter"),
  wheel: document.getElementById("wheel"),
  map: document.getElementById("map")
};

const STORAGE_KEY = "our-dream-year-wishes-v1";
const SECRET_STORAGE_KEY = "our-dream-year-secret-wishes-v1";
let wishes = [];
let currentSlide = 0;
let imageToken = 0;
const imageCache = new Map();

/*
  Подбор без AI:
  1) ищем тематические слова и синонимы в русском тексте;
  2) переводим найденную тему в английский поисковый запрос;
  3) ищем фотографии через открытый API Wikimedia Commons;
  4) если поиск не сработал, используем тематические резервные фото.
*/
const themes = [
  { terms:["море","пляж","океан","побережье","купаться","плавать","серф","сёрф","яхт","остров","морск","отпуск","курорт"], query:"tropical beach ocean coast summer holiday", fallback:"https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=2200&q=85" },
  { terms:["путешеств","поездк","отправиться","съездить","отпуск","тур","экскурс"], query:"travel adventure scenic destination", fallback:"https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=2200&q=85" },
  { terms:["горы","горн","вершин","поход","трекинг","кемпинг","палатк","скал","природ","лес","озеро"], query:"mountain lake forest hiking landscape", fallback:"https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=2200&q=85" },
  { terms:["собак","щен","пёс","пес","ретривер","кот","кош","котён","котен","питом","животн"], query:"cute dog cat pet animal", fallback:"https://images.unsplash.com/photo-1552053831-71594a27632d?auto=format&fit=crop&w=2200&q=85" },
  { terms:["машин","автомоб","купить авто","водить","права","дорожн","автопутешеств"], query:"beautiful car road trip automobile", fallback:"https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=2200&q=85" },
  { terms:["концерт","музык","фестивал","групп","песн","танцев","выступлен"], query:"live music concert festival crowd lights", fallback:"https://images.unsplash.com/photo-1506157786151-b8491531f063?auto=format&fit=crop&w=2200&q=85" },
  { terms:["новый год","рождеств","ёлк","елк","праздник","подар","зима","снег","санта"], query:"Christmas winter cozy holiday lights", fallback:"https://images.unsplash.com/photo-1482517967863-00e15c9b44be?auto=format&fit=crop&w=2200&q=85" },
  { terms:["ресторан","ужин","готов","рецепт","еда","завтрак","кофе","десерт","паст","пицц","выпеч"], query:"romantic dinner Italian food cooking restaurant", fallback:"https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=2200&q=85" },
  { terms:["дом","квартир","уют","ремонт","переезд","интерьер","обустро","дач","домик"], query:"cozy house home interior cottage", fallback:"https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=2200&q=85" },
  { terms:["париж","итал","рим","лондон","япони","токио","город","европ","страна","загран","прага","барселон","амстердам"], query:"beautiful European city travel architecture", fallback:"https://images.unsplash.com/photo-1499856871958-5b9627545d1a?auto=format&fit=crop&w=2200&q=85" },
  { terms:["закат","рассвет","звезд","звёзд","космос","луна","ноч","небо","мечт","смотреть"], query:"dreamy starry night sky sunset sunrise", fallback:"https://images.unsplash.com/photo-1475274047050-1d0c0975c63e?auto=format&fit=crop&w=2200&q=85" },
  { terms:["свадьб","любов","романт","вместе","отношен","поцел","свидан","обнять"], query:"romantic couple love wedding sunset", fallback:"https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=2200&q=85" },
  { terms:["спорт","трениров","бег","марафон","фитнес","зал","йог","велосипед","велопрогул"], query:"fitness running cycling yoga sport outdoors", fallback:"https://images.unsplash.com/photo-1538805060514-97d9cc17730c?auto=format&fit=crop&w=2200&q=85" },
  { terms:["книг","читать","библиотек","писать","обуч","учиться","курс","язык","английск"], query:"books reading study learning cozy desk", fallback:"https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=2200&q=85" },
  { terms:["фотограф","фото","снимать","камера","видео","кино","фильм","театр","музей","выставк"], query:"photography camera cinema art museum gallery", fallback:"https://images.unsplash.com/photo-1513364776144-60967b0f800f?auto=format&fit=crop&w=2200&q=85" },
  { terms:["цвет","сад","растен","букет","роз","тюльпан","парк","пикник"], query:"flowers garden picnic spring meadow", fallback:"https://images.unsplash.com/photo-1490750967868-88aa4486c946?auto=format&fit=crop&w=2200&q=85" },
  { terms:["плаван","бассейн","дайв","ныр","аквапарк"], query:"swimming pool blue water diving", fallback:"https://images.unsplash.com/photo-1576013551627-0cc20b96c2a7?auto=format&fit=crop&w=2200&q=85" },
  { terms:["самолет","самолёт","аэропорт","лететь","полет","полёт","авиа"], query:"airplane window clouds airport travel", fallback:"https://images.unsplash.com/photo-1436491865332-7a61a109cc05?auto=format&fit=crop&w=2200&q=85" }
];
const generalFallbacks = [
  "https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?auto=format&fit=crop&w=2200&q=85",
  "https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=2200&q=85",
  "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=2200&q=85"
];


// Секретные желания шифруются локально через Web Crypto (AES-GCM + PBKDF2).
// Пароль и открытый текст в localStorage не записываются.
const encoder = new TextEncoder();
const decoder = new TextDecoder();
const SECRET_ITERATIONS = 310000;

function bytesToBase64(bytes) {
  let binary = "";
  bytes.forEach(byte => binary += String.fromCharCode(byte));
  return btoa(binary);
}
function base64ToBytes(value) {
  return Uint8Array.from(atob(value), char => char.charCodeAt(0));
}
async function deriveSecretKey(password, salt) {
  const material = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name:"PBKDF2", salt, iterations:SECRET_ITERATIONS, hash:"SHA-256" },
    material, { name:"AES-GCM", length:256 }, false, ["encrypt", "decrypt"]
  );
}
function getSecretRecords() {
  try {
    const records = JSON.parse(localStorage.getItem(SECRET_STORAGE_KEY) || "[]");
    return Array.isArray(records) ? records.filter(item => item && item.id && item.salt && item.iv && item.ciphertext) : [];
  } catch { return []; }
}
function saveSecretRecords(records) {
  localStorage.setItem(SECRET_STORAGE_KEY, JSON.stringify(records));
}
function renderSecretList() {
  const list = document.getElementById("secretList");
  list.innerHTML = "";
  const records = getSecretRecords();
  if (!records.length) {
    const empty = document.createElement("p");
    empty.className = "secret-empty";
    empty.textContent = "Пока здесь нет запечатанных желаний.";
    list.appendChild(empty);
    return;
  }
  records.forEach(record => {
    const card = document.createElement("article");
    card.className = "secret-item";
    const top = document.createElement("div");
    top.className = "secret-item-top";
    const owner = document.createElement("span");
    owner.textContent = record.owner || "Личное желание";
    const lock = document.createElement("span");
    lock.textContent = "Зашифровано · ✦";
    top.append(owner, lock);
    const date = document.createElement("p");
    date.className = "secret-date";
    date.textContent = record.createdAt ? new Date(record.createdAt).toLocaleDateString("ru-RU") : "";
    const unlockForm = document.createElement("form");
    unlockForm.className = "secret-unlock";
    const password = document.createElement("input");
    password.type = "password";
    password.placeholder = "Пароль для открытия";
    password.autocomplete = "current-password";
    password.required = true;
    const open = document.createElement("button");
    open.type = "submit";
    open.className = "quiet";
    open.textContent = "Открыть";
    const feedback = document.createElement("p");
    feedback.className = "secret-feedback";
    const revealed = document.createElement("p");
    revealed.className = "secret-revealed";
    revealed.hidden = true;
    const lockAgain = document.createElement("button");
    lockAgain.type = "button";
    lockAgain.className = "quiet";
    lockAgain.textContent = "Снова запечатать";
    lockAgain.hidden = true;
    lockAgain.addEventListener("click", () => {
      revealed.textContent = "";
      revealed.hidden = true;
      lockAgain.hidden = true;
      unlockForm.hidden = false;
      feedback.textContent = "Желание снова запечатано на экране.";
    });
    unlockForm.append(password, open);
    unlockForm.addEventListener("submit", async event => {
      event.preventDefault();
      open.disabled = true;
      feedback.textContent = "Проверяем пароль…";
      try {
        const key = await deriveSecretKey(password.value, base64ToBytes(record.salt));
        const plain = await crypto.subtle.decrypt(
          { name:"AES-GCM", iv:base64ToBytes(record.iv) }, key, base64ToBytes(record.ciphertext)
        );
        revealed.textContent = decoder.decode(plain);
        revealed.hidden = false;
        lockAgain.hidden = false;
        unlockForm.hidden = true;
        password.value = "";
        feedback.textContent = "";
      } catch {
        feedback.textContent = "Не удалось открыть. Проверьте пароль.";
        password.select();
      } finally { open.disabled = false; }
    });
    card.append(top, date, unlockForm, feedback, revealed, lockAgain);
    list.appendChild(card);
  });
}

function showScreen(name) {
  if (name !== "secrets") {
    document.querySelectorAll(".secret-revealed").forEach(node => { node.textContent = ""; node.hidden = true; });
  }
  Object.values(screens).forEach(s => s.classList.remove("active"));
  screens[name].classList.add("active");
}
function loadSaved() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    wishes = Array.isArray(parsed) ? parsed.filter(x => typeof x === "string" && x.trim()) : [];
  } catch { wishes = []; }
}
function save() { localStorage.setItem(STORAGE_KEY, JSON.stringify(wishes)); }
function updateEntryInfo() {
  document.getElementById("entryCounter").textContent = `Желание ${wishes.length + 1}`;
  document.getElementById("savedCount").textContent = wishes.length ? `Уже сохранено: ${wishes.length}` : "Пока ни одного желания";
}
function finishEntry() {
  const input = document.getElementById("wishInput");
  const draft = input.value.trim();
  if (draft) wishes.push(draft);
  if (!wishes.length) {
    input.focus();
    input.setCustomValidity("Добавьте хотя бы одно желание, чтобы начать презентацию.");
    input.reportValidity();
    input.setCustomValidity("");
    return;
  }
  save();
  currentSlide = 0;
  showScreen("showcase");
  renderSlide();
}

function findTheme(wish) {
  const text = wish.toLowerCase().replace(/ё/g, "е");
  return themes.find(theme => theme.terms.some(term => text.includes(term.replace(/ё/g, "е")))) || null;
}
async function searchCommons(query) {
  const endpoint = "https://commons.wikimedia.org/w/api.php";
  const params = new URLSearchParams({
    action:"query", generator:"search", gsrsearch:`${query} filetype:bitmap`,
    gsrnamespace:"6", gsrlimit:"12", prop:"imageinfo",
    iiprop:"url|extmetadata", iiurlwidth:"2200", format:"json", origin:"*"
  });
  const response = await fetch(`${endpoint}?${params.toString()}`);
  if (!response.ok) throw new Error("Image search unavailable");
  const data = await response.json();
  const pages = Object.values(data.query?.pages || {});
  const usable = pages.map(page => {
    const info = page.imageinfo?.[0];
    if (!info?.thumburl) return null;
    const meta = info.extmetadata || {};
    const strip = value => value?.value?.replace(/<[^>]*>/g, "").trim() || "";
    return {
      url: info.thumburl,
      credit: [strip(meta.Artist), strip(meta.LicenseShortName)].filter(Boolean).join(" · "),
      title: page.title?.replace(/^File:/, "") || "Wikimedia Commons"
    };
  }).filter(Boolean);
  if (!usable.length) throw new Error("No matching images");
  return usable;
}
async function getImageForWish(wish, index) {
  if (imageCache.has(wish)) return imageCache.get(wish);
  const theme = findTheme(wish);
  const fallback = theme?.fallback || generalFallbacks[index % generalFallbacks.length];
  const query = theme?.query || wish.trim().split(/\s+/).slice(0, 7).join(" ");
  try {
    const results = await searchCommons(query);
    // Первый результат часто бывает иллюстрацией или схемой, поэтому выбираем из первых нескольких.
    const chosen = results[Math.min(1, results.length - 1)];
    const result = { url: chosen.url, credit: chosen.credit ? `${chosen.title} — ${chosen.credit}` : chosen.title };
    imageCache.set(wish, result);
    return result;
  } catch {
    const result = { url: fallback, credit: "Фоновое изображение Unsplash" };
    imageCache.set(wish, result);
    return result;
  }
}
async function renderSlide() {
  if (!wishes.length) return;
  const wish = wishes[currentSlide];
  const backdrop = document.getElementById("slideBackdrop");
  const credit = document.getElementById("photoCredit");
  const token = ++imageToken;
  backdrop.classList.remove("loaded");
  document.getElementById("slideWish").textContent = wish;
  document.getElementById("slideNumber").textContent = `${String(currentSlide + 1).padStart(2, "0")} / ${String(wishes.length).padStart(2, "0")}`;
  document.getElementById("slideLabel").textContent = "OUR NEXT CHAPTER";
  document.getElementById("prevBtn").disabled = currentSlide === 0;
  document.getElementById("nextBtn").textContent = currentSlide === wishes.length - 1 ? "✦" : "→";
  document.getElementById("prevBtn").style.opacity = currentSlide === 0 ? ".35" : "1";
  document.getElementById("dots").innerHTML = "";
  wishes.forEach((_, i) => {
    const dot = document.createElement("button");
    dot.className = "dot" + (i === currentSlide ? " active" : "");
    dot.setAttribute("aria-label", `Слайд ${i + 1}`);
    dot.addEventListener("click", () => { currentSlide = i; renderSlide(); });
    document.getElementById("dots").appendChild(dot);
  });
  document.getElementById("endMessage").classList.remove("visible");
  credit.textContent = "Подбираем изображение…";
  const result = await getImageForWish(wish, currentSlide);
  if (token !== imageToken) return;
  const img = new Image();
  img.onload = () => {
    if (token !== imageToken) return;
    backdrop.style.backgroundImage = `url("${result.url}")`;
    requestAnimationFrame(() => backdrop.classList.add("loaded"));
    credit.textContent = result.credit;
  };
  img.onerror = () => {
    if (token !== imageToken) return;
    backdrop.style.backgroundImage = `linear-gradient(135deg,#30264c,#172d48)`;
    backdrop.classList.add("loaded");
    credit.textContent = "Не удалось загрузить фотографию";
  };
  img.src = result.url;
}
function nextSlide() {
  if (currentSlide < wishes.length - 1) { currentSlide++; renderSlide(); }
  else document.getElementById("endMessage").classList.add("visible");
}
function previousSlide() {
  if (currentSlide > 0) { currentSlide--; renderSlide(); }
}

document.getElementById("startBtn").addEventListener("click", () => {
  loadSaved(); updateEntryInfo();
  document.getElementById("wishInput").value = "";
  showScreen("entry"); document.getElementById("wishInput").focus();
});
document.getElementById("wishForm").addEventListener("submit", e => {
  e.preventDefault();
  const input = document.getElementById("wishInput");
  const value = input.value.trim();
  if (!value) { input.focus(); return; }
  wishes.push(value); save(); input.value = ""; updateEntryInfo(); input.focus();
});
document.getElementById("finishBtn").addEventListener("click", finishEntry);
document.getElementById("entryBack").addEventListener("click", () => showScreen("welcome"));
document.getElementById("prevBtn").addEventListener("click", previousSlide);
document.getElementById("nextBtn").addEventListener("click", nextSlide);
document.getElementById("restartBtn").addEventListener("click", () => {
  document.getElementById("endMessage").classList.remove("visible");
  updateEntryInfo(); document.getElementById("wishInput").value = ""; showScreen("entry");
});
document.getElementById("againBtn").addEventListener("click", () => { currentSlide = 0; renderSlide(); });
document.addEventListener("keydown", e => {
  if (!screens.showcase.classList.contains("active") || document.getElementById("endMessage").classList.contains("visible")) return;
  if (e.key === "ArrowRight" || e.key === " ") { e.preventDefault(); nextSlide(); }
  if (e.key === "ArrowLeft") { e.preventDefault(); previousSlide(); }
});
document.getElementById("openSecretsBtn").addEventListener("click", () => {
  document.getElementById("secretForm").reset();
  document.getElementById("secretStatus").textContent = "";
  renderSecretList();
  showScreen("secrets");
});
document.getElementById("secretsBack").addEventListener("click", () => showScreen("welcome"));
document.getElementById("secretForm").addEventListener("submit", async event => {
  event.preventDefault();
  const owner = document.getElementById("secretOwner").value;
  const password = document.getElementById("secretPassword").value;
  const wish = document.getElementById("secretWish").value.trim();
  const status = document.getElementById("secretStatus");
  const button = document.getElementById("saveSecretBtn");
  if (password.length < 8 || !wish) return;
  if (!window.crypto?.subtle) {
    status.textContent = "Шифрование недоступно в этом браузере. Откройте сайт через HTTPS (GitHub Pages подходит).";
    return;
  }
  button.disabled = true;
  status.textContent = "Шифруем и сохраняем…";
  try {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await deriveSecretKey(password, salt);
    const ciphertext = await crypto.subtle.encrypt({ name:"AES-GCM", iv }, key, encoder.encode(wish));
    const records = getSecretRecords();
    records.unshift({
      id:crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`,
      owner, createdAt:new Date().toISOString(), salt:bytesToBase64(salt),
      iv:bytesToBase64(iv), ciphertext:bytesToBase64(new Uint8Array(ciphertext))
    });
    saveSecretRecords(records);
    document.getElementById("secretForm").reset();
    status.textContent = "Готово. Желание зашифровано — пароль сохраните в надёжном месте.";
    renderSecretList();
  } catch (error) {
    status.textContent = error?.name === "QuotaExceededError" ? "В браузере закончилось место для хранения." : "Не удалось сохранить желание. Попробуйте ещё раз.";
  } finally { button.disabled = false; }
});

// Музыкальный плеер. Аудиофайлы пользователь добавляет в папку music/.
const music = document.getElementById("backgroundMusic");
const trackSelect = document.getElementById("trackSelect");
const musicStatus = document.getElementById("musicStatus");
const playMusicBtn = document.getElementById("playMusicBtn");
const pauseMusicBtn = document.getElementById("pauseMusicBtn");
music.volume = 0.35;
music.src = trackSelect.value;
trackSelect.addEventListener("change", () => {
  const wasPlaying = !music.paused;
  music.src = trackSelect.value;
  music.load();
  musicStatus.textContent = "Выбран: " + trackSelect.options[trackSelect.selectedIndex].text;
  if (wasPlaying) music.play().catch(() => {
    musicStatus.textContent = "Не удалось запустить трек. Проверьте, что аудиофайл добавлен в папку music/.";
  });
});
playMusicBtn.addEventListener("click", () => {
  music.play().then(() => {
    musicStatus.textContent = "Сейчас играет: " + trackSelect.options[trackSelect.selectedIndex].text;
  }).catch(() => {
    musicStatus.textContent = "Файл не найден. Добавьте выбранный MP3 в папку music/.";
  });
});
pauseMusicBtn.addEventListener("click", () => {
  music.pause();
  musicStatus.textContent = "Музыка на паузе";
});
document.getElementById("musicVolume").addEventListener("input", event => {
  music.volume = Number(event.target.value);
});
music.addEventListener("ended", () => { musicStatus.textContent = "Трек завершён"; });

// Баночка каждый раз соединяет случайное поздравление с новым пожеланием.
const jarGreetings = [
  "Пусть ваш следующий год будет наполнен светом, нежностью и маленькими чудесами.",
  "Желаю, чтобы вы чаще ловили себя на мысли: «Как же хорошо, что мы есть друг у друга!»",
  "Пусть впереди будет целая коллекция моментов, которые захочется вспоминать снова и снова.",
  "Пусть каждый новый месяц приносит вам повод улыбнуться, обняться и сказать друг другу важные слова.",
  "Желаю, чтобы рядом всегда было тепло, спокойно и по-настоящему счастливо."
];
const jarWishes = [
  "Желаю вам в следующем году увидеть вместе новое красивое место и сохранить оттуда самые тёплые воспоминания. ✈️",
  "Желаю вам в следующем году чаще устраивать спонтанные свидания и маленькие приключения. 💫",
  "Желаю вам в следующем году встретить хотя бы один невероятный рассвет вдвоём. 🌅",
  "Желаю вам в следующем году исполнить одну большую общую мечту. ✨",
  "Желаю вам в следующем году больше уютных вечеров, долгих разговоров и объятий без повода. 🕯️",
  "Желаю вам в следующем году открыть для себя новое совместное увлечение. 🎨",
  "Желаю вам в следующем году чаще путешествовать, смеяться и собирать истории, понятные только вам двоим. 🌍",
  "Желаю вам в следующем году беречь друг друга, поддерживать и становиться ещё ближе. 🤍",
  "Желаю вам в следующем году наполнить фотоальбом счастливыми моментами и неожиданными радостями. 📸",
  "Желаю вам в следующем году однажды посмотреть друг на друга и понять: это был по-настоящему прекрасный год. 💜"
];
let previousJarGreeting = -1;
let previousJarWish = -1;
function randomDifferentIndex(length, previous) {
  if (length < 2) return 0;
  let next;
  do { next = Math.floor(Math.random() * length); } while (next === previous);
  return next;
}
function drawJarWish() {
  previousJarGreeting = randomDifferentIndex(jarGreetings.length, previousJarGreeting);
  previousJarWish = randomDifferentIndex(jarWishes.length, previousJarWish);
  document.getElementById("jarGreeting").textContent = jarGreetings[previousJarGreeting];
  document.getElementById("jarWish").textContent = jarWishes[previousJarWish];
  document.getElementById("jarResult").classList.remove("visible");
  requestAnimationFrame(() => document.getElementById("jarResult").classList.add("visible"));
}
const jarOverlay = document.getElementById("wishJar");
document.getElementById("openJarBtn").addEventListener("click", () => {
  jarOverlay.classList.add("visible");
  jarOverlay.setAttribute("aria-hidden", "false");
});
document.getElementById("closeJarBtn").addEventListener("click", () => {
  jarOverlay.classList.remove("visible");
  jarOverlay.setAttribute("aria-hidden", "true");
});
document.getElementById("drawWishBtn").addEventListener("click", drawJarWish);
jarOverlay.addEventListener("click", event => {
  if (event.target === jarOverlay) {
    jarOverlay.classList.remove("visible");
    jarOverlay.setAttribute("aria-hidden", "true");
  }
});

loadSaved();


// Дополнительные разделы «Наша маленькая вселенная».
const MEMORY_KEY = "our-dream-year-memories-v1";
const LETTER_KEY = "our-dream-year-future-letter-v1";
function readLocalArray(key) {
  try { const value = JSON.parse(localStorage.getItem(key) || "[]"); return Array.isArray(value) ? value : []; }
  catch { return []; }
}
function showHome() { showScreen("welcome"); }
document.querySelectorAll("[data-home]").forEach(button => button.addEventListener("click", showHome));
document.querySelectorAll("[data-open]").forEach(button => button.addEventListener("click", () => {
  const target = button.dataset.open;
  if (target === "secrets") {
    document.getElementById("secretForm").reset();
    document.getElementById("secretStatus").textContent = "";
    renderSecretList();
  }
  if (target === "showcase") {
    loadSaved();
    if (!wishes.length) { showScreen("entry"); updateEntryInfo(); return; }
    currentSlide = 0; renderSlide();
  }
  if (target === "memories") renderMemories();
  if (target === "letter") renderLetterVault();
  showScreen(target);
}));

// Intro: мягкое появление главного экрана и звёздный фон.
const starLayer = document.querySelector(".stars");
if (starLayer) {
  for (let i = 0; i < 42; i++) {
    const star = document.createElement("i");
    star.className = "twinkle-star";
    star.style.left = `${(i * 37 + 11) % 100}%`;
    star.style.top = `${(i * 61 + 7) % 100}%`;
    star.style.animationDelay = `${(i % 9) * -.43}s`;
    starLayer.appendChild(star);
  }
}

// Защищённый фотоальбом: AES-256-GCM + PBKDF2-SHA-256.
// Заранее подготовленные фотографии лежат в encrypted-photos.json только в шифрованном виде.
const ALBUM_LOCAL_KEY = "our-dream-year-encrypted-memories-v2";
const ALBUM_DELETED_KEY = "our-dream-year-deleted-memory-ids-v1";
const LEGACY_MEMORY_KEY = "our-dream-year-memories-v1";
const ALBUM_ITERATIONS = 310000;
let albumKey = null;
let albumPasswordInMemory = "";
let albumManifest = null;
let decryptedMemories = [];
let selectedMemoryImage = "";
const memoryPhoto = document.getElementById("memoryPhoto");

function albumB64(bytes) {
  let binary = ""; bytes.forEach(byte => binary += String.fromCharCode(byte)); return btoa(binary);
}
function albumUnB64(value) { return Uint8Array.from(atob(value), c => c.charCodeAt(0)); }
async function deriveAlbumKey(password, salt) {
  const material = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({name:"PBKDF2", salt, iterations:ALBUM_ITERATIONS, hash:"SHA-256"}, material, {name:"AES-GCM", length:256}, false, ["encrypt","decrypt"]);
}
async function encryptAlbumValue(value, key) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({name:"AES-GCM", iv}, key, encoder.encode(JSON.stringify(value)));
  return {iv:albumB64(iv), data:albumB64(new Uint8Array(data))};
}
async function decryptAlbumValue(record, key) {
  const plain = await crypto.subtle.decrypt({name:"AES-GCM", iv:albumUnB64(record.iv)}, key, albumUnB64(record.data));
  return JSON.parse(decoder.decode(plain));
}
async function encryptLocalMemory(value, password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await deriveAlbumKey(password, salt);
  const encrypted = await encryptAlbumValue(value, key);
  return {id:value.id, salt:albumB64(salt), iv:encrypted.iv, data:encrypted.data};
}
async function decryptLocalMemory(record, password) {
  const key = await deriveAlbumKey(password, albumUnB64(record.salt));
  return decryptAlbumValue(record, key);
}
function getDeletedMemoryIds() { try { const ids = JSON.parse(localStorage.getItem(ALBUM_DELETED_KEY) || "[]"); return Array.isArray(ids) ? ids : []; } catch { return []; } }
function getEncryptedLocalMemories() {
  try { const list = JSON.parse(localStorage.getItem(ALBUM_LOCAL_KEY) || "[]"); return Array.isArray(list) ? list : []; }
  catch { return []; }
}
async function loadAlbumManifest() {
  const response = await fetch(`encrypted-photos.json?v=${Date.now()}`, {cache:"no-store"});
  if (!response.ok) throw new Error("Не найден encrypted-photos.json. Создайте его с помощью photo-encryptor.html и добавьте в корень сайта.");
  const manifest = await response.json();
  if (manifest.version !== 1 || !manifest.salt || !manifest.check || !Array.isArray(manifest.photos)) throw new Error("Файл encrypted-photos.json имеет неверный формат.");
  return manifest;
}
async function unlockAlbum(password) {
  const manifest = await loadAlbumManifest();
  const key = await deriveAlbumKey(password, albumUnB64(manifest.salt));
  let check;
  try { check = await decryptAlbumValue(manifest.check, key); } catch { throw new Error("Неверный пароль. Проверьте раскладку и общий пароль."); }
  if (check !== "our-dream-year-album-check-v1") throw new Error("Неверный пароль.");
  decryptedMemories = [];
  const deletedIds = new Set(getDeletedMemoryIds());
  for (const photo of manifest.photos) { const item = await decryptAlbumValue(photo, key); if (!deletedIds.has(item.id)) decryptedMemories.push(item); }

  // Локальные новые записи также хранятся только в зашифрованном виде.
  const localEncrypted = getEncryptedLocalMemories();
  for (const item of localEncrypted) {
    try { const plain = await decryptLocalMemory(item, password); if (!deletedIds.has(plain.id)) decryptedMemories.push(plain); } catch { /* повреждённая/чужая запись не открывается */ }
  }
  // Миграция старых локальных записей из прежней незашифрованной версии.
  const legacy = (() => { try { return JSON.parse(localStorage.getItem(LEGACY_MEMORY_KEY) || "[]"); } catch { return []; } })();
  if (Array.isArray(legacy) && legacy.length) {
    const migrated = [];
    for (const item of legacy) migrated.push(await encryptLocalMemory(item, password));
    localStorage.setItem(ALBUM_LOCAL_KEY, JSON.stringify([...localEncrypted, ...migrated]));
    localStorage.removeItem(LEGACY_MEMORY_KEY);
    decryptedMemories.push(...legacy.filter(item => !deletedIds.has(item.id)));
  }
  albumManifest = manifest; albumKey = key; albumPasswordInMemory = password;
  document.getElementById("albumLock").hidden = true;
  document.getElementById("albumContent").hidden = false;
  document.getElementById("albumStatus").textContent = "";
  renderMemories();
}
function lockAlbum() {
  albumKey = null; albumPasswordInMemory = ""; albumManifest = null;
  decryptedMemories = []; selectedMemoryImage = "";
  document.getElementById("albumUnlockForm").reset();
  document.getElementById("albumContent").hidden = true;
  document.getElementById("albumLock").hidden = false;
  document.getElementById("memoryGallery").replaceChildren();
  document.getElementById("memoryForm").reset();
  document.getElementById("memoryFileName").textContent = "Фотография необязательна";
}
document.getElementById("albumUnlockForm").addEventListener("submit", async event => {
  event.preventDefault();
  const status = document.getElementById("albumStatus");
  const button = event.submitter;
  if (button) { button.disabled = true; button.textContent = "Открываем…"; }
  status.textContent = "Проверяем пароль и расшифровываем фотографии…";
  try { await unlockAlbum(document.getElementById("albumPassword").value); }
  catch (error) { status.textContent = error.message || "Не удалось открыть альбом. Проверьте пароль и файл encrypted-photos.json."; }
  finally { if (button) { button.disabled = false; button.textContent = "Открыть фотоальбом ♡"; } }
});
document.getElementById("lockAlbumBtn").addEventListener("click", lockAlbum);

memoryPhoto.addEventListener("change", async () => {
  const file = memoryPhoto.files?.[0];
  if (!file) { selectedMemoryImage = ""; document.getElementById("memoryFileName").textContent = "Фотография необязательна"; return; }
  if (!file.type.startsWith("image/")) return;
  document.getElementById("memoryFileName").textContent = "Подготавливаем фотографию…";
  try { selectedMemoryImage = await resizeImage(file, 1000, .78); document.getElementById("memoryFileName").textContent = `Добавлено: ${file.name}`; }
  catch { selectedMemoryImage = ""; document.getElementById("memoryFileName").textContent = "Не удалось обработать фото. Попробуйте другое."; }
});
function resizeImage(file, maxSide, quality) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader(); reader.onerror = reject;
    reader.onload = () => {
      const img = new Image(); img.onerror = reject;
      img.onload = () => {
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas"); canvas.width = Math.round(img.width * scale); canvas.height = Math.round(img.height * scale);
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        // Повторное кодирование через canvas удаляет EXIF-метаданные исходника.
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}
document.getElementById("memoryForm").addEventListener("submit", async event => {
  event.preventDefault();
  if (!albumPasswordInMemory) return;
  const item = {
    id: `${Date.now()}-${Math.random()}`,
    title: document.getElementById("memoryTitle").value.trim(),
    date: document.getElementById("memoryDate").value,
    note: document.getElementById("memoryNote").value.trim(),
    image: selectedMemoryImage,
    createdAt: new Date().toISOString()
  };
  const submit = event.submitter;
  if (submit) { submit.disabled = true; submit.textContent = "Шифруем…"; }
  try {
    const encrypted = await encryptLocalMemory(item, albumPasswordInMemory);
    const records = getEncryptedLocalMemories(); records.unshift(encrypted);
    localStorage.setItem(ALBUM_LOCAL_KEY, JSON.stringify(records));
    decryptedMemories.unshift(item);
    event.target.reset(); selectedMemoryImage = "";
    document.getElementById("memoryFileName").textContent = "Фотография необязательна";
    renderMemories();
  } catch { alert("Не удалось сохранить зашифрованное воспоминание. Возможно, в браузере закончилось место."); }
  finally { if (submit) { submit.disabled = false; submit.textContent = "Сохранить воспоминание ✦"; } }
});
// Кинематографическое слайд-шоу фотографий с персональными подписями и финальным посланием.
let memorySlides = [];
let memorySlideIndex = 0;
function openMemorySlideshow() {
  memorySlides = decryptedMemories.filter(item => item.image);
  if (!memorySlides.length) { alert("В альбоме пока нет фотографий для просмотра."); return; }
  memorySlideIndex = 0;
  document.getElementById("memorySlideshow").hidden = false;
  document.body.classList.add("memory-show-open");
  renderMemorySlide();
}
function renderMemorySlide() {
  const content = document.getElementById("memorySlideContent");
  content.replaceChildren();
  const item = memorySlides[memorySlideIndex];
  if (!item) {
    const ending = document.createElement("div"); ending.className = "memory-show-ending";
    const title = document.createElement("h2"); title.textContent = "У нас только всё начинается…";
    const chinese = document.createElement("div"); chinese.className = "memory-chinese"; chinese.textContent = "我爱你 ❤️";
    const roman = document.createElement("p"); roman.textContent = "Wǒ ài nǐ";
    const small = document.createElement("p"); small.textContent = "И впереди у нас ещё столько прекрасного.";
    ending.append(title, chinese, roman, small); content.append(ending);
    document.getElementById("memorySlideCount").textContent = "♡";
    document.getElementById("prevMemorySlide").hidden = false;
    document.getElementById("nextMemorySlide").textContent = "К фотографиям ↺";
    return;
  }
  const img = document.createElement("img"); img.src = item.image; img.alt = item.title || "Наше воспоминание";
  const copy = document.createElement("div"); copy.className = "memory-slide-copy";
  const title = document.createElement("h2"); title.textContent = item.title || "Наш момент";
  const note = document.createElement("p"); note.textContent = item.note || "Этот момент навсегда останется с нами. ♡";
  const date = document.createElement("time"); date.textContent = item.date ? new Date(`${item.date}T12:00:00`).toLocaleDateString("ru-RU") : "";
  copy.append(title, note, date); content.append(img, copy);
  document.getElementById("memorySlideCount").textContent = `${memorySlideIndex + 1} / ${memorySlides.length}`;
  document.getElementById("prevMemorySlide").hidden = memorySlideIndex === 0;
  document.getElementById("nextMemorySlide").textContent = memorySlideIndex === memorySlides.length - 1 ? "Финальное послание ♡" : "Далее →";
}
function closeMemorySlideshow() {
  document.getElementById("memorySlideshow").hidden = true;
  document.body.classList.remove("memory-show-open");
  document.getElementById("memorySlideContent").replaceChildren();
}
document.getElementById("startMemoryShow").addEventListener("click", openMemorySlideshow);
document.getElementById("closeMemoryShow").addEventListener("click", closeMemorySlideshow);
document.getElementById("prevMemorySlide").addEventListener("click", () => { if (memorySlideIndex > 0) { memorySlideIndex--; renderMemorySlide(); } });
document.getElementById("nextMemorySlide").addEventListener("click", () => {
  if (memorySlideIndex < memorySlides.length) { memorySlideIndex++; renderMemorySlide(); }
  else { memorySlideIndex = 0; renderMemorySlide(); }
});

function renderMemories() {
  const gallery = document.getElementById("memoryGallery"); gallery.innerHTML = "";
  if (!decryptedMemories.length) {
    const empty = document.createElement("p"); empty.className = "form-hint";
    empty.textContent = "Здесь пока пусто. Добавьте ваше первое воспоминание ♡"; gallery.appendChild(empty); return;
  }
  decryptedMemories.forEach(item => {
    const card = document.createElement("article"); card.className = "memory-card";
    if (item.image) { const image = document.createElement("img"); image.src = item.image; image.alt = item.title || "Наше воспоминание"; card.appendChild(image); }
    const content = document.createElement("div"); content.className = "memory-copy";
    const title = document.createElement("h3"); title.textContent = item.title || "Наш момент";
    const date = document.createElement("time"); date.textContent = item.date ? new Date(`${item.date}T12:00:00`).toLocaleDateString("ru-RU") : "Особенный момент";
    const note = document.createElement("p"); note.textContent = item.note || "Момент, который хочется сохранить.";
    const remove = document.createElement("button"); remove.className = "memory-delete"; remove.textContent = "Удалить";
    remove.addEventListener("click", () => {
      if (!confirm("Удалить это воспоминание?")) return;
      const deleted = new Set(getDeletedMemoryIds()); deleted.add(item.id); localStorage.setItem(ALBUM_DELETED_KEY, JSON.stringify([...deleted]));
      const index = decryptedMemories.findIndex(x => x.id === item.id);
      if (index >= 0) decryptedMemories.splice(index, 1);
      const local = getEncryptedLocalMemories().filter(x => x.id !== item.id);
      localStorage.setItem(ALBUM_LOCAL_KEY, JSON.stringify(local));
      renderMemories();
    });
    content.append(title, date, note, remove); card.appendChild(content); gallery.appendChild(card);
  });
}

// Письмо в будущее. До выбранной даты интерфейс не показывает текст письма.
document.getElementById("letterDate").min = new Date().toISOString().slice(0, 10);
document.getElementById("letterForm").addEventListener("submit", event => {
  event.preventDefault();
  const date = document.getElementById("letterDate").value;
  if (!date) return;
  const letters = readLocalArray(LETTER_KEY);
  letters.unshift({
    id: `${Date.now()}-${Math.random()}`,
    title: document.getElementById("letterTitle").value.trim(),
    date,
    text: document.getElementById("letterText").value.trim(),
    createdAt: new Date().toISOString()
  });
  localStorage.setItem(LETTER_KEY, JSON.stringify(letters));
  event.target.reset(); document.getElementById("letterStatus").textContent = "Письмо запечатано. Возвращайтесь в выбранный день ♡";
  document.getElementById("letterDate").min = new Date().toISOString().slice(0, 10);
  renderLetterVault();
});
function renderLetterVault() {
  const vault = document.getElementById("letterVault"); vault.innerHTML = "";
  const letters = readLocalArray(LETTER_KEY);
  if (!letters.length) { const p = document.createElement("p"); p.className = "form-hint"; p.textContent = "Ваше первое письмо в будущее ещё впереди."; vault.appendChild(p); return; }
  letters.forEach(letter => {
    const card = document.createElement("article"); card.className = "letter-card";
    const title = document.createElement("h3"); title.textContent = letter.title;
    const date = document.createElement("p"); date.className = "form-hint";
    const openDate = new Date(`${letter.date}T00:00:00`);
    const canOpen = new Date().setHours(0,0,0,0) >= openDate.getTime();
    date.textContent = canOpen ? `Письмо ждёт вас · ${openDate.toLocaleDateString("ru-RU")}` : `Запечатано до ${openDate.toLocaleDateString("ru-RU")}`;
    const reveal = document.createElement("button"); reveal.className = "quiet"; reveal.textContent = canOpen ? "Открыть письмо" : "Пока запечатано"; reveal.disabled = !canOpen;
    const body = document.createElement("p"); body.className = "letter-body"; body.hidden = true; body.textContent = letter.text;
    reveal.addEventListener("click", () => { body.hidden = !body.hidden; reveal.textContent = body.hidden ? "Снова закрыть" : "Снова запечатать"; });
    card.append(title, date, reveal, body); vault.appendChild(card);
  });
}

// Колесо приключений.
const dateIdeas = [
  "Устроить домашнее свидание при свечах 🕯️", "Встретить рассвет вместе 🌅", "Приготовить новое блюдо вдвоём 🍝",
  "Отправиться на прогулку без маршрута 🌙", "Устроить вечер любимых фильмов и пледа 🎬", "Сходить в место, где вы ещё не были 🗺️",
  "Сделать друг другу маленькие сюрпризы 🎁", "Устроить пикник — даже дома 🧺", "Выбрать песню и потанцевать на кухне 💃",
  "Оставить телефоны и посвятить вечер только друг другу 🤍", "Сфотографировать десять красивых мелочей за день 📸", "Написать друг другу по три желания ✨"
];
let wheelBusy = false;
document.getElementById("spinWheelBtn").addEventListener("click", () => {
  if (wheelBusy) return;
  wheelBusy = true;
  const disc = document.getElementById("wheelDisc");
  const button = document.getElementById("spinWheelBtn");
  button.disabled = true;
  const turns = 5 + Math.floor(Math.random() * 4);
  const angle = turns * 360 + Math.floor(Math.random() * 360);
  disc.style.transform = `rotate(${angle}deg)`;
  document.getElementById("wheelResult").textContent = "Колесо выбирает ваше приключение…";
  setTimeout(() => {
    document.getElementById("wheelResult").textContent = dateIdeas[Math.floor(Math.random() * dateIdeas.length)];
    button.disabled = false; wheelBusy = false;
  }, 4200);
});

// Переход на главную из заставки и сохранение исходной логики списка желаний.
