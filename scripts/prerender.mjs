/**
 * Build-time prerendering for the path-routed, bilingual SPA.
 *
 * For every route it emits a Chinese page at `dist/<route>/index.html` and
 * an English page at `dist/en/<route>/index.html` — copies of the built
 * index.html with route- and language-specific <title>, meta description,
 * canonical URL, hreflang alternates, Open Graph / Twitter tags, JSON-LD and
 * a <noscript> block carrying the page's key text. Search engines and
 * link-preview crawlers therefore see correct, unique metadata per URL, and
 * users get a working page even before (or without) JavaScript.
 *
 * Add a language: extend LANGS below (id, prefix, htmlLang, ogLocale) and
 * the per-route text; routing picks the language up from src/i18n.tsx.
 */
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const dist = join(here, '..', 'dist');
const SITE = 'https://kuibu.app';
const SITE_NAME = '跬步 Kuibu';

const LANGS = {
  zh: {prefix: '', htmlLang: 'zh-CN', ogLocale: 'zh_CN', altLocale: 'en_US', siteSuffix: ` · ${SITE_NAME}`},
  en: {prefix: '/en', htmlLang: 'en', ogLocale: 'en_US', altLocale: 'zh_CN', siteSuffix: ' · Kuibu'},
};

const ROUTES = [
  {
    path: '/math',
    zh: {
      title: '数学乐园',
      description: '口算冲关、⭕️❌大战（Takuzu / Binary 逻辑谜题）等数学小游戏，按难度递进，适合中小学生，免费在线玩。',
      h1: '数学乐园',
      body: '第一个游戏已经开门：口算冲关（60 秒冲刺）与 Takuzu (Binary / Binairo) 逻辑谜题，按难度递进。',
      other: 'The math playground opens with a 60-second mental-math sprint and Circle & Cross Battle — the classic Takuzu / Binary logic puzzle.',
    },
    en: {
      title: 'Math Playground',
      description: 'Mental-math sprints and the classic Takuzu / Binary logic puzzle (Circle & Cross Battle) that level up with your kid — free to play.',
      h1: 'Math Playground',
      body: 'The math playground opens with a 60-second mental-math sprint and Circle & Cross Battle — the classic Takuzu / Binary logic puzzle.',
      other: '第一个游戏已经开门：口算冲关（60 秒冲刺）与 Takuzu (Binary / Binairo) 逻辑谜题，按难度递进。',
    },
    links: [
      {href: '/math/dash', zh: '口算冲关', en: 'Math Sprint'},
      {href: '/math/takuzu', zh: '⭕️❌大战', en: 'Circle & Cross Battle'},
    ],
  },
  {
    path: '/math/dash',
    zh: {
      title: '口算冲关',
      description: '加减乘混合口算小游戏：五个难度级别、60 秒冲刺、连对纪录，免费在线玩，适合中小学生。',
      h1: '口算冲关',
      body: '60 秒口算冲刺：加减乘混合出题，五个难度级别，连对计数，纪录保存在本地。',
      other: 'A 60-second mental-math sprint: mixed addition, subtraction and multiplication, five difficulty levels, streak records saved locally.',
    },
    en: {
      title: 'Math Sprint',
      description: 'A 60-second mental-math sprint: mixed addition, subtraction and multiplication, five difficulty levels and streak records — free to play.',
      h1: 'Math Sprint',
      body: 'A 60-second mental-math sprint: mixed addition, subtraction and multiplication, five difficulty levels, streak records saved locally.',
      other: '60 秒口算冲刺：加减乘混合出题，五个难度级别，连对计数，纪录保存在本地。',
    },
    links: [{href: '/math', zh: '返回数学乐园', en: 'Back to Math Playground'}],
  },
  {
    path: '/math/takuzu',
    zh: {
      title: '⭕️❌大战 — Takuzu / Binary 逻辑谜题',
      description: '⭕️❌大战（Takuzu / Binary 谜题）是经典逻辑填格游戏：每行每列 ⭕ 与 ❌ 成对出现、不许三连、行列互不重复。多种棋盘尺寸与难度级别，免费在线玩。',
      h1: '⭕️❌大战',
      body: '经典 Takuzu / Binary 谜题：每行每列 ⭕ 与 ❌ 成对出现、不许三连、行列互不重复。多种棋盘尺寸与难度，适合中小学生锻炼逻辑。',
      other: 'The classic Takuzu / Binary logic puzzle: pairs of ⭕ and ❌ in every row and column, no triads, no duplicate lines. Multiple board sizes and difficulty levels.',
    },
    en: {
      title: '⭕️❌ Battle — Takuzu / Binary Logic Puzzle',
      description: 'Takuzu (Binary) is a classic logic grid puzzle: pairs of ⭕ and ❌ in every row and column, no triads, no duplicate lines. Multiple board sizes and difficulty levels — free to play.',
      h1: '⭕️❌ Battle',
      body: 'The classic Takuzu / Binary logic puzzle: pairs of ⭕ and ❌ in every row and column, no triads, no duplicate lines. Multiple board sizes and difficulty levels.',
      other: '经典 Takuzu / Binary 谜题：每行每列 ⭕ 与 ❌ 成对出现、不许三连、行列互不重复。',
    },
    links: [{href: '/math', zh: '返回数学乐园', en: 'Back to Math Playground'}],
  },
  {
    path: '/math/sudoku',
    zh: {
      title: '数独 Sudoku',
      description: '在线数独游戏：4×4、6×6、9×9 三种棋盘，入门到大师三个难度，唯一解保证，免费在线玩，适合中小学生逻辑启蒙。',
      h1: '数独',
      body: '经典数独：每行、每列、每宫数字 1 到 n 各出现一次。4×4、6×6、9×9 三种棋盘，三个难度级别。',
      other: 'Classic Sudoku: digits appear once in every row, column and box. Three board sizes and three difficulty levels.',
    },
    en: {
      title: 'Sudoku',
      description: 'Free online Sudoku with 4×4, 6×6 and 9×9 boards and three difficulty levels. Every puzzle has a unique solution — perfect logic practice for kids.',
      h1: 'Sudoku',
      body: 'Classic Sudoku: digits appear once in every row, column and box. Three board sizes and three difficulty levels.',
      other: '经典数独：每行、每列、每宫数字各出现一次。三种棋盘，三个难度。',
    },
    links: [{href: '/math', zh: '返回数学乐园', en: 'Back to Math Playground'}],
  },
  {
    path: '/math/killer',
    zh: {
      title: '杀手数独 Killer Sudoku',
      description: '杀手数独（Killer Sudoku）在线玩：数独规则加上笼内数字求和，6×6 与 9×9 棋盘、三个难度，免费在线玩。',
      h1: '杀手数独',
      body: '杀手数独：数独规则之上，每个虚线笼内的数字之和等于角落标注的目标，笼内数字不重复。6×6 与 9×9 棋盘。',
      other: 'Killer Sudoku: sudoku rules plus cage sums — the digits in each dashed cage add to its corner target without repeats.',
    },
    en: {
      title: 'Killer Sudoku',
      description: 'Play Killer Sudoku online: Sudoku rules plus cage sums, on 6×6 and 9×9 boards with three difficulty levels. Free.',
      h1: 'Killer Sudoku',
      body: 'Killer Sudoku: sudoku rules plus cage sums — the digits in each dashed cage add to its corner target without repeats.',
      other: '杀手数独：数独规则加上笼内求和，虚线笼里的数字要凑出目标。',
    },
    links: [{href: '/math', zh: '返回数学乐园', en: 'Back to Math Playground'}],
  },
  {
    path: '/math/24',
    zh: {
      title: '24 点 — 算术扑克小游戏',
      description: '24 点小游戏：用加减乘除把四个数字算成 24，经典口算心算训练，免费在线玩，适合中小学生。',
      h1: '24 点',
      body: '24 点：用加减乘除把四个数字算成 24。先点一个数再点运算符号，一步一步合并。',
      other: 'The classic 24 game: combine four numbers with + − × ÷ to make 24, step by step.',
    },
    en: {
      title: 'Make 24 — Arithmetic Card Game',
      description: 'The classic 24 game: combine four numbers with + − × ÷ to make 24. Great mental-math practice for kids, free to play.',
      h1: 'Make 24',
      body: 'The classic 24 game: combine four numbers with + − × ÷ to make 24, step by step.',
      other: '24 点：用加减乘除把四个数字算成 24。',
    },
    links: [{href: '/math', zh: '返回数学乐园', en: 'Back to Math Playground'}],
  },
  {
    path: '/math/lightsout',
    zh: {
      title: '点亮星星 Lights Out',
      description: '点灯小游戏 Lights Out：点亮/熄灭格子与相邻四格联动，把灯全部熄灭即过关，3×3 到 5×5 棋盘，免费在线玩。',
      h1: '点亮星星',
      body: '点灯谜题：点一个格子，它和上下左右的灯会一起亮或灭，把灯全部熄灭就赢。3×3 到 5×5 棋盘。',
      other: 'Lights Out: tapping a cell flips it and its neighbours — turn every light off to win.',
    },
    en: {
      title: 'Lights Out',
      description: 'Lights Out puzzle: tapping a cell flips it and its neighbours — turn every light off. 3×3 to 5×5 boards, free to play.',
      h1: 'Lights Out',
      body: 'Lights Out: tapping a cell flips it and its neighbours — turn every light off to win.',
      other: '点灯谜题：点一个格子带动四邻，把灯全部熄灭。',
    },
    links: [{href: '/math', zh: '返回数学乐园', en: 'Back to Math Playground'}],
  },
  {
    path: '/chinese',
    zh: {
      title: '语文',
      description: '跬步语文学习页：古诗词朗读、拼音识字与阅读理解练习，为中小学生设计，中英双语，免费使用。',
      h1: '语文',
      body: '跬步诗词、拼音识字与阅读理解，为中小学生设计的语文学习页面。',
      other: 'Kuibu poetry, pinyin literacy and reading comprehension for primary and middle school kids.',
    },
    en: {
      title: 'Chinese',
      description: 'Kuibu Chinese-language page: poem read-alouds, pinyin literacy and reading practice for primary and middle school kids. Bilingual, free, no sign-up.',
      h1: 'Chinese',
      body: 'Kuibu poetry, pinyin literacy and reading comprehension for primary and middle school kids.',
      other: '跬步诗词、拼音识字与阅读理解，为中小学生设计的语文学习页面。',
    },
    links: [],
  },
  {
    path: '/coding',
    zh: {
      title: '少儿编程',
      description: '152 个 Scratch 课程项目：A 阶段 33 课、B 阶段 31 课与《Scratch 编程从入门到精通》，免费在线打开。',
      h1: '少儿编程',
      body: '152 个 Scratch 课程项目：A 阶段 33 课、B 阶段 31 课与《Scratch 编程从入门到精通》，点击即可在编辑器中打开。',
      other: '152 Scratch course projects: Stage A (33 lessons), Stage B (31 lessons) and "Scratch from Zero to Pro" — open in the editor with one click.',
    },
    en: {
      title: 'Coding for Kids',
      description: '152 Scratch course projects for kids: Stage A (33 lessons), Stage B (31 lessons) and "Scratch from Zero to Pro" — open in the editor with one click.',
      h1: 'Coding for Kids',
      body: '152 Scratch course projects: Stage A (33 lessons), Stage B (31 lessons) and "Scratch from Zero to Pro" — open in the editor with one click.',
      other: '152 个 Scratch 课程项目：A 阶段、B 阶段与《从入门到精通》。',
    },
    links: [
      {href: '/coding/a33', zh: 'A 阶段 33 课', en: 'Stage A · 33 lessons'},
      {href: '/coding/b31', zh: 'B 阶段 31 课', en: 'Stage B · 31 lessons'},
      {href: '/coding/book', zh: 'Scratch 编程从入门到精通', en: 'Scratch from Zero to Pro'},
    ],
  },
  {
    path: '/coding/a33',
    zh: {
      title: 'Scratch A 阶段 33 课',
      description: 'Scratch 少儿编程 A 阶段 33 个项目：海底世界、迷宫游戏、打砖块、飞机大战等，免费在线打开。',
      h1: 'Scratch A 阶段 33 课',
      body: 'Scratch 少儿编程 A 阶段 33 个项目：海底世界、恐龙乐园、迷宫游戏、打砖块、飞机大战等。',
      other: 'Scratch Stage A: 33 projects for kids — aquarium, maze, brick breaker, airplane battle and more.',
    },
    en: {
      title: 'Scratch Stage A · 33 lessons',
      description: 'Scratch Stage A: 33 projects for kids — aquarium, dinosaur park, maze, brick breaker, airplane battle and more. Free to open online.',
      h1: 'Scratch Stage A · 33 lessons',
      body: 'Scratch Stage A: 33 projects for kids — aquarium, maze, brick breaker, airplane battle and more.',
      other: 'Scratch 少儿编程 A 阶段 33 个项目：海底世界、迷宫游戏、打砖块、飞机大战等。',
    },
    links: [{href: '/coding', zh: '返回少儿编程', en: 'Back to Coding for Kids'}],
  },
  {
    path: '/coding/b31',
    zh: {
      title: 'Scratch B 阶段 31 课',
      description: 'Scratch 少儿编程 B 阶段 31 个项目：数学豌豆射手、鸡兔同笼、韩信点兵、绘图与算法，免费在线打开。',
      h1: 'Scratch B 阶段 31 课',
      body: 'Scratch 少儿编程 B 阶段 31 个项目：数学豌豆射手、鸡兔同笼、韩信点兵、多边形绘图、查找与算法。',
      other: 'Scratch Stage B: 31 projects mixing math and code — shooting math, diagram puzzles, drawing algorithms and more.',
    },
    en: {
      title: 'Scratch Stage B · 31 lessons',
      description: 'Scratch Stage B: 31 projects mixing math and code — math shooter, classic Chinese puzzles, drawing algorithms and more. Free to open online.',
      h1: 'Scratch Stage B · 31 lessons',
      body: 'Scratch Stage B: 31 projects mixing math and code — shooting math, classic puzzles, drawing algorithms and more.',
      other: 'Scratch 少儿编程 B 阶段 31 个项目：数学豌豆射手、鸡兔同笼、韩信点兵、绘图与算法。',
    },
    links: [{href: '/coding', zh: '返回少儿编程', en: 'Back to Coding for Kids'}],
  },
  {
    path: '/coding/book',
    zh: {
      title: 'Scratch 编程从入门到精通',
      description: '《Scratch 编程从入门到精通》全书章节项目，按章分类，免费在线打开。',
      h1: 'Scratch 编程从入门到精通',
      body: '《Scratch 编程从入门到精通》全书章节项目，按章分类，点击即可打开。',
      other: 'Every chapter of "Scratch from Zero to Pro", grouped by chapter and one click from the editor.',
    },
    en: {
      title: 'Scratch from Zero to Pro',
      description: 'Every chapter of "Scratch from Zero to Pro" for kids, grouped by chapter and one click from the editor. Free to open online.',
      h1: 'Scratch from Zero to Pro',
      body: 'Every chapter of "Scratch from Zero to Pro", grouped by chapter and one click from the editor.',
      other: '《Scratch 编程从入门到精通》全书章节项目，按章分类。',
    },
    links: [{href: '/coding', zh: '返回少儿编程', en: 'Back to Coding for Kids'}],
  },
];

