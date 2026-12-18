// 一年级上册基础示例题库：题目人工编写，答案不使用大字库随机生成
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.RunnerQuestions = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  const CATEGORY_LABELS = {
    pinyin: '拼音小站',
    picture: '图片识字',
    character: '汉字朋友',
    reading: '阅读加油站',
    math: '数学速算'
  };

  const PICTURE_KEYS = ['sun', 'moon', 'mountain', 'water', 'wood', 'bird',
                        'fish', 'rain', 'flower', 'river', 'star', 'fire'];

  // format='pinyin' 时，选项保存数字调格式，由现有 showPy() 统一加声调
  const QUESTIONS = [
    // 拼音基础
    { id: 'py-initial-b', category: 'pinyin', prompt: '下面哪个是声母？', text: '',
      options: ['b', 'a', 'ai'], answer: 'b', speech: '玻，b，是声母',
      explanation: 'b 是声母，a 和 ai 是韵母。' },
    { id: 'py-final-ai', category: 'pinyin', prompt: '下面哪个是韵母？', text: '',
      options: ['ai', 'b', 'zh'], answer: 'ai', speech: '哀，ai，是韵母',
      explanation: 'ai 是复韵母，b 和 zh 是声母。' },
    { id: 'py-whole-ying', category: 'pinyin', prompt: '哪个是整体认读音节？', text: '',
      options: ['ying', 'y', 'ing'], answer: 'ying', speech: '整体认读音节，英，ying',
      explanation: 'ying 要整体认读；y 是声母，ing 是韵母。' },
    { id: 'py-tone-ma', category: 'pinyin', prompt: '“马”的声调是第几声？', text: '马', entry: 'ma3马',
      options: ['三声', '一声', '四声'], answer: '三声', speech: '马，mǎ，第三声',
      explanation: '马读 mǎ，声调符号是ˇ，读第三声。' },
    { id: 'py-tone-niu', category: 'pinyin', prompt: '“niú”的声调标在哪个字母上？', text: '牛', entry: 'niu2牛',
      options: ['u', 'i', 'n'], answer: 'u', speech: '牛，niú，声调标在u上',
      explanation: 'i、u 并列时，声调标在后面的字母上，所以是 niú。' },
    { id: 'py-ju-rule', category: 'pinyin', prompt: 'j 和 ü 相拼，写成 ju 时，ü 的两点要怎样？', text: 'j + ü → ju',
      options: ['去掉两点', '保留两点', '变成 a'], answer: '去掉两点', speech: 'j和ü相拼，去掉两点',
      explanation: 'j、q、x 和 ü 相拼时，ü 上两点要省略。' },
    { id: 'py-medial-hua', category: 'pinyin', prompt: '“花 huā”的介母是什么？', text: '花', entry: 'hua1花',
      options: ['u', 'h', 'a'], answer: 'u', speech: '花，h-u-ā，huā，介母是u',
      explanation: 'huā 由声母 h、介母 u、韵母 a 组成。' },
    { id: 'py-whole-yue', category: 'pinyin', prompt: '哪个是整体认读音节？', text: '',
      options: ['yue4', 'hua1', 'ba4'], answer: 'yue4', format: 'pinyin', speech: '月，yuè，整体认读音节',
      explanation: 'yuè 要整体认读；huā 和 bà 可以分开拼读。' },

    // 图片识字：看图和汉字，选择带声调拼音
    { id: 'pic-sun', category: 'picture', prompt: '看图和汉字，选择正确的拼音', text: '日', picture: 'sun', entry: 'ri4日',
      options: ['ri4', 'yue4', 'mu4'], answer: 'ri4', format: 'pinyin', speech: '日，rì，红日',
      explanation: '“日”读 rì，可以组词“红日”。' },
    { id: 'pic-moon', category: 'picture', prompt: '看图和汉字，选择正确的拼音', text: '月', picture: 'moon', entry: 'yue4月',
      options: ['yue4', 'yu3', 'ri4'], answer: 'yue4', format: 'pinyin', speech: '月，yuè，月亮',
      explanation: '“月”读 yuè，可以组词“月亮”。' },
    { id: 'pic-mountain', category: 'picture', prompt: '看图和汉字，选择正确的拼音', text: '山', picture: 'mountain', entry: 'shan1山',
      options: ['shan1', 'shui3', 'shang4'], answer: 'shan1', format: 'pinyin', speech: '山，shān，高山',
      explanation: '“山”读 shān，可以组词“高山”。' },
    { id: 'pic-water', category: 'picture', prompt: '看图和汉字，选择正确的拼音', text: '水', picture: 'water', entry: 'shui3水',
      options: ['shui3', 'shan1', 'huo3'], answer: 'shui3', format: 'pinyin', speech: '水，shuǐ，河水',
      explanation: '“水”读 shuǐ，声调标在 i 上。' },
    { id: 'pic-wood', category: 'picture', prompt: '看图和汉字，选择正确的拼音', text: '木', picture: 'wood', entry: 'mu4木',
      options: ['mu4', 'niao3', 'he2'], answer: 'mu4', format: 'pinyin', speech: '木，mù，树木',
      explanation: '“木”读 mù，可以组词“树木”。' },
    { id: 'pic-bird', category: 'picture', prompt: '看图和汉字，选择正确的拼音', text: '鸟', picture: 'bird', entry: 'niao3鸟',
      options: ['niao3', 'niu2', 'yu2'], answer: 'niao3', format: 'pinyin', speech: '鸟，niǎo，小鸟',
      explanation: '“鸟”读 niǎo，可以组词“小鸟”。' },
    { id: 'pic-fish', category: 'picture', prompt: '看图和汉字，选择正确的拼音', text: '鱼', picture: 'fish', entry: 'yu2鱼',
      options: ['yu2', 'yu3', 'niao3'], answer: 'yu2', format: 'pinyin', speech: '鱼，yú，小鱼',
      explanation: '“鱼”读 yú，第二声；“雨”读 yǔ，第三声。' },
    { id: 'pic-rain', category: 'picture', prompt: '看图和汉字，选择正确的拼音', text: '雨', picture: 'rain', entry: 'yu3雨',
      options: ['yu3', 'yu2', 'yue4'], answer: 'yu3', format: 'pinyin', speech: '雨，yǔ，下雨',
      explanation: '“雨”读 yǔ，第三声，可以组词“下雨”。' },
    { id: 'pic-flower', category: 'picture', prompt: '看图和汉字，选择正确的拼音', text: '花', picture: 'flower', entry: 'hua1花',
      options: ['hua1', 'he2', 'huo3'], answer: 'hua1', format: 'pinyin', speech: '花，huā，花朵',
      explanation: '“花”读 huā，是三拼音节。' },
    { id: 'pic-river', category: 'picture', prompt: '看图和汉字，选择正确的拼音', text: '河', picture: 'river', entry: 'he2河',
      options: ['he2', 'hua1', 'shui3'], answer: 'he2', format: 'pinyin', speech: '河，hé，小河',
      explanation: '“河”读 hé，可以组词“小河”。' },
    { id: 'pic-star', category: 'picture', prompt: '看图和汉字，选择正确的拼音', text: '星', picture: 'star', entry: 'xing1星',
      options: ['xing1', 'xiao3', 'xue2'], answer: 'xing1', format: 'pinyin', speech: '星，xīng，星星',
      explanation: '“星”读 xīng，可以组词“星星”。' },
    { id: 'pic-fire', category: 'picture', prompt: '看图和汉字，选择正确的拼音', text: '火', picture: 'fire', entry: 'huo3火',
      options: ['huo3', 'shui3', 'he2'], answer: 'huo3', format: 'pinyin', speech: '火，huǒ，火车',
      explanation: '“火”读 huǒ，可以组词“火车”。' },

    // 识字与组词
    { id: 'char-pinyin-ma', category: 'character', prompt: '看拼音，选择正确的汉字', textKey: 'ma3', entry: 'ma3马',
      options: ['马', '妈', '木'], answer: '马', speech: '马，mǎ，小马',
      explanation: 'mǎ 对应“马”；“妈”读 mā，声调不同。' },
    { id: 'char-pinyin-hua', category: 'character', prompt: '看拼音，选择正确的汉字', textKey: 'hua1', entry: 'hua1花',
      options: ['花', '河', '火'], answer: '花', speech: '花，huā，花朵',
      explanation: 'huā 对应“花”，可以组词“花朵”。' },
    { id: 'char-pinyin-xiao', category: 'character', prompt: '看拼音，选择正确的汉字', textKey: 'xiao3', entry: 'xiao3小',
      options: ['小', '大', '上'], answer: '小', speech: '小，xiǎo，大小',
      explanation: 'xiǎo 对应“小”，可以组词“大小”。' },
    { id: 'char-pinyin-guo', category: 'character', prompt: '看拼音，选择正确的汉字', textKey: 'guo2', entry: 'guo2国',
      options: ['国', '中', '学'], answer: '国', speech: '国，guó，中国',
      explanation: 'guó 对应“国”，“中国”里有这个字。' },
    { id: 'char-word-yu', category: 'character', prompt: '给“鱼”找朋友，组成词语', text: '鱼', entry: 'yu2鱼',
      options: ['小鱼', '大山', '红花'], answer: '小鱼', speech: '鱼，yú，小鱼',
      explanation: '“鱼”可以组成“小鱼”。' },
    { id: 'char-word-huo', category: 'character', prompt: '给“火”找朋友，组成词语', text: '火', entry: 'huo3火',
      options: ['火车', '白云', '小手'], answer: '火车', speech: '火，huǒ，火车',
      explanation: '“火”可以组成“火车”。' },
    { id: 'char-word-tian', category: 'character', prompt: '给“天”找朋友，组成词语', text: '天', entry: 'tian1天',
      options: ['天空', '木马', '小鱼'], answer: '天空', speech: '天，tiān，天空',
      explanation: '“天”可以组成“天空”。' },
    { id: 'char-word-kou', category: 'character', prompt: '给“口”找朋友，组成词语', text: '口', entry: 'kou3口',
      options: ['门口', '大树', '小鱼'], answer: '门口', speech: '口，kǒu，门口',
      explanation: '“口”可以组成“门口”。' },

    // 短句阅读：答案都能在原句或常见生活规则中直接找到
    { id: 'read-moon', category: 'reading', prompt: '读句子，选择合适的词语', text: '天上有一轮____。',
      options: ['月亮', '小鱼', '木马'], answer: '月亮', speech: '天上有一轮月亮',
      explanation: '月亮在天上，句子是“天上有一轮月亮”。' },
    { id: 'read-fish', category: 'reading', prompt: '读句子，选择合适的动作', text: '小鱼在水里____。',
      options: ['游', '飞', '跑'], answer: '游', speech: '小鱼在水里游',
      explanation: '小鱼在水里游，“飞”和“跑”不符合句意。' },
    { id: 'read-bird', category: 'reading', prompt: '读句子，选择合适的动作', text: '小鸟在天上____。',
      options: ['飞', '游', '跑'], answer: '飞', speech: '小鸟在天上飞',
      explanation: '小鸟在天上飞，“游”和“跑”不符合句意。' },
    { id: 'read-red-light', category: 'reading', prompt: '读句子，选择正确的做法', text: '过马路，红灯亮时要____。',
      options: ['停', '跑', '跳'], answer: '停', speech: '过马路，红灯亮时要停',
      explanation: '红灯亮时要停下来，注意交通安全。' },
    { id: 'read-cloud', category: 'reading', prompt: '读句子，选择合适的字', text: '白云在____上飘。',
      options: ['天', '水', '手'], answer: '天', speech: '白云在天上飘',
      explanation: '白云在天上飘，所以选“天”。' },
    { id: 'read-cat', category: 'reading', prompt: '小猫在哪里？', text: '小猫坐在河边钓鱼。',
      options: ['河边', '山上', '学校'], answer: '河边', speech: '小猫坐在河边钓鱼。小猫在河边',
      explanation: '句子里直接说“小猫坐在河边钓鱼”。' },
    { id: 'read-apple', category: 'reading', prompt: '苹果是什么颜色？', text: '弟弟有一个红苹果。',
      options: ['红色', '白色', '绿色'], answer: '红色', speech: '弟弟有一个红苹果。苹果是红色的',
      explanation: '句子里的“红苹果”告诉我们苹果是红色的。' },
    { id: 'read-umbrella', category: 'reading', prompt: '读句子，选择合适的词语', text: '下雨了，我要打____。',
      options: ['雨伞', '太阳', '木马'], answer: '雨伞', speech: '下雨了，我要打雨伞',
      explanation: '下雨时可以打雨伞，“打雨伞”是合适的说法。' },

    // 数学速算：10以内加减法，以及20以内进位加法
    { id: 'math-add-2-3', category: 'math', prompt: '算出得数，选择正确答案', text: '2 + 3 = ?',
      options: ['5', '4', '6'], answer: '5', speech: '二加三等于五',
      explanation: '2 和 3 合起来是 5，所以 2 + 3 = 5。' },
    { id: 'math-sub-7-3', category: 'math', prompt: '算出得数，选择正确答案', text: '7 - 3 = ?',
      options: ['4', '3', '5'], answer: '4', speech: '七减三等于四',
      explanation: '从 7 里面去掉 3，还剩 4。' },
    { id: 'math-add-4-5', category: 'math', prompt: '算出得数，选择正确答案', text: '4 + 5 = ?',
      options: ['9', '8', '10'], answer: '9', speech: '四加五等于九',
      explanation: '4 和 5 合起来是 9，所以 4 + 5 = 9。' },
    { id: 'math-sub-9-5', category: 'math', prompt: '算出得数，选择正确答案', text: '9 - 5 = ?',
      options: ['4', '3', '5'], answer: '4', speech: '九减五等于四',
      explanation: '从 9 里面去掉 5，还剩 4。' },
    { id: 'math-add-6-2', category: 'math', prompt: '算出得数，选择正确答案', text: '6 + 2 = ?',
      options: ['8', '7', '9'], answer: '8', speech: '六加二等于八',
      explanation: '6 往后数 2 个数，是 7、8，所以得数是 8。' },
    { id: 'math-sub-10-6', category: 'math', prompt: '算出得数，选择正确答案', text: '10 - 6 = ?',
      options: ['4', '3', '5'], answer: '4', speech: '十减六等于四',
      explanation: '6 和 4 可以凑成 10，所以 10 - 6 = 4。' },
    { id: 'math-add-3-4', category: 'math', prompt: '算出得数，选择正确答案', text: '3 + 4 = ?',
      options: ['7', '6', '8'], answer: '7', speech: '三加四等于七',
      explanation: '3 和 4 合起来是 7，所以 3 + 4 = 7。' },
    { id: 'math-sub-8-2', category: 'math', prompt: '算出得数，选择正确答案', text: '8 - 2 = ?',
      options: ['6', '5', '7'], answer: '6', speech: '八减二等于六',
      explanation: '从 8 里面去掉 2，还剩 6。' },
    { id: 'math-add-9-4', category: 'math', prompt: '用凑十法算一算', text: '9 + 4 = ?',
      options: ['13', '12', '14'], answer: '13', speech: '九加四等于十三',
      explanation: '把 4 分成 1 和 3，9 + 1 = 10，10 + 3 = 13。' },
    { id: 'math-add-8-5', category: 'math', prompt: '用凑十法算一算', text: '8 + 5 = ?',
      options: ['13', '12', '14'], answer: '13', speech: '八加五等于十三',
      explanation: '把 5 分成 2 和 3，8 + 2 = 10，10 + 3 = 13。' },
    { id: 'math-add-7-8', category: 'math', prompt: '用凑十法算一算', text: '7 + 8 = ?',
      options: ['15', '14', '16'], answer: '15', speech: '七加八等于十五',
      explanation: '把 8 分成 3 和 5，7 + 3 = 10，10 + 5 = 15。' },
    { id: 'math-add-6-8', category: 'math', prompt: '用凑十法算一算', text: '6 + 8 = ?',
      options: ['14', '13', '15'], answer: '14', speech: '六加八等于十四',
      explanation: '把 6 分成 2 和 4，8 + 2 = 10，10 + 4 = 14。' }
  ].map(question => ({ ...question, level: 'g1a-basic' }));

  /** Fisher-Yates 洗牌，不修改原数组 */
  function shuffle(items, random = Math.random) {
    const result = [...items];
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }

  /** 校验题目结构、现有字库、拼音和图片键，返回全部错误 */
  function validateQuestions(questions, options = {}) {
    const errors = [];
    const ids = new Set();
    const entries = options.entries || [];
    const validSyllables = options.validSyllables;
    const pictureKeys = new Set(options.pictureKeys || PICTURE_KEYS);
    const entryKeys = new Set(entries.map(item => item.syl + item.tone + item.c));

    questions.forEach((question, index) => {
      const label = question.id || `第${index + 1}题`;
      if (!question.id || ids.has(question.id)) errors.push(`${label}：题号为空或重复`);
      ids.add(question.id);
      if (!CATEGORY_LABELS[question.category]) errors.push(`${label}：题型无效`);
      if (!question.prompt || !question.explanation || !question.speech) errors.push(`${label}：题干、讲解或朗读文本为空`);
      if (!Array.isArray(question.options) || question.options.length !== 3) {
        errors.push(`${label}：必须有三个选项`);
        return;
      }
      if (new Set(question.options).size !== 3) errors.push(`${label}：选项重复`);
      if (!question.options.includes(question.answer)) errors.push(`${label}：正确答案不在选项中`);

      const pinyinKeys = question.format === 'pinyin' ? question.options : (question.textKey ? [question.textKey] : []);
      pinyinKeys.forEach(key => {
        if (!/^[a-züv]+[0-4]$/.test(key)) errors.push(`${label}：拼音格式错误 ${key}`);
        else if (validSyllables && !validSyllables.has(key.slice(0, -1))) errors.push(`${label}：非法音节 ${key}`);
      });
      if (question.picture && !pictureKeys.has(question.picture)) errors.push(`${label}：缺少图片 ${question.picture}`);
      if (question.category === 'picture' && !question.picture) errors.push(`${label}：图片题没有图片`);
      if (question.entry && entries.length && !entryKeys.has(question.entry)) errors.push(`${label}：字库没有 ${question.entry}`);
      if (question.category === 'picture' && question.entry !== question.answer + question.text) {
        errors.push(`${label}：图片、汉字、答案或字库对应关系不一致`);
      }
      if (question.textKey && question.entry !== question.textKey + question.answer) {
        errors.push(`${label}：拼音和汉字答案不一致`);
      }
      if (question.category === 'math') {
        if (question.options.some(option => !/^\d{1,2}$/.test(option))) errors.push(`${label}：数学选项必须是数字`);
        const mathMatch = /^(\d{1,2}) ([+-]) (\d{1,2}) = \?$/.exec(question.text || '');
        if (!mathMatch) {
          errors.push(`${label}：算式格式无效`);
        } else {
          const a = Number(mathMatch[1]);
          const b = Number(mathMatch[3]);
          const result = mathMatch[2] === '+' ? a + b : a - b;
          if (result < 0 || result > 20) errors.push(`${label}：得数超出0到20的范围`);
          if (String(result) !== question.answer) errors.push(`${label}：算式答案应为${result}`);
        }
      }
      if (question.category === 'reading' && (!question.text || question.text.length > 24)) {
        errors.push(`${label}：阅读句子为空或超过24个字符`);
      }
    });
    return errors;
  }

  /** 题目袋：各题型轮换，一轮不重复，跨轮也不连续重复 */
  function createDeck(questions = QUESTIONS, random = Math.random) {
    let queue = [];
    let lastId = null;

    function refill() {
      const pools = {};
      Object.keys(CATEGORY_LABELS).forEach(category => {
        pools[category] = shuffle(questions.filter(q => q.category === category), random);
      });
      const pattern = ['pinyin', 'picture', 'math', 'character', 'reading', 'picture', 'math'];
      queue = [];
      while (Object.values(pools).some(pool => pool.length)) {
        pattern.forEach(category => {
          if (pools[category].length) queue.push(pools[category].shift());
        });
      }
      if (queue.length > 1 && queue[0].id === lastId) [queue[0], queue[1]] = [queue[1], queue[0]];
    }

    function next() {
      if (!queue.length) refill();
      const question = queue.shift();
      lastId = question.id;
      return { ...question, options: shuffle(question.options, random) };
    }

    return { next };
  }

  return { CATEGORY_LABELS, PICTURE_KEYS, QUESTIONS, shuffle, validateQuestions, createDeck };
});
