const DEFAULT_AVATAR = `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(`
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#d7d2c7"/>
        <stop offset="1" stop-color="#a7b8b5"/>
      </linearGradient>
    </defs>
    <rect width="400" height="400" fill="url(#bg)"/>
    <circle cx="200" cy="155" r="76" fill="#f2e8dc"/>
    <path d="M83 400c10-105 55-164 117-164s108 59 117 164" fill="#263b3e"/>
    <path d="M126 146c7-70 42-101 81-101 51 0 77 38 77 99-23-9-49-28-65-49-19 27-49 45-93 51Z" fill="#262927"/>
  </svg>
`)}`;

const STORAGE_KEY = "x-card-state-v1";

const PERSISTED_KEYS = [
  "avatar", "name", "handle", "verified", "content",
  "cardWidth", "cardHeight", "theme", "border", "editorWidth",
];

const defaultState = Object.freeze({
  avatar: DEFAULT_AVATAR,
  name: "至圣Carma",
  handle: "zhisheng_carma",
  verified: true,
  content: "好的设计不是让人注意到<strong>设计本身</strong>，\n而是让信息以最自然的方式被理解。",
  time: "上午 10:24",
  date: "2026年7月24日",
  replies: "128",
  reposts: "1,024",
  likes: "8,679",
  views: "42.6万",
  cardWidth: 600,
  cardHeight: 320,
  theme: "light",
  border: true,
  editorWidth: null,
});

const state = { ...defaultState };

const elements = {
  form: document.querySelector("#editorForm"),
  avatarInput: document.querySelector("#avatarInput"),
  avatarPicker: document.querySelector("#avatarPicker"),
  uploadButton: document.querySelector("#uploadButton"),
  avatarThumb: document.querySelector("#avatarThumb"),
  nameInput: document.querySelector("#nameInput"),
  handleInput: document.querySelector("#handleInput"),
  verifiedInput: document.querySelector("#verifiedInput"),
  contentInput: document.querySelector("#contentInput"),
  boldButton: document.querySelector("#boldButton"),
  characterCount: document.querySelector("#characterCount"),
  timeInput: document.querySelector("#timeInput"),
  dateInput: document.querySelector("#dateInput"),
  repliesInput: document.querySelector("#repliesInput"),
  repostsInput: document.querySelector("#repostsInput"),
  likesInput: document.querySelector("#likesInput"),
  viewsInput: document.querySelector("#viewsInput"),
  cardWidthInput: document.querySelector("#cardWidthInput"),
  cardHeightInput: document.querySelector("#cardHeightInput"),
  randomTimeButton: document.querySelector("#randomTimeButton"),
  randomStatsButton: document.querySelector("#randomStatsButton"),
  borderInput: document.querySelector("#borderInput"),
  resetButton: document.querySelector("#resetButton"),
  exportButton: document.querySelector("#exportButton"),
  scaleSelect: document.querySelector("#scaleSelect"),
  exportSize: document.querySelector("#exportSize"),
  postCard: document.querySelector("#postCard"),
  cardScaler: document.querySelector("#cardScaler"),
  cardFrame: document.querySelector("#cardFrame"),
  cardResizeHandle: document.querySelector("#cardResizeHandle"),
  previewViewport: document.querySelector("#previewViewport"),
  previewScaleLabel: document.querySelector("#previewScaleLabel"),
  cardAvatar: document.querySelector("#cardAvatar"),
  cardName: document.querySelector("#cardName"),
  cardHandle: document.querySelector("#cardHandle"),
  verifiedBadge: document.querySelector("#verifiedBadge"),
  cardContent: document.querySelector("#cardContent"),
  cardTime: document.querySelector("#cardTime"),
  cardDate: document.querySelector("#cardDate"),
  cardViews: document.querySelector("#cardViews"),
  cardReplies: document.querySelector("#cardReplies"),
  cardReposts: document.querySelector("#cardReposts"),
  cardLikes: document.querySelector("#cardLikes"),
  panelResizer: document.querySelector("#panelResizer"),
  workspace: document.querySelector(".workspace"),
  toast: document.querySelector("#toast"),
};

