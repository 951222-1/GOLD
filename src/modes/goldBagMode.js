import { BaseMode } from './baseMode.js';
import { sound } from '../services/audio.js';

const BASE = import.meta.env.BASE_URL || './';
const ASSETS_CACHE = {};

function getAsset(name) {
  if (!ASSETS_CACHE[name]) {
    const img = new Image();
    img.src = `${BASE}images/${name}`.replace('//', '/');
    ASSETS_CACHE[name] = img;
  }
  return ASSETS_CACHE[name];
}

// 沿用淘金貴重寶物圖案 (雙手打開袋口接住！)
const TREASURE_TYPES = [
  { id: 'gold_dust', name: '天然淘金沙', imageName: 'gold_dust.png', icon: '✨', value: 800, weight: 10, color: '#facc15', isJunk: false, scale: 1.0 },
  { id: 'gold_coin', name: '西班牙古金幣', imageName: 'gold_coin.png', icon: '🪙', value: 2500, weight: 35, color: '#f59e0b', isJunk: false, scale: 0.98 },
  { id: 'gold_nugget', name: '天然狗頭金', imageName: 'gold_nugget.png', icon: '👑', value: 6500, weight: 80, color: '#fbbf24', isJunk: false, scale: 1.08 },
  { id: 'ruby', name: '閃耀紅寶石', imageName: 'ruby.png', icon: '💎', value: 12000, weight: 15, color: '#f43f5e', isJunk: false, scale: 1.0 },
  { id: 'amber', name: '遠古琥珀化石', imageName: 'amber.png', icon: '🦖', value: 20000, weight: 45, color: '#ea580c', isJunk: false, scale: 1.05 },
];

// 沿用淘金趣味雜物圖案 (雙手併攏關袋彈飛！)
const JUNK_TYPES = [
  { id: 'rusty_bolt', name: '生鏽大螺帽', imageName: 'rusty_bolt.png', icon: '🔩', value: 0, weight: 25, color: '#a8a29e', isJunk: true, scale: 0.95 },
  { id: 'soda_can', name: '壓扁易開罐', imageName: 'soda_can.png', icon: '🥫', value: 0, weight: 12, color: '#ef4444', isJunk: true, scale: 1.02 },
  { id: 'old_boot', name: '破爛泡水鞋', imageName: 'old_boot.png', icon: '👞', value: 0, weight: 220, color: '#b45309', isJunk: true, scale: 1.1 },
  { id: 'rusty_key', name: '神祕生鏽鑰匙', imageName: 'rusty_key.png', icon: '🗝️', value: 0, weight: 18, color: '#d97706', isJunk: true, scale: 0.98 },
  { id: 'old_magnet', name: '廢棄老磁鐵', imageName: 'old_magnet.png', icon: '🧲', value: 0, weight: 40, color: '#dc2626', isJunk: true, scale: 1.02 },
  { id: 'fish_bone', name: '深山魚骨頭', imageName: 'fish_bone.png', icon: '🦴', value: 0, weight: 5, color: '#e2e8f0', isJunk: true, scale: 1.05 },
];

const VARIANT_META = {
  endless: { id: 'goldbag', title: '麻布袋・無盡舒壓' },
  timed: { id: 'goldbag-timed', title: '麻布袋・60秒衝刺' },
  stages: { id: 'goldbag-stages', title: '麻布袋・關卡漸進' },
};

export class GoldBagMode extends BaseMode {
  constructor(variant = 'endless') {
    const meta = VARIANT_META[variant] || VARIANT_META.endless;
    super(meta.id, meta.title, { needPose: false, needHand: true });

    this.variant = variant; // 'endless' | 'timed' | 'stages'

    // 袋口開合狀態 (預設打開)
    this.isBagOpen = true;
    this.openAnim = 1.0; // 0 (關閉) ~ 1 (打開) 平滑動畫值
    this.spreadRatio = 0.35; // 雙手開合比例
    this.hasTwoHands = false;

    // 麻布袋動態視覺反饋
    this.bagBounce = 0; // 接到寶物 Q 彈
    this.bagShake = 0; // 誤接雜物晃動
    this.shieldFlash = 0; // 關袋彈飛閃光
    this.morphPop = 0; // 開合瞬間彈性張力 (-1 關袋收緊 / +1 開袋撐開)

    // 掉落物、粒子與浮動提示
    this.fallingItems = [];
    this.sparkles = [];
    this.impactRings = [];
    this.popups = [];
    this.nextSpawnTime = 0;
    this.pendingDoubleSpawn = null;

    // 通用累積統計
    this.totalEarnings = 0;
    this.caughtTreasures = 0;
    this.blockedJunk = 0;
    this.caughtJunk = 0;
    this.combo = 0;
    this.bestCombo = 0;

    // 60秒限時衝刺狀態
    this.timeLimitSec = 60;
    this.remainingSec = 60;
    this.lastFrameTime = 0;
    this.isFever = false;
    this.isFinished = false;

    // 關卡漸進狀態 (共 5 個階段，每階段 30 秒，換關休息 5 秒)
    this.stage = 1;
    this.maxStages = 5;
    this.stageDurationSec = 30;
    this.stageRemainingSec = 30;
    this.restDurationSec = 5;
    this.stageEarnings = 0;
    this.stageTarget = 10000;
    this.lives = 3;
    this.maxLives = 3;
    this.stageClearUntil = 0;
    this.isAllClear = false;
    this.isGameOver = false;

    this.promptText = '🙌 雙手張開＝打開麻布袋接寶，雙手併攏＝關起袋口彈開雜物！';

    this.preloadAssets();
  }

  preloadAssets() {
    const list = [
      'fp_river_scene.png',
      'burlap_bag_open.png',
      'burlap_bag_open_front.png',
      'burlap_bag_closed.png',
      'gold_dust.png', 'gold_coin.png', 'gold_nugget.png', 'ruby.png', 'amber.png',
      'rusty_bolt.png', 'soda_can.png', 'old_boot.png', 'rusty_key.png', 'old_magnet.png', 'fish_bone.png',
    ];
    list.forEach(getAsset);
  }

  getStageTarget(stageNum) {
    const targets = [22000, 32000, 45000, 60000, 80000];
    return targets[Math.min(targets.length - 1, Math.max(0, stageNum - 1))];
  }

  getComboMultiplier() {
    if (this.variant !== 'timed') return 1;
    if (this.combo >= 10) return 3;
    if (this.combo >= 6) return 2;
    if (this.combo >= 3) return 1.5;
    return 1;
  }

