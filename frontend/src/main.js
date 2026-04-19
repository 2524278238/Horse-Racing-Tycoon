import './style.css';

const TILE_COUNT = 30;
const SPACING_SCALE = 1.12;
const ROLL_ANIMATION_STEPS = 12;
const ROLL_ANIMATION_DELAY = 70;
const MOVE_STEP_DELAY = 170;
const START_GOLD = 15000;
const WIN_GOLD_TARGET = START_GOLD * 10;
const LEADER_PRIZE = 400;
const LAW_ALLOWED_TILES = new Set([5, 14, 23]);
const MAX_LOG_COUNT = 100;
const BLANK_TILE_COUNT = 14;
const SPECIAL_EVENT_TILE_COUNT = 6;
const RANDOM_EVENT_TILE_COUNT = 10;
const SPECIAL_EVENT_TYPE_WEIGHTS = [
  { type: 'disaster', weight: 0.3 },
  { type: 'crisis', weight: 0.4 },
  { type: 'lucky', weight: 0.3 }
];

const AGENT_ID = 'game-hint';
const DECISION_AGENT_ID = 'decision-orchestrator';
const POPUP_EMOTION_AGENT_ID = 'popup-emotion';
const AGENT_API_BASE = '/api/agents';
const SPECIAL_EVENT_API = '/api/generate-event';
const AGENT_REQUEST_TIMEOUT_MS = 9000;
const EMOTION_MEMORY_KEY = 'horse_popup_emotion_memory_v1';
const EMOTION_MEMORY_LIMIT = 120;
const AUDIO_SOURCES = {
  loss: '/video/你干嘛哎哟坤坤_耳聆网.mp3',
  bgm: '/video/云层_Freesound.wav',
  gain: '/video/Wow! Golden Legend_耳聆 网.mp3'
};

const BUILDING_COST_TABLE = {
  racecourse: 4000,
  toll: 3000,
  stable: 6000,
  club: 4000,
  legal: 8000,
  bet: 2000,
  fortune: 4000
};

const BUILDING_NAME_ALIASES = {
  跑马场: 'racecourse',
  收费站: 'toll',
  育马场: 'stable',
  俱乐部: 'club',
  法务部: 'legal',
  赌马摊: 'bet',
  占卜屋: 'fortune',
  racecourse: 'racecourse',
  toll: 'toll',
  stable: 'stable',
  club: 'club',
  legal: 'legal',
  bet: 'bet',
  fortune: 'fortune'
};

const AGENT_SYSTEM_RULES = [
  '你正在为《赛马大富翁》生成逻辑数据。地图共30格。',
  '建筑列表：跑马场(4000)、收费站(3000)、育马场(6000)、俱乐部(4000)、法务部(8000)、赌马摊(2000)、占卜屋(4000)。',
  '范围定义：self(当前格), range_3(前后及自身共3格), all(全地图)。',
  '摧毁判定：destroy 动作会移除地块上的建筑对象，将其恢复为空地。',
  '特别注意：幽冥灵马对所有 result_failure 和 destroy 效果具有反转/转化逻辑。',
  '只输出一个严格 JSON 对象，不要输出 Markdown，不要输出解释。',
  'JSON 键必须包含：category_id,title,description,logic_type,condition,result_success,result_failure,world_effect。'
].join('\n');

const AGENT_CATEGORY_PROMPTS = {
  0: [
    '你是一位冷酷的数值策划。请生成 1 个灾祸事件。',
    '背景：基于30格环形地图，包含天灾、法律制裁或严重马匹事故。',
    '需要引入 world_effect，且建议触发 destroy。',
    'result_failure 必须有显著负面影响（金币 -2000 起或属性 -10）。',
    '可包含：range_3 对附近建筑产生摧毁。'
  ].join('\n'),
  1: [
    '你是一位擅长心理博弈的设计师。请生成 1 个危机事件。',
    '必须有明确 condition（例如速度阈值、金币阈值、建筑条件）。',
    'success 与 failure 奖惩要对等。',
    '可包含资产保全或失去地产等机制。'
  ].join('\n'),
  2: [
    '你是一位慷慨的数值策划。请生成 1 个幸运事件。',
    'condition 应为 null 或空条件。',
    'result_success 需明显正向（如颜值 +15 或金币 +3000）。',
    'world_effect 可为 protect 或对当前空地送基础建筑。'
  ].join('\n')
};

const AGENT_EVENT_JSON_TEMPLATE = {
  category_id: 0,
  title: '事件名称',
  description: '文案内容',
  logic_type: 'attribute',
  condition: {
    target: 'speed',
    threshold: 80,
    direction: '>'
  },
  result_success: { type: 'gold', value: 2000, direction: '+' },
  result_failure: { type: 'gold', value: 2000, direction: '-' },
  world_effect: {
    action: 'none',
    target_range: 'self',
    target_type: 'owner_all',
    target_detail: null
  }
};

const EVENT_FIELD_DESC = '事件描述';
const EVENT_FIELD_CONDITION = '触发条件';
const EVENT_FIELD_RESULT = '结算结果';
const EVENT_FIELD_FAIL_RESULT = '未满足结算结果';

const HORSE_OPTIONS = [
  {
    id: 'horse1',
    name: '圣谕白马',
    image: '/images/sprites/horse1.jpg',
    stats: { speed: 80, charm: 85, stamina: 60 },
    skill: '50%概率免疫负面事件和危机事件'
  },
  {
    id: 'horse2',
    name: '烈焰赤马',
    image: '/images/sprites/horse2.jpg',
    stats: { speed: 90, charm: 90, stamina: 60 },
    skill: '购买建筑获得8折优惠'
  },
  {
    id: 'horse3',
    name: '幽冥灵马',
    image: '/images/sprites/horse3.jpg',
    stats: { speed: 70, charm: 80, stamina: 80 },
    skill: '负面事件结算时，反转属性增减方向'
  },
  {
    id: 'horse4',
    name: '星夜黑马',
    image: '/images/sprites/horse4.jpg',
    stats: { speed: 75, charm: 80, stamina: 60 },
    skill: '超过其他玩家马匹时，偷取2点全属性'
  }
];

const PLAYER_COLORS = ['#ff6a6a', '#4fb1ff', '#ffd166', '#8ce99a'];
const HORSE_THEME_COLORS = {
  horse1: '#d8c9a4',
  horse2: '#d95a2a',
  horse3: '#6f57b8',
  horse4: '#2a2f36'
};

const BUILDINGS = [
  { id: 'racecourse', name: '跑马场', cost: 2600, rent: 1000, short: '跑马' },
  { id: 'toll', name: '收费站', cost: 1800, rent: 100, short: '收费' },
  { id: 'stable', name: '育马场', cost: 2400, rent: 700, short: '育马' },
  { id: 'club', name: '俱乐部', cost: 3200, rent: 900, short: '俱乐' },
  { id: 'legal', name: '法务部', cost: 5000, rent: 2000, short: '法务' },
  { id: 'bet', name: '赌马摊', cost: 2800, rent: 800, short: '赌马' },
  { id: 'fortune', name: '占卜屋', cost: 2200, rent: 650, short: '占卜' }
];

const RANDOM_EVENTS = [
  { id: 'gold_small', name: '奖励金币', short: '奖+800' },
  { id: 'gold_big', name: '大奖金币', short: '奖+1500' },
  { id: 'gold_loss', name: '金币损失', short: '罚-1000' },
  { id: 'forward', name: '前进冲刺', short: '前+3' },
  { id: 'backward', name: '回溯位置', short: '退-2' },
  { id: 'extra_roll', name: '再掷一次', short: '再掷' },
  { id: 'skip_turn', name: '暂停一回合', short: '停1回' },
  { id: 'stat_up', name: '马匹强化', short: '属性+' },
  { id: 'stat_down', name: '马匹受挫', short: '属性-' },
  { id: 'steal_gold', name: '夺金奇遇', short: '夺金' }
];

const DICE_DOT_MAP = {
  1: [5],
  2: [1, 9],
  3: [1, 5, 9],
  4: [1, 3, 7, 9],
  5: [1, 3, 5, 7, 9],
  6: [1, 3, 4, 6, 7, 9]
};

const DICE_TOP_ROTATION = {
  1: 'rotateX(-90deg) rotateY(0deg)',
  2: 'rotateX(90deg) rotateY(0deg)',
  3: 'rotateX(0deg) rotateY(-90deg)',
  4: 'rotateX(0deg) rotateY(90deg)',
  5: 'rotateX(0deg) rotateY(0deg)',
  6: 'rotateX(180deg) rotateY(0deg)'
};

const CONTROL_POINTS = [
  [12, 16], [26, 14], [42, 18], [57, 14], [73, 17],
  [86, 28], [84, 42], [71, 48], [61, 58], [70, 72],
  [84, 79], [75, 86], [59, 83], [47, 72], [35, 80],
  [20, 84], [12, 74], [16, 60], [31, 54], [26, 40], [14, 32]
];

let tileElements = [];
let rolling = false;
let diceElement = null;
let selectedPlayerCount = 0;
let selectingPlayerIndex = 0;
let players = [];
let currentTurn = 0;
let playerPositions = [];
let playerDistances = [];
let tileStates = Array.from({ length: TILE_COUNT }, () => ({ owner: -1, building: null }));
let eventLogs = [];
let timelineLogs = [];
let randomEventTiles = new Map();
let specialEventTiles = new Map();
let tileProtectionRounds = Array.from({ length: TILE_COUNT }, () => 0);
let currentRound = 1;
let decisionRunning = false;
let gameEnded = false;
let popupEmotionMemory = loadPopupEmotionMemory();
let popupSession = null;
let bgmAudio = null;
let gainAudio = null;
let lossAudio = null;

function initAudioOnce() {
  if (bgmAudio && gainAudio && lossAudio) {
    return;
  }

  if (!bgmAudio) {
    bgmAudio = new Audio(AUDIO_SOURCES.bgm);
    bgmAudio.loop = true;
    bgmAudio.volume = 0.38;
    bgmAudio.preload = 'auto';
  }

  if (!gainAudio) {
    gainAudio = new Audio(AUDIO_SOURCES.gain);
    gainAudio.volume = 0.48;
    gainAudio.preload = 'auto';
  }

  if (!lossAudio) {
    lossAudio = new Audio(AUDIO_SOURCES.loss);
    lossAudio.volume = 0.52;
    lossAudio.preload = 'auto';
  }
}