const template = readFileSync(join(dist, 'index.html'), 'utf8');

function replaceFirst(html, pattern, replacement) {
  if (!pattern.test(html)) {
    throw new Error(`prerender: pattern not found: ${pattern}`);
  }
  return html.replace(pattern, replacement);
}

function pageFor(route, lang) {
  const L = LANGS[lang];
  const t = route[lang];
  const url = `${SITE}${L.prefix}${route.path === '/' ? '/' : route.path}`;
  const otherLang = lang === 'zh' ? 'en' : 'zh';
  const otherUrl = `${SITE}${LANGS[otherLang].prefix}${route.path === '/' ? '/' : route.path}`;
  let html = template;

  // Title, description, canonical
  html = replaceFirst(html, /<title>[\s\S]*?<\/title>/, `<title>${t.title}${L.siteSuffix}</title>`);
  html = replaceFirst(html, /(name="description"\s+content=")[^"]*(")/, `$1${t.description}$2`);
  html = replaceFirst(html, /(<link rel="canonical" href=")[^"]*(")/, `$1${url}$2`);

  // hreflang alternates: this language, the other one, x-default → zh
  const xDefault = `${SITE}${LANGS.zh.prefix}${route.path === '/' ? '/' : route.path}`;
  html = replaceFirst(
    html,
    /(rel="alternate" hreflang="zh-CN" href=")[^"]*(")/,
    `$1${lang === 'zh' ? url : otherUrl}$2`,
  );
  html = replaceFirst(
    html,
    /(rel="alternate" hreflang="en" href=")[^"]*(")/,
    `$1${lang === 'en' ? url : otherUrl}$2`,
  );
  html = replaceFirst(
    html,
    /(rel="alternate" hreflang="x-default" href=")[^"]*(")/,
    `$1${xDefault}$2`,
  );

  // Open Graph / Twitter
  html = replaceFirst(html, /(property="og:url"\s+content=")[^"]*(")/, `$1${url}$2`);
  html = replaceFirst(html, /(property="og:title"\s+content=")[^"]*(")/, `$1${t.title}${L.siteSuffix}$2`);
  html = replaceFirst(html, /(property="og:description"\s+content=")[^"]*(")/, `$1${t.description}$2`);
  html = replaceFirst(html, /(property="og:locale"\s+content=")[^"]*(")/, `$1${L.ogLocale}$2`);
  html = replaceFirst(html, /(property="og:locale:alternate"\s+content=")[^"]*(")/, `$1${L.altLocale}$2`);
  html = replaceFirst(html, /(name="twitter:title"\s+content=")[^"]*(")/, `$1${t.title}${L.siteSuffix}$2`);
  html = replaceFirst(html, /(name="twitter:description"\s+content=")[^"]*(")/, `$1${t.description}$2`);

  // Route-specific JSON-LD: a WebPage with breadcrumbs
  const crumbs = [
    {'@type': 'ListItem', position: 1, name: SITE_NAME, item: `${SITE}/`},
    ...(route.path.startsWith('/math')
      ? [{'@type': 'ListItem', position: 2, name: lang === 'zh' ? '数学乐园' : 'Math Playground', item: `${SITE}${L.prefix}/math`}]
      : []),
    ...(route.path.startsWith('/coding')
      ? [{'@type': 'ListItem', position: 2, name: lang === 'zh' ? '少儿编程' : 'Coding for Kids', item: `${SITE}${L.prefix}/coding`}]
      : []),
    ...(route.path !== '/' && route.path !== '/math' && route.path !== '/coding'
      ? [{'@type': 'ListItem', position: 3, name: t.h1, item: url}]
      : []),
  ];
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: t.title,
    url,
    description: t.description,
    inLanguage: L.htmlLang,
    isPartOf: {'@type': 'WebSite', name: SITE_NAME, url: `${SITE}/`},
    breadcrumb: {'@type': 'BreadcrumbList', itemListElement: crumbs},
  };
  html = replaceFirst(
    html,
    /<script type="application\/ld\+json">[\s\S]*?<\/script>/,
    `<script type="application/ld+json">\n      ${JSON.stringify(jsonLd, null, 2)}\n    </script>`,
  );

  // Static fallback content: readable without JavaScript, with links that
  // work even before hydration.
  const linkItems = route.links
    .map((l) => {
      const href = L.prefix ? L.prefix + l.href : l.href;
      return `<li><a href="${href}">${l[lang]}</a></li>`;
    })
    .join('');
  const linksHtml = linkItems ? `<ul>${linkItems}</ul>` : '';
  const primary = t.body;
  const secondary = t.other;
  const noscript = `<noscript>
      <h1>${SITE_NAME} — ${t.h1}</h1>
      <p>${primary}</p>
      <p>${secondary}</p>
      ${linksHtml}
      <p>本站需要启用 JavaScript。Please enable JavaScript to use this site.</p>
    </noscript>`;
  html = replaceFirst(html, /<noscript>[\s\S]*?<\/noscript>/, noscript);
  return html;
}

for (const route of ROUTES) {
  for (const lang of ['zh', 'en']) {
    const html = pageFor(route, lang);
    const dir = join(dist, LANGS[lang].prefix, route.path);
    mkdirSync(dir, {recursive: true});
    writeFileSync(join(dir, 'index.html'), html);
    console.log(`prerendered ${LANGS[lang].prefix || ''}${route.path}`);
  }
}

console.log('prerender complete');