  getTimedRankTitle() {
    if (this.totalEarnings >= 120000) return '👑 傳奇淘金王';
    if (this.totalEarnings >= 70000) return '💎 黃金大亨';
    if (this.totalEarnings >= 35000) return '🪙 熟練淘金客';
    return '🎒 淘金探險家';
  }

  init(width, height) {
    this.reset();
    const now = performance.now();
    this.lastFrameTime = now;
    this.nextSpawnTime = now + 900;
  }

  reset() {
    const now = performance.now();
    this.count = 0;
    this.totalEarnings = 0;
    this.caughtTreasures = 0;
    this.blockedJunk = 0;
    this.caughtJunk = 0;
    this.combo = 0;
    this.bestCombo = 0;
    this.isBagOpen = true;
    this.openAnim = 1.0;
    this.bagBounce = 0;
    this.bagShake = 0;
    this.shieldFlash = 0;
    this.morphPop = 0;
    this.fallingItems = [];
    this.sparkles = [];
    this.impactRings = [];
    this.popups = [];
    this.pendingDoubleSpawn = null;
    this.lastFrameTime = now;
    this.nextSpawnTime = now + 900;

    // 限時衝刺重置
    this.remainingSec = this.timeLimitSec;
    this.isFever = false;
    this.isFinished = false;

    // 關卡漸進重置 (5 階段、每階段 30 秒、換關休息 5 秒)
    this.stage = 1;
    this.stageRemainingSec = this.stageDurationSec;
    this.stageEarnings = 0;
    this.stageTarget = this.getStageTarget(1);
    this.lives = this.maxLives;
    this.stageClearUntil = 0;
    this.isAllClear = false;
    this.isGameOver = false;

    if (this.variant === 'timed') {
      this.promptText = '⏱️ 60秒限時開跑！張開接寶、併攏彈開雜物，衝刺最高財富！';
    } else if (this.variant === 'stages') {
      this.promptText = `🏆 第 1 / ${this.maxStages} 關（30秒）目標 $${this.stageTarget.toLocaleString()}！小心別裝到雜物！`;
    } else {
      this.promptText = '🙌 雙手張開＝打開麻布袋接寶，雙手併攏＝關起袋口彈開雜物！';
    }
  }

  // 取得左右手掌心位置
  getHands(handResult, width, height) {
    const hands = [];
    if (handResult?.landmarks?.length) {
      for (const h of handResult.landmarks) {
        const palm = h[9] || h[0];
        hands.push({
          x: (1 - palm.x) * width,
          y: palm.y * height,
        });
      }
    }
    hands.sort((a, b) => a.x - b.x);
    return {
      left: hands[0] || null,
      right: hands[1] || null,
    };
  }

  // 生成一個從上方落向麻布袋的寶物或雜物
  spawnItem(width, height, forceJunk = null) {
    let junkChance = 0.38;
    let speedMult = 1.0;

    // 關卡模式專屬難度曲線 (第 1 關就有節奏，1~5 關明顯階梯加速)
    if (this.variant === 'timed') {
      junkChance = this.isFever ? 0.28 : 0.36;
      speedMult = this.isFever ? 1.28 : 1.06;
    } else if (this.variant === 'stages') {
      const stageJunk = [0.38, 0.44, 0.48, 0.52, 0.55];
      const stageSpeed = [1.14, 1.30, 1.48, 1.64, 1.80];
      const idx = Math.min(4, Math.max(0, this.stage - 1));
      junkChance = stageJunk[idx];
      speedMult = stageSpeed[idx];
    }

    const isJunk = forceJunk !== null ? forceJunk : Math.random() < junkChance;
    let cfg;
    if (isJunk) {
      cfg = JUNK_TYPES[Math.floor(Math.random() * JUNK_TYPES.length)];
    } else if (this.variant === 'timed' && this.isFever && Math.random() < 0.65) {
      // 黃金狂熱時間高價寶物機率大幅提升！
      const highTier = TREASURE_TYPES.slice(2); // 狗頭金、紅寶石、琥珀
      cfg = highTier[Math.floor(Math.random() * highTier.length)];
    } else if (this.variant === 'stages') {
      // 關卡模式依階段控制寶物稀缺度，避免第 1~2 關一顆琥珀直接秒過
      const r = Math.random();
      if (this.stage <= 2) {
        if (r < 0.22) cfg = TREASURE_TYPES[0];      // 金沙 800
        else if (r < 0.56) cfg = TREASURE_TYPES[1]; // 古金幣 2500
        else if (r < 0.86) cfg = TREASURE_TYPES[2]; // 狗頭金 6500
        else if (r < 0.96) cfg = TREASURE_TYPES[3]; // 紅寶石 12000
        else cfg = TREASURE_TYPES[4];               // 琥珀 20000
      } else {
        if (r < 0.10) cfg = TREASURE_TYPES[0];
        else if (r < 0.30) cfg = TREASURE_TYPES[1];
        else if (r < 0.60) cfg = TREASURE_TYPES[2];
        else if (r < 0.84) cfg = TREASURE_TYPES[3];
        else cfg = TREASURE_TYPES[4];
      }
    } else {
      cfg = TREASURE_TYPES[Math.floor(Math.random() * TREASURE_TYPES.length)];
    }

    const xOffset = (Math.random() - 0.5) * Math.min(72, width * 0.08);
    const baseSpeed = Math.max(2.6, height * 0.0052) * speedMult;

    this.fallingItems.push({
      ...cfg,
      x: width * 0.5 + xOffset,
      y: -55,
      vx: (Math.random() - 0.5) * 0.35,
      vy: baseSpeed * (0.9 + Math.random() * 0.22),
      rotation: (Math.random() - 0.5) * 0.5,
      rotSpeed: (Math.random() - 0.5) * 0.035,
      bounced: false,
      enteringBag: false,
      alpha: 1,
    });
  }

