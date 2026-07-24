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

const defaultState = Object.freeze({
  avatar: DEFAULT_AVATAR,
  name: "林默",
  handle: "linmo_design",
  verified: true,
  content: "好的设计不是让人注意到设计本身，\n而是让信息以最自然的方式被理解。",
  time: "上午 10:24",
  date: "2026年7月24日",
  replies: "128",
  reposts: "1,024",
  likes: "8,679",
  views: "42.6万",
  theme: "light",
  border: true,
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
  characterCount: document.querySelector("#characterCount"),
  timeInput: document.querySelector("#timeInput"),
  dateInput: document.querySelector("#dateInput"),
  repliesInput: document.querySelector("#repliesInput"),
  repostsInput: document.querySelector("#repostsInput"),
  likesInput: document.querySelector("#likesInput"),
  viewsInput: document.querySelector("#viewsInput"),
  borderInput: document.querySelector("#borderInput"),
  resetButton: document.querySelector("#resetButton"),
  exportButton: document.querySelector("#exportButton"),
  scaleSelect: document.querySelector("#scaleSelect"),
  exportSize: document.querySelector("#exportSize"),
  postCard: document.querySelector("#postCard"),
  cardScaler: document.querySelector("#cardScaler"),
  previewStage: document.querySelector(".preview-stage"),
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
  toast: document.querySelector("#toast"),
};

const inputBindings = [
  { key: "name", input: elements.nameInput },
  { key: "handle", input: elements.handleInput },
  { key: "content", input: elements.contentInput },
  { key: "time", input: elements.timeInput },
  { key: "date", input: elements.dateInput },
  { key: "replies", input: elements.repliesInput },
  { key: "reposts", input: elements.repostsInput },
  { key: "likes", input: elements.likesInput },
  { key: "views", input: elements.viewsInput },
];

let toastTimer;

function setFormFromState() {
  inputBindings.forEach(({ key, input }) => {
    input.value = state[key];
  });

  elements.verifiedInput.checked = state.verified;
  elements.borderInput.checked = state.border;
  elements.avatarThumb.src = state.avatar;

  const themeInput = elements.form.querySelector(
    `input[name="theme"][value="${state.theme}"]`,
  );
  themeInput.checked = true;
}

function normalizeHandle(handle) {
  return handle.trim().replace(/^@+/, "").replace(/\s+/g, "_");
}

function safeText(value, fallback) {
  const normalized = String(value ?? "").trim();
  return normalized || fallback;
}

function render() {
  const handle = normalizeHandle(state.handle);

  elements.avatarThumb.src = state.avatar;
  elements.cardAvatar.src = state.avatar;
  elements.cardName.textContent = safeText(state.name, "未命名用户");
  elements.cardHandle.textContent = `@${safeText(handle, "username")}`;
  elements.verifiedBadge.hidden = !state.verified;
  elements.cardContent.textContent = safeText(state.content, "在这里输入正文内容。");
  elements.cardTime.textContent = safeText(state.time, "上午 10:24");
  elements.cardDate.textContent = safeText(state.date, "2026年7月24日");
  elements.cardViews.textContent = safeText(state.views, "0");
  elements.cardReplies.textContent = safeText(state.replies, "0");
  elements.cardReposts.textContent = safeText(state.reposts, "0");
  elements.cardLikes.textContent = safeText(state.likes, "0");
  elements.characterCount.textContent = state.content.length.toLocaleString("zh-CN");

  elements.postCard.classList.toggle("theme-light", state.theme === "light");
  elements.postCard.classList.toggle("theme-dark", state.theme === "dark");
  elements.postCard.classList.toggle("has-border", state.border);

  requestAnimationFrame(updatePreviewScale);
}

function updatePreviewScale() {
  const availableWidth = elements.previewStage.clientWidth - 48;
  const scale = Math.min(1, Math.max(0.45, availableWidth / 600));
  elements.cardScaler.style.transform = `scale(${scale})`;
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
    event.target.value = "";
  });
  reader.addEventListener("error", () => {
    showToast("头像读取失败，请重新选择");
  });
  reader.readAsDataURL(file);
}

function resetState() {
  Object.assign(state, defaultState);
  setFormFromState();
  render();
  showToast("已恢复示例内容");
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

    const dataUrl = await window.domtoimage.toPng(elements.postCard, {
      width: width * scale,
      height: height * scale,
      bgcolor: backgroundColor,
      cacheBust: true,
      style: {
        transform: `scale(${scale})`,
        transformOrigin: "top left",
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
  });
});

elements.verifiedInput.addEventListener("change", () => {
  state.verified = elements.verifiedInput.checked;
  render();
});

elements.borderInput.addEventListener("change", () => {
  state.border = elements.borderInput.checked;
  render();
});

elements.form.querySelectorAll('input[name="theme"]').forEach((input) => {
  input.addEventListener("change", () => {
    state.theme = input.value;
    render();
  });
});

elements.avatarPicker.addEventListener("click", openAvatarPicker);
elements.uploadButton.addEventListener("click", openAvatarPicker);
elements.avatarInput.addEventListener("change", handleAvatarUpload);
elements.resetButton.addEventListener("click", resetState);
elements.exportButton.addEventListener("click", exportCard);
elements.scaleSelect.addEventListener("change", () => {
  elements.exportSize.textContent = `${600 * Number(elements.scaleSelect.value)} px 宽`;
});

const previewObserver = new ResizeObserver(updatePreviewScale);
previewObserver.observe(elements.previewStage);

setFormFromState();
render();
