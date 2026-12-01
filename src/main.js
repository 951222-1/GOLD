import { sound } from './services/audio.js';
import { CameraManager } from './services/camera.js';
import { visionEngine } from './services/vision.js';
import { CanvasRenderer } from './render/renderer.js';
import { GoldPanMode } from './modes/goldPanMode.js';
import { GoldBagMode } from './modes/goldBagMode.js';
import './style.css';

const MODES = {
  goldpan: {
    key: 'goldpan',
    tabLabel: '🪙 淘金洗泥沙',
    title: '體感淘金洗泥沙 🪙',
    subtitle: '雙手化作淘金盤深入溪流舀沙，自然晃動淘洗讓泥水漸漸澄澈，淘出大金塊與逗趣古怪雜物！',
    emptyIcon: '🪙',
    emptyTitle: '準備開始解壓淘金探險',
    emptyDesc: '請點擊「啟動 Webcam」允許攝影機權限，放鬆心情，將雙手捧在鏡頭前自然晃動淘洗泥沙！',
    steps: [
      {
        label: 'STEP 1. 舀取河沙',
        title: '雙手下移浸入溪流',
        desc: '雙手捧盤下移浸入畫面下方的流水波光處，舀起滿盤厚重沉甸甸的河底泥沙。',
      },
      {
        label: 'STEP 2. 輕柔淘洗',
        title: '雙手自然晃動沖洗',
        desc: '雙手在胸前自然左右搖晃淘洗，泥水漸漸由混濁變清澈，雜質隨柔和水波洗淨！',
      },
      {
        label: 'STEP 3. 解壓驚喜',
        title: '碰觸或傾倒收穫',
        desc: '溪水澄澈透底後，盤底的珍貴金沙、大金塊，或是生鏽螺絲、破皮鞋等驚喜顯現！',
      },
    ],
    instance: new GoldPanMode(),
  },
  goldbag: {
    key: 'goldbag',
    tabLabel: '🎒 麻布袋・無盡',
    title: '麻布袋接沙金・無盡舒壓 🎒',
    subtitle: '雙手開合控制麻布袋口！張開袋口接住閃亮寶物，併攏束緊袋口把廢鐵雜物彈飛出去！',
    emptyIcon: '🎒',
    emptyTitle: '準備開始麻布袋接沙金（無盡模式）',
    emptyDesc: '請點擊「啟動 Webcam」允許攝影機權限，雙手張開＝打開麻布袋接寶，雙手併攏＝關起袋口彈開雜物！',
    steps: [
      {
        label: 'STEP 1. 雙手張開',
        title: '打開麻布袋接寶',
        desc: '看到金沙、古金幣、狗頭金、紅寶石或琥珀落下時，雙手自然張開撐大袋口接住！',
      },
      {
        label: 'STEP 2. 雙手併攏',
        title: '關起袋口彈飛雜物',
        desc: '看到破鞋、易開罐、魚骨頭或生鏽廢鐵時，雙手迅速併攏束緊袋口，把它們直接彈飛！',
      },
      {
        label: 'STEP 3. 無盡舒壓',
        title: '自由節奏累積財富',
        desc: '沒有時間壓力，自由選擇要不要接，享受開袋收寶與關袋彈飛雜物的雙重快感！',
      },
    ],
    instance: new GoldBagMode('endless'),
  },
  goldbagTimed: {
    key: 'goldbagTimed',
    tabLabel: '⏱️ 麻布袋・60秒衝刺',
    title: '麻布袋接沙金・60秒衝刺 ⏱️',
    subtitle: '限時 60 秒拼最高財富！維持連擊賺最高 3 倍加分，最後 15 秒進入黃金狂熱時間！',
    emptyIcon: '⏱️',
    emptyTitle: '準備挑戰 60 秒限時衝刺',
    emptyDesc: '在 60 秒內靈活開合麻布袋，接住所有珍稀寶物並彈飛雜物，時間到即揭曉你的淘金稱號！',
    steps: [
      {
        label: 'STEP 1. 連擊加倍',
        title: '維持連擊最高 3 倍分',
        desc: '連續接住寶物或成功彈開雜物可累積連擊，達到 3/6/10 連擊分別獲得 1.5x / 2x / 3x 加成！',
      },
      {
        label: 'STEP 2. 黃金狂熱',
        title: '最後 15 秒寶物大爆發',
        desc: '倒數最後 15 秒進入 Fever Time，節奏加快、狗頭金與紅寶石機率大幅上升！',
      },
      {
        label: 'STEP 3. 勝利結算',
        title: '鼓掌揭曉淘金王稱號',
        desc: '60 秒結束時響起勝利鼓掌並顯示完整成績單，隨時可按「重設計數/分數」刷新紀錄！',
      },
    ],
    instance: new GoldBagMode('timed'),
  },
  goldbagStages: {
    key: 'goldbagStages',
    tabLabel: '🏆 麻布袋・關卡漸進',
    title: '麻布袋接沙金・五階闖關 🏆',
    subtitle: '共 5 個漸進階段，每階段 30 秒、換關休息 5 秒！達標響起勝利鼓掌，守護 3 顆愛心衝向全破！',
    emptyIcon: '🏆',
    emptyTitle: '準備展開 5 階段麻布袋闖關',
    emptyDesc: '共 5 個階段、每階段 30 秒，過關後休息 5 秒並補滿 3 顆愛心，難度逐步升級直到全破通關！',
    steps: [
      {
        label: 'STEP 1. 五階挑戰',
        title: '每階段 30 秒衝目標',
        desc: '共 5 個階段，每階段限時 30 秒並有目標金額進度條，裝滿達標或撐完 30 秒即響起勝利鼓掌過關！',
      },
      {
        label: 'STEP 2. 過關休息',
        title: '換關休息 5 秒補愛心',
        desc: '每階段過關後有 5 秒休息倒數讓雙手放鬆，同時補滿 3 顆愛心（❤️❤️❤️），再迎接下一階段！',
      },
      {
        label: 'STEP 3. 難度升級',
        title: '挑戰一真一假衝全破',
        desc: '第 2 關起速度漸增並出現寶物與雜物連續雙落，成功通過第 5 關即可獲得最高傳奇榮耀！',
      },
    ],
    instance: new GoldBagMode('stages'),
  },
};

