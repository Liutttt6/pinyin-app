// 拼音跑酷的纯规则：不访问页面，方便单独测试
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.RunnerLogic = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  const JUMP_DURATION = 0.9;
  const SLIDE_DURATION = 0.7;
  const JUMP_HEIGHT = 1.25;
  const BOOST_DURATION = 5;
  const BOOST_MULTIPLIER = 1.5;

  /** 限制角色只能在三条跑道内移动 */
  function moveLane(lane, direction) {
    return Math.max(0, Math.min(2, lane + Math.sign(direction)));
  }

  /** 开始跳跃；空中或下滑时不重复起跳 */
  function startJump(player) {
    if (player.jumpTime > 0 || player.slideTime > 0) return { ...player };
    return { ...player, jumpTime: JUMP_DURATION, slideTime: 0 };
  }

  /** 开始下滑；跳跃时不触发下滑 */
  function startSlide(player) {
    if (player.jumpTime > 0) return { ...player };
    return { ...player, slideTime: SLIDE_DURATION };
  }

  /** 按时间更新跳跃高度和下滑状态 */
  function updatePlayer(player, dt) {
    const next = { ...player };
    next.invincible = Math.max(0, (next.invincible || 0) - dt);
    next.slideTime = Math.max(0, next.slideTime - dt);
    if (next.jumpTime > 0) {
      next.jumpTime = Math.max(0, next.jumpTime - dt);
      const progress = 1 - next.jumpTime / JUMP_DURATION;
      next.height = next.jumpTime === 0 ? 0 : Math.sin(progress * Math.PI) * JUMP_HEIGHT;
    } else {
      next.height = 0;
    }
    return next;
  }

  /** 判断动作能否避开障碍；路障必须换道 */
  function canAvoid(kind, player) {
    if (kind === 'hurdle') return player.height >= 0.5;
    if (kind === 'branch') return player.slideTime > 0 && player.height === 0;
    return false;
  }

  /** 答题只更新数值，错题详情由游戏界面记录 */
  function applyAnswer(stats, correct) {
    const next = { ...stats };
    next.total += 1;
    if (correct) {
      next.correct += 1;
      next.combo += 1;
      next.bestCombo = Math.max(next.bestCombo, next.combo);
      next.stars += 10 + Math.min(next.combo, 5) * 2;
      if (next.combo % 3 === 0) next.shield = Math.min(2, next.shield + 1);
    } else {
      next.combo = 0;
    }
    return next;
  }

  /** 碰撞只影响护盾和生命，不打断连续答对；答错才清空答题连击 */
  function applyCollision(stats) {
    const next = { ...stats };
    if (next.shield > 0) {
      next.shield -= 1;
      return { stats: next, protected: true };
    }
    next.hearts = Math.max(0, next.hearts - 1);
    return { stats: next, protected: false };
  }

  /** 生成障碍行：至少保留一条没有路障的安全跑道 */
  function makeObstacleRow(random, allowDouble) {
    const safeLane = Math.floor(random() * 3);
    const lanes = [0, 1, 2].filter(lane => lane !== safeLane);
    const blocked = allowDouble && random() > 0.5 ? lanes : [lanes[Math.floor(random() * 2)]];
    const kinds = ['rock', 'hurdle', 'branch'];
    return {
      safeLane,
      obstacles: blocked.map(lane => ({ lane, kind: kinds[Math.floor(random() * kinds.length)] }))
    };
  }

  /** 每三次连续答对触发一次冲刺 */
  function isBoostCombo(combo) {
    return combo > 0 && combo % 3 === 0;
  }

  /** 只有冲刺期间提高速度 */
  function getSpeedMultiplier(boostTime) {
    return boostTime > 0 ? BOOST_MULTIPLIER : 1;
  }

  return {
    JUMP_DURATION,
    SLIDE_DURATION,
    BOOST_DURATION,
    BOOST_MULTIPLIER,
    isBoostCombo,
    getSpeedMultiplier,
    moveLane,
    startJump,
    startSlide,
    updatePlayer,
    canAvoid,
    applyAnswer,
    applyCollision,
    makeObstacleRow
  };
});