  // 產生星光粒子
  emitSparkles(x, y, color, count = 14) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.3;
      const spd = 2.2 + Math.random() * 4.5;
      this.sparkles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 2.0,
        size: 3 + Math.random() * 4,
        color,
        alpha: 1,
      });
    }
  }

  // 慶祝滿天星雨
  emitCelebration(width, height) {
    const colors = ['#facc15', '#fbbf24', '#38bdf8', '#f43f5e', '#4ade80'];
    for (let i = 0; i < 45; i++) {
      this.sparkles.push({
        x: width * (0.2 + Math.random() * 0.6),
        y: height * (0.25 + Math.random() * 0.35),
        vx: (Math.random() - 0.5) * 8,
        vy: -3 - Math.random() * 6,
        size: 4 + Math.random() * 5,
        color: colors[i % colors.length],
        alpha: 1,
      });
    }
  }

  update({ handResult }, renderer, width, height) {
    const ctx = renderer.ctx;
    const now = performance.now();
    const dt = this.lastFrameTime ? Math.min(0.1, (now - this.lastFrameTime) / 1000) : 0.016;
    this.lastFrameTime = now;

    // 1. 偵測雙手開合距離 (含防抖動遲滯區間 + 即時微幅跟隨感)
    const { left, right } = this.getHands(handResult, width, height);
    if (left && right) {
      this.hasTwoHands = true;
      const dist = Math.hypot(right.x - left.x, (right.y - left.y) * 0.35);
      const rawRatio = dist / Math.max(1, width);
      this.spreadRatio += (rawRatio - this.spreadRatio) * 0.4;

      const prevOpen = this.isBagOpen;
      if (this.isBagOpen && this.spreadRatio < 0.25) {
        this.isBagOpen = false;
      } else if (!this.isBagOpen && this.spreadRatio > 0.31) {
        this.isBagOpen = true;
      }

      if (prevOpen !== this.isBagOpen) {
        this.morphPop = this.isBagOpen ? 1.0 : -1.0;
        sound.playClick();
      }
    } else {
      this.hasTwoHands = false;
    }

    // 平滑開合動畫值
    let targetAnim = this.isBagOpen ? 1.0 : 0.0;
    if (this.hasTwoHands) {
      const continuous = Math.max(0, Math.min(1, (this.spreadRatio - 0.16) / 0.24));
      targetAnim = this.isBagOpen
        ? Math.max(0.65, continuous)
        : Math.min(0.35, continuous);
    }
    this.openAnim += (targetAnim - this.openAnim) * 0.22;

    // 彈性衰減
    this.bagBounce *= 0.84;
    this.bagShake *= 0.85;
    this.shieldFlash *= 0.86;
    this.morphPop *= 0.82;

    // 1B. 玩法專屬計時／過關狀態更新
    const isPausedForOverlay = this.isFinished || this.isAllClear || this.isGameOver || (now < this.stageClearUntil);

    if (this.variant === 'timed' && !this.isFinished) {
      this.remainingSec = Math.max(0, this.remainingSec - dt);
      if (this.remainingSec <= 15 && !this.isFever && this.remainingSec > 0) {
        this.isFever = true;
        sound.playSparkle();
        this.promptText = '🔥 最後 15 秒！黃金狂熱時間，高價大寶物加倍落下！';
      }
      if (this.remainingSec <= 0) {
        this.isFinished = true;
        this.fallingItems = [];
        sound.playVictoryApplause();
        this.emitCelebration(width, height);
        this.promptText = '🎉 60 秒衝刺結束！點擊下方「重設計數/分數」再挑戰一次！';
      }
    }

    // 關卡模式：每階段 30 秒倒數 & 換關休息 5 秒
    if (this.variant === 'stages' && !this.isGameOver && !this.isAllClear) {
      if (this.stageClearUntil > 0) {
        // 5 秒休息結束 -> 自動進入下一階段
        if (now >= this.stageClearUntil) {
          this.stageClearUntil = 0;
          this.stage += 1;
          this.stageRemainingSec = this.stageDurationSec;
          this.stageEarnings = 0;
          this.stageTarget = this.getStageTarget(this.stage);
          this.lives = this.maxLives;
          this.nextSpawnTime = now + 700;
          this.promptText = `🏆 第 ${this.stage} / ${this.maxStages} 關開始（30秒）！目標 $${this.stageTarget.toLocaleString()}！`;
        }
      } else {
        this.stageRemainingSec = Math.max(0, this.stageRemainingSec - dt);
        if (this.stageRemainingSec <= 0) {
          if (this.stageEarnings >= this.stageTarget) {
            this.completeCurrentStage(width, height, now, true);
          } else {
            // 30 秒結束未達目標金額 -> 挑戰失敗！
            this.isGameOver = true;
            this.fallingItems = [];
            this.pendingDoubleSpawn = null;
            sound.playJunk();
            this.promptText = `⏱️ 時間到！第 ${this.stage} 關還差 $${(this.stageTarget - this.stageEarnings).toLocaleString()}，再試一次！`;
          }
        }
      }
    }

    // 2. 定時生成掉落寶物／雜物
    if (!isPausedForOverlay) {
      const maxSimultaneous =
        (this.variant === 'timed' && this.isFever) ||
        (this.variant === 'stages' && this.stage >= 2)
          ? (this.variant === 'stages' && this.stage >= 4 ? 4 : 3)
          : 2;
      const activeFalling = this.fallingItems.filter((it) => !it.bounced && !it.enteringBag).length;

      // 處理關卡模式的「一真一假」雙連落第二顆
      if (this.pendingDoubleSpawn && now >= this.pendingDoubleSpawn.time) {
        this.spawnItem(width, height, this.pendingDoubleSpawn.isJunk);
        this.pendingDoubleSpawn = null;
      } else if (now >= this.nextSpawnTime && activeFalling < maxSimultaneous) {
        const doubleChance = this.variant === 'stages'
          ? [0.15, 0.35, 0.45, 0.55, 0.65][Math.min(4, this.stage - 1)]
          : 0;

        if (this.variant === 'stages' && Math.random() < doubleChance) {
          const firstIsJunk = Math.random() < 0.5;
          this.spawnItem(width, height, firstIsJunk);
          const pairGap = Math.max(400, 580 - (this.stage - 1) * 40);
          this.pendingDoubleSpawn = {
            time: now + pairGap,
            isJunk: !firstIsJunk,
          };
          const stageNextGap = [1250, 1080, 940, 820, 720][Math.min(4, this.stage - 1)];
          this.nextSpawnTime = now + stageNextGap;
        } else {
          this.spawnItem(width, height);
          let minGap = 1650;
          let randGap = 650;
          if (this.variant === 'timed') {
            minGap = this.isFever ? 920 : 1320;
            randGap = this.isFever ? 380 : 480;
          } else if (this.variant === 'stages') {
            minGap = [1180, 1000, 860, 740, 640][Math.min(4, this.stage - 1)];
            randGap = [340, 300, 260, 220, 200][Math.min(4, this.stage - 1)];
          }
          this.nextSpawnTime = now + minGap + Math.random() * randGap;
        }
      }
    }

    // 計算麻布袋尺寸與袋口碰撞高度
    const bagH = Math.max(175, Math.min(275, height * 0.45));
    const bagW = bagH * (this.isBagOpen ? 0.95 : 0.79);
    const bagX = width * 0.5;
    const bagY = height * 0.75;
    const mouthY = bagY - bagH * 0.24;

    // 3. 更新掉落、掉入袋中與彈飛物理
    for (let i = this.fallingItems.length - 1; i >= 0; i--) {
      const item = this.fallingItems[i];
      item.x += item.vx;
      item.y += item.vy;
      item.rotation += item.rotSpeed;

      if (item.enteringBag) {
        item.vx = (bagX - item.x) * 0.14;
        item.vy += 0.35;
        item.enterScale = Math.max(0.65, (item.enterScale || 1) * 0.965);
        if (item.y > bagY + bagH * 0.08) {
          item.alpha -= 0.18;
        }
        if (item.y > bagY + bagH * 0.22 || item.alpha <= 0) {
          this.fallingItems.splice(i, 1);
        }
        continue;
      }

      if (item.bounced) {
        item.vy += 0.48;
        item.alpha -= 0.016;
        if (item.y > height + 120 || item.x < -120 || item.x > width + 120 || item.alpha <= 0) {
          this.fallingItems.splice(i, 1);
        }
        continue;
      }

      // 抵達麻布袋袋口高度
      if (item.y >= mouthY) {
        if (this.isBagOpen) {
          // 🟢 袋口打開 -> 啟動「掉進袋子裡」前緣遮擋動畫！
          item.enteringBag = true;
          item.enterScale = 1.0;
          item.vy = Math.max(item.vy, 5.2);

          if (!item.isJunk) {
            this.combo += 1;
            if (this.combo > this.bestCombo) this.bestCombo = this.combo;

            const mult = this.getComboMultiplier();
            const earned = Math.round(item.value * mult);
            this.totalEarnings += earned;
            this.caughtTreasures += 1;
            this.count = this.caughtTreasures;

            this.bagBounce = 1.0;
            sound.playCoinClink();
            this.emitSparkles(bagX, mouthY, item.color, 16);

            const multTag = mult > 1 ? ` (${mult}x!)` : '';
            const comboTag = this.combo >= 3 ? ` 🔥x${this.combo}` : '';
            this.popups.push({
              x: bagX,
              y: mouthY - 36,
              text: `${item.icon} ${item.name} +$${earned.toLocaleString()}${multTag}${comboTag}`,
              color: item.color,
              alpha: 1.0,
              imageName: null,
            });
            this.promptText = `✨ 漂亮接住 ${item.name}！繼續保持！`;

            // 關卡模式過關判定 (達標即提早過關，進入 5 秒休息或全破 5 關！)
            if (this.variant === 'stages' && !this.isGameOver && !this.isAllClear && now >= this.stageClearUntil) {
              this.stageEarnings += earned;
              if (this.stageEarnings >= this.stageTarget) {
                this.completeCurrentStage(width, height, now, true);
              }
            }
          } else {
            // 誤接雜物
            this.caughtJunk += 1;
            this.combo = 0;
            this.bagShake = 1.0;
            sound.playJunk();

            if (this.variant === 'stages' && !this.isGameOver) {
              this.lives = Math.max(0, this.lives - 1);
              this.popups.push({
                x: bagX,
                y: mouthY - 36,
                text: `${item.icon} 裝到 ${item.name}！💔 -1 愛心`,
                color: '#f87171',
                alpha: 1.0,
                imageName: null,
              });
              if (this.lives <= 0) {
                this.isGameOver = true;
                this.fallingItems = [];
                this.pendingDoubleSpawn = null;
                this.promptText = `💔 愛心用完了！最終闖到第 ${this.stage} 關，按「重設計數/分數」再戰！`;
              } else {
                this.promptText = `😅 小心！剩餘 ${this.lives} 顆愛心，看到雜物記得併攏雙手關袋喔！`;
              }
            } else {
              this.popups.push({
                x: bagX,
                y: mouthY - 36,
                text: `${item.icon} 裝到 ${item.name} 了！下次關袋擋掉～`,
                color: '#f87171',
                alpha: 1.0,
                imageName: null,
              });
              this.promptText = `😅 哎呀！${item.name} 掉進袋子了，看到雜物記得雙手併攏關袋喔！`;
            }
          }
        } else {
          // 🛡️ 袋口關閉 -> 物理彈飛出去！
          item.bounced = true;
          item.y = mouthY - 6;
          const dir = item.x >= bagX ? 1 : -1;
          item.vx = dir * (6.8 + Math.random() * 4.2);
          item.vy = -(9.5 + Math.random() * 3.2);
          item.rotSpeed = dir * (0.16 + Math.random() * 0.08);

          this.shieldFlash = 1.0;
          this.bagBounce = 0.45;
          this.impactRings.push({
            x: bagX,
            y: mouthY,
            radius: 20,
            maxRadius: bagW * 0.65,
            color: item.isJunk ? '#38bdf8' : '#fbbf24',
            alpha: 0.9,
          });

          if (item.isJunk) {
            this.blockedJunk += 1;
            this.combo += 1;
            if (this.combo > this.bestCombo) this.bestCombo = this.combo;
            sound.playSparkle();
            this.emitSparkles(bagX, mouthY, '#7dd3fc', 10);

            this.popups.push({
              x: bagX,
              y: mouthY - 28,
              text: `🛡️ 漂亮彈開 ${item.name}！`,
              color: '#38bdf8',
              alpha: 1.0,
              imageName: null,
            });
            this.promptText = `🛡️ 反應超快！成功把 ${item.name} 彈飛出去！`;
          } else {
            sound.playClick();
            this.popups.push({
              x: bagX,
              y: mouthY - 28,
              text: `💨 ${item.name} 被彈走了！`,
              color: '#fde68a',
              alpha: 1.0,
              imageName: null,
            });
            this.promptText = `💨 可惜！${item.name} 被關起的袋口彈走了，看到寶物記得張開雙手喔！`;
          }
        }
      }
    }

    // 4. 更新星光粒子、撞擊波紋與浮動文字
    for (let i = this.sparkles.length - 1; i >= 0; i--) {
      const s = this.sparkles[i];
      s.x += s.vx;
      s.y += s.vy;
      s.vy += 0.12;
      s.alpha -= 0.024;
      if (s.alpha <= 0) this.sparkles.splice(i, 1);
    }

    for (let i = this.impactRings.length - 1; i >= 0; i--) {
      const ring = this.impactRings[i];
      ring.radius += 6.5;
      ring.alpha -= 0.055;
      if (ring.alpha <= 0) this.impactRings.splice(i, 1);
    }

    for (let i = this.popups.length - 1; i >= 0; i--) {
      const pop = this.popups[i];
      pop.y -= 1.2;
      pop.alpha -= 0.016;
      if (pop.alpha <= 0) this.popups.splice(i, 1);
    }

    // 5. 渲染畫面
    this.renderCanvas(ctx, width, height, bagX, bagY, bagW, bagH, mouthY, left, right, now);
  }

  renderCanvas(ctx, width, height, bagX, bagY, bagW, bagH, mouthY, left, right, now) {
    ctx.save();

    // 1. 沿用山林溪流底圖
    const riverScene = getAsset('fp_river_scene.png');
    if (riverScene.complete && riverScene.naturalWidth > 0) {
      ctx.drawImage(riverScene, 0, 0, width, height);
    } else {
      const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
      bgGrad.addColorStop(0, '#7dd3fc');
      bgGrad.addColorStop(1, '#075985');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);
    }

    // 壓淡背景河床（暖土黃深褐柔化遮罩 + 四周暗角），讓前景寶物、麻布袋與雙手提示清晰跳出
    ctx.fillStyle = this.isFever && !this.isFinished
      ? 'rgba(72, 42, 12, 0.42)'
      : 'rgba(42, 30, 16, 0.42)';
    ctx.fillRect(0, 0, width, height);

    const vignette = ctx.createRadialGradient(
      width * 0.5,
      height * 0.52,
      Math.min(width, height) * 0.22,
      width * 0.5,
      height * 0.52,
      Math.max(width, height) * 0.72
    );
    vignette.addColorStop(0, 'rgba(18, 12, 6, 0)');
    vignette.addColorStop(1, 'rgba(16, 10, 5, 0.38)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, width, height);

    // 2. 繪製落點輔助微光線
    ctx.save();
    const laneGrad = ctx.createLinearGradient(0, 0, 0, mouthY);
    laneGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
    laneGrad.addColorStop(0.5, this.isBagOpen ? 'rgba(250, 204, 21, 0.11)' : 'rgba(56, 189, 248, 0.11)');
    laneGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = laneGrad;
    ctx.fillRect(bagX - 55, 0, 110, mouthY);
    ctx.restore();

    // 3. 準備麻布袋變換參數 (三層夾心繪製：後壁 -> 掉入袋中的物品 -> 前緣袋身)
    const openImg = getAsset('burlap_bag_open.png');
    const openFrontImg = getAsset('burlap_bag_open_front.png');
    const closedImg = getAsset('burlap_bag_closed.png');
    const shakeOffsetX = Math.sin(now * 0.05) * 14 * this.bagShake;

    const openT = Math.max(0, Math.min(1, this.openAnim));
    const popElasticX = this.morphPop * 0.14;
    const popElasticY = -this.morphPop * 0.10;
    const scaleX = (0.86 + openT * 0.20) + this.bagBounce * 0.12 + popElasticX;
    const scaleY = (1.08 - openT * 0.12) - this.bagBounce * 0.09 + popElasticY;
    const bagBottomY = bagY + bagH * 0.5;

    const hasOpen = openImg && openImg.complete && openImg.naturalWidth > 0;
    const hasOpenFront = openFrontImg && openFrontImg.complete && openFrontImg.naturalWidth > 0;
    const hasClosed = closedImg && closedImg.complete && closedImg.naturalWidth > 0;

    // 3A. 【後層】繪製麻布袋後壁與袋內深處
    ctx.save();
    ctx.translate(bagX + shakeOffsetX, bagBottomY);
    ctx.scale(scaleX, scaleY);

    const auraGrad = ctx.createRadialGradient(0, -bagH * 0.6, 20, 0, -bagH * 0.6, bagW * 0.75);
    if (this.isBagOpen) {
      auraGrad.addColorStop(0, `rgba(250, 204, 21, ${0.22 + openT * 0.16})`);
      auraGrad.addColorStop(1, 'rgba(250, 204, 21, 0)');
    } else {
      auraGrad.addColorStop(0, `rgba(56, 189, 248, ${0.26 + this.shieldFlash * 0.45})`);
      auraGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    }
    ctx.fillStyle = auraGrad;
    ctx.beginPath();
    ctx.arc(0, -bagH * 0.6, bagW * 0.75, 0, Math.PI * 2);
    ctx.fill();

    if (hasClosed && openT < 0.98) {
      ctx.save();
      ctx.globalAlpha = 1 - openT;
      const drawW = bagH * (closedImg.naturalWidth / closedImg.naturalHeight);
      ctx.drawImage(closedImg, -drawW / 2, -bagH, drawW, bagH);
      ctx.restore();
    }

    if (hasOpen && openT > 0.02) {
      ctx.save();
      ctx.globalAlpha = openT;
      const drawW = bagH * (openImg.naturalWidth / openImg.naturalHeight);
      ctx.drawImage(openImg, -drawW / 2, -bagH, drawW, bagH);
      ctx.restore();
    }

    if (!hasOpen && !hasClosed) {
      ctx.beginPath();
      ctx.ellipse(0, -bagH / 2, bagW * 0.45, bagH * 0.45, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#b4834b';
      ctx.fill();
    }
    ctx.restore();

    // 3B. 【中間層】繪製掉落中＆正在沉入袋子裡的物品
    const itemSize = Math.max(82, Math.min(118, height * 0.18));
    for (const item of this.fallingItems) {
      if (item.bounced) continue;
      this.drawFallingItem(ctx, item, itemSize * (item.enterScale || 1));
    }

    // 3C. 【前層】疊加打開麻布袋的「前緣袋唇與袋身」
    ctx.save();
    ctx.translate(bagX + shakeOffsetX, bagBottomY);
    ctx.scale(scaleX, scaleY);

    if (hasOpenFront && openT > 0.02) {
      ctx.save();
      ctx.globalAlpha = openT;
      const drawW = bagH * (openFrontImg.naturalWidth / openFrontImg.naturalHeight);
      ctx.drawImage(openFrontImg, -drawW / 2, -bagH, drawW, bagH);
      ctx.restore();
    }

    if (Math.abs(this.morphPop) > 0.08) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.85, Math.abs(this.morphPop));
      ctx.strokeStyle = this.morphPop > 0 ? '#fde047' : '#7dd3fc';
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      const arcY = -bagH * 0.76;
      const arcSpread = bagW * (0.42 + (1 - Math.abs(this.morphPop)) * 0.18);
      ctx.beginPath();
      ctx.arc(-arcSpread, arcY, 16, Math.PI * 0.7, Math.PI * 1.3);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(arcSpread, arcY, 16, -Math.PI * 0.3, Math.PI * 0.3);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();

    // 5. 繪製已彈飛的物品
    for (const item of this.fallingItems) {
      if (!item.bounced) continue;
      this.drawFallingItem(ctx, item, itemSize);
    }

    // 6. 繪製撞擊波紋與星光粒子
    for (const ring of this.impactRings) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, ring.alpha);
      ctx.beginPath();
      ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
      ctx.strokeStyle = ring.color;
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.restore();
    }

    for (const s of this.sparkles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, s.alpha);
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 7. 麻布袋正下方「雙手開合感應條」(含清晰標籤與開合分界刻度)
    ctx.save();
    const barW = 220;
    const barH = 14;
    const barX = bagX - barW / 2;
    const barY = Math.min(height - 24, bagBottomY + 12);

    // 深棕高對比外框底槽
    ctx.fillStyle = 'rgba(20, 12, 6, 0.86)';
    ctx.strokeStyle = 'rgba(217, 164, 65, 0.65)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW, barH, 7);
    ctx.fill();
    ctx.stroke();

    // 依開合程度由中心往兩側展開
    const fillW = Math.max(18, barW * openT);
    ctx.fillStyle = this.isBagOpen ? '#4ade80' : '#38bdf8';
    ctx.beginPath();
    ctx.roundRect(bagX - fillW / 2, barY + 2, fillW, barH - 4, 5);
    ctx.fill();

    // 兩側文字標示 (併攏 / 張開)
    ctx.font = 'bold 12px sans-serif';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0,0,0,0.95)';
    ctx.shadowBlur = 4;
    ctx.textAlign = 'right';
    ctx.fillStyle = !this.isBagOpen ? '#7dd3fc' : '#d6c3a5';
    ctx.fillText('併攏(關)', barX - 8, barY + barH / 2);

    ctx.textAlign = 'left';
    ctx.fillStyle = this.isBagOpen ? '#86efac' : '#d6c3a5';
    ctx.fillText('張開(開)', barX + barW + 8, barY + barH / 2);
    ctx.restore();

    // 8. 浮動得分／擋掉提示
    for (const pop of this.popups) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pop.alpha);
      ctx.font = 'bold 20px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = pop.color;
      ctx.shadowColor = 'rgba(0,0,0,0.95)';
      ctx.shadowBlur = 7;
      ctx.fillText(pop.text, pop.x, pop.y + 16);
      ctx.restore();
    }

    // 9. HUD：頂部提示、袋口開合膠囊、玩法專屬儀表（倒數計時／關卡進度與愛心）
    this.renderHUD(ctx, width, height, left, right, now);

    // 10. 過關 5 秒休息倒數 / 限時結算 / 全破 5 關 / 闖關結束卡片
    if (this.variant === 'stages' && now < this.stageClearUntil) {
      this.renderStageClearBanner(ctx, width, height, now);
    } else if (this.isFinished || this.isAllClear || this.isGameOver) {
      this.renderResultOverlay(ctx, width, height);
    }

    ctx.restore();
  }

  renderHUD(ctx, width, height, left, right, now) {
    ctx.save();

    // 頂部文字引導 (加上深棕半透明底條，確保文字清晰易讀)
    ctx.font = 'bold 15px sans-serif';
    const maxPromptW = Math.max(220, width - 440);
    const promptW = Math.min(width - 32, Math.min(maxPromptW, ctx.measureText(this.promptText).width + 32));
    ctx.fillStyle = 'rgba(20, 12, 6, 0.72)';
    ctx.strokeStyle = 'rgba(217, 164, 65, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(width / 2 - promptW / 2, 12, promptW, 34, 17);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fef3c7';
    ctx.shadowColor = 'rgba(0,0,0,0.9)';
    ctx.shadowBlur = 4;
    ctx.fillText(this.promptText, width / 2, 29);
    ctx.textBaseline = 'alphabetic';

    // 左上角：袋口開合狀態膠囊
    const pillX = 18;
    const pillY = 18;
    const pillW = 195;
    const pillH = 38;
    ctx.shadowBlur = 0;
    ctx.fillStyle = this.isBagOpen ? 'rgba(20, 83, 45, 0.85)' : 'rgba(12, 74, 110, 0.88)';
    ctx.strokeStyle = this.isBagOpen ? '#4ade80' : '#38bdf8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(pillX, pillY, pillW, pillH, 19);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(
      this.isBagOpen ? '🟢 袋口打開：接取中' : '🛡️ 袋口關閉：彈開中',
      pillX + 16,
      pillY + 24
    );

    // 玩法專屬 HUD（放在左上角膠囊下方，避開右上角 Webcam 預覽窗）
    if (this.variant === 'timed') {
      const secInt = Math.ceil(this.remainingSec);
      const timerY = 66;
      const isUrgent = secInt <= 15 && secInt > 0;
      const pulse = isUrgent ? (0.85 + Math.sin(now * 0.015) * 0.15) : 1;

      ctx.save();
      ctx.fillStyle = isUrgent ? `rgba(153, 27, 27, ${0.88 * pulse})` : 'rgba(15, 23, 42, 0.84)';
      ctx.strokeStyle = isUrgent ? '#fbbf24' : '#38bdf8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(pillX, timerY, 195, 44, 14);
      ctx.fill();
      ctx.stroke();

      ctx.font = 'bold 18px sans-serif';
      ctx.fillStyle = isUrgent ? '#fde047' : '#ffffff';
      ctx.fillText(`⏱️ 剩餘 ${secInt} 秒`, pillX + 16, timerY + 28);

      if (this.isFever && !this.isFinished) {
        ctx.font = 'bold 13px sans-serif';
        ctx.fillStyle = '#fde047';
        ctx.fillText('🔥 FEVER 黃金狂熱！', pillX + 16, timerY + 62);
      }
      ctx.restore();
    } else if (this.variant === 'stages') {
      const boxY = 66;
      const stageSec = Math.ceil(this.stageRemainingSec);
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(pillX, boxY, 235, 92, 14);
      ctx.fill();
      ctx.stroke();

      const hearts = '❤️'.repeat(this.lives) + '🖤'.repeat(Math.max(0, this.maxLives - this.lives));
      ctx.font = 'bold 15px sans-serif';
      ctx.fillStyle = '#fde047';
      ctx.fillText(`🏆 第 ${this.stage} / ${this.maxStages} 關   ${hearts}`, pillX + 14, boxY + 24);

      ctx.font = 'bold 14px sans-serif';
      ctx.fillStyle = stageSec <= 8 ? '#f87171' : '#7dd3fc';
      ctx.fillText(`⏱️ 本關剩餘 ${stageSec} 秒`, pillX + 14, boxY + 46);

      ctx.font = 'bold 12px sans-serif';
      ctx.fillStyle = '#e2e8f0';
      ctx.fillText(
        `目標 $${this.stageEarnings.toLocaleString()} / $${this.stageTarget.toLocaleString()}`,
        pillX + 14,
        boxY + 66
      );

      // 目標進度條
      const pBarW = 205;
      const pct = Math.min(1, this.stageEarnings / Math.max(1, this.stageTarget));
      ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.beginPath();
      ctx.roundRect(pillX + 14, boxY + 74, pBarW, 8, 4);
      ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.roundRect(pillX + 14, boxY + 74, Math.max(6, pBarW * pct), 8, 4);
      ctx.fill();
      ctx.restore();
    }

    // 雙手即時高對比手掌圖示與開合動作提示連線
    const themeColor = this.isBagOpen ? '#4ade80' : '#38bdf8';
    const themeGlow = this.isBagOpen ? 'rgba(74, 222, 128, 0.35)' : 'rgba(56, 189, 248, 0.38)';
    const pulseWave = (Math.sin(now * 0.008) + 1) * 0.5;

    // 若雙手皆偵測到：在兩手之間畫出開合連線與動作方向標籤
    if (left && right) {
      ctx.save();
      ctx.beginPath();
      ctx.setLineDash([8, 6]);
      ctx.moveTo(left.x, left.y);
      ctx.lineTo(right.x, right.y);
      ctx.strokeStyle = themeColor;
      ctx.lineWidth = 3;
      ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
      ctx.shadowBlur = 6;
      ctx.stroke();
      ctx.setLineDash([]);

      // 連線中點動作方向小膠囊
      const midX = (left.x + right.x) / 2;
      const midY = (left.y + right.y) / 2;
      const actionLabel = this.isBagOpen ? '◄ 張開・接寶 ►' : '► 併攏・彈開 ◄';
      ctx.font = 'bold 13px sans-serif';
      const labelW = Math.max(122, ctx.measureText(actionLabel).width + 22);
      ctx.fillStyle = 'rgba(18, 12, 6, 0.88)';
      ctx.strokeStyle = themeColor;
      ctx.lineWidth = 2;
      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.roundRect(midX - labelW / 2, midY - 14, labelW, 28, 14);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(actionLabel, midX, midY);
      ctx.restore();
    } else if (!this.isFinished && !this.isAllClear && !this.isGameOver && now >= this.stageClearUntil) {
      // 未偵測到雙手時，給一個溫和顯眼的雙手動作引導提示框
      ctx.save();
      const guideY = height * 0.36;
      const guideW = Math.min(390, width - 48);
      const guideAlpha = 0.78 + pulseWave * 0.18;
      ctx.globalAlpha = guideAlpha;
      ctx.fillStyle = 'rgba(20, 12, 6, 0.84)';
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(width / 2 - guideW / 2, guideY - 24, guideW, 48, 24);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'bold 15px sans-serif';
      ctx.fillStyle = '#fef08a';
      ctx.fillText('✋ 請舉起雙手：張開＝開袋接寶 ｜ 併攏＝關袋彈開 🤚', width / 2, guideY);
      ctx.restore();
    }

    // 繪製左右手高對比發光手掌徽章 (清楚顯眼、不被背景河床吃掉)
    [
      { hand: left, isLeft: true },
      { hand: right, isLeft: false },
    ].forEach(({ hand, isLeft }) => {
      if (!hand) return;
      ctx.save();
      ctx.translate(hand.x, hand.y);

      // 外圈柔和呼吸光環
      const haloR = 30 + pulseWave * 5;
      ctx.beginPath();
      ctx.arc(0, 0, haloR, 0, Math.PI * 2);
      ctx.fillStyle = themeGlow;
      ctx.fill();

      // 高對比深褐實心底圓 + 粗亮色外框
      ctx.beginPath();
      ctx.arc(0, 0, 23, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(20, 12, 6, 0.88)';
      ctx.fill();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = themeColor;
      ctx.stroke();

      // 內圈細白高光增加銳利度
      ctx.beginPath();
      ctx.arc(0, 0, 19.5, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // 清晰大尺寸手掌圖示 (左右手鏡像對稱)
      ctx.save();
      if (!isLeft) ctx.scale(-1, 1);
      ctx.font = '24px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('✋', 0, 1);
      ctx.restore();

      // 動作方向小箭頭 (張開向外 / 併攏向內)
      const arrowDir = (isLeft ? -1 : 1) * (this.isBagOpen ? 1 : -1);
      const arrowOffset = (isLeft ? -1 : 1) * 34;
      ctx.fillStyle = themeColor;
      ctx.strokeStyle = '#140c06';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(arrowOffset + arrowDir * 8, 0);
      ctx.lineTo(arrowOffset - arrowDir * 4, -6);
      ctx.lineTo(arrowOffset - arrowDir * 4, 6);
      ctx.closePath();
      ctx.stroke();
      ctx.fill();

      ctx.restore();
    });

    ctx.restore();
  }

  // 完成目前階段：若為第 5 關則全破大勝利，否則進入 5 秒休息倒數
  completeCurrentStage(width, height, now, hitTarget) {
    this.fallingItems = [];
    this.pendingDoubleSpawn = null;
    sound.playVictoryApplause();
    this.emitCelebration(width, height);

    if (this.stage >= this.maxStages) {
      this.isAllClear = true;
      this.promptText = '👑 恭喜全破全部 5 個階段！點擊「重設計數/分數」可再挑戰一次！';
    } else {
      this.stageClearUntil = now + this.restDurationSec * 1000;
      const reason = hitTarget ? '達標過關' : '時間到完成';
      this.promptText = `🎉 第 ${this.stage} 關${reason}！先休息 5 秒鐘，準備迎接第 ${this.stage + 1} / ${this.maxStages} 關！`;
    }
  }

  renderStageClearBanner(ctx, width, height, now) {
    ctx.save();
    const restLeft = Math.max(1, Math.ceil((this.stageClearUntil - now) / 1000));
    const cardW = Math.min(480, width - 40);
    const cardH = 175;
    const cx = width / 2;
    const cy = height * 0.42;

    ctx.fillStyle = 'rgba(24, 15, 9, 0.92)';
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(cx - cardW / 2, cy - cardH / 2, cardW, cardH, 20);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillStyle = '#fde047';
    ctx.fillText(`🎉 第 ${this.stage} / ${this.maxStages} 關 過關！`, cx, cy - 36);

    ctx.font = 'bold 22px sans-serif';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText(`☕ 休息倒數：${restLeft} 秒`, cx, cy + 8);

    ctx.font = 'bold 15px sans-serif';
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(`雙手放鬆一下～ 愛心已補滿 ❤️❤️❤️  即將進入第 ${this.stage + 1} 關！`, cx, cy + 48);
    ctx.restore();
  }

  renderResultOverlay(ctx, width, height) {
    ctx.save();
    ctx.fillStyle = 'rgba(2, 8, 23, 0.68)';
    ctx.fillRect(0, 0, width, height);

    const cardW = Math.min(480, width - 40);
    const cardH = 265;
    const cx = width / 2;
    const cy = height / 2;

    const isVictory = this.isFinished || this.isAllClear;
    ctx.fillStyle = 'rgba(24, 15, 9, 0.95)';
    ctx.strokeStyle = isVictory ? '#facc15' : '#f87171';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(cx - cardW / 2, cy - cardH / 2, cardW, cardH, 22);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    if (this.isAllClear) {
      ctx.font = 'bold 28px sans-serif';
      ctx.fillStyle = '#fde047';
      ctx.fillText('🏆 恭喜全破 5 大階段！', cx, cy - 82);

      ctx.font = 'bold 22px sans-serif';
      ctx.fillStyle = '#4ade80';
      ctx.fillText('獲得最高榮耀：👑 1849 傳奇淘金大師', cx, cy - 42);
    } else if (this.isFinished) {
      ctx.font = 'bold 28px sans-serif';
      ctx.fillStyle = '#fde047';
      ctx.fillText('🎉 60秒限時挑戰完成！', cx, cy - 82);

      ctx.font = 'bold 22px sans-serif';
      ctx.fillStyle = '#38bdf8';
      ctx.fillText(`獲得稱號：${this.getTimedRankTitle()}`, cx, cy - 42);
    } else {
      ctx.font = 'bold 28px sans-serif';
      ctx.fillStyle = '#f87171';
      ctx.fillText('💔 闖關挑戰結束！', cx, cy - 82);

      ctx.font = 'bold 20px sans-serif';
      ctx.fillStyle = '#fde047';
      ctx.fillText(`最高突破至：第 ${this.stage} / ${this.maxStages} 關`, cx, cy - 42);
    }

    ctx.font = 'bold 20px sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`💰 總計財富：$${this.totalEarnings.toLocaleString()}`, cx, cy + 4);

    ctx.font = 'bold 15px sans-serif';
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(
      `🪙 接得寶物 ${this.caughtTreasures} 件   |   🛡️ 彈開雜物 ${this.blockedJunk} 件   |   🔥 最高連擊 x${this.bestCombo}`,
      cx,
      cy + 42
    );

    ctx.font = 'bold 15px sans-serif';
    ctx.fillStyle = '#4ade80';
    ctx.fillText('👉 點擊下方「重設計數/分數」按鈕即可立即再玩一次！', cx, cy + 92);
    ctx.restore();
  }

  drawFallingItem(ctx, item, baseSize) {
    const img = getAsset(item.imageName);
    const drawSize = baseSize * (item.scale || 1);

    ctx.save();
    ctx.globalAlpha = Math.max(0, item.alpha);
    ctx.translate(item.x, item.y);

    const glow = ctx.createRadialGradient(0, 0, drawSize * 0.12, 0, 0, drawSize * 0.68);
    if (!item.isJunk) {
      glow.addColorStop(0, 'rgba(250, 204, 21, 0.55)');
      glow.addColorStop(1, 'rgba(250, 204, 21, 0)');
    } else {
      glow.addColorStop(0, 'rgba(239, 68, 68, 0.35)');
      glow.addColorStop(1, 'rgba(239, 68, 68, 0)');
    }
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, drawSize * 0.68, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(item.rotation);
    if (img && img.complete && img.naturalWidth > 0) {
      ctx.drawImage(img, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
    } else {
      ctx.font = '44px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(item.icon, 0, 0);
    }
    ctx.restore();
  }

  getMetrics() {
    if (this.variant === 'timed') {
      return {
        count: this.caughtTreasures,
        label: '接得寶物數',
        status: `💰 $${this.totalEarnings.toLocaleString()} | ⏱️ ${Math.ceil(this.remainingSec)}s`,
        detail: `🛡️ 彈開 ${this.blockedJunk} | 連擊 x${this.combo}${this.isFever ? ' 🔥狂熱' : ''}`,
      };
    }
    if (this.variant === 'stages') {
      return {
        count: `${this.stage}/${this.maxStages}`,
        label: '目前階段',
        status: `⏱️ ${Math.ceil(this.stageRemainingSec)}s | 💰 $${this.stageEarnings.toLocaleString()} / $${this.stageTarget.toLocaleString()}`,
        detail: `❤️x${this.lives} | 總財富 $${this.totalEarnings.toLocaleString()}`,
      };
    }
    return {
      count: this.caughtTreasures,
      label: '接得寶物數',
      status: `💰 袋中財富 $${this.totalEarnings.toLocaleString()}`,
      detail: `🛡️ 彈開雜物 ${this.blockedJunk} | 連擊 x${this.combo} (${this.isBagOpen ? '開袋中' : '關袋中'})`,
    };
  }
}