let currentGameGroup = 'goldpan'; // 'goldpan' | 'goldbag'
let lastGoldBagSubMode = 'goldbag'; // 'goldbag' | 'goldbagTimed' | 'goldbagStages'
let currentModeKey = 'goldpan';
let activeMode = MODES[currentModeKey].instance;

const BAG_SUBMODES = [
  { key: 'goldbag', label: '♾️ 無盡舒壓' },
  { key: 'goldbagTimed', label: '⏱️ 60秒衝刺' },
  { key: 'goldbagStages', label: '🏆 關卡漸進' },
];

const app = document.querySelector('#app');
app.innerHTML = `
  <main class="shell">
    <header class="hero">
      <div>
        <p class="eyebrow">★ 1849 CALIFORNIA GOLD RUSH · 體感淘金營地 ★</p>
        <h1 id="heroTitle">${MODES.goldpan.title}</h1>
        <p class="subtitle" id="heroSubtitle">${MODES.goldpan.subtitle}</p>
      </div>
      <div class="hero-actions">
        <button class="secondary icon-btn" id="soundToggle" title="音效開關">🔊 音效</button>
        <div class="badge"><span class="dot" id="statusDot"></span><span id="status">尚未啟動</span></div>
      </div>
    </header>

    <nav class="mode-nav" id="modeNav" aria-label="主遊戲選單">
      <button class="mode-tab active" data-group="goldpan">🪙 淘金洗泥沙</button>
      <button class="mode-tab" data-group="goldbag">🎒 麻布袋接沙金</button>
    </nav>

    <nav class="sub-mode-nav" id="bagSubNav" aria-label="麻布袋模式選單" hidden>
      <span class="sub-mode-label">選擇麻布袋玩法：</span>
      ${BAG_SUBMODES.map(
        (sub) => `
        <button class="sub-mode-tab ${sub.key === lastGoldBagSubMode ? 'active' : ''}" data-mode="${sub.key}">
          ${sub.label}
        </button>`
      ).join('')}
    </nav>

    <section class="stage-card">
      <div class="stage" id="stage">
        <video id="webcam" autoplay playsinline muted></video>
        <canvas id="overlay"></canvas>
        <div class="empty-state" id="emptyState">
          <div class="camera-icon" id="emptyIcon">${MODES.goldpan.emptyIcon}</div>
          <h2 id="emptyTitle">${MODES.goldpan.emptyTitle}</h2>
          <p id="emptyDesc">${MODES.goldpan.emptyDesc}</p>
        </div>
      </div>

      <div class="controls">
        <button class="primary" id="startButton">啟動 Webcam</button>
        <button class="secondary" id="stopButton" disabled>停止</button>
        <button class="secondary" id="resetButton" disabled>重設計數/分數</button>
        <div class="metrics">
          <span>FPS <strong id="fps">—</strong></span>
          <span>辨識 <strong id="detection">—</strong></span>
          <span class="metric-highlight"><span id="metricLabel">淘得收穫數</span> <strong id="metricValue">0</strong></span>
          <span id="extraMetric">—</span>
        </div>
      </div>
    </section>

    <section class="info-grid" id="infoGrid"></section>

    <p class="footnote">提示：Webcam 權限僅供本頁瀏覽器即時本機運算，影像絕對不會上傳至伺服器。</p>
  </main>
`;