function startBackgroundMusic() {
  initAudioOnce();
  if (!bgmAudio || !bgmAudio.paused) {
    return;
  }
  bgmAudio.play().catch(() => {
    // Browser may block autoplay until user interaction.
  });
}

function playGainSound() {
  initAudioOnce();
  if (!gainAudio) {
    return;
  }
  try {
    const audio = gainAudio.cloneNode(true);
    audio.volume = gainAudio.volume;
    audio.play().catch(() => {});
  } catch {
    // Ignore audio playback errors.
  }
}

function playLossSound() {
  initAudioOnce();
  if (!lossAudio) {
    return;
  }
  try {
    const audio = lossAudio.cloneNode(true);
    audio.volume = lossAudio.volume;
    audio.play().catch(() => {});
  } catch {
    // Ignore audio playback errors.
  }
}

function applyGoldDelta(player, delta, options = { muteGainSound: false, muteLossSound: false }) {
  if (!player || !Number.isFinite(delta) || delta === 0) {
    return;
  }

  player.gold += delta;
  if (delta > 0 && !options.muteGainSound) {
    playGainSound();
  }
  if (delta < 0 && !options.muteLossSound) {
    playLossSound();
  }
}

function loadPopupEmotionMemory() {
  try {
    const raw = window.localStorage.getItem(EMOTION_MEMORY_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function savePopupEmotionMemory() {
  try {
    window.localStorage.setItem(EMOTION_MEMORY_KEY, JSON.stringify(popupEmotionMemory));
  } catch {
    // Ignore storage errors in private mode or quota limits.
  }
}

function appendPopupEmotionMemory(record) {
  if (!record || typeof record !== 'object') {
    return;
  }

  popupEmotionMemory.push({
    round: currentRound,
    created_at: new Date().toISOString(),
    emotion: String(record.emotion || 'neutral'),
    text: String(record.text || '')
  });

  if (popupEmotionMemory.length > EMOTION_MEMORY_LIMIT) {
    popupEmotionMemory = popupEmotionMemory.slice(-EMOTION_MEMORY_LIMIT);
  }

  savePopupEmotionMemory();
}

function getRecentPopupEmotionMemory(limit = 30) {
  return popupEmotionMemory
    .slice(-limit)
    .map((item) => ({
      round: item.round,
      emotion: item.emotion,
      text: String(item.text || '').slice(0, 220)
    }));
}

function getEmotionLabel(emotionTag) {
  const map = {
    playful: '情绪：俏皮',
    angry: '情绪：怒气',
    confess: '情绪：心动',
    dramatic: '情绪：戏剧',
    fallback: '情绪：中性'
  };
  return map[emotionTag] || '情绪：中性';
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function closeAgentPopup(result = null) {
  if (!popupSession) {
    return;
  }

  const popup = document.getElementById('agentPopup');
  const body = document.getElementById('agentPopupBody');
  if (popup) {
    popup.classList.add('hidden');
  }
  if (body) {
    body.innerHTML = '';
  }

  const resolver = popupSession.resolve;
  popupSession = null;
  resolver(result);
}

function initAgentPopupOnce() {
  const popup = document.getElementById('agentPopup');
  if (!popup || popup.dataset.bound === 'true') {
    return;
  }

  const closeBtn = document.getElementById('agentPopupClose');
  const confirmBtn = document.getElementById('agentPopupConfirm');
  const backdrop = popup.querySelector('[data-close="true"]');

  closeBtn?.addEventListener('click', () => closeAgentPopup(null));
  confirmBtn?.addEventListener('click', () => closeAgentPopup(true));
  backdrop?.addEventListener('click', () => closeAgentPopup(null));
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && popupSession) {
      closeAgentPopup(null);
    }
  });

  popup.dataset.bound = 'true';
}

function openAgentPopup({ title, mood, bodyHtml, confirmText = '继续游戏', hideConfirm = false }) {
  initAgentPopupOnce();

  const popup = document.getElementById('agentPopup');
  const titleEl = document.getElementById('agentPopupTitle');
  const moodEl = document.getElementById('agentPopupMood');
  const bodyEl = document.getElementById('agentPopupBody');
  const confirmBtn = document.getElementById('agentPopupConfirm');

  if (!popup || !titleEl || !moodEl || !bodyEl || !confirmBtn) {
    return Promise.resolve(null);
  }

  titleEl.textContent = title || '赛场播报';
  moodEl.textContent = mood || '情绪：中性';
  bodyEl.innerHTML = bodyHtml;
  confirmBtn.textContent = confirmText;
  confirmBtn.classList.toggle('hidden', hideConfirm);

  popup.classList.remove('hidden');

  return new Promise((resolve) => {
    popupSession = { resolve };
  });
}

function buildTextBlocksHtml(text) {
  return text
    .split('\n\n')
    .map((block) => `<div class="agent-popup-block"><p>${escapeHtml(block)}</p></div>`)
    .join('');
}

async function showStyledNoticePopup({ title, mood, text }) {
  const html = `<div class="agent-popup-block title"><p>${escapeHtml(title)}</p></div>${buildTextBlocksHtml(text)}`;
  await openAgentPopup({
    title: '赛场播报',
    mood,
    bodyHtml: html,
    confirmText: '继续游戏',
    hideConfirm: false
  });
}

async function showStyledChoicePopup({ title, mood, message, options, cancelLabel = '取消' }) {
  if (!Array.isArray(options) || !options.length) {
    return null;
  }

  const optionsHtml = options.map((item) => {
    const label = escapeHtml(item.label || '未命名选项');
    const description = escapeHtml(item.description || '');
    return `
      <button class="agent-popup-option" type="button" data-choice-value="${escapeHtml(item.value)}">
        <strong>${label}</strong>
        <span>${description}</span>
      </button>
    `;
  }).join('');

  const html = `
    <div class="agent-popup-block title"><p>${escapeHtml(title)}</p></div>
    <div class="agent-popup-block"><p>${escapeHtml(message)}</p></div>
    <div class="agent-popup-options">${optionsHtml}</div>
    <button class="agent-popup-cancel" type="button" data-choice-cancel="true">${escapeHtml(cancelLabel)}</button>
  `;

  const popupPromise = openAgentPopup({
    title: '赛场决策',
    mood,
    bodyHtml: html,
    hideConfirm: true
  });

  const body = document.getElementById('agentPopupBody');
  body?.querySelectorAll('[data-choice-value]').forEach((button) => {
    button.addEventListener('click', () => {
      const value = button.getAttribute('data-choice-value');
      closeAgentPopup(value);
    }, { once: true });
  });
  body?.querySelector('[data-choice-cancel="true"]')?.addEventListener('click', () => closeAgentPopup(null), { once: true });

  return popupPromise;
}

function sampleClosedPath(points, sampleCount) {
  const segments = [];
  let totalLength = 0;

  for (let i = 0; i < points.length; i += 1) {
    const current = points[i];
    const next = points[(i + 1) % points.length];
    const dx = next[0] - current[0];
    const dy = next[1] - current[1];
    const length = Math.hypot(dx, dy);
    segments.push({ current, next, length });
    totalLength += length;
  }

  const sampled = [];
  for (let step = 0; step < sampleCount; step += 1) {
    const distance = (step / sampleCount) * totalLength;
    let walked = 0;

    for (const segment of segments) {
      if (walked + segment.length >= distance) {
        const local = (distance - walked) / segment.length;
        sampled.push({
          x: segment.current[0] + (segment.next[0] - segment.current[0]) * local,
          y: segment.current[1] + (segment.next[1] - segment.current[1]) * local
        });
        break;
      }
      walked += segment.length;
    }
  }

  return sampled;
}

function getBuildingById(buildingId) {
  return BUILDINGS.find((item) => item.id === buildingId) || null;
}

function getRandomEventById(eventId) {
  return RANDOM_EVENTS.find((item) => item.id === eventId) || null;
}

function getRandomEventDescription(eventId) {
  const descriptions = {
    gold_small: '奖励金币：立即获得 800 金币',
    gold_big: '大奖金币：立即获得 1500 金币',
    gold_loss: '金币损失：立即失去 1000 金币',
    forward: '前进冲刺：立即前进 3 格',
    backward: '回溯位置：立即后退 2 格',
    extra_roll: '再掷一次：本回合额外再掷 1 次骰子',
    skip_turn: '暂停一回合：下一回合跳过行动',
    stat_up: '马匹强化：随机属性 +2',
    stat_down: '马匹受挫：随机属性 -2',
    steal_gold: '夺金奇遇：从领先玩家处夺取 500 金币'
  };

  return descriptions[eventId] || '随机事件：触发特殊效果';
}

function getSpecialTypeLabel(type) {
  if (type === 'disaster') {
    return '灾祸';
  }
  if (type === 'crisis') {
    return '危机';
  }
  return '幸运';
}

function getSpecialTypeDescription(type) {
  if (type === 'disaster') {
    return '纯负面事件：支付罚款或承受属性损失';
  }
  if (type === 'crisis') {
    return '危中有机：满足条件可获得奖励，否则承担损失';
  }
  return '纯正面事件：金币、属性或位移奖励';
}

function weightedPick(items) {
  const total = items.reduce((sum, item) => sum + item.weight, 0);
  let cursor = Math.random() * total;

  for (const item of items) {
    cursor -= item.weight;
    if (cursor <= 0) {
      return item.type;
    }
  }

  return items[items.length - 1].type;
}

function isRandomTile(tileIndex) {
  return randomEventTiles.has(tileIndex);
}

function isSpecialTile(tileIndex) {
  return specialEventTiles.has(tileIndex);
}

function isBlankTile(tileIndex) {
  return !isRandomTile(tileIndex) && !isSpecialTile(tileIndex);
}

function getBuildingDescription(buildingId) {
  const descriptions = {
    racecourse: '跑马场：主人停留时下次步数 +2，访客支付 1000',
    toll: '收费站：非主人经过时支付 100 通行费',
    stable: '育马场：主人停留时随机属性 +3~5',
    club: '俱乐部：提升主人赛马赏金倍率',
    legal: '法务部：主人可拆除他人一处建筑，访客支付 2000',
    bet: '赌马摊：每轮获得第一名赏金 5% 分成',
    fortune: '占卜屋：触发随机事件，主人不会触发灾祸'
  };

  return descriptions[buildingId] || '特殊建筑';
}

function buildTileCategories() {
  const indexes = Array.from({ length: TILE_COUNT }, (_, i) => i);

  for (let i = indexes.length - 1; i > 0; i -= 1) {
    const swapIndex = Math.floor(Math.random() * (i + 1));
    [indexes[i], indexes[swapIndex]] = [indexes[swapIndex], indexes[i]];
  }

  const specialTiles = indexes.slice(0, SPECIAL_EVENT_TILE_COUNT);
  const randomTiles = indexes.slice(SPECIAL_EVENT_TILE_COUNT, SPECIAL_EVENT_TILE_COUNT + RANDOM_EVENT_TILE_COUNT);
  const blankTiles = indexes.slice(SPECIAL_EVENT_TILE_COUNT + RANDOM_EVENT_TILE_COUNT);

  specialEventTiles = new Map();
  specialTiles.forEach((tileIndex) => {
    specialEventTiles.set(tileIndex, {
      type: weightedPick(SPECIAL_EVENT_TYPE_WEIGHTS)
    });
  });

  const pickedEvents = [...RANDOM_EVENTS];

  for (let i = pickedEvents.length - 1; i > 0; i -= 1) {
    const swapIndex = Math.floor(Math.random() * (i + 1));
    [pickedEvents[i], pickedEvents[swapIndex]] = [pickedEvents[swapIndex], pickedEvents[i]];
  }

  randomEventTiles = new Map();
  randomTiles.forEach((tileIndex, idx) => {
    randomEventTiles.set(tileIndex, pickedEvents[idx].id);
  });

  addLog(`格子分布：空白 ${blankTiles.length} / 特殊事件 ${specialTiles.length} / 随机 ${randomTiles.length}`);
}

function addLog(message) {
  eventLogs.unshift(message);
  eventLogs = eventLogs.slice(0, MAX_LOG_COUNT);
  timelineLogs.push({
    round: currentRound,
    message
  });

  const list = document.getElementById('eventLogList');
  if (!list) {
    return;
  }

  list.innerHTML = eventLogs.map((item) => `<li>${item}</li>`).join('');
}

function clampStat(value) {
  return Math.max(1, Math.min(100, value));
}

function getStatLabel(key) {
  const labels = {
    speed: '速度',
    charm: '颜值',
    stamina: '耐力'
  };

  return labels[key] || key;
}

function getBountyRate(player) {
  return 1 + player.stats.charm / 400 + player.clubCount * 0.12;
}

function getMoveBonusFromSpeed(player) {
  return Math.max(0, Math.floor((player.stats.speed - 60) / 10));
}

function tryHolyImmunity(player, eventCategory, eventName) {
  if (player.horse.id !== 'horse1') {
    return false;
  }

  if (eventCategory !== 'negative' && eventCategory !== 'crisis') {
    return false;
  }

  if (Math.random() < 0.5) {
    addLog(`${player.name} 触发【圣谕庇护】，免疫了${eventName}`);
    return true;
  }

  return false;
}

function applyStatDelta(player, statKey, delta, sourceLabel, options = { canReverse: false }) {
  let finalDelta = delta;

  if (options.canReverse && player.horse.id === 'horse3' && delta < 0) {
    finalDelta = Math.abs(delta);
    addLog(`${player.name} 触发【幽冥反转】：${sourceLabel}由 ${delta} 变为 +${finalDelta}`);
  }

  player.stats[statKey] = clampStat(player.stats[statKey] + finalDelta);
  addLog(`${player.name} ${getStatLabel(statKey)} ${finalDelta >= 0 ? '+' : ''}${finalDelta}`);
}

function applyStealAllStatsSkill(activePlayerIndex, targetPlayerIndex) {
  const activePlayer = players[activePlayerIndex];
  const targetPlayer = players[targetPlayerIndex];

  if (!activePlayer || !targetPlayer || activePlayer.horse.id !== 'horse4') {
    return;
  }

  ['speed', 'charm', 'stamina'].forEach((key) => {
    activePlayer.stats[key] = clampStat(activePlayer.stats[key] + 2);
    targetPlayer.stats[key] = clampStat(targetPlayer.stats[key] - 2);
  });

  addLog(`${activePlayer.name} 触发【夜袭夺势】，从 ${targetPlayer.name} 夺取全属性各2点`);
}

function normalizeStatOrResourceKey(rawKey) {
  if (!rawKey) {
    return null;
  }

  const key = String(rawKey).trim().toLowerCase();
  const map = {
    speed: 'speed',
    速度: 'speed',
    stamina: 'stamina',
    耐力: 'stamina',
    charm: 'charm',
    颜值: 'charm',
    gold: 'gold',
    金币: 'gold'
  };

  return map[key] || null;
}

function normalizeBuildingKey(rawValue) {
  if (!rawValue) {
    return null;
  }
  return BUILDING_NAME_ALIASES[String(rawValue).trim()] || null;
}

function getPlayerValueByKey(player, key) {
  if (key === 'gold') {
    return player.gold;
  }
  if (key === 'speed' || key === 'stamina' || key === 'charm') {
    return player.stats[key];
  }
  return null;
}

function evaluateAgentCondition(playerIndex, tileIndex, condition) {
  if (!condition || condition.target == null || condition.direction == null || condition.threshold == null) {
    return true;
  }

  const player = players[playerIndex];
  if (!player) {
    return false;
  }

  const statKey = normalizeStatOrResourceKey(condition.target);
  if (statKey) {
    const currentValue = getPlayerValueByKey(player, statKey);
    const threshold = Number(condition.threshold);
    if (Number.isNaN(threshold) || currentValue == null) {
      return false;
    }

    if (condition.direction === '>') {
      return currentValue > threshold;
    }
    if (condition.direction === '<') {
      return currentValue < threshold;
    }
    if (condition.direction === '==') {
      return currentValue === threshold;
    }
    return false;
  }

  const buildingType = normalizeBuildingKey(condition.target);
  if (buildingType) {
    const state = tileStates[tileIndex];
    const hasBuilding = Boolean(state?.building === buildingType && state.owner === playerIndex);
    if (condition.direction === '==') {
      return hasBuilding === Boolean(condition.threshold);
    }
    if (condition.direction === '>') {
      return hasBuilding;
    }
    if (condition.direction === '<') {
      return !hasBuilding;
    }
  }

  return false;
}

function applyAgentResult(playerIndex, result, isFailure) {
  if (!result || !result.type) {
    return;
  }

  const player = players[playerIndex];
  if (!player) {
    return;
  }

  const targetKey = normalizeStatOrResourceKey(result.type);
  const amount = Math.max(0, Math.floor(Number(result.value) || 0));
  const direction = result.direction === '-' ? -1 : 1;
  const delta = amount * direction;

  if (targetKey === 'gold') {
    applyGoldDelta(player, delta);
    addLog(`${player.name} 金币 ${delta >= 0 ? '+' : ''}${delta}`);
    return;
  }

  if (targetKey === 'speed' || targetKey === 'stamina' || targetKey === 'charm') {
    applyStatDelta(player, targetKey, delta, 'Agent事件属性结算', { canReverse: isFailure });
  }
}

function getTargetIndexesByRange(centerTileIndex, rangeKey) {
  if (rangeKey === 'all') {
    return Array.from({ length: TILE_COUNT }, (_, idx) => idx);
  }

  if (rangeKey === 'range_3') {
    const prev = (centerTileIndex - 1 + TILE_COUNT) % TILE_COUNT;
    const next = (centerTileIndex + 1) % TILE_COUNT;
    return [prev, centerTileIndex, next];
  }

  return [centerTileIndex];
}

function canAffectTileByTargetType(playerIndex, tileIndex, targetType, detailBuilding) {
  const state = tileStates[tileIndex];
  if (!state.building || state.owner < 0) {
    return false;
  }

  if (targetType === 'specified_type') {
    return state.building === detailBuilding;
  }

  if (targetType === 'other_all') {
    return state.owner !== playerIndex;
  }

  return state.owner === playerIndex;
}

function applyDestroyEffect(playerIndex, tileIndexes, targetType, targetDetail) {
  const buildingType = normalizeBuildingKey(targetDetail);
  let destroyedCount = 0;

  tileIndexes.forEach((tileIdx) => {
    const state = tileStates[tileIdx];
    if (!state?.building) {
      return;
    }

    if (tileProtectionRounds[tileIdx] > 0) {
      addLog(`地块 ${tileIdx + 1} 受保护，建筑未被摧毁`);
      return;
    }

    if (!canAffectTileByTargetType(playerIndex, tileIdx, targetType, buildingType)) {
      return;
    }

    const owner = players[state.owner];
    const building = getBuildingById(state.building);
    const cost = BUILDING_COST_TABLE[state.building] || building?.cost || 0;

    if (owner?.horse.id === 'horse3') {
      const refund = Math.floor(cost * 0.5);
      applyGoldDelta(owner, refund);
      addLog(`${owner.name} 触发【幽冥转化】：地块 ${tileIdx + 1} 免于摧毁并获得补偿 ${refund}`);
      return;
    }

    if (state.building === 'club' && owner) {
      owner.clubCount = Math.max(0, owner.clubCount - 1);
    }

    tileStates[tileIdx] = { owner: -1, building: null };
    destroyedCount += 1;
  });

  if (destroyedCount > 0) {
    addLog(`世界效果：摧毁建筑 ${destroyedCount} 处`);
    renderTileStates();
  } else {
    addLog('世界效果：本次未摧毁任何建筑');
  }
}

function applyProtectEffect(playerIndex, tileIndexes, targetType, targetDetail) {
  const buildingType = normalizeBuildingKey(targetDetail);
  let protectedCount = 0;

  tileIndexes.forEach((tileIdx) => {
    if (!canAffectTileByTargetType(playerIndex, tileIdx, targetType, buildingType)) {
      return;
    }
    tileProtectionRounds[tileIdx] = Math.max(tileProtectionRounds[tileIdx], 1);
    protectedCount += 1;
  });

  if (protectedCount > 0) {
    addLog(`世界效果：${protectedCount} 处建筑获得本轮保护`);
  } else {
    addLog('世界效果：无可保护建筑');
  }
}

function applyWorldEffect(playerIndex, tileIndex, worldEffect) {
  if (!worldEffect || !worldEffect.action || worldEffect.action === 'none') {
    return;
  }

  const rangeKey = worldEffect.target_range || 'self';
  const targetType = worldEffect.target_type || 'owner_all';
  const tileIndexes = getTargetIndexesByRange(tileIndex, rangeKey);

  if (worldEffect.action === 'destroy') {
    applyDestroyEffect(playerIndex, tileIndexes, targetType, worldEffect.target_detail);
    return;
  }

  if (worldEffect.action === 'protect') {
    applyProtectEffect(playerIndex, tileIndexes, targetType, worldEffect.target_detail);
  }
}

function normalizeAgentEvent(rawEvent, fallbackCategoryId) {
  if (!rawEvent || typeof rawEvent !== 'object') {
    return null;
  }

  const normalized = {
    category_id: Number.isInteger(rawEvent.category_id) ? rawEvent.category_id : fallbackCategoryId,
    title: rawEvent.title || '匿名事件',
    description: rawEvent.description || '',
    logic_type: rawEvent.logic_type || 'none',
    condition: rawEvent.condition || null,
    result_success: rawEvent.result_success || null,
    result_failure: rawEvent.result_failure || null,
    world_effect: rawEvent.world_effect || { action: 'none', target_range: 'self', target_type: 'owner_all', target_detail: null }
  };

  return normalized;
}

function extractAgentEventPayload(output, fallbackCategoryId) {
  if (!output) {
    return null;
  }

  if (output.protocol_event && typeof output.protocol_event === 'object') {
    return normalizeAgentEvent(output.protocol_event, fallbackCategoryId);
  }

  if (output.event && typeof output.event === 'object') {
    return normalizeAgentEvent(output.event, fallbackCategoryId);
  }

  if (typeof output.reply === 'string') {
    try {
      const parsed = JSON.parse(output.reply);
      return normalizeAgentEvent(parsed, fallbackCategoryId);
    } catch {
      return null;
    }
  }

  return null;
}

function buildAgentCommandPayload(categoryId) {
  return {
    command: 'generate_event',
    args: {
      category_id: categoryId,
      mode: 'industrial',
      map_size: TILE_COUNT,
      protocol_template: AGENT_EVENT_JSON_TEMPLATE,
      system_rules: AGENT_SYSTEM_RULES,
      category_prompt: AGENT_CATEGORY_PROMPTS[categoryId] || AGENT_CATEGORY_PROMPTS[1]
    }
  };
}

async function callAgentRun(agentId, payload) {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), AGENT_REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(`${AGENT_API_BASE}/${agentId}/run`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload),
      signal: controller.signal
    });

    if (!response.ok) {
      addLog(`Agent请求失败：${agentId} 返回状态 ${response.status}`);
      return null;
    }

    const data = await response.json();
    return data?.output || null;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'unknown error';
    addLog(`Agent请求异常：${agentId} - ${message}`);
    return null;
  } finally {
    window.clearTimeout(timeoutId);
  }
}