const inputBindings = [
  { key: "name", input: elements.nameInput },
  { key: "handle", input: elements.handleInput },
  { key: "time", input: elements.timeInput },
  { key: "date", input: elements.dateInput },
  { key: "replies", input: elements.repliesInput },
  { key: "reposts", input: elements.repostsInput },
  { key: "likes", input: elements.likesInput },
  { key: "views", input: elements.viewsInput },
];

let toastTimer;
let previewScale = 1;
let resizeSession = null;
let panelResizeSession = null;
let isUpdatingFromState = false;
let saveTimer = null;

function loadSavedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (!saved || typeof saved !== "object") return;
    PERSISTED_KEYS.forEach((key) => {
      if (key in saved) {
        state[key] = saved[key];
      }
    });
  } catch {
    // ignore corrupted storage
  }
}

function scheduleSave() {
  if (isUpdatingFromState) return;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      const toSave = {};
      PERSISTED_KEYS.forEach((key) => {
        toSave[key] = state[key];
      });
      localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
    } catch {
      // storage full or disabled
    }
  }, 300);
}

function clearSavedState() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}

function applyEditorWidth(width) {
  if (width && width >= 320) {
    state.editorWidth = width;
    elements.workspace.style.setProperty("--editor-panel-width", `${width}px`);
  } else {
    elements.workspace.style.removeProperty("--editor-panel-width");
  }
}

function setFormFromState() {
  isUpdatingFromState = true;
  inputBindings.forEach(({ key, input }) => {
    input.value = state[key];
  });

  elements.contentInput.innerHTML = state.content;
  elements.verifiedInput.checked = state.verified;
  elements.borderInput.checked = state.border;
  elements.avatarThumb.src = state.avatar;
  elements.cardWidthInput.value = state.cardWidth;
  elements.cardHeightInput.value = state.cardHeight;

  const themeInput = elements.form.querySelector(
    `input[name="theme"][value="${state.theme}"]`,
  );
  themeInput.checked = true;
  isUpdatingFromState = false;
}

function normalizeHandle(handle) {
  return handle.trim().replace(/^@+/, "").replace(/\s+/g, "_");
}

function safeText(value, fallback) {
  const normalized = String(value ?? "").trim();
  return normalized || fallback;
}

function cleanEditorHtml(html) {
  const tmp = document.createElement("div");
  tmp.innerHTML = html;

  tmp.querySelectorAll("*").forEach((el) => {
    if (el.tagName === "BR") {
      return;
    }
    if (el.tagName === "STRONG" || el.tagName === "B") {
      const strong = document.createElement("strong");
      while (el.firstChild) {
        strong.appendChild(el.firstChild);
      }
      el.replaceWith(strong);
      return;
    }
    if (el.tagName === "DIV" || el.tagName === "P") {
      const parent = el.parentNode;
      if (el.nextSibling || el.previousSibling || el.textContent.length > 0) {
        const br = document.createElement("br");
        if (parent && el !== parent.firstChild) {
          parent.insertBefore(br, el);
        }
      }
      while (el.firstChild) {
        parent.insertBefore(el.firstChild, el);
      }
      parent.removeChild(el);
    } else {
      const parent = el.parentNode;
      while (el.firstChild) {
        parent.insertBefore(el.firstChild, el);
      }
      parent.removeChild(el);
    }
  });

  const result = tmp.innerHTML
    .replace(/<br><br>$/g, "<br>")
    .replace(/^<br>/g, "");
  return result;
}

function getEditorContent() {
  return cleanEditorHtml(elements.contentInput.innerHTML);
}