const video = document.querySelector('#webcam');
const canvas = document.querySelector('#overlay');
const stage = document.querySelector('#stage');
const emptyState = document.querySelector('#emptyState');
const emptyIcon = document.querySelector('#emptyIcon');
const emptyTitle = document.querySelector('#emptyTitle');
const emptyDesc = document.querySelector('#emptyDesc');
const heroTitle = document.querySelector('#heroTitle');
const heroSubtitle = document.querySelector('#heroSubtitle');
const modeNav = document.querySelector('#modeNav');
const bagSubNav = document.querySelector('#bagSubNav');
const infoGrid = document.querySelector('#infoGrid');
const startButton = document.querySelector('#startButton');
const stopButton = document.querySelector('#stopButton');
const resetButton = document.querySelector('#resetButton');
const soundToggle = document.querySelector('#soundToggle');
const statusEl = document.querySelector('#status');
const statusDot = document.querySelector('#statusDot');
const fpsEl = document.querySelector('#fps');
const detectionEl = document.querySelector('#detection');
const metricLabel = document.querySelector('#metricLabel');
const metricValue = document.querySelector('#metricValue');
const extraMetric = document.querySelector('#extraMetric');

const camera = new CameraManager(video);
const renderer = new CanvasRenderer(canvas);

let running = false;
let lastVideoTime = -1;
let frameCount = 0;
let lastFpsUpdate = performance.now();

function renderModeMeta(modeKey) {
  const cfg = MODES[modeKey];
  if (!cfg) return;

  heroTitle.textContent = cfg.title;
  heroSubtitle.textContent = cfg.subtitle;
  emptyIcon.textContent = cfg.emptyIcon;
  emptyTitle.textContent = cfg.emptyTitle;
  emptyDesc.textContent = cfg.emptyDesc;

  infoGrid.innerHTML = cfg.steps
    .map(
      (s) => `
      <article>
        <span class="info-label">${s.label}</span>
        <strong>${s.title}</strong>
        <small>${s.desc}</small>
      </article>`
    )
    .join('');

  modeNav.querySelectorAll('.mode-tab').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.group === currentGameGroup);
  });

  // 點進「麻布袋接沙金」時展開三個子模式；切回淘金洗泥沙時隱藏
  bagSubNav.hidden = currentGameGroup !== 'goldbag';
  bagSubNav.querySelectorAll('.sub-mode-tab').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.mode === modeKey);
  });
}

function switchMode(modeKey) {
  if (!MODES[modeKey]) return;
  const isBag = modeKey !== 'goldpan';
  currentGameGroup = isBag ? 'goldbag' : 'goldpan';
  if (isBag) {
    lastGoldBagSubMode = modeKey;
  }

  sound.init();
  sound.playClick();

  const changed = modeKey !== currentModeKey;
  currentModeKey = modeKey;
  activeMode = MODES[modeKey].instance;
  renderModeMeta(modeKey);

  if (running && changed) {
    lastVideoTime = -1;
    renderer.clear(stage.clientWidth, stage.clientHeight);
    activeMode.init(stage.clientWidth, stage.clientHeight);
  }
  updateMetricsUI();
}