async function callSpecialEventApi(payload) {
  try {
    const response = await fetch(SPECIAL_EVENT_API, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      addLog(`特殊事件请求失败：状态 ${response.status}`);
      return null;
    }

    return await response.json();
  } catch (error) {
    const message = error instanceof Error ? error.message : 'unknown error';
    addLog(`特殊事件请求异常：${message}`);
    return null;
  }
}

function getOwnedBuildingNames(playerIndex) {
  return tileStates
    .filter((state) => state.owner === playerIndex && state.building)
    .map((state) => getBuildingById(state.building)?.name || state.building);
}

function evaluateCrisisCondition(playerIndex, condition) {
  if (!condition || typeof condition !== 'object') {
    return false;
  }

  const player = players[playerIndex];
  if (!player) {
    return false;
  }

  if (typeof condition['属性类型'] === 'string') {
    const key = normalizeStatOrResourceKey(condition['属性类型']);
    const threshold = Number(condition['阈值']);
    const direction = String(condition['方向'] || '>');
    if (Number.isNaN(threshold) || !key) {
      return false;
    }

    const current = key === 'gold' ? player.gold : player.stats[key];
    if (direction === '>') {
      return current > threshold;
    }
    if (direction === '<') {
      return current < threshold;
    }
    return false;
  }

  if (typeof condition['建筑名称'] === 'string' && typeof condition.x === 'boolean') {
    const buildingKey = normalizeBuildingKey(condition['建筑名称']);
    if (!buildingKey) {
      return false;
    }

    const hasBuilding = tileStates.some((state) => state.owner === playerIndex && state.building === buildingKey);
    return condition.x ? hasBuilding : !hasBuilding;
  }

  return false;
}

