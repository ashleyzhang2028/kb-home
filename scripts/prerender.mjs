/**
 * Build-time prerendering for the path-routed SPA.
 *
 * For every route it emits `dist/<route>/index.html` — a copy of the built
 * index.html with route-specific <title>, meta description, canonical URL,
 * Open Graph / Twitter tags, JSON-LD and a <noscript> block carrying the
 * page's key text. Search engines and link-preview crawlers therefore see
 * correct, unique metadata per URL, and users get a working page even before
 * (or without) JavaScript.
 *
 * The root '/' keeps the original dist/index.html (home SEO already in it).
 */
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const dist = join(here, '..', 'dist');
const SITE = 'https://kuibu.app';
const SITE_NAME = '跬步 Kuibu';

const ROUTES = [
  {
    path: '/math',
    title: '数学乐园 · 跬步 Kuibu',
    description:
      '口算冲关、⭕️❌大战（Takuzu / Binary 逻辑谜题）等数学小游戏，按难度递进，适合小学生，免费在线玩。',
    h1: '数学乐园',
    zh: '第一个游戏已经开门：口算冲关（60 秒冲刺）与 ⭕️❌大战（经典 Takuzu / Binary 逻辑谜题），按难度递进。',
    en: 'The math playground opens with a 60-second mental-math sprint and Circle & Cross Battle — the classic Takuzu / Binary logic puzzle.',
    links: ['口算冲关 (/math/dash)', '⭕️❌大战 (/math/takuzu)'],
  },
  {
    path: '/math/dash',
    title: '口算冲关 · 跬步 Kuibu',
    description:
      '加减乘混合口算小游戏：五个难度级别、60 秒冲刺、连对纪录，免费在线玩，适合小学生。',
    h1: '口算冲关',
    zh: '60 秒口算冲刺：加减乘混合出题，五个难度级别，连对计数，纪录保存在本地。',
    en: 'A 60-second mental-math sprint: mixed addition, subtraction and multiplication, five difficulty levels, streak records saved locally.',
    links: ['返回数学乐园 (/math)'],
  },
  {
    path: '/math/takuzu',
    title: '⭕️❌大战 — Takuzu / Binary 逻辑谜题 · 跬步 Kuibu',
    description:
      '⭕️❌大战（Takuzu / Binary 谜题）是经典逻辑填格游戏：每行每列 ⭕ 与 ❌ 成对出现、不许三连、行列互不重复。多种棋盘尺寸与难度级别，免费在线玩。',
    h1: '⭕️❌大战',
    zh: '经典 Takuzu / Binary 谜题：每行每列 ⭕ 与 ❌ 成对出现、不许三连、行列互不重复。多种棋盘尺寸与难度，适合小学生锻炼逻辑。',
    en: 'The classic Takuzu / Binary logic puzzle: pairs of ⭕ and ❌ in every row and column, no triads, no duplicate lines. Multiple board sizes and difficulty levels.',
    links: ['返回数学乐园 (/math)'],
  },
  {
    path: '/chinese',
    title: '语文 · 跬步 Kuibu',
    description: '跬步诗词与拼音识字、阅读理解，每天进步一点点。',
    h1: '语文',
    zh: '跬步诗词、拼音识字与阅读理解，为小学生设计的语文学习页面。',
    en: 'Kuibu poetry, pinyin literacy and reading comprehension for primary-school kids.',
    links: [],
  },
  {
    path: '/coding',
    title: '少儿编程 · 跬步 Kuibu',
    description: '152 个 Scratch 课程项目：A 阶段 33 课、B 阶段 31 课与《Scratch 编程从入门到精通》，免费在线打开。',
    h1: '少儿编程',
    zh: '152 个 Scratch 课程项目：A 阶段 33 课、B 阶段 31 课与《Scratch 编程从入门到精通》，点击即可在编辑器中打开。',
    en: '152 Scratch course projects: Stage A (33 lessons), Stage B (31 lessons) and "Scratch from Zero to Pro" — open in the editor with one click.',
    links: [
      'A 阶段 33 课 (/coding/a33)',
      'B 阶段 31 课 (/coding/b31)',
      'Scratch 编程从入门到精通 (/coding/book)',
    ],
  },
  {
    path: '/coding/a33',
    title: 'Scratch A 阶段 33 课 · 跬步 Kuibu',
    description: 'Scratch 少儿编程 A 阶段 33 个项目：海底世界、迷宫游戏、打砖块、飞机大战等，免费在线打开。',
    h1: 'Scratch A 阶段 33 课',
    zh: 'Scratch 少儿编程 A 阶段 33 个项目：海底世界、恐龙乐园、迷宫游戏、打砖块、飞机大战等。',
    en: 'Scratch Stage A: 33 projects for kids — aquarium, maze, brick breaker, airplane battle and more.',
    links: ['返回少儿编程 (/coding)'],
  },
  {
    path: '/coding/b31',
    title: 'Scratch B 阶段 31 课 · 跬步 Kuibu',
    description: 'Scratch 少儿编程 B 阶段 31 个项目：数学豌豆射手、鸡兔同笼、韩信点兵、绘图与算法，免费在线打开。',
    h1: 'Scratch B 阶段 31 课',
    zh: 'Scratch 少儿编程 B 阶段 31 个项目：数学豌豆射手、鸡兔同笼、韩信点兵、多边形绘图、查找与算法。',
    en: 'Scratch Stage B: 31 projects mixing math and code — shooting math, diagram puzzles, drawing algorithms and more.',
    links: ['返回少儿编程 (/coding)'],
  },
  {
    path: '/coding/book',
    title: 'Scratch 编程从入门到精通 · 跬步 Kuibu',
    description: '《Scratch 编程从入门到精通》全书章节项目，按章分类，免费在线打开。',
    h1: 'Scratch 编程从入门到精通',
    zh: '《Scratch 编程从入门到精通》全书章节项目，按章分类，点击即可打开。',
    en: 'Every chapter of "Scratch from Zero to Pro", grouped by chapter and one click from the editor.',
    links: ['返回少儿编程 (/coding)'],
  },
];