function getEditorTextLength() {
  return elements.contentInput.innerText.replace(/\n$/, "").length;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function randomBetween(min, max) {
  return min + Math.random() * (max - min);
}

function randomInteger(min, max) {
  return Math.floor(randomBetween(min, max + 1));
}

function formatMetric(value) {
  if (value < 10000) {
    return value.toLocaleString("zh-CN");
  }

  const units = value / 10000;
  const precision = units < 100 ? 1 : 0;
  return `${units.toFixed(precision).replace(/\.0$/, "")}万`;
}

function updateExportSize() {
  const scale = Number(elements.scaleSelect.value);
  const width = elements.postCard.offsetWidth;
  const height = elements.postCard.offsetHeight;
  elements.exportSize.textContent = `${width * scale} × ${height * scale} px`;
}

function render() {
  const handle = normalizeHandle(state.handle);

  elements.avatarThumb.src = state.avatar;
  elements.cardAvatar.src = state.avatar;
  elements.cardName.textContent = safeText(state.name, "未命名用户");
  elements.cardHandle.textContent = `@${safeText(handle, "username")}`;
  elements.verifiedBadge.hidden = !state.verified;
  const contentHtml = state.content && state.content.trim()
    ? state.content
    : "在这里输入正文内容。";
  elements.cardContent.innerHTML = contentHtml;
  elements.cardTime.textContent = safeText(state.time, "上午 10:24");
  elements.cardDate.textContent = safeText(state.date, "2026年7月24日");
  elements.cardViews.textContent = safeText(state.views, "0");
  elements.cardReplies.textContent = safeText(state.replies, "0");
  elements.cardReposts.textContent = safeText(state.reposts, "0");
  elements.cardLikes.textContent = safeText(state.likes, "0");
  elements.characterCount.textContent = getEditorTextLength().toLocaleString("zh-CN");

  elements.postCard.classList.toggle("theme-light", state.theme === "light");
  elements.postCard.classList.toggle("theme-dark", state.theme === "dark");
  elements.postCard.classList.toggle("has-border", state.border);
  elements.postCard.style.width = `${state.cardWidth}px`;
  elements.postCard.style.minHeight = `${state.cardHeight}px`;
  elements.cardScaler.style.width = `${state.cardWidth}px`;

  requestAnimationFrame(() => {
    if (!resizeSession) {
      updatePreviewScale();
    } else {
      updatePreviewFrame();
    }
    updateExportSize();
  });
}

function updatePreviewFrame() {
  const cardWidth = elements.postCard.offsetWidth;
  const cardHeight = elements.postCard.offsetHeight;

  elements.cardScaler.style.width = `${cardWidth}px`;
  elements.cardScaler.style.height = `${cardHeight}px`;
  elements.cardScaler.style.transform = `scale(${previewScale})`;
  elements.cardFrame.style.width = `${cardWidth * previewScale}px`;
  elements.cardFrame.style.height = `${cardHeight * previewScale}px`;
  elements.previewScaleLabel.textContent = `${Math.round(previewScale * 100)}% · 可滚动`;
}

function updatePreviewScale() {
  const viewportStyle = window.getComputedStyle(elements.previewViewport);
  const horizontalPadding =
    parseFloat(viewportStyle.paddingLeft) + parseFloat(viewportStyle.paddingRight);
  const availableWidth = elements.previewViewport.clientWidth - horizontalPadding;
  const cardWidth = elements.postCard.offsetWidth;

  previewScale = Math.min(1, Math.max(0.35, availableWidth / cardWidth));
  updatePreviewFrame();
}

function showToast(message) {
  window.clearTimeout(toastTimer);
  elements.toast.textContent = message;
  elements.toast.classList.add("is-visible");
  toastTimer = window.setTimeout(() => {
    elements.toast.classList.remove("is-visible");
  }, 2600);
}

function openAvatarPicker() {
  elements.avatarInput.click();
}

function handleAvatarUpload(event) {
  const [file] = event.target.files;

  if (!file) {
    return;
  }

  if (!file.type.startsWith("image/")) {
    showToast("请选择有效的图片文件");
    return;
  }

  if (file.size > 5 * 1024 * 1024) {
    showToast("图片不能超过 5 MB");
    event.target.value = "";
    return;
  }

  const reader = new FileReader();
  reader.addEventListener("load", () => {
    state.avatar = reader.result;
    render();
    scheduleSave();
    event.target.value = "";
  });
  reader.addEventListener("error", () => {
    showToast("头像读取失败，请重新选择");
  });
  reader.readAsDataURL(file);
}

function resetState() {
  Object.assign(state, defaultState);
  clearSavedState();
  elements.workspace.style.removeProperty("--editor-panel-width");
  setFormFromState();
  render();
  showToast("已恢复示例内容");
}

function randomizePublishTime() {
  const publishedAt = new Date();
  publishedAt.setDate(publishedAt.getDate() - randomInteger(1, 365));

  const hour = randomInteger(7, 23);
  const minute = randomInteger(0, 59);
  const period = hour >= 12 ? "下午" : "上午";
  const displayHour = hour % 12 || 12;

  state.time = `${period} ${displayHour}:${String(minute).padStart(2, "0")}`;
  state.date = `${publishedAt.getFullYear()}年${publishedAt.getMonth() + 1}月${publishedAt.getDate()}日`;
  elements.timeInput.value = state.time;
  elements.dateInput.value = state.date;
  render();
  showToast("已生成过去一年内的发布时间");
}

function randomizeStats() {
  const views = Math.round(
    Math.exp(randomBetween(Math.log(800), Math.log(2500000))),
  );
  const likeRate = views < 10000
    ? randomBetween(0.035, 0.16)
    : views < 100000
      ? randomBetween(0.02, 0.1)
      : randomBetween(0.008, 0.06);
  const likes = Math.max(1, Math.round(views * likeRate));
  const replies = Math.max(0, Math.round(likes * randomBetween(0.02, 0.1)));
  const reposts = Math.max(
    replies,
    Math.round(likes * randomBetween(0.08, 0.3)),
  );

  state.views = formatMetric(views);
  state.likes = formatMetric(likes);
  state.reposts = formatMetric(reposts);
  state.replies = formatMetric(replies);

  elements.viewsInput.value = state.views;
  elements.likesInput.value = state.likes;
  elements.repostsInput.value = state.reposts;
  elements.repliesInput.value = state.replies;
  render();
  showToast("已按浏览量生成合理互动数据");
}

function handleDimensionInput(key, input, min, max) {
  const parsedValue = Number(input.value);

  if (!Number.isFinite(parsedValue) || input.value === "") {
    return;
  }

  state[key] = clamp(Math.round(parsedValue), min, max);
  render();
}

function normalizeDimensionInput(key, input, min, max) {
  const parsedValue = Number(input.value);
  state[key] = clamp(
    Number.isFinite(parsedValue) && input.value !== "" ? Math.round(parsedValue) : state[key],
    min,
    max,
  );
  input.value = state[key];
  render();
}

function setCardDimensions(width, height) {
  state.cardWidth = clamp(Math.round(width), 420, 900);
  state.cardHeight = clamp(Math.round(height), 240, 1200);
  elements.cardWidthInput.value = state.cardWidth;
  elements.cardHeightInput.value = state.cardHeight;
  render();
  scheduleSave();
}

function startCardResize(event) {
  if (event.pointerType === "mouse" && event.button !== 0) {
    return;
  }

  resizeSession = {
    pointerId: event.pointerId,
    startX: event.clientX,
    startY: event.clientY,
    startWidth: state.cardWidth,
    startHeight: state.cardHeight,
    scale: previewScale,
  };

  elements.cardResizeHandle.focus({ preventScroll: true });
  elements.cardResizeHandle.setPointerCapture(event.pointerId);
  document.body.classList.add("is-resizing-card");
}

function moveCardResize(event) {
  if (!resizeSession || event.pointerId !== resizeSession.pointerId) {
    return;
  }

  const widthDelta = (event.clientX - resizeSession.startX) / resizeSession.scale;
  const heightDelta = (event.clientY - resizeSession.startY) / resizeSession.scale;
  setCardDimensions(
    resizeSession.startWidth + widthDelta,
    resizeSession.startHeight + heightDelta,
  );
}

function endCardResize(event) {
  if (!resizeSession || event.pointerId !== resizeSession.pointerId) {
    return;
  }

  resizeSession = null;
  document.body.classList.remove("is-resizing-card");
  render();
}

function handleResizeKeyboard(event) {
  const step = event.shiftKey ? 20 : 10;
  let width = state.cardWidth;
  let height = state.cardHeight;

  if (event.key === "ArrowLeft") {
    width -= step;
  } else if (event.key === "ArrowRight") {
    width += step;
  } else if (event.key === "ArrowUp") {
    height -= step;
  } else if (event.key === "ArrowDown") {
    height += step;
  } else {
    return;
  }

  event.preventDefault();
  setCardDimensions(width, height);
}

function toggleBold() {
  elements.contentInput.focus();
  document.execCommand("bold", false, null);
  syncContentFromEditor();
}

function syncContentFromEditor() {
  if (isUpdatingFromState) {
    return;
  }
  state.content = getEditorContent();
  elements.characterCount.textContent = getEditorTextLength().toLocaleString("zh-CN");
  elements.cardContent.innerHTML = state.content || "在这里输入正文内容。";
  requestAnimationFrame(updateExportSize);
  scheduleSave();
}

function insertBrAtCursor() {
  const selection = window.getSelection();
  if (!selection.rangeCount) {
    return false;
  }
  const range = selection.getRangeAt(0);
  const br = document.createElement("br");
  range.deleteContents();
  range.insertNode(br);
  range.setStartAfter(br);
  range.setEndAfter(br);
  selection.removeAllRanges();
  selection.addRange(range);
  return true;
}

function handlePaste(event) {
  event.preventDefault();
  const text = event.clipboardData.getData("text/plain");
  document.execCommand("insertText", false, text);
}

function normalizedFilename() {
  const handle = normalizeHandle(state.handle)
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

  return `x-card-${handle || "post"}.png`;
}

async function exportCard() {
  if (!window.domtoimage) {
    showToast("导出组件加载失败，请检查网络后刷新");
    return;
  }

  const originalLabel = elements.exportButton.querySelector("span").textContent;
  const scale = Number(elements.scaleSelect.value);
  const width = elements.postCard.offsetWidth;
  const height = elements.postCard.offsetHeight;
  const backgroundColor = state.theme === "dark" ? "#000000" : "#ffffff";

  elements.exportButton.disabled = true;
  elements.exportButton.querySelector("span").textContent = "正在生成";

  try {
    await document.fonts.ready;
    if (!elements.cardAvatar.complete) {
      await elements.cardAvatar.decode();
    }

    // Keep the clone at its layout size; pixelRatio only scales the output canvas.
    const dataUrl = await window.domtoimage.toPng(elements.postCard, {
      width,
      height,
      pixelRatio: scale,
      bgcolor: backgroundColor,
      cacheBust: true,
      style: {
        width: `${width}px`,
        height: `${height}px`,
        minHeight: `${height}px`,
        transform: "none",
        boxShadow: "none",
      },
    });

    const downloadLink = document.createElement("a");
    downloadLink.download = normalizedFilename();
    downloadLink.href = dataUrl;
    downloadLink.click();
    showToast(`已导出 ${width * scale} × ${height * scale} PNG`);
  } catch (error) {
    console.error("Card export failed:", error);
    showToast("导出失败，请尝试更换浏览器或降低清晰度");
  } finally {
    elements.exportButton.disabled = false;
    elements.exportButton.querySelector("span").textContent = originalLabel;
  }
}

inputBindings.forEach(({ key, input }) => {
  input.addEventListener("input", () => {
    state[key] = input.value;
    render();
    if (["name", "handle"].includes(key)) {
      scheduleSave();
    }
  });
});

elements.verifiedInput.addEventListener("change", () => {
  state.verified = elements.verifiedInput.checked;
  render();
  scheduleSave();
});

elements.borderInput.addEventListener("change", () => {
  state.border = elements.borderInput.checked;
  render();
  scheduleSave();
});

elements.form.querySelectorAll('input[name="theme"]').forEach((input) => {
  input.addEventListener("change", () => {
    state.theme = input.value;
    render();
    scheduleSave();
  });
});

elements.avatarPicker.addEventListener("click", openAvatarPicker);
elements.uploadButton.addEventListener("click", openAvatarPicker);
elements.avatarInput.addEventListener("change", handleAvatarUpload);
elements.resetButton.addEventListener("click", resetState);
elements.randomTimeButton.addEventListener("click", randomizePublishTime);
elements.randomStatsButton.addEventListener("click", randomizeStats);
elements.boldButton.addEventListener("click", toggleBold);
elements.contentInput.addEventListener("keydown", (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key === "b") {
    event.preventDefault();
    toggleBold();
    return;
  }
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    insertBrAtCursor();
    syncContentFromEditor();
  }
});
elements.contentInput.addEventListener("input", syncContentFromEditor);
elements.contentInput.addEventListener("paste", handlePaste);
elements.cardWidthInput.addEventListener("input", () => {
  handleDimensionInput("cardWidth", elements.cardWidthInput, 420, 900);
});
elements.cardWidthInput.addEventListener("change", () => {
  normalizeDimensionInput("cardWidth", elements.cardWidthInput, 420, 900);
});
elements.cardHeightInput.addEventListener("input", () => {
  handleDimensionInput("cardHeight", elements.cardHeightInput, 240, 1200);
});
elements.cardHeightInput.addEventListener("change", () => {
  normalizeDimensionInput("cardHeight", elements.cardHeightInput, 240, 1200);
});
elements.cardResizeHandle.addEventListener("pointerdown", startCardResize);
elements.cardResizeHandle.addEventListener("pointermove", moveCardResize);
elements.cardResizeHandle.addEventListener("pointerup", endCardResize);
elements.cardResizeHandle.addEventListener("pointercancel", endCardResize);
elements.cardResizeHandle.addEventListener("keydown", handleResizeKeyboard);
elements.exportButton.addEventListener("click", exportCard);
elements.scaleSelect.addEventListener("change", updateExportSize);