function applyBuildingLoss(playerIndex, buildingName) {
  const player = players[playerIndex];
  const buildingKey = normalizeBuildingKey(buildingName);
  if (!player || !buildingKey) {
    return;
  }

  const candidates = tileStates
    .map((state, index) => ({ index, state }))
    .filter((item) => item.state.owner === playerIndex && item.state.building === buildingKey);

  if (!candidates.length) {
    addLog(`${player.name} 未持有可失去的${buildingName}`);
    return;
  }

  const picked = candidates[Math.floor(Math.random() * candidates.length)];
  if (picked.state.building === 'club') {
    player.clubCount = Math.max(0, player.clubCount - 1);
  }
  tileStates[picked.index] = { owner: -1, building: null };
  const buildingLabel = getBuildingById(buildingKey)?.name || buildingName;
  addLog(`${player.name} 失去建筑：地块${picked.index + 1} 的${buildingLabel}`);
}

function applyDeepseekResult(playerIndex, result, sourceType, isFailure = false) {
  const player = players[playerIndex];
  if (!player || !result || typeof result !== 'object') {
    return;
  }

  if (typeof result['属性类型'] === 'string') {
    const key = normalizeStatOrResourceKey(result['属性类型']);
    const amount = Math.max(0, Math.floor(Number(result['数值']) || 0));
    const direction = String(result['方向'] || '+') === '-' ? -1 : 1;
    const delta = amount * direction;

    if (!key) {
      return;
    }

    if (key === 'gold') {
      applyGoldDelta(player, delta);
      addLog(`${player.name} 金币 ${delta >= 0 ? '+' : ''}${delta}`);
      return;
    }

    const canReverse = (sourceType === 'disaster') || (sourceType === 'crisis' && isFailure);
    applyStatDelta(player, key, delta, `特殊事件：${result['属性类型']}`, { canReverse });
    return;
  }

  if (typeof result['建筑名称'] === 'string') {
    applyBuildingLoss(playerIndex, result['建筑名称']);
    renderTileStates();
  }
}

async function executeAgentProtocolEvent(playerIndex, tileIndex, categoryId) {
  const player = players[playerIndex];
  if (!player) {
    return false;
  }

  const commandPayload = buildAgentCommandPayload(categoryId);
  const output = await callAgentRun(AGENT_ID, {
    prompt: JSON.stringify(commandPayload),
    request_id: `p${playerIndex + 1}-tile${tileIndex + 1}-cat${categoryId}`,
    metadata: {
      player_name: player.name,
      horse_id: player.horse.id,
      tile_index: tileIndex,
      map_size: TILE_COUNT
    }
  });

  const eventPayload = extractAgentEventPayload(output, categoryId);
  if (!eventPayload) {
    return false;
  }

  addLog(`Agent事件【${eventPayload.title}】：${eventPayload.description}`);
  const pass = evaluateAgentCondition(playerIndex, tileIndex, eventPayload.condition);
  addLog(`Agent判定：${pass ? '成功' : '失败'}`);

  if (pass) {
    applyAgentResult(playerIndex, eventPayload.result_success, false);
  } else {
    applyAgentResult(playerIndex, eventPayload.result_failure, true);
  }

  applyWorldEffect(playerIndex, tileIndex, eventPayload.world_effect);
  renderPlayerTokens();
  renderTileStates();
  return true;
}

function getPlayerBasicInfos() {
  return players.map((player, index) => ({
    index,
    name: player.name,
    horse_id: player.horse.id,
    horse_name: player.horse.name,
    gold: Math.floor(player.gold),
    stats: { ...player.stats },
    position: playerPositions[index] ?? 0,
    distance: playerDistances[index] ?? 0,
    property_count: countOwnedProperties(index)
  }));
}

function getRecentFiveRoundLogs() {
  const minRound = Math.max(1, currentRound - 4);
  return timelineLogs
    .filter((item) => item.round >= minRound)
    .map((item) => ({ round: item.round, message: item.message }));
}

function getRangeLabel(range) {
  if (range === 'self') {
    return '当前地块';
  }
  if (range === 'range_3') {
    return '前后共3格';
  }
  if (range === 'all') {
    return '全地图';
  }
  return String(range || '未知范围');
}

function getCategoryLabel(categoryId) {
  if (categoryId === 0) {
    return '灾祸事件';
  }
  if (categoryId === 1) {
    return '危机事件';
  }
  if (categoryId === 2) {
    return '幸运事件';
  }
  return `事件类别${categoryId}`;
}

function buildDecisionSummaryTemplate(decision, executedSummaries) {
  if (!executedSummaries.length) {
    return '本次未执行任何可落地动作';
  }

  const grouped = {
    '金币调节': [],
    '属性调整': [],
    '地图保护': [],
    '联动事件': [],
    '其他动作': []
  };

  executedSummaries.forEach((item) => {
    if (item.startsWith('金币调节：')) {
      grouped['金币调节'].push(item.replace('金币调节：', ''));
      return;
    }
    if (item.startsWith('属性调节：')) {
      grouped['属性调整'].push(item.replace('属性调节：', ''));
      return;
    }
    if (item.startsWith('建筑保护：')) {
      grouped['地图保护'].push(item.replace('建筑保护：', ''));
      return;
    }
    if (item.startsWith('联动事件：')) {
      grouped['联动事件'].push(item.replace('联动事件：', ''));
      return;
    }
    grouped['其他动作'].push(item);
  });

  const sections = Object.entries(grouped)
    .filter(([, values]) => values.length > 0)
    .map(([title, values]) => {
      const lines = values.map((value, idx) => `${idx + 1}) ${value}`).join('\n');
      return `【${title}】\n${lines}`;
    });

  const roundText = decision?.round ? `第 ${decision.round} 轮` : '当前轮次';
  const header = `${roundText} 决策执行完成，共 ${executedSummaries.length} 项动作`;
  return `${header}\n\n${sections.join('\n\n')}`;
}