const template = readFileSync(join(dist, 'index.html'), 'utf8');

function replaceFirst(html, pattern, replacement) {
  if (!pattern.test(html)) {
    throw new Error(`prerender: pattern not found: ${pattern}`);
  }
  return html.replace(pattern, replacement);
}

for (const route of ROUTES) {
  const url = route.path === '/' ? `${SITE}/` : `${SITE}${route.path}`;
  let html = template;

  html = replaceFirst(html, /<title>[\s\S]*?<\/title>/, `<title>${route.title}</title>`);
  html = replaceFirst(
    html,
    /(name="description"\s+content=")[^"]*(")/,
    `$1${route.description}$2`,
  );
  html = replaceFirst(
    html,
    /(<link rel="canonical" href=")[^"]*(")/,
    `$1${url}$2`,
  );
  html = replaceFirst(
    html,
    /(property="og:url"\s+content=")[^"]*(")/,
    `$1${url}$2`,
  );
  html = replaceFirst(
    html,
    /(property="og:title"\s+content=")[^"]*(")/,
    `$1${route.title}$2`,
  );
  html = replaceFirst(
    html,
    /(property="og:description"\s+content=")[^"]*(")/,
    `$1${route.description}$2`,
  );
  html = replaceFirst(
    html,
    /(name="twitter:title"\s+content=")[^"]*(")/,
    `$1${route.title}$2`,
  );
  html = replaceFirst(
    html,
    /(name="twitter:description"\s+content=")[^"]*(")/,
    `$1${route.description}$2`,
  );

  // Route-specific JSON-LD: a WebPage with breadcrumbs, replacing the home
  // page's WebSite block.
  const crumbs = [
    {'@type': 'ListItem', position: 1, name: SITE_NAME, item: `${SITE}/`},
    ...(route.path === '/math' || route.path === '/math/dash' || route.path === '/math/takuzu'
      ? [{'@type': 'ListItem', position: 2, name: '数学乐园', item: `${SITE}/math`}]
      : []),
    ...(route.path === '/coding' || route.path.startsWith('/coding/')
      ? [{'@type': 'ListItem', position: 2, name: '少儿编程', item: `${SITE}/coding`}]
      : []),
    ...(route.path !== '/' && route.path !== '/math' && route.path !== '/coding'
      ? [
          {
            '@type': 'ListItem',
            position: 3,
            name: route.h1,
            item: url,
          },
        ]
      : []),
  ];
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: route.title.replace(` · ${SITE_NAME}`, ''),
    url,
    description: route.description,
    inLanguage: 'zh-CN',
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
  const linksHtml = route.links.length
    ? `<ul>${route.links.map((l) => `<li><a href="${l.match(/\((.+)\)/)[1]}">${l.replace(/\s*\((.+)\)/, '')}</a></li>`).join('')}</ul>`
    : '';
  const noscript = `<noscript>
      <h1>${SITE_NAME} — ${route.h1}</h1>
      <p>${route.zh}</p>
      <p>${route.en}</p>
      ${linksHtml}
      <p>本站需要启用 JavaScript。Please enable JavaScript to use this site.</p>
    </noscript>`;
  html = replaceFirst(html, /<noscript>[\s\S]*?<\/noscript>/, noscript);

  const dir = join(dist, route.path);
  mkdirSync(dir, {recursive: true});
  writeFileSync(join(dir, 'index.html'), html);
  console.log(`prerendered ${route.path}`);
}

console.log('prerender complete');
