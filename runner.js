// 拼音森林跑酷：Canvas 画面、输入和页面生命周期
(function () {
  const Logic = window.RunnerLogic;
  const Questions = window.RunnerQuestions;
  const canvas = document.getElementById('run-canvas');
  if (!Logic || !Questions || !canvas) return;

  const ctx = canvas.getContext('2d');
  const ui = {
    root: document.getElementById('runner'),
    stage: document.getElementById('run-stage'),
    stars: document.getElementById('run-stars'),
    distance: document.getElementById('run-distance'),
    hearts: document.getElementById('run-hearts'),
    shield: document.getElementById('run-shield'),
    boostBadge: document.getElementById('run-boost-badge'),
    boost: document.getElementById('run-boost'),
    question: document.getElementById('run-question'),
    category: document.getElementById('run-category'),
    prompt: document.getElementById('run-prompt'),
    promptText: document.getElementById('run-prompt-text'),
    picture: document.getElementById('run-picture'),
    listen: document.getElementById('run-listen'),
    feedback: document.getElementById('run-feedback'),
    overlay: document.getElementById('run-overlay'),
    overlayTitle: document.getElementById('run-overlay-title'),
    overlayText: document.getElementById('run-overlay-text'),
    howto: document.getElementById('run-howto'),
    results: document.getElementById('run-results'),
    resultDistance: document.getElementById('run-result-distance'),
    resultAccuracy: document.getElementById('run-result-accuracy'),
    resultStars: document.getElementById('run-result-stars'),
    best: document.getElementById('run-best'),
    review: document.getElementById('run-review'),
    start: document.getElementById('run-start'),
    pause: document.getElementById('run-pause'),
    sound: document.getElementById('run-sound')
  };
  const optionButtons = Array.from(document.querySelectorAll('[data-run-lane]'));

  const DRAW_DISTANCE = 110;
  const BEST_KEY = 'pinyin-runner-best-v1';
  const SOUND_KEY = 'pinyin-runner-muted-v1';
  const speechSupported = 'speechSynthesis' in window && typeof window.speak === 'function';
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const view = { w: 0, h: 0, dpr: 1 };
  let active = false;
  let status = 'ready';
  let raf = null;
  let lastTime = 0;
  let gateTimer = 5;
  let obstacleTimer = 1.5;
  let feedbackTimer = 0;
  let boostTime = 0;
  let objects = [];
  let gate = null;
  let deck = Questions.createDeck();
  let gesture = null;
  let muted = readStorage(SOUND_KEY) === '1';
  let bestScore = Number(readStorage(BEST_KEY)) || 0;
  let stats = freshStats();
  let player = freshPlayer();
  let lastOptionLane = -1;

  function freshStats() {
    return { stars: 0, correct: 0, total: 0, combo: 0, bestCombo: 0,
             shield: 0, hearts: 3, distance: 0, missed: [] };
  }

  function freshPlayer() {
    return { lane: 1, lanePosition: 1, jumpTime: 0, slideTime: 0, height: 0, invincible: 0 };
  }

  /** 隐私模式或存储被禁用时，游戏仍可运行 */
  function readStorage(key) {
    try { return localStorage.getItem(key); } catch (error) { return null; }
  }

  function writeStorage(key, value) {
    try { localStorage.setItem(key, String(value)); } catch (error) { /* 只影响成绩保存 */ }
  }

  function readAloud(text) {
    if (muted || !speechSupported || !text) return;
    try { window.speak(text); } catch (error) { /* 朗读不是答题的必要条件 */ }
  }

  function updateSoundButton() {
    ui.sound.textContent = speechSupported ? (muted ? '🔇 已静音' : '🔊 朗读开') : '朗读不可用';
    ui.sound.setAttribute('aria-pressed', String(muted));
    ui.sound.disabled = !speechSupported;
    ui.listen.disabled = !speechSupported;
  }

  function updateOptionSelection() {
    if (lastOptionLane === player.lane) return;
    lastOptionLane = player.lane;
    optionButtons.forEach((button, lane) => {
      const selected = lane === player.lane;
      button.classList.toggle('selected', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
  }

  function updateHUD() {
    ui.stars.textContent = stats.stars;
    ui.distance.textContent = Math.floor(stats.distance);
    ui.hearts.textContent = '♥'.repeat(stats.hearts) + '♡'.repeat(3 - stats.hearts);
    ui.hearts.setAttribute('aria-label', `剩余${stats.hearts}颗心`);
    ui.shield.textContent = stats.shield;
    ui.boost.textContent = boostTime.toFixed(1);
    ui.boostBadge.classList.toggle('hidden', boostTime <= 0);
    updateOptionSelection();
  }

  function optionLabel(question, value) {
    return question.format === 'pinyin' ? window.showPy(value) : value;
  }

  function currentScore() {
    return Math.floor(stats.distance) + stats.stars * 10;
  }

  function setOverlay(mode) {
    ui.overlay.classList.remove('hidden');
    ui.results.classList.add('hidden');
    ui.howto.classList.add('hidden');
    ui.pause.disabled = mode === 'ready' || mode === 'ended';

    if (mode === 'ready') {
      ui.overlayTitle.textContent = '🌈 森林学习跑酷';
      ui.overlayText.textContent = '躲开障碍，跑进正确答案的大门！拼音、识字、阅读和数学轮流挑战，连对 3 题冲刺 5 秒。';
      ui.howto.classList.remove('hidden');
      ui.start.textContent = '▶ 开始闯关';
      ui.pause.textContent = '⏸ 暂停';
      ui.best.textContent = bestScore ? `本地最好成绩：${bestScore} 分` : '第一次挑战，慢慢来就很棒！';
      ui.best.classList.remove('hidden');
      ui.review.classList.add('hidden');
    } else if (mode === 'paused') {
      ui.overlayTitle.textContent = '⏸ 休息一下';
      ui.overlayText.textContent = '游戏已暂停。准备好后，从原来的位置继续跑。';
      ui.start.textContent = '▶ 继续跑';
      ui.pause.textContent = '▶ 继续';
      ui.best.classList.add('hidden');
      ui.review.classList.add('hidden');
    } else if (mode === 'ended') {
      const accuracy = stats.total ? Math.round(stats.correct / stats.total * 100) : 0;
      ui.overlayTitle.textContent = '🌟 本次挑战完成';
      ui.overlayText.textContent = `本次得分 ${currentScore()}，连续答对最多 ${stats.bestCombo} 题。再玩一次，试试刷新成绩！`;
      ui.start.textContent = '🔄 再玩一次';
      ui.resultDistance.textContent = Math.floor(stats.distance);
      ui.resultAccuracy.textContent = `${accuracy}%`;
      ui.resultStars.textContent = stats.stars;
      ui.results.classList.remove('hidden');
      ui.best.textContent = `本地最好成绩：${bestScore} 分`;
      ui.best.classList.remove('hidden');
      renderReview();
    }
  }

  function renderReview() {
    ui.review.innerHTML = '';
    if (!stats.missed.length) {
      ui.review.classList.add('hidden');
      return;
    }
    const title = document.createElement('h3');
    title.textContent = '🌱 再练一练';
    const list = document.createElement('ul');
    const seen = new Set();
    stats.missed.slice(-5).forEach(item => {
      if (seen.has(item.question.id)) return;
      seen.add(item.question.id);
      const li = document.createElement('li');
      const name = item.question.text || (item.question.textKey ? window.showPy(item.question.textKey) : item.question.prompt);
      li.textContent = `${name}：${item.answer}。${item.question.explanation}`;
      list.appendChild(li);
    });
    ui.review.append(title, list);
    ui.review.classList.remove('hidden');
  }

  function showFeedback(text, type = 'ok', duration = 2.5) {
    ui.root.classList.remove('has-question');
    ui.question.classList.add('hidden');
    ui.feedback.textContent = text;
    ui.feedback.className = `run-feedback ${type}`;
    feedbackTimer = duration;
  }

  function showQuestion(question) {
    ui.feedback.classList.add('hidden');
    ui.root.classList.add('has-question');
    ui.question.classList.remove('hidden');
    ui.category.textContent = Questions.CATEGORY_LABELS[question.category];
    ui.category.dataset.category = question.category;
    ui.prompt.textContent = question.prompt;
    ui.promptText.textContent = question.textKey ? window.showPy(question.textKey) : (question.text || '');
    ui.promptText.classList.toggle('hidden', !ui.promptText.textContent);
    ui.promptText.classList.toggle('is-sentence', question.category === 'reading');
    ui.picture.classList.toggle('hidden', !question.picture);
    optionButtons.forEach((button, lane) => {
      const label = optionLabel(question, question.options[lane]);
      button.querySelector('.run-option-label').textContent = label;
      button.setAttribute('aria-label', `${['左门', '中门', '右门'][lane]}，答案${label}，点击换道`);
    });
    updateOptionSelection();
    if (question.picture) drawPicture(question.picture);
  }

  function spawnGate() {
    // 读题时不混入普通障碍，避免操作和阅读互相干扰
    objects = [];
    const question = deck.next();
    gate = { question, z: DRAW_DISTANCE };
    showQuestion(question);
  }

  function answerGate() {
    if (!gate) return;
    const current = gate;
    gate = null;
    const question = current.question;
    const selectedLane = player.lane;
    const correctLane = question.options.indexOf(question.answer);
    const correct = selectedLane === correctLane;
    const answer = optionLabel(question, question.answer);
    const oldShield = stats.shield;
    stats = Logic.applyAnswer(stats, correct);

    if (correct) {
      const boostStarted = Logic.isBoostCombo(stats.combo);
      if (boostStarted) boostTime = Logic.BOOST_DURATION;
      const shieldText = stats.shield > oldShield ? ' 获得一个护盾！' : '';
      const boostText = boostStarted ? ' ⚡ 加速冲刺 5 秒！' : '';
      showFeedback(`✅ 答对啦！正确答案是 ${answer}。${shieldText}${boostText}`, 'ok', boostStarted ? 3.4 : 2.7);
      readAloud(`答对了。${question.speech}`);
    } else {
      stats.missed.push({ question, answer });
      showFeedback(`🌱 你选了${['左', '中', '右'][selectedLane]}门。正确答案是 ${answer}。${question.explanation}`, 'warn', 4.2);
      readAloud(`正确答案是。${question.speech}`);
    }
    gateTimer = 10 + Math.random() * 3;
    obstacleTimer = 2.8;
  }

  function spawnObstacles() {
    const row = Logic.makeObstacleRow(Math.random, stats.distance > 120);
    row.obstacles.forEach(item => {
      objects.push({ type: 'obstacle', kind: item.kind, lane: item.lane, z: DRAW_DISTANCE + 4, checked: false });
    });
    objects.push({ type: 'star', lane: row.safeLane, z: DRAW_DISTANCE + 13, collected: false });
    obstacleTimer = 1.65 + Math.random() * 0.75;
  }

  function hitObstacle() {
    const result = Logic.applyCollision(stats);
    stats = result.stats;
    player.invincible = 1.35;
    if (result.protected) {
      showFeedback('🛡️ 护盾挡住了障碍，继续加油！', 'safe', 2);
    } else {
      showFeedback(`💗 碰到障碍了，还剩 ${stats.hearts} 颗心。试试换道、跳或下滑！`, 'warn', 2.4);
    }
    if (stats.hearts === 0) endGame();
  }

  function update(dt) {
    boostTime = Math.max(0, boostTime - dt);
    const baseSpeed = Math.min(24, 13 + stats.distance * 0.006);
    const readingSpeed = gate && gate.z < 70 ? 0.62 : 1;
    const speed = baseSpeed * Logic.getSpeedMultiplier(boostTime) * readingSpeed;
    stats.distance += speed * dt * 0.65;
    player = Logic.updatePlayer(player, dt);
    player.lanePosition += (player.lane - player.lanePosition) * Math.min(1, dt * 13);

    if (gate) {
      gate.z -= speed * dt;
      if (gate.z <= 2) answerGate();
    } else {
      // 冲刺期间不出新题门，也保留剩余出题时间
      if (boostTime <= 0) gateTimer -= dt;
      if (boostTime <= 0 && gateTimer <= 0) spawnGate();
      else {
        obstacleTimer -= dt;
        if (obstacleTimer <= 0) spawnObstacles();
      }
    }

    objects.forEach(object => {
      object.z -= speed * dt;
      if (object.type === 'star') {
        if (!object.collected && object.z <= 3 && Math.abs(player.lanePosition - object.lane) < 0.45) {
          object.collected = true;
          stats.stars += 1;
        }
        return;
      }
      if (!object.checked && object.z <= 3) {
        object.checked = true;
        const sameLane = Math.abs(player.lanePosition - object.lane) < 0.43;
        if (sameLane && player.invincible <= 0 && !Logic.canAvoid(object.kind, player)) hitObstacle();
      }
    });
    objects = objects.filter(object => object.z > -12 && !object.collected);

    if (feedbackTimer > 0) {
      feedbackTimer -= dt;
      if (feedbackTimer <= 0) ui.feedback.classList.add('hidden');
    }
    updateHUD();
  }

  function startGame() {
    if (raf) cancelAnimationFrame(raf);
    stats = freshStats();
    player = freshPlayer();
    objects = [];
    gate = null;
    deck = Questions.createDeck();
    gateTimer = 5;
    obstacleTimer = 1.5;
    feedbackTimer = 0;
    boostTime = 0;
    status = 'running';
    active = true;
    ui.question.classList.add('hidden');
    ui.feedback.classList.add('hidden');
    ui.overlay.classList.add('hidden');
    ui.root.classList.remove('has-question');
    ui.question.classList.add('hidden');
    ui.feedback.classList.add('hidden');
    ui.overlay.classList.add('hidden');
    ui.pause.disabled = false;
    ui.pause.textContent = '⏸ 暂停';
    updateHUD();
    resize();
    lastTime = performance.now();
    raf = requestAnimationFrame(loop);
    canvas.focus({ preventScroll: true });
  }

  function pauseGame() {
    if (status !== 'running') return;
    status = 'paused';
    if (raf) cancelAnimationFrame(raf);
    raf = null;
    if (speechSupported) speechSynthesis.cancel();
    setOverlay('paused');
  }

  function resumeGame() {
    if (status !== 'paused' || !active) return;
    status = 'running';
    ui.overlay.classList.add('hidden');
    ui.pause.textContent = '⏸ 暂停';
    lastTime = performance.now();
    raf = requestAnimationFrame(loop);
    canvas.focus({ preventScroll: true });
  }

  function endGame() {
    status = 'ended';
    if (raf) cancelAnimationFrame(raf);
    raf = null;
    gate = null;
    boostTime = 0;
    ui.root.classList.remove('has-question');
    ui.question.classList.add('hidden');
    bestScore = Math.max(bestScore, currentScore());
    writeStorage(BEST_KEY, bestScore);
    setOverlay('ended');
  }

  function loop(time) {
    if (!active || status !== 'running') { raf = null; return; }
    const dt = Math.min(0.04, Math.max(0, (time - lastTime) / 1000));
    lastTime = time;
    update(dt);
    render();
    if (status === 'running') raf = requestAnimationFrame(loop);
    else raf = null;
  }

  function activate() {
    active = true;
    resize();
    updateHUD();
    if (status === 'ready') setOverlay('ready');
    else if (status === 'paused') setOverlay('paused');
    else if (status === 'ended') setOverlay('ended');
    render();
  }

  function deactivate() {
    if (status === 'running') pauseGame();
    active = false;
    if (raf) cancelAnimationFrame(raf);
    raf = null;
    gesture = null;
    if (speechSupported) speechSynthesis.cancel();
  }

  function handleAction(action) {
    if (status !== 'running') return;
    if (action === 'left') player.lane = Logic.moveLane(player.lane, -1);
    if (action === 'right') player.lane = Logic.moveLane(player.lane, 1);
    if (action === 'jump') player = Logic.startJump(player);
    if (action === 'slide') player = Logic.startSlide(player);
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    view.w = rect.width;
    view.h = rect.height;
    view.dpr = dpr;
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    render();
  }

  function project(z) {
    const t = Math.max(0, Math.min(1, 1 - z / DRAW_DISTANCE));
    const horizon = view.h * 0.27;
    return {
      t,
      y: horizon + (view.h * 0.94 - horizon) * Math.pow(t, 1.55),
      roadWidth: view.w * 0.055 + (view.w * 0.47 - view.w * 0.055) * Math.pow(t, 1.15),
      scale: 0.16 + Math.pow(t, 1.5) * 1.18
    };
  }

  function laneX(lane, projection) {
    return view.w / 2 + (lane - 1) * projection.roadWidth * 2 / 3;
  }

  function drawScene() {
    const { w, h } = view;
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.65);
    sky.addColorStop(0, '#8ed8f2');
    sky.addColorStop(1, '#e9f7d1');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = '#ffe59a';
    ctx.beginPath();
    ctx.arc(w * 0.8, h * 0.14, Math.min(w, h) * 0.055, 0, Math.PI * 2);
    ctx.fill();

    const cloudShift = reducedMotion ? 0 : (stats.distance * 0.35) % (w + 180);
    drawCloud((w * 0.15 - cloudShift * 0.15 + w + 180) % (w + 180) - 90, h * 0.13, 1);
    drawCloud((w * 0.65 - cloudShift * 0.08 + w + 180) % (w + 180) - 90, h * 0.2, 0.75);

    ctx.fillStyle = '#91c789';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.36);
    for (let x = 0; x <= w; x += w / 6) ctx.lineTo(x, h * (0.25 + (x / w % 2) * 0.06));
    ctx.lineTo(w, h * 0.55);
    ctx.lineTo(0, h * 0.55);
    ctx.fill();
    ctx.fillStyle = '#73b56d';
    ctx.fillRect(0, h * 0.32, w, h * 0.68);

    const horizon = h * 0.27;
    ctx.fillStyle = '#d8bb7d';
    ctx.beginPath();
    ctx.moveTo(w * 0.445, horizon);
    ctx.lineTo(w * 0.03, h);
    ctx.lineTo(w * 0.97, h);
    ctx.lineTo(w * 0.555, horizon);
    ctx.closePath();
    ctx.fill();

    // 路边树木和跑道分隔线随距离向玩家移动
    for (let i = 0; i < 9; i++) {
      const z = (i * 15 - (stats.distance * 1.7) % 15 + 135) % 135;
      if (z > DRAW_DISTANCE) continue;
      const p = project(z);
      drawTree(w / 2 - p.roadWidth * 1.18, p.y, p.scale * 0.8);
      drawTree(w / 2 + p.roadWidth * 1.18, p.y, p.scale * 0.8);
    }

    for (let i = 0; i < 13; i++) {
      const z = (i * 10 - (stats.distance * 1.7) % 10 + 120) % 120;
      if (z >= DRAW_DISTANCE) continue;
      const near = project(z);
      const far = project(Math.min(DRAW_DISTANCE, z + 4));
      [0.5, 1.5].forEach(lane => {
        ctx.strokeStyle = 'rgba(255,255,255,.8)';
        ctx.lineWidth = Math.max(1, near.scale * 3);
        ctx.beginPath();
        ctx.moveTo(laneX(lane, far), far.y);
        ctx.lineTo(laneX(lane, near), near.y);
        ctx.stroke();
      });
    }
  }

  function drawCloud(x, y, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = 'rgba(255,255,255,.78)';
    [[0, 10, 24], [25, 0, 30], [55, 10, 22], [28, 18, 36]].forEach(([cx, cy, r]) => {
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    });
    ctx.restore();
  }

  function drawTree(x, y, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = '#80613c';
    ctx.fillRect(-4, -34, 8, 34);
    ctx.fillStyle = '#3c8b54';
    ctx.beginPath(); ctx.arc(0, -45, 21, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#62a85b';
    ctx.beginPath(); ctx.arc(-10, -50, 12, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawGate() {
    if (!gate || gate.z > DRAW_DISTANCE) return;
    const p = project(gate.z);
    const laneWidth = p.roadWidth * 2 / 3;
    const doorWidth = laneWidth * 0.8;
    const doorHeight = 105 * p.scale;
    const colors = ['#e98a3a', '#339ec7', '#8c6dc4'];
    gate.question.options.forEach((option, lane) => {
      const x = laneX(lane, p);
      ctx.strokeStyle = colors[lane];
      ctx.lineWidth = Math.max(2, 7 * p.scale);
      ctx.beginPath();
      ctx.moveTo(x - doorWidth / 2, p.y);
      ctx.lineTo(x - doorWidth / 2, p.y - doorHeight);
      ctx.lineTo(x + doorWidth / 2, p.y - doorHeight);
      ctx.lineTo(x + doorWidth / 2, p.y);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.94)';
      const signH = Math.max(20, 35 * p.scale);
      ctx.fillRect(x - doorWidth / 2, p.y - doorHeight - signH * 0.25, doorWidth, signH);
      ctx.fillStyle = '#334c54';
      const fontSize = Math.max(11, Math.min(27, 21 * p.scale));
      ctx.font = `bold ${fontSize}px "Microsoft YaHei", Arial, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(optionLabel(gate.question, option), x, p.y - doorHeight + signH * 0.25, doorWidth * 0.92);
      if (lane === player.lane) {
        ctx.fillStyle = '#b64c16';
        ctx.font = `bold ${Math.max(10, fontSize * 0.55)}px "Microsoft YaHei", sans-serif`;
        ctx.fillText('▼ 当前选择', x, p.y - doorHeight - signH * 0.55, doorWidth * 1.2);
      }
    });
  }

  function drawObstacle(object) {
    const p = project(object.z);
    const x = laneX(object.lane, p);
    const s = p.scale;
    ctx.save();
    ctx.translate(x, p.y);
    if (object.kind === 'rock') {
      ctx.fillStyle = '#68747a';
      ctx.strokeStyle = '#48555b';
      ctx.lineWidth = Math.max(1, 3 * s);
      ctx.beginPath();
      ctx.moveTo(-27 * s, 0); ctx.lineTo(-23 * s, -25 * s); ctx.lineTo(-8 * s, -39 * s);
      ctx.lineTo(20 * s, -31 * s); ctx.lineTo(29 * s, 0); ctx.closePath();
      ctx.fill(); ctx.stroke();
    } else if (object.kind === 'hurdle') {
      ctx.fillStyle = '#f2a33c';
      ctx.fillRect(-34 * s, -32 * s, 68 * s, 24 * s);
      ctx.fillStyle = '#fff4dc';
      for (let i = -25; i < 30; i += 20) ctx.fillRect(i * s, -32 * s, 9 * s, 24 * s);
      ctx.fillStyle = '#77522e';
      ctx.fillRect(-31 * s, -8 * s, 6 * s, 8 * s);
      ctx.fillRect(25 * s, -8 * s, 6 * s, 8 * s);
      drawActionLabel('跳', -20 * s, s);
    } else {
      ctx.strokeStyle = '#745033';
      ctx.lineWidth = Math.max(3, 9 * s);
      ctx.beginPath();
      ctx.moveTo(-37 * s, -84 * s); ctx.lineTo(37 * s, -77 * s); ctx.stroke();
      ctx.fillStyle = '#4c9956';
      [-27, -8, 13, 29].forEach((dx, i) => {
        ctx.beginPath(); ctx.arc(dx * s, (-84 + i % 2 * 8) * s, 11 * s, 0, Math.PI * 2); ctx.fill();
      });
      drawActionLabel('滑', -57 * s, s);
    }
    ctx.restore();
  }

  function drawActionLabel(text, y, scale) {
    ctx.fillStyle = '#703c17';
    ctx.font = `bold ${Math.max(8, 15 * scale)}px "Microsoft YaHei", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(text, 0, y);
  }

  function drawStar(object) {
    const p = project(object.z);
    const x = laneX(object.lane, p);
    const y = p.y - 35 * p.scale;
    const outer = 18 * p.scale;
    const inner = outer * 0.46;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#ffd83d';
    ctx.strokeStyle = '#fff8d0';
    ctx.lineWidth = Math.max(1, 2 * p.scale);
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const angle = -Math.PI / 2 + i * Math.PI / 5;
      const radius = i % 2 ? inner : outer;
      const px = Math.cos(angle) * radius;
      const py = Math.sin(angle) * radius;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  function drawPlayer() {
    const p = project(0);
    const x = laneX(player.lanePosition, p);
    const ground = view.h * 0.92;
    const jumpPixels = player.height * Math.min(82, view.h * 0.16);
    const scale = Math.max(0.72, Math.min(1.18, view.w / 720));

    ctx.fillStyle = `rgba(42,53,45,${0.2 - Math.min(0.12, player.height * 0.08)})`;
    ctx.beginPath();
    ctx.ellipse(x, ground + 3, 27 * scale, 8 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    if (boostTime > 0) {
      ctx.strokeStyle = 'rgba(255, 215, 66, .9)';
      ctx.lineWidth = 4;
      [-24, 24].forEach(offset => {
        ctx.beginPath();
        ctx.moveTo(x + offset * scale, ground - 72 * scale);
        ctx.lineTo(x + offset * 1.45 * scale, ground - 18 * scale);
        ctx.stroke();
      });
    }

    ctx.save();
    ctx.translate(x, ground - jumpPixels);
    if (player.invincible > 0) ctx.globalAlpha = reducedMotion ? 0.65 : (Math.floor(player.invincible * 10) % 2 ? 0.45 : 1);
    if (stats.shield > 0) {
      ctx.strokeStyle = 'rgba(50,190,225,.85)';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(0, -43 * scale, 43 * scale, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.scale(scale, scale);
    if (player.slideTime > 0) {
      ctx.translate(0, -8);
      ctx.rotate(-0.45);
      ctx.scale(1.12, 0.7);
    }
    const step = reducedMotion || player.jumpTime > 0 ? 0 : Math.sin(stats.distance * 0.7) * 8;
    ctx.strokeStyle = '#334f79';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-7, -22); ctx.lineTo(-10 - step, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(7, -22); ctx.lineTo(10 + step, 0); ctx.stroke();
    ctx.strokeStyle = '#513d32';
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(-12 - step, 0); ctx.lineTo(-4 - step, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(8 + step, 0); ctx.lineTo(16 + step, 0); ctx.stroke();

    ctx.fillStyle = '#7556a6';
    ctx.beginPath(); ctx.roundRect(-24, -64, 18, 34, 7); ctx.fill();
    ctx.fillStyle = '#f28345';
    ctx.beginPath(); ctx.roundRect(-18, -65, 36, 43, 10); ctx.fill();
    ctx.strokeStyle = '#f0b58d';
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(-15, -56); ctx.lineTo(-26, -37 + step * 0.5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(15, -56); ctx.lineTo(26, -40 - step * 0.5); ctx.stroke();

    ctx.fillStyle = '#f4c29d';
    ctx.beginPath(); ctx.arc(0, -79, 17, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#4a3429';
    ctx.beginPath(); ctx.arc(0, -84, 17, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e9583c';
    ctx.beginPath(); ctx.arc(0, -91, 18, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillRect(-19, -92, 38, 5);
    ctx.fillStyle = '#333';
    ctx.beginPath(); ctx.arc(-6, -78, 1.7, 0, Math.PI * 2); ctx.arc(6, -78, 1.7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#a35c4b';
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(0, -73, 5, 0.15, Math.PI - 0.15); ctx.stroke();
    ctx.restore();
  }

  function render() {
    if (!view.w || !view.h) return;
    ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
    ctx.clearRect(0, 0, view.w, view.h);
    drawScene();
    const renderables = objects.filter(object => object.z >= -5 && object.z <= DRAW_DISTANCE + 15);
    renderables.sort((a, b) => b.z - a.z).forEach(object => {
      if (gate && Math.abs(gate.z - object.z) < 0.1) drawGate();
      if (object.type === 'star') drawStar(object); else drawObstacle(object);
    });
    if (gate && !renderables.some(object => Math.abs(gate.z - object.z) < 0.1)) drawGate();
    drawPlayer();
  }

  // 以下为内置原创图片，不用 emoji 或网络图片充当识字图片
  function circle(c, x, y, radius, color) {
    c.fillStyle = color; c.beginPath(); c.arc(x, y, radius, 0, Math.PI * 2); c.fill();
  }

  function drawSun(c) {
    c.strokeStyle = '#e9a52a'; c.lineWidth = 4;
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      c.beginPath(); c.moveTo(50 + Math.cos(a) * 28, 50 + Math.sin(a) * 28);
      c.lineTo(50 + Math.cos(a) * 40, 50 + Math.sin(a) * 40); c.stroke();
    }
    circle(c, 50, 50, 22, '#ffd45c');
  }

  function drawMoon(c) {
    circle(c, 48, 49, 33, '#ffd968');
    circle(c, 63, 38, 29, '#fff4d9');
    circle(c, 25, 22, 3, '#e8b53e');
  }

  function drawMountain(c) {
    c.fillStyle = '#79aa75';
    c.beginPath(); c.moveTo(5, 86); c.lineTo(40, 20); c.lineTo(68, 70); c.lineTo(80, 43); c.lineTo(98, 86); c.closePath(); c.fill();
    c.fillStyle = '#f5f6e9';
    c.beginPath(); c.moveTo(27, 43); c.lineTo(40, 20); c.lineTo(53, 42); c.lineTo(44, 37); c.lineTo(38, 45); c.closePath(); c.fill();
  }

  function drawWater(c) {
    c.strokeStyle = '#3b9fd4'; c.lineWidth = 6; c.lineCap = 'round';
    [28, 50, 72].forEach(y => {
      c.beginPath(); c.moveTo(8, y);
      c.bezierCurveTo(23, y - 13, 34, y + 13, 50, y);
      c.bezierCurveTo(66, y - 13, 77, y + 13, 92, y); c.stroke();
    });
  }

  function drawWood(c) {
    c.fillStyle = '#8a6038'; c.fillRect(43, 43, 15, 47);
    c.strokeStyle = '#8a6038'; c.lineWidth = 7;
    c.beginPath(); c.moveTo(50, 60); c.lineTo(28, 42); c.moveTo(51, 55); c.lineTo(72, 36); c.stroke();
    circle(c, 30, 34, 21, '#69a95d'); circle(c, 56, 25, 25, '#78b967'); circle(c, 76, 38, 18, '#5d9e57');
  }

  function drawBird(c) {
    c.fillStyle = '#55a8ce';
    c.beginPath(); c.ellipse(48, 57, 30, 21, -0.15, 0, Math.PI * 2); c.fill();
    circle(c, 69, 39, 16, '#67b9dc');
    c.fillStyle = '#397fa9';
    c.beginPath(); c.ellipse(42, 58, 19, 10, -0.45, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#eda63c';
    c.beginPath(); c.moveTo(83, 38); c.lineTo(98, 44); c.lineTo(83, 48); c.closePath(); c.fill();
    circle(c, 73, 35, 2.5, '#253d4a');
    c.strokeStyle = '#9a6734'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(44, 76); c.lineTo(40, 90); c.moveTo(58, 75); c.lineTo(61, 89); c.stroke();
  }

  function drawFish(c) {
    c.fillStyle = '#f39a52';
    c.beginPath(); c.ellipse(54, 51, 30, 21, 0, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.moveTo(26, 50); c.lineTo(5, 30); c.lineTo(8, 70); c.closePath(); c.fill();
    c.fillStyle = '#ffd092';
    c.beginPath(); c.ellipse(52, 59, 20, 8, 0, 0, Math.PI); c.fill();
    circle(c, 70, 44, 3, '#263c48');
    c.strokeStyle = '#53a9d1'; c.lineWidth = 3;
    c.beginPath(); c.arc(84, 25, 5, 0, Math.PI * 2); c.arc(73, 14, 3, 0, Math.PI * 2); c.stroke();
  }

  function drawCloudPicture(c) {
    circle(c, 33, 42, 20, '#a6bac6'); circle(c, 55, 32, 25, '#bdd0da'); circle(c, 72, 46, 18, '#a6bac6');
    c.fillStyle = '#a6bac6'; c.fillRect(24, 41, 56, 24);
  }

  function drawRain(c) {
    drawCloudPicture(c);
    c.strokeStyle = '#3b9fd4'; c.lineWidth = 5; c.lineCap = 'round';
    [[28, 73], [50, 80], [73, 72]].forEach(([x, y]) => {
      c.beginPath(); c.moveTo(x + 4, y - 8); c.lineTo(x - 2, y + 7); c.stroke();
    });
  }

  function drawFlower(c) {
    c.strokeStyle = '#4d9953'; c.lineWidth = 5;
    c.beginPath(); c.moveTo(50, 47); c.lineTo(50, 91); c.stroke();
    c.fillStyle = '#70b66a';
    c.beginPath(); c.ellipse(35, 73, 15, 7, 0.45, 0, Math.PI * 2); c.fill();
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3;
      circle(c, 50 + Math.cos(a) * 18, 38 + Math.sin(a) * 18, 12, '#f08fa9');
    }
    circle(c, 50, 38, 12, '#ffd65c');
  }

  function drawRiver(c) {
    c.fillStyle = '#8ec67c'; c.fillRect(0, 65, 100, 30);
    c.strokeStyle = '#4aa9d4'; c.lineWidth = 22; c.lineCap = 'round';
    c.beginPath(); c.moveTo(66, -5); c.bezierCurveTo(5, 28, 93, 51, 30, 100); c.stroke();
    c.strokeStyle = '#a9e0ee'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(62, 2); c.bezierCurveTo(15, 30, 82, 52, 32, 92); c.stroke();
  }

  function drawStarPicture(c) {
    c.fillStyle = '#ffd345'; c.strokeStyle = '#e5a92d'; c.lineWidth = 3;
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5;
      const r = i % 2 ? 16 : 38;
      const x = 50 + Math.cos(a) * r, y = 50 + Math.sin(a) * r;
      if (!i) c.moveTo(x, y); else c.lineTo(x, y);
    }
    c.closePath(); c.fill(); c.stroke();
  }

  function drawFire(c) {
    c.fillStyle = '#ef7140';
    c.beginPath(); c.moveTo(50, 94); c.bezierCurveTo(15, 91, 12, 61, 31, 38);
    c.bezierCurveTo(34, 56, 44, 48, 43, 27); c.bezierCurveTo(48, 12, 55, 8, 56, 2);
    c.bezierCurveTo(80, 29, 63, 43, 77, 48); c.bezierCurveTo(99, 76, 80, 96, 50, 94); c.fill();
    c.fillStyle = '#ffd04d';
    c.beginPath(); c.moveTo(50, 88); c.bezierCurveTo(32, 85, 31, 67, 45, 53);
    c.bezierCurveTo(48, 64, 56, 61, 58, 46); c.bezierCurveTo(77, 69, 68, 88, 50, 88); c.fill();
  }

  const PICTURE_DRAWERS = {
    sun: drawSun, moon: drawMoon, mountain: drawMountain, water: drawWater,
    wood: drawWood, bird: drawBird, fish: drawFish, rain: drawRain,
    flower: drawFlower, river: drawRiver, star: drawStarPicture, fire: drawFire
  };

  function drawPicture(key) {
    const picture = ui.picture;
    picture.width = 180;
    picture.height = 180;
    const pictureCtx = picture.getContext('2d');
    pictureCtx.fillStyle = '#fff4d9';
    pictureCtx.fillRect(0, 0, 180, 180);
    pictureCtx.save();
    pictureCtx.scale(1.8, 1.8);
    PICTURE_DRAWERS[key](pictureCtx);
    pictureCtx.restore();
  }

  ui.start.addEventListener('click', () => status === 'paused' ? resumeGame() : startGame());
  ui.pause.addEventListener('click', () => status === 'paused' ? resumeGame() : pauseGame());
  ui.sound.addEventListener('click', () => {
    muted = !muted;
    writeStorage(SOUND_KEY, muted ? '1' : '0');
    if (muted && speechSupported) speechSynthesis.cancel();
    updateSoundButton();
  });
  ui.listen.addEventListener('click', () => {
    if (gate) readAloud(gate.question.speech);
  });
  document.querySelectorAll('[data-run-action]').forEach(button => {
    button.addEventListener('click', () => handleAction(button.dataset.runAction));
  });
  optionButtons.forEach((button, lane) => {
    button.addEventListener('click', () => {
      if (status !== 'running' || !gate) return;
      player.lane = lane;
      updateOptionSelection();
    });
  });

  document.addEventListener('keydown', event => {
    if (!active) return;
    const actions = {
      ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
      ArrowUp: 'jump', KeyW: 'jump', Space: 'jump', ArrowDown: 'slide', KeyS: 'slide'
    };
    if (event.code === 'KeyP' || event.code === 'Escape') {
      if (!event.repeat && (status === 'running' || status === 'paused')) {
        event.preventDefault();
        status === 'running' ? pauseGame() : resumeGame();
      }
      return;
    }
    const action = actions[event.code];
    if (!action || status !== 'running') return;
    if (event.target instanceof HTMLButtonElement && (event.code === 'Space' || event.code === 'Enter')) return;
    event.preventDefault();
    if (event.repeat && (action === 'jump' || action === 'slide')) return;
    handleAction(action);
  });

  canvas.addEventListener('pointerdown', event => {
    if (status !== 'running' || !event.isPrimary) return;
    gesture = { id: event.pointerId, x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointerup', event => {
    if (!gesture || gesture.id !== event.pointerId) return;
    const dx = event.clientX - gesture.x;
    const dy = event.clientY - gesture.y;
    gesture = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 28) return;
    if (Math.abs(dx) > Math.abs(dy) * 1.15) handleAction(dx > 0 ? 'right' : 'left');
    else if (Math.abs(dy) > Math.abs(dx) * 1.15) handleAction(dy > 0 ? 'slide' : 'jump');
  });
  canvas.addEventListener('pointercancel', () => { gesture = null; });
  document.addEventListener('visibilitychange', () => {
    if (active && document.hidden && status === 'running') pauseGame();
  });
  window.addEventListener('resize', () => { if (active) resize(); });
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(() => { if (active) resize(); });
    observer.observe(ui.stage);
  }

  const validationErrors = Questions.validateQuestions(Questions.QUESTIONS, {
    entries: window.ENTRIES || (typeof ENTRIES !== 'undefined' ? ENTRIES : []),
    validSyllables: window.VALID || (typeof VALID !== 'undefined' ? VALID : null),
    pictureKeys: Object.keys(PICTURE_DRAWERS)
  });
  updateSoundButton();
  updateHUD();
  setOverlay('ready');
  if (validationErrors.length) {
    console.error('跑酷题库校验失败：', validationErrors);
    ui.start.disabled = true;
    ui.overlayText.textContent = '题库暂时没有准备好，请稍后再试。';
  }
  window.PinyinRunner = {
    activate,
    deactivate,
    start: startGame,
    pause: pauseGame,
    getSnapshot: () => ({
      status,
      boostTime,
      stats: { ...stats, missed: [...stats.missed] },
      player: { ...player },
      questionId: gate ? gate.question.id : null,
      questionOptions: gate ? [...gate.question.options] : null,
      gateZ: gate ? gate.z : null
    })
  };
})();