async function showDecisionNotice(decision, executedSummaries) {
  const title = `决策Agent介入：${decision?.announcement || '系统决策已执行'}`;
  const summary = buildDecisionSummaryTemplate(decision, executedSummaries);

  const commandPayload = {
    command: 'render_notice',
    args: {
      base_title: title,
      summary,
      players: getPlayerBasicInfos(),
      emotion_memory: getRecentPopupEmotionMemory(25)
    }
  };

  const output = await callAgentRun(POPUP_EMOTION_AGENT_ID, {
    prompt: JSON.stringify(commandPayload),
    request_id: `popup-round-${decision?.round || currentRound}`,
    metadata: {
      source: 'frontend-popup-render'
    }
  });

  if (output && output.status === 'ok' && typeof output.popup_text === 'string') {
    appendPopupEmotionMemory({
      emotion: output.emotion_tag,
      text: output.popup_text
    });
    await showStyledNoticePopup({
      title,
      mood: getEmotionLabel(output.emotion_tag),
      text: output.popup_text
    });
    return;
  }

  const fallback = `${title}\n\n${summary}`;
  appendPopupEmotionMemory({
    emotion: 'fallback',
    text: fallback
  });
  await showStyledNoticePopup({
    title,
    mood: getEmotionLabel('fallback'),
    text: fallback
  });
}

async function applyDecisionAction(action) {
  if (!action || typeof action !== 'object') {
    return null;
  }

  if (action.type === 'transfer_gold') {
    const fromIndex = Number(action.from_player_index);
    const toIndex = Number(action.to_player_index);
    const amount = Math.max(0, Math.floor(Number(action.amount) || 0));
    const from = players[fromIndex];
    const to = players[toIndex];
    if (!from || !to || fromIndex === toIndex || amount <= 0) {
      return null;
    }

    const finalAmount = Math.min(amount, Math.floor(from.gold));
    applyGoldDelta(from, -finalAmount);
    applyGoldDelta(to, finalAmount);
    const summary = `金币调节：${from.name} 向 ${to.name} 转移 ${finalAmount}`;
    addLog(`决策Agent：${summary}`);
    return summary;
  }

  if (action.type === 'adjust_stat') {
    const playerIndex = Number(action.player_index);
    const player = players[playerIndex];
    if (!player) {
      return null;
    }

    const key = normalizeStatOrResourceKey(action.stat);
    const delta = Math.floor(Number(action.delta) || 0);
    if (key !== 'speed' && key !== 'stamina' && key !== 'charm') {
      return null;
    }

    applyStatDelta(player, key, delta, `决策Agent：${action.reason || '属性调节'}`, { canReverse: false });
    const summary = `属性调节：${player.name} ${getStatLabel(key)} ${delta >= 0 ? '+' : ''}${delta}`;
    addLog(`决策Agent：${summary}`);
    return summary;
  }

  if (action.type === 'grant_protection') {
    const playerIndex = Number(action.player_index);
    const targetTile = playerPositions[playerIndex];
    if (Number.isNaN(targetTile) || targetTile == null) {
      return null;
    }

    const range = action.target_range || 'self';
    const indexes = getTargetIndexesByRange(targetTile, range);
    indexes.forEach((idx) => {
      tileProtectionRounds[idx] = Math.max(tileProtectionRounds[idx], 1);
    });
    const summary = `建筑保护：${players[playerIndex].name} 获得 ${getRangeLabel(range)} 保护`;
    addLog(`决策Agent：${summary}`);
    return summary;
  }

  if (action.type === 'invoke_execution_agent') {
    const targetPlayerIndex = Number(action.target_player_index);
    const categoryId = Number(action.category_id);
    const tileIndex = playerPositions[targetPlayerIndex];
    if (Number.isNaN(targetPlayerIndex) || Number.isNaN(categoryId) || tileIndex == null) {
      return null;
    }

    addLog(`决策Agent：调用执行Agent，目标 ${players[targetPlayerIndex]?.name || '未知玩家'}，类别 ${categoryId}`);
    await executeAgentProtocolEvent(targetPlayerIndex, tileIndex, categoryId);
    return `联动事件：对 ${players[targetPlayerIndex]?.name || '未知玩家'} 执行${getCategoryLabel(categoryId)}`;
  }

  return null;
}

async function runDecisionAgentIfNeeded(roundCompleted, force = false) {
  if (decisionRunning) {
    addLog('决策Agent正在执行中，请稍后再试');
    return;
  }

  if (!force && roundCompleted % 5 !== 0) {
    addLog(`决策Agent检查：第 ${roundCompleted} 轮，未到触发点`);
    return;
  }

  addLog(`决策Agent检查：第 ${roundCompleted} 轮，开始请求后端决策${force ? '（手动调试）' : ''}`);
  decisionRunning = true;

  try {
    const commandPayload = {
      command: 'rebalance_game',
      args: {
        round: roundCompleted,
        players: getPlayerBasicInfos(),
        recent_logs: getRecentFiveRoundLogs(),
        popup_emotion_memory: getRecentPopupEmotionMemory(30),
        execution_agent_capabilities: {
          agent_id: AGENT_ID,
          command: 'generate_event',
          category_ids: [0, 1, 2]
        }
      }
    };

    const output = await callAgentRun(DECISION_AGENT_ID, {
      prompt: JSON.stringify(commandPayload),
      request_id: `decision-round-${roundCompleted}`,
      metadata: {
        source: force ? 'frontend-manual-debug' : 'frontend-round-trigger',
        round: roundCompleted
      }
    });

    if (!output || output.status !== 'ok' || !output.decision) {
      addLog(`决策Agent：第 ${roundCompleted} 轮调节失败，已跳过`);
      return;
    }

    const actions = Array.isArray(output.decision.actions) ? output.decision.actions : [];
    addLog(`决策Agent介入：${output.decision.announcement || '执行局势调节'}`);

    const executedSummaries = [];

    for (const action of actions) {
      const summary = await applyDecisionAction(action);
      if (summary) {
        executedSummaries.push(summary);
      }
    }

    await showDecisionNotice(output.decision, executedSummaries);

    renderPlayerTokens();
    renderTileStates();
  } finally {
    decisionRunning = false;
  }
}

function tickProtectionRounds() {
  tileProtectionRounds = tileProtectionRounds.map((value) => Math.max(0, value - 1));
}

function countOwnedProperties(playerIndex) {
  return tileStates.filter((item) => item.owner === playerIndex).length;
}

function getPlayerThemeColor(playerIndex) {
  const player = players[playerIndex];
  const horseId = player?.horse?.id;
  if (horseId && HORSE_THEME_COLORS[horseId]) {
    return HORSE_THEME_COLORS[horseId];
  }
  return PLAYER_COLORS[playerIndex % PLAYER_COLORS.length];
}

function createDiceFace(value, className) {
  const activeDots = new Set(DICE_DOT_MAP[value] || []);
  const dots = Array.from({ length: 9 }).map((_, i) => {
    const dotIndex = i + 1;
    const active = activeDots.has(dotIndex) ? 'active' : '';
    return `<span class="dot dot-${dotIndex} ${active}"></span>`;
  }).join('');

  return `<div class="${className}" data-face="${value}">${dots}</div>`;
}

function setDiceFace(value) {
  if (!diceElement) {
    return;
  }

  const rotate = DICE_TOP_ROTATION[value] || DICE_TOP_ROTATION[1];
  diceElement.style.setProperty('--dice-rotate', rotate);
}

function renderTileStates() {
  tileElements.forEach((tile, index) => {
    tile.classList.remove('owned', 'random-event', 'special-event', 'special-disaster', 'special-crisis', 'special-lucky');
    tile.style.removeProperty('--owner-color');
    tile.dataset.tooltip = '';

    const badge = tile.querySelector('.tile-badge');
    const ownerTag = tile.querySelector('.tile-owner');
    const tooltipEl = tile.querySelector('.tile-tooltip');
    if (badge) {
      badge.textContent = '';
    }
    if (ownerTag) {
      ownerTag.textContent = '';
      ownerTag.style.removeProperty('--owner-color');
    }
    if (tooltipEl) {
      tooltipEl.textContent = '';
    }

    const specialEvent = specialEventTiles.get(index);
    if (specialEvent) {
      const typeLabel = getSpecialTypeLabel(specialEvent.type);
      tile.classList.add('special-event', `special-${specialEvent.type}`);
      if (badge) {
        badge.textContent = typeLabel;
      }

      tile.dataset.tooltip = `${typeLabel}事件：${getSpecialTypeDescription(specialEvent.type)}`;
      if (tooltipEl) {
        tooltipEl.textContent = tile.dataset.tooltip;
      }
      return;
    }

    const randomEventId = randomEventTiles.get(index);
    if (randomEventId) {
      const randomEvent = getRandomEventById(randomEventId);
      tile.classList.add('random-event');
      if (badge) {
        badge.textContent = randomEvent ? randomEvent.short : '事件';
      }
      tile.dataset.tooltip = randomEvent
        ? `${randomEvent.name}：${getRandomEventDescription(randomEvent.id)}`
        : '随机事件格';
      if (tooltipEl) {
        tooltipEl.textContent = tile.dataset.tooltip;
      }
      return;
    }

    const state = tileStates[index];
    if (state.owner < 0 || !state.building) {
      return;
    }

    const building = getBuildingById(state.building);
    if (!building) {
      return;
    }

    tile.classList.add('owned');
    const ownerColor = getPlayerThemeColor(state.owner);
    tile.style.setProperty('--owner-color', ownerColor);
    if (badge) {
      badge.textContent = building.short;
    }
    if (ownerTag) {
      ownerTag.textContent = `P${state.owner + 1}`;
      ownerTag.style.setProperty('--owner-color', ownerColor);
    }

    const ownerName = players[state.owner]?.name || `玩家${state.owner + 1}`;
    tile.dataset.tooltip = `${building.name}（${ownerName}）\n${getBuildingDescription(building.id)}`;
    if (tooltipEl) {
      tooltipEl.textContent = tile.dataset.tooltip;
    }
  });
}

