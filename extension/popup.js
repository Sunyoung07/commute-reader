// Commute Reader Keep — popup script.
// 현재 탭 URL → POST /api/keep (Vercel cookie 자동 attach via credentials:include).
// 인증은 사용자가 웹 앱에 로그인한 상태로 cookie 의존.

const API_BASE = "https://commute-reader.vercel.app";

const titleEl = document.getElementById("title");
const urlEl = document.getElementById("url");
const saveBtn = document.getElementById("save");
const openWebBtn = document.getElementById("open-web");
const messageEl = document.getElementById("message");
const faviconEl = document.getElementById("favicon");
const faviconImgEl = document.getElementById("favicon-img");

let currentUrl = "";

function showMessage(text, type) {
  messageEl.className = "message " + type;
  messageEl.textContent = text;
  messageEl.classList.remove("hidden");
}

function isInvalidUrl(url) {
  if (!url) return true;
  // chrome 내부 페이지·extension·about: 등은 제외
  return /^(chrome|chrome-extension|about|file|edge|opera):/.test(url);
}

function getHostname(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

// Google s2 favicon — 서비스 SourceDot과 동일 패턴
function setFavicon(url) {
  try {
    const hostname = new URL(url).hostname;
    const src = `https://www.google.com/s2/favicons?domain=${hostname}&sz=64`;
    faviconImgEl.src = src;
    faviconImgEl.onerror = () => {
      // 실패 시 tang fallback — 호스트명 첫 글자
      faviconImgEl.remove();
      faviconEl.classList.add("fallback");
      faviconEl.textContent = hostname.charAt(0).toUpperCase();
    };
  } catch {
    faviconImgEl.remove();
    faviconEl.classList.add("fallback");
    faviconEl.textContent = "·";
  }
}

async function loadCurrentTab() {
  const [tab] = await chrome.tabs.query({
    active: true,
    currentWindow: true,
  });
  currentUrl = tab?.url || "";
  titleEl.classList.remove("skeleton");
  titleEl.textContent = tab?.title || "(제목 없음)";
  urlEl.textContent = currentUrl ? getHostname(currentUrl) : "";

  if (isInvalidUrl(currentUrl)) {
    saveBtn.disabled = true;
    faviconEl.classList.add("fallback");
    faviconImgEl.remove();
    faviconEl.textContent = "·";
    showMessage("이 페이지는 키핑할 수 없어요 (브라우저 내부 페이지).", "warn");
    return;
  }

  setFavicon(currentUrl);
}

async function handleSave() {
  if (isInvalidUrl(currentUrl)) return;

  saveBtn.disabled = true;
  saveBtn.innerHTML = '<span class="spinner"></span>추가 중...';
  messageEl.classList.add("hidden");

  try {
    const res = await fetch(API_BASE + "/api/keep", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: currentUrl }),
    });
    const json = await res.json().catch(() => ({}));

    messageEl.classList.remove("hidden");

    if (res.ok) {
      if (json.softWarning) {
        showMessage(
          "추가됐어요! 곧 큐 한도(15)예요. 다음 이동 때 큐레이션 돌려보세요.",
          "warn"
        );
      } else {
        showMessage("Keep에 추가됐어요.", "success");
      }
      return;
    }

    const code = json.error?.code;
    if (res.status === 401) {
      showMessage(
        '로그인이 필요해요. 아래 "웹 앱 열기"로 로그인 후 다시 시도하세요.',
        "info"
      );
    } else if (code === "KEEP_LIMIT_REACHED") {
      showMessage(
        "큐가 가득 찼어요. 웹 앱에서 큐레이션을 먼저 진행하세요.",
        "warn"
      );
    } else if (code === "DUPLICATE_KEEP") {
      showMessage("이미 큐에 저장된 URL이에요.", "info");
    } else {
      showMessage(json.error?.message || "추가에 실패했어요.", "error");
    }
  } catch (err) {
    console.error(err);
    messageEl.classList.remove("hidden");
    showMessage("네트워크 오류 — 인터넷 연결 또는 로그인 상태 확인", "error");
  } finally {
    saveBtn.disabled = false;
    saveBtn.textContent = "Keep에 추가";
  }
}

function handleOpenWeb() {
  chrome.tabs.create({ url: API_BASE + "/keep" });
}

saveBtn.addEventListener("click", handleSave);
openWebBtn.addEventListener("click", handleOpenWeb);
loadCurrentTab();
