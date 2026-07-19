// ===================== DOM 引用 =====================
const searchInput = document.getElementById('search-input');
const clipList = document.getElementById('clip-list');
const emptyState = document.getElementById('empty-state');
const noResult = document.getElementById('no-result');
const settingsOverlay = document.getElementById('settings-overlay');
const btnSettings = document.getElementById('btn-settings');
const btnMinimize = document.getElementById('btn-minimize');
const settingsClose = document.getElementById('settings-close');
const autoStartToggle = document.getElementById('auto-start-toggle');
const toast = document.getElementById('toast');

// ===================== 加载列表 =====================
async function loadClips() {
  const search = searchInput.value.trim();
  const clips = await window.clipboardAPI.getClips(search || undefined);

  clipList.innerHTML = '';

  if (clips.length === 0) {
    clipList.style.display = 'none';
    if (search) {
      noResult.style.display = 'block';
      emptyState.style.display = 'none';
    } else {
      noResult.style.display = 'none';
      emptyState.style.display = 'block';
    }
    return;
  }

  clipList.style.display = 'flex';
  noResult.style.display = 'none';
  emptyState.style.display = 'none';

  for (const clip of clips) {
    const card = createCard(clip);
    clipList.appendChild(card);
  }
}

function createCard(clip) {
  const card = document.createElement('div');
  card.className = 'clip-card' + (clip.pinned ? ' pinned' : '');
  card.dataset.id = clip.id;

  // 内容区
  const contentDiv = document.createElement('div');
  contentDiv.className = 'clip-content';

  if (clip.type === 'image') {
    contentDiv.classList.add('image');
    const img = document.createElement('img');
    img.src = 'file:///' + clip.content.replace(/\\/g, '/');
    contentDiv.appendChild(img);
  } else {
    contentDiv.textContent = clip.content;
  }

  // 时间
  const metaDiv = document.createElement('div');
  metaDiv.className = 'clip-meta';
  metaDiv.textContent = formatTime(clip.created_at);

  // 左边内容区
  const leftDiv = document.createElement('div');
  leftDiv.style.cssText = 'flex:1;min-width:0;';
  leftDiv.appendChild(contentDiv);
  leftDiv.appendChild(metaDiv);

  // 操作按钮
  const actionsDiv = document.createElement('div');
  actionsDiv.className = 'clip-actions';

  const pinBtn = document.createElement('button');
  pinBtn.className = 'btn-pin';
  pinBtn.title = clip.pinned ? '取消置顶' : '置顶';
  pinBtn.innerHTML = clip.pinned ? '&#128204;' : '&#128205;';
  pinBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    togglePin(clip.id);
  });

  const delBtn = document.createElement('button');
  delBtn.className = 'btn-delete';
  delBtn.title = '删除';
  delBtn.innerHTML = '&#128465;';
  delBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    deleteClip(clip.id);
  });

  actionsDiv.appendChild(pinBtn);
  actionsDiv.appendChild(delBtn);

  card.appendChild(leftDiv);
  card.appendChild(actionsDiv);

  // 点击复制
  card.addEventListener('click', () => copyClip(clip.id, card));

  return card;
}

// ===================== 操作 =====================

async function copyClip(id, card) {
  const ok = await window.clipboardAPI.copyToClipboard(id);
  if (ok) {
    card.classList.add('copied');
    showToast();
    setTimeout(() => card.classList.remove('copied'), 500);
    // 复制后自动隐藏窗口
    setTimeout(() => window.clipboardAPI.hideWindow(), 300);
  }
}

async function togglePin(id) {
  await window.clipboardAPI.togglePin(id);
  loadClips();
}

async function deleteClip(id) {
  await window.clipboardAPI.deleteClip(id);
  loadClips();
}

// ===================== 设置 =====================

async function openSettings() {
  const settings = await window.clipboardAPI.getSettings();
  document.querySelector(`input[name="retention"][value="${settings.retentionDays}"]`).checked = true;
  autoStartToggle.checked = settings.autoStart;
  settingsOverlay.style.display = 'flex';
}

async function saveSettings() {
  const retentionDays = parseInt(document.querySelector('input[name="retention"]:checked').value);
  const autoStart = autoStartToggle.checked;
  await window.clipboardAPI.saveSettings({ retentionDays, autoStart });
  settingsOverlay.style.display = 'none';
}

// ===================== 辅助 =====================

function formatTime(isoString) {
  const d = new Date(isoString);
  const now = new Date();
  const diff = now - d;

  if (diff < 60000) return '刚刚';
  if (diff < 3600000) return Math.floor(diff / 60000) + ' 分钟前';
  if (diff < 86400000) return Math.floor(diff / 3600000) + ' 小时前';

  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hour = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${month}-${day} ${hour}:${min}`;
}

function showToast() {
  toast.style.display = 'block';
  toast.style.animation = 'none';
  toast.offsetHeight; // reflow
  toast.style.animation = 'toastAnim 1.5s ease forwards';
  setTimeout(() => { toast.style.display = 'none'; }, 1500);
}

// ===================== 事件绑定 =====================

searchInput.addEventListener('input', () => loadClips());

btnSettings.addEventListener('click', openSettings);
btnMinimize.addEventListener('click', () => window.clipboardAPI.hideWindow());
settingsClose.addEventListener('click', saveSettings);

settingsOverlay.addEventListener('click', (e) => {
  if (e.target === settingsOverlay) {
    settingsOverlay.style.display = 'none';
  }
});

// 监听新剪贴板内容推送（后台新增时自动刷新列表）
window.clipboardAPI.onNewClip(() => {
  loadClips();
});

// ===================== 初始化 =====================
loadClips();