modeNav.addEventListener('click', (e) => {
  const btn = e.target.closest('.mode-tab');
  if (!btn || !btn.dataset.group) return;
  if (btn.dataset.group === 'goldpan') {
    switchMode('goldpan');
  } else {
    switchMode(lastGoldBagSubMode);
  }
});

bagSubNav.addEventListener('click', (e) => {
  const btn = e.target.closest('.sub-mode-tab');
  if (btn && btn.dataset.mode) {
    switchMode(btn.dataset.mode);
  }
});

soundToggle.addEventListener('click', () => {
  sound.init();
  const enabled = sound.toggleSound();
  soundToggle.textContent = enabled ? '🔊 音效' : '🔇 靜音';
  sound.playClick();
});

// 使用者與頁面首次互動即預先解鎖音效與預載 MP3，並自動啟動循環背景音樂
window.addEventListener('pointerdown', () => {
  sound.init();
  sound.playBgm();
}, { once: true });

function updateMetricsUI() {
  const m = activeMode.getMetrics();
  metricLabel.textContent = m.label;
  metricValue.textContent = String(m.count);
  extraMetric.textContent = `${m.status} (${m.detail || ''})`;
}

function updateFps() {
  frameCount += 1;
  const now = performance.now();
  if (now - lastFpsUpdate >= 1000) {
    fpsEl.textContent = String(Math.round((frameCount * 1000) / (now - lastFpsUpdate)));
    frameCount = 0;
    lastFpsUpdate = now;
  }
}

function renderLoop() {
  if (!running) return;

  try {
    if (camera.isReady() && video.currentTime !== lastVideoTime) {
      lastVideoTime = video.currentTime;
      const timestamp = performance.now();
      const width = stage.clientWidth;
      const height = stage.clientHeight;

      const { poseResult, handResult } = visionEngine.detect(
        video,
        timestamp,
        activeMode.requirements
      );

      renderer.clear(width, height);
      activeMode.update({ handResult, poseResult }, renderer, width, height);

      const detected = poseResult?.landmarks?.[0] || handResult?.landmarks?.length;
      detectionEl.textContent = detected ? '已偵測' : '未偵測';
      updateMetricsUI();
      updateFps();
    }
  } catch (err) {
    console.warn('Render loop encountered recoverable frame error:', err);
  } finally {
    if (running) {
      requestAnimationFrame(renderLoop);
    }
  }
}

async function start() {
  if (running) return;
  sound.playClick();
  sound.playBgm();
  startButton.disabled = true;
  statusEl.textContent = '載入模型中…';
  statusDot.className = 'dot';

  try {
    await visionEngine.init();
    await camera.start();

    renderer.resize(stage);
    activeMode.init(stage.clientWidth, stage.clientHeight);

    running = true;
    emptyState.hidden = true;
    stopButton.disabled = false;
    resetButton.disabled = false;
    statusEl.textContent = '辨識中';
    statusDot.className = 'dot active';

    requestAnimationFrame(renderLoop);
  } catch (error) {
    console.error(error);
    statusEl.textContent = '啟動失敗';
    startButton.disabled = false;
    alert(`無法啟動：${error.message}`);
  }
}

function stop() {
  sound.playClick();
  running = false;
  camera.stop();
  renderer.clear(stage.clientWidth, stage.clientHeight);
  emptyState.hidden = false;
  startButton.disabled = false;
  stopButton.disabled = true;
  resetButton.disabled = true;
  statusEl.textContent = '已停止';
  statusDot.className = 'dot';
  fpsEl.textContent = '—';
  detectionEl.textContent = '—';
}

startButton.addEventListener('click', start);
stopButton.addEventListener('click', stop);
resetButton.addEventListener('click', () => {
  sound.playClick();
  activeMode.reset();
  activeMode.init(stage.clientWidth, stage.clientHeight);
  updateMetricsUI();
});

window.addEventListener('resize', () => {
  if (running) {
    renderer.resize(stage);
    activeMode.init(stage.clientWidth, stage.clientHeight);
  }
});

renderModeMeta(currentModeKey);
updateMetricsUI();