function startPanelResize(event) {
  if (event.pointerType === "mouse" && event.button !== 0) {
    return;
  }
  const editorPanel = elements.panelResizer.previousElementSibling;
  panelResizeSession = {
    pointerId: event.pointerId,
    startX: event.clientX,
    startWidth: editorPanel ? editorPanel.offsetWidth : 420,
  };
  elements.panelResizer.setPointerCapture(event.pointerId);
  document.body.classList.add("is-resizing-panel");
}

function movePanelResize(event) {
  if (!panelResizeSession || event.pointerId !== panelResizeSession.pointerId) {
    return;
  }
  const delta = event.clientX - panelResizeSession.startX;
  const newWidth = clamp(Math.round(panelResizeSession.startWidth + delta), 320, 640);
  applyEditorWidth(newWidth);
  scheduleSave();
  requestAnimationFrame(() => {
    updatePreviewScale();
    updateExportSize();
  });
}

function endPanelResize(event) {
  if (!panelResizeSession || event.pointerId !== panelResizeSession.pointerId) {
    return;
  }
  panelResizeSession = null;
  document.body.classList.remove("is-resizing-panel");
}

elements.panelResizer.addEventListener("pointerdown", startPanelResize);
elements.panelResizer.addEventListener("pointermove", movePanelResize);
elements.panelResizer.addEventListener("pointerup", endPanelResize);
elements.panelResizer.addEventListener("pointercancel", endPanelResize);

const previewObserver = new ResizeObserver(updatePreviewScale);
previewObserver.observe(elements.previewViewport);

loadSavedState();
applyEditorWidth(state.editorWidth);
setFormFromState();
render();