function renderBoard() {
  const board = document.getElementById('board');
  if (!board) {
    return;
  }

  const path = sampleClosedPath(CONTROL_POINTS, TILE_COUNT).map((point) => ({
    x: 50 + (point.x - 50) * SPACING_SCALE,
    y: 50 + (point.y - 50) * SPACING_SCALE
  }));

  board.innerHTML = '';
  tileElements = [];

  path.forEach((cell, index) => {
    const tile = document.createElement('article');
    tile.className = `tile tier-${index % 4}`;
    tile.dataset.index = String(index);
    tile.style.left = `${cell.x}%`;
    tile.style.top = index === 15 ? `calc(${cell.y}% + 30px)` : `${cell.y}%`;
    tile.innerHTML = `
      <span class="tile-no">${index + 1}</span>
      <span class="tile-badge"></span>
      <span class="tile-owner"></span>
      <span class="tile-tooltip"></span>
    `;
    board.appendChild(tile);
    tileElements.push(tile);
  });

  const diceCenter = document.createElement('section');
  diceCenter.className = 'dice-center';
  diceCenter.innerHTML = `
    <div class="dice-info-overlay" aria-label="骰子状态信息">
      <span>点数: <strong id="diceValue">-</strong></span>
      <span>当前位置: <strong id="playerPos">1</strong></span>
      <span>当前玩家: <strong id="turnInfo">玩家1</strong></span>
      <span>当前金币: <strong id="goldInfo">15000</strong></span>
    </div>
    <div id="diceBox" class="dice-box" aria-label="3D骰子动画">
      <div id="diceCube" class="dice-cube">
        ${createDiceFace(5, 'face top')}
        ${createDiceFace(2, 'face bottom')}
        ${createDiceFace(1, 'face front')}
        ${createDiceFace(6, 'face back')}
        ${createDiceFace(3, 'face right')}
        ${createDiceFace(4, 'face left')}
      </div>
    </div>
  `;
  board.appendChild(diceCenter);

  diceElement = document.getElementById('diceCube');
  setDiceFace(1);
  bindDiceControls();

  renderTileStates();
  renderPlayerTokens();
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function randomDice() {
  return Math.floor(Math.random() * 6) + 1;
}

function getCurrentPlayerName() {
  if (!players.length) {
    return '-';
  }
  return players[currentTurn].name;
}

function updateHud() {
  const posEl = document.getElementById('playerPos');
  const turnEl = document.getElementById('turnInfo');
  const goldEl = document.getElementById('goldInfo');

  if (posEl && playerPositions.length) {
    posEl.textContent = String(playerPositions[currentTurn] + 1);
  }

  if (turnEl) {
    turnEl.textContent = getCurrentPlayerName();
  }

  if (goldEl && players[currentTurn]) {
    goldEl.textContent = String(Math.floor(players[currentTurn].gold));
  }
}

function renderPlayerCards() {
  const cards = document.getElementById('playerCards');
  if (!cards) {
    return;
  }

  cards.innerHTML = players.map((player, index) => `
    <article class="player-card corner-${index + 1} ${index === currentTurn ? 'turn-active' : ''}">
      <img src="${player.horse.image}" alt="${player.horse.name}" />
      <div class="player-meta">
        <strong>${player.name}</strong>
        <span>${player.horse.name}</span>
        <span>金币: ${Math.floor(player.gold)}</span>
        <span>属性 速${player.stats.speed}/颜${player.stats.charm}/耐${player.stats.stamina}</span>
        <span>地产: ${countOwnedProperties(index)}</span>
      </div>
    </article>
  `).join('');
}

function renderPlayerTokens() {
  tileElements.forEach((tile) => {
    tile.classList.remove('active');
    tile.querySelectorAll('.player-token').forEach((token) => token.remove());
  });

  const grouped = new Map();
  playerPositions.forEach((position, playerIndex) => {
    if (!grouped.has(position)) {
      grouped.set(position, []);
    }
    grouped.get(position).push(playerIndex);
  });

  grouped.forEach((playerIndexes, tileIndex) => {
    const tile = tileElements[tileIndex];
    if (!tile) {
      return;
    }

    playerIndexes.forEach((playerIndex, stackIndex) => {
      const player = players[playerIndex];
      if (!player) {
        return;
      }

      const token = document.createElement('span');
      token.className = 'player-token';
      token.style.setProperty('--token-stack', String(stackIndex));
      token.style.setProperty('--token-image', `url('${player.horse.image}')`);
      token.style.setProperty('--token-color', getPlayerThemeColor(playerIndex));
      token.title = `${player.name} - ${player.horse.name}`;
      tile.appendChild(token);
    });
  });

  if (playerPositions.length) {
    const activeTile = tileElements[playerPositions[currentTurn]];
    activeTile?.classList.add('active');
  }

  updateHud();
  renderPlayerCards();
}

function payTransfer(fromPlayer, toPlayer, amount, reason) {
  const finalAmount = Math.max(0, Math.floor(amount));
  applyGoldDelta(fromPlayer, -finalAmount);
  applyGoldDelta(toPlayer, finalAmount);
  addLog(`${fromPlayer.name} 向 ${toPlayer.name} 支付 ${finalAmount} 金币（${reason}）`);
}

function applyPassThroughEffects(playerIndex, tileIndex) {
  const state = tileStates[tileIndex];
  if (!state.building || state.owner < 0 || state.owner === playerIndex) {
    return;
  }

  if (state.building === 'toll') {
    payTransfer(players[playerIndex], players[state.owner], 100, '收费站通行费');
  }
}

function settleRaceEconomy(playerIndex, totalSteps) {
  const player = players[playerIndex];
  const baseBounty = 600 + totalSteps * 130;
  const bounty = Math.round(baseBounty * getBountyRate(player));
  const maintenance = Math.max(280, 900 - player.stats.stamina * 5);
  applyGoldDelta(player, bounty - maintenance);
  addLog(`${player.name} 结算：赏金 +${bounty}，养马成本 -${maintenance}`);
}

function applyLeaderAndBetBonus() {
  if (!players.length) {
    return;
  }

  let leaderIndex = 0;
  for (let i = 1; i < players.length; i += 1) {
    if (playerDistances[i] > playerDistances[leaderIndex]) {
      leaderIndex = i;
    }
  }

  applyGoldDelta(players[leaderIndex], LEADER_PRIZE);
  addLog(`${players[leaderIndex].name} 当前领先，获得第一名赏金 +${LEADER_PRIZE}`);

  tileStates.forEach((state) => {
    if (state.building === 'bet' && state.owner >= 0) {
      const bonus = Math.round(LEADER_PRIZE * 0.05);
      applyGoldDelta(players[state.owner], bonus);
      addLog(`${players[state.owner].name} 的赌马摊分成 +${bonus}`);
    }
  });
}

function tryDemolishOtherBuilding(ownerIndex) {
  const targets = tileStates
    .map((state, index) => ({ index, state }))
    .filter((item) => item.state.owner >= 0 && item.state.owner !== ownerIndex && item.state.building);

  if (!targets.length) {
    addLog('法务部触发：没有可拆除的建筑');
    return;
  }

  const promptText = targets
    .map((item, idx) => {
      const building = getBuildingById(item.state.building);
      return `${idx + 1}. 地块${item.index + 1} ${players[item.state.owner].name} 的${building?.name || item.state.building}`;
    })
    .join('\n');

  const input = window.prompt(`法务部：选择要拆除的建筑（输入序号）\n${promptText}`);
  const pick = Number(input);
  if (!pick || pick < 1 || pick > targets.length) {
    addLog('法务部：本次未执行拆除');
    return;
  }

  const target = targets[pick - 1];
  const removedOwner = target.state.owner;
  const removedBuilding = target.state.building;

  if (removedBuilding === 'club') {
    players[removedOwner].clubCount = Math.max(0, players[removedOwner].clubCount - 1);
  }

  tileStates[target.index] = { owner: -1, building: null };
  renderTileStates();
  addLog(`${players[ownerIndex].name} 拆除了 ${players[removedOwner].name} 在地块${target.index + 1} 的建筑`);
}

function triggerFortuneEvent(playerIndex, ownerProtected) {
  const player = players[playerIndex];
  const goodEvents = [
    {
      negative: false,
      run: () => {
        applyGoldDelta(player, 1200);
        addLog(`${player.name} 占卜好运：获得金币 +1200`);
      }
    },
    {
      negative: false,
      run: () => {
        const gain = Math.floor(Math.random() * 3) + 2;
        player.stats.charm = clampStat(player.stats.charm + gain);
        addLog(`${player.name} 占卜好运：颜值 +${gain}`);
      }
    }
  ];

  const badEvents = [
    {
      negative: true,
      run: () => {
        applyGoldDelta(player, -1500);
        addLog(`${player.name} 占卜灾祸：损失金币 1500`);
      }
    },
    {
      negative: true,
      run: () => {
        applyStatDelta(player, 'stamina', -2, '占卜灾祸：耐力受损', { canReverse: true });
      }
    }
  ];

  const eventPool = ownerProtected ? goodEvents : [...goodEvents, ...badEvents];
  const chosen = eventPool[Math.floor(Math.random() * eventPool.length)];

  if (chosen.negative && tryHolyImmunity(player, 'negative', '占卜灾祸')) {
    return;
  }

  chosen.run();
}

function applyOwnerBuildingEffect(playerIndex, buildingId) {
  const player = players[playerIndex];
  if (!player) {
    return;
  }

  if (buildingId === 'racecourse') {
    player.nextMoveBonus += 2;
    addLog(`${player.name} 停留跑马场，下次步数 +2`);
    return;
  }

  if (buildingId === 'stable') {
    const boost = Math.floor(Math.random() * 3) + 3;
    const statKeys = ['speed', 'stamina', 'charm'];
    const statLabels = { speed: '速度', stamina: '耐力', charm: '颜值' };
    const targetStat = statKeys[Math.floor(Math.random() * statKeys.length)];
    player.stats[targetStat] = clampStat(player.stats[targetStat] + boost);
    addLog(`${player.name} 育马场训练：${statLabels[targetStat]} +${boost}`);
    return;
  }

  if (buildingId === 'legal') {
    tryDemolishOtherBuilding(playerIndex);
    return;
  }

  if (buildingId === 'fortune') {
    triggerFortuneEvent(playerIndex, true);
  }
}

function applyVisitorBuildingEffect(playerIndex, state) {
  if (state.owner < 0 || state.owner === playerIndex || !state.building) {
    return;
  }

  const visitor = players[playerIndex];
  const owner = players[state.owner];
  if (!visitor || !owner) {
    return;
  }

  if (state.building === 'racecourse') {
    payTransfer(visitor, owner, 1000, '跑马场过路费');
    return;
  }

  if (state.building === 'legal') {
    payTransfer(visitor, owner, 2000, '法务部租金');
    return;
  }

  if (state.building === 'fortune') {
    payTransfer(visitor, owner, 650, '占卜屋场地费');
    triggerFortuneEvent(playerIndex, false);
    return;
  }

  const building = getBuildingById(state.building);
  if (building) {
    payTransfer(visitor, owner, building.rent, `${building.name}租金`);
  }
}

function availableBuildingsForTile(tileIndex) {
  return BUILDINGS.filter((building) => {
    if (building.id === 'legal') {
      return LAW_ALLOWED_TILES.has(tileIndex);
    }
    return true;
  });
}

async function offerPurchase(playerIndex, tileIndex) {
  if (!isBlankTile(tileIndex)) {
    return;
  }

  if (tileStates[tileIndex].owner >= 0) {
    return;
  }

  const player = players[playerIndex];
  const buyDecision = await showStyledChoicePopup({
    title: `地块 ${tileIndex + 1} · 购买建筑`,
    mood: '情绪：置业',
    message: `${player.name}，请选择是否购买并建造（当前金币：${Math.floor(player.gold)}）`,
    options: [
      { value: 'buy', label: '立即购买并建造', description: '进入建筑选择面板' },
      { value: 'skip', label: '暂不购买', description: '保留金币，放弃本地块建设' }
    ],
    cancelLabel: '关闭'
  });

  if (buyDecision !== 'buy') {
    addLog(`${player.name} 放弃购买地块 ${tileIndex + 1}`);
    return;
  }

  const options = availableBuildingsForTile(tileIndex);
  const buildingChoice = await showStyledChoicePopup({
    title: `地块 ${tileIndex + 1} · 建筑选择`,
    mood: '情绪：规划',
    message: `${player.name}，请选择要建造的建筑（当前金币：${Math.floor(player.gold)}）`,
    options: options.map((item) => {
      const discountedCost = player.horse.id === 'horse2' ? Math.floor(item.cost * 0.8) : item.cost;
      return {
        value: item.id,
        label: `${item.name} · ${discountedCost} 金币`,
        description: getBuildingDescription(item.id)
      };
    }),
    cancelLabel: '跳过（不购买）'
  });

  if (!buildingChoice) {
    addLog(`${player.name} 取消建造`);
    return;
  }

  const building = options.find((item) => item.id === buildingChoice);
  if (!building) {
    addLog(`${player.name} 取消建造`);
    return;
  }
  const finalCost = player.horse.id === 'horse2' ? Math.floor(building.cost * 0.8) : building.cost;
  if (player.gold < finalCost) {
    addLog(`${player.name} 金币不足，无法建造 ${building.name}`);
    return;
  }

  applyGoldDelta(player, -finalCost, { muteLossSound: true, muteGainSound: false });
  tileStates[tileIndex] = {
    owner: playerIndex,
    building: building.id
  };

  if (building.id === 'club') {
    player.clubCount += 1;
  }

  if (player.horse.id === 'horse2' && finalCost < building.cost) {
    addLog(`${player.name} 触发【烈焰砍价】：${building.name} 花费 ${building.cost} -> ${finalCost}`);
  }
  addLog(`${player.name} 购买地块 ${tileIndex + 1}，建造 ${building.name}，-${finalCost} 金币`);
  renderTileStates();
}

async function triggerRandomEvent(playerIndex, tileIndex) {
  const eventId = randomEventTiles.get(tileIndex);
  const eventDef = getRandomEventById(eventId);
  const player = players[playerIndex];
  const negativeEventNames = {
    gold_loss: '金币损失事件',
    backward: '回溯事件',
    skip_turn: '暂停事件',
    stat_down: '属性受挫事件'
  };

  if (!eventDef || !player) {
    return;
  }

  addLog(`${player.name} 触发随机事件【${eventDef.name}】`);

  if (negativeEventNames[eventId] && tryHolyImmunity(player, 'negative', negativeEventNames[eventId])) {
    return;
  }

  if (eventId === 'gold_small') {
    applyGoldDelta(player, 800);
    addLog(`${player.name} 获得金币 +800`);
    return;
  }

  if (eventId === 'gold_big') {
    applyGoldDelta(player, 1500);
    addLog(`${player.name} 获得金币 +1500`);
    return;
  }

  if (eventId === 'gold_loss') {
    applyGoldDelta(player, -1000);
    addLog(`${player.name} 失去金币 1000`);
    return;
  }

  if (eventId === 'forward') {
    addLog(`${player.name} 向前冲刺 3 格`);
    await moveBySteps(3, 1);
    return;
  }

  if (eventId === 'backward') {
    addLog(`${player.name} 回溯 2 格`);
    await moveBySteps(2, -1);
    return;
  }

  if (eventId === 'extra_roll') {
    const bonusSteps = randomDice();
    addLog(`${player.name} 触发再掷，额外前进 ${bonusSteps} 格`);
    await moveBySteps(bonusSteps, 1);
    return;
  }

  if (eventId === 'skip_turn') {
    player.skipTurns += 1;
    addLog(`${player.name} 下回合将暂停行动`);
    return;
  }

  if (eventId === 'stat_up') {
    const stats = ['speed', 'stamina', 'charm'];
    const statLabels = { speed: '速度', stamina: '耐力', charm: '颜值' };
    const key = stats[Math.floor(Math.random() * stats.length)];
    player.stats[key] = clampStat(player.stats[key] + 2);
    addLog(`${player.name} ${statLabels[key]} +2`);
    return;
  }

  if (eventId === 'stat_down') {
    const stats = ['speed', 'stamina', 'charm'];
    const statLabels = { speed: '速度', stamina: '耐力', charm: '颜值' };
    const key = stats[Math.floor(Math.random() * stats.length)];
    applyStatDelta(player, key, -2, `随机事件：${statLabels[key]}受挫`, { canReverse: true });
    return;
  }

  if (eventId === 'steal_gold') {
    const candidates = players
      .map((item, idx) => ({ idx, gold: item.gold }))
      .filter((item) => item.idx !== playerIndex)
      .sort((a, b) => b.gold - a.gold);

    if (!candidates.length) {
      return;
    }

    const target = candidates[0];
    const amount = Math.min(1200, Math.max(0, Math.floor(players[target.idx].gold * 0.08)));
    applyGoldDelta(players[target.idx], -amount);
    applyGoldDelta(player, amount);
    addLog(`${player.name} 从 ${players[target.idx].name} 夺取金币 ${amount}`);
  }
}

async function triggerAiSpecialEvent(playerIndex, tileIndex) {
  const config = specialEventTiles.get(tileIndex);
  const player = players[playerIndex];
  if (!config || !player) {
    return;
  }

  const type = config.type;
  const typeLabel = getSpecialTypeLabel(type);
  addLog(`${player.name} 进入特殊事件区【${typeLabel}】`);

  const eventData = await callSpecialEventApi({
    type,
    event_logs: eventLogs.slice(0, 20),
    player_buildings: getOwnedBuildingNames(playerIndex)
  });

  if (!eventData || typeof eventData !== 'object') {
    addLog('特殊事件生成失败，本次跳过');
    return;
  }

  const description = String(eventData[EVENT_FIELD_DESC] || '一阵诡异的风吹过赛场。');
  addLog(`特殊事件：${description}`);

  if (type === 'disaster') {
    if (tryHolyImmunity(player, 'negative', '灾祸事件')) {
      return;
    }

    applyDeepseekResult(playerIndex, eventData[EVENT_FIELD_RESULT], type, true);
    return;
  }

  if (type === 'lucky') {
    applyDeepseekResult(playerIndex, eventData[EVENT_FIELD_RESULT], type, false);
    return;
  }

  const condition = eventData[EVENT_FIELD_CONDITION];
  const pass = evaluateCrisisCondition(playerIndex, condition);
  addLog(`危机判定：${pass ? '满足条件' : '未满足条件'}`);

  if (pass) {
    applyDeepseekResult(playerIndex, eventData[EVENT_FIELD_RESULT], type, false);
    return;
  }

  if (tryHolyImmunity(player, 'crisis', '危机事件')) {
    return;
  }

  applyDeepseekResult(playerIndex, eventData[EVENT_FIELD_FAIL_RESULT], type, true);
}

async function resolveLanding(playerIndex, tileIndex) {
  if (isSpecialTile(tileIndex)) {
    await triggerAiSpecialEvent(playerIndex, tileIndex);
    return;
  }

  if (randomEventTiles.has(tileIndex)) {
    await triggerRandomEvent(playerIndex, tileIndex);
    return;
  }

  const state = tileStates[tileIndex];
  if (state.owner < 0) {
    await offerPurchase(playerIndex, tileIndex);
    return;
  }

  if (state.owner === playerIndex) {
    applyOwnerBuildingEffect(playerIndex, state.building);
    return;
  }

  applyVisitorBuildingEffect(playerIndex, state);
}

function checkBankruptcy(playerIndex) {
  const player = players[playerIndex];
  if (player.gold <= 0) {
    addLog(`${player.name} 金币小于等于 0，进入破产状态`);
  }
}

function evaluateVictoryCondition() {
  const directWinnerIndex = players.findIndex((player) => player.gold >= WIN_GOLD_TARGET);
  if (directWinnerIndex >= 0) {
    return {
      winnerIndex: directWinnerIndex,
      reason: `金币达到 ${WIN_GOLD_TARGET}`
    };
  }

  const nonBankruptIndexes = players
    .map((player, index) => ({ player, index }))
    .filter((item) => item.player.gold > 0)
    .map((item) => item.index);

  if (nonBankruptIndexes.length === 1) {
    return {
      winnerIndex: nonBankruptIndexes[0],
      reason: '其余玩家全部破产'
    };
  }

  return null;
}

async function finalizeIfVictory() {
  if (gameEnded) {
    return true;
  }

  const result = evaluateVictoryCondition();
  if (!result) {
    return false;
  }

  gameEnded = true;
  const winner = players[result.winnerIndex];
  if (!winner) {
    return true;
  }

  addLog(`比赛结束：${winner.name} 获胜（${result.reason}）`);
  await showStyledNoticePopup({
    title: '比赛结束',
    mood: '情绪：终局',
    text: `${winner.name}（${winner.horse.name}）获胜！\n\n胜利条件：${result.reason}`
  });

  return true;
}

async function moveBySteps(stepCount, direction = 1) {
  const activePlayerIndex = currentTurn;
  const activePlayer = players[activePlayerIndex];
  const stolenTargets = new Set();

  for (let i = 0; i < stepCount; i += 1) {
    const beforeDistance = playerDistances[activePlayerIndex];
    const next = (playerPositions[currentTurn] + direction + TILE_COUNT) % TILE_COUNT;
    playerPositions[currentTurn] = next;
    if (direction > 0) {
      playerDistances[currentTurn] += 1;

      if (activePlayer?.horse.id === 'horse4') {
        players.forEach((_, targetIndex) => {
          if (targetIndex === activePlayerIndex || stolenTargets.has(targetIndex)) {
            return;
          }

          const targetDistance = playerDistances[targetIndex];
          if (beforeDistance <= targetDistance && playerDistances[activePlayerIndex] > targetDistance) {
            applyStealAllStatsSkill(activePlayerIndex, targetIndex);
            stolenTargets.add(targetIndex);
          }
        });
      }
    }
    applyPassThroughEffects(currentTurn, next);
    renderPlayerTokens();
    await sleep(MOVE_STEP_DELAY);
  }
}

async function handleRollDice() {
  if (rolling || gameEnded) {
    return;
  }

  const diceValue = document.getElementById('diceValue');
  const diceBox = document.getElementById('diceBox');

  if (!diceValue || !players[currentTurn]) {
    return;
  }

  rolling = true;
  diceBox?.classList.add('disabled');
  diceElement?.classList.add('rolling');

  try {
    const activePlayer = players[currentTurn];
    if (activePlayer.skipTurns > 0) {
      activePlayer.skipTurns -= 1;
      addLog(`${activePlayer.name} 本回合跳过行动`);
      currentTurn = (currentTurn + 1) % players.length;
      renderPlayerTokens();
      return;
    }

    const moveBonusFromStat = getMoveBonusFromSpeed(activePlayer);
    const pendingBonus = activePlayer.nextMoveBonus;
    activePlayer.nextMoveBonus = 0;

    for (let i = 0; i < ROLL_ANIMATION_STEPS; i += 1) {
      const frameDice = randomDice();
      diceValue.textContent = String(frameDice);
      setDiceFace(frameDice);
      await sleep(ROLL_ANIMATION_DELAY);
    }

    const finalDice = randomDice();
    const totalSteps = finalDice + moveBonusFromStat + pendingBonus;
    diceValue.textContent = `${finalDice} (+${moveBonusFromStat}${pendingBonus ? `+${pendingBonus}` : ''})`;
    diceElement?.classList.remove('rolling');
    setDiceFace(finalDice);

    await moveBySteps(totalSteps);

    settleRaceEconomy(currentTurn, totalSteps);
    applyLeaderAndBetBonus();
    await resolveLanding(currentTurn, playerPositions[currentTurn]);
    checkBankruptcy(currentTurn);
    renderTileStates();

    if (await finalizeIfVictory()) {
      renderPlayerTokens();
      return;
    }

    const endedTurn = currentTurn;
    const roundCompleted = endedTurn === players.length - 1 ? currentRound : 0;
    tickProtectionRounds();
    currentTurn = (currentTurn + 1) % players.length;
    if (roundCompleted > 0) {
      addLog(`第 ${roundCompleted} 轮结束，系统开始局势评估`);
      await runDecisionAgentIfNeeded(roundCompleted);
      currentRound += 1;
    }
    renderPlayerTokens();
  } catch (error) {
    const message = error instanceof Error ? error.message : 'unknown error';
    addLog(`掷骰流程异常：${message}`);
    console.error('handleRollDice failed:', error);
  } finally {
    diceElement?.classList.remove('rolling');
    diceBox?.classList.remove('disabled');
    rolling = false;
  }
}

function bindDiceControls() {
  const diceBox = document.getElementById('diceBox');
  if (!diceBox) {
    return;
  }

  if (diceBox.dataset.bound === 'true') {
    return;
  }

  diceBox.addEventListener('click', () => {
    startBackgroundMusic();
    handleRollDice();
  });
  diceBox.dataset.bound = 'true';
}

function renderPickedList() {
  const pickedList = document.getElementById('pickedList');
  if (!pickedList) {
    return;
  }

  pickedList.innerHTML = players.map((player) => `
    <div class="picked-item">
      <img src="${player.horse.image}" alt="${player.horse.name}" />
      <span>${player.name} - ${player.horse.name}</span>
    </div>
  `).join('');
}

function renderHorseOptions() {
  const horseOptions = document.getElementById('horseOptions');
  if (!horseOptions) {
    return;
  }

  const pickedHorseIds = new Set(players.map((player) => player.horse.id));

  horseOptions.innerHTML = HORSE_OPTIONS.map((horse) => {
    const disabled = pickedHorseIds.has(horse.id) ? 'disabled' : '';
    return `
      <button class="horse-card" data-horse-id="${horse.id}" type="button" ${disabled}>
        <img src="${horse.image}" alt="${horse.name}" />
        <span>${horse.name}</span>
        <small>速度${horse.stats.speed} / 颜值${horse.stats.charm} / 耐力${horse.stats.stamina}</small>
        <small>${horse.skill}</small>
      </button>
    `;
  }).join('');

  horseOptions.querySelectorAll('.horse-card').forEach((button) => {
    button.addEventListener('click', () => {
      const horseId = button.getAttribute('data-horse-id');
      if (!horseId || players.length >= selectedPlayerCount) {
        return;
      }

      const horse = HORSE_OPTIONS.find((item) => item.id === horseId);
      if (!horse) {
        return;
      }

      players.push({
        name: `玩家${selectingPlayerIndex + 1}`,
        horse,
        gold: START_GOLD,
        stats: { ...horse.stats },
        clubCount: 0,
        nextMoveBonus: 0,
        skipTurns: 0
      });

      addLog(`玩家${selectingPlayerIndex + 1} 选择了 ${horse.name}`);
      selectingPlayerIndex += 1;
      refreshSelectionStage();
    });
  });
}

function refreshSelectionStage() {
  const selectionHint = document.getElementById('selectionHint');
  const startGameBtn = document.getElementById('startGameBtn');

  if (selectionHint) {
    if (players.length < selectedPlayerCount) {
      selectionHint.textContent = `轮到 玩家${selectingPlayerIndex + 1} 选马（已选马不会重复）`;
    } else {
      selectionHint.textContent = '所有玩家已选马完成，点击进入游戏地图。';
    }
  }

  if (startGameBtn) {
    startGameBtn.classList.toggle('hidden', players.length !== selectedPlayerCount);
  }

  renderHorseOptions();
  renderPickedList();
}

function startGame() {
  const setupScreen = document.getElementById('setupScreen');
  const gameScreen = document.getElementById('gameScreen');
  const diceValue = document.getElementById('diceValue');

  if (!setupScreen || !gameScreen) {
    return;
  }

  setupScreen.classList.add('hidden');
  gameScreen.classList.remove('hidden');

  playerPositions = players.map(() => 0);
  playerDistances = players.map(() => 0);
  players.forEach((player) => {
    player.skipTurns = 0;
    player.nextMoveBonus = 0;
  });
  tileStates = Array.from({ length: TILE_COUNT }, () => ({ owner: -1, building: null }));
  tileProtectionRounds = Array.from({ length: TILE_COUNT }, () => 0);
  buildTileCategories();
  eventLogs = [];
  timelineLogs = [];
  currentRound = 1;
  currentTurn = 0;
  gameEnded = false;

  if (diceValue) {
    diceValue.textContent = '-';
  }

  addLog('游戏开始：每位玩家初始金币 15000');
  addLog(`胜利条件：金币达到 ${WIN_GOLD_TARGET} 或其余玩家全部破产`);
  addLog(`本局格子构成：空白 ${BLANK_TILE_COUNT}，特殊事件 ${SPECIAL_EVENT_TILE_COUNT}，随机格 ${RANDOM_EVENT_TILE_COUNT}`);
  addLog('特殊事件类型概率：灾祸 0.3 / 危机 0.4 / 幸运 0.3');
  renderBoard();
  renderPlayerCards();
}

function initSetupFlow() {
  const countButtons = document.getElementById('countButtons');
  const selectionPanel = document.getElementById('selectionPanel');
  const startGameBtn = document.getElementById('startGameBtn');

  if (!countButtons || !selectionPanel || !startGameBtn) {
    return;
  }

  countButtons.querySelectorAll('.count-btn').forEach((button) => {
    button.addEventListener('click', () => {
      startBackgroundMusic();
      countButtons.querySelectorAll('.count-btn').forEach((item) => item.classList.remove('active'));
      button.classList.add('active');

      selectedPlayerCount = Number(button.getAttribute('data-count'));
      selectingPlayerIndex = 0;
      players = [];
      selectionPanel.classList.remove('hidden');
      addLog(`已选择 ${selectedPlayerCount} 人对局`);
      refreshSelectionStage();
    });
  });

  startGameBtn.addEventListener('click', () => {
    startBackgroundMusic();
    startGame();
  });
}

initSetupFlow();
