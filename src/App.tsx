import {lazy, Suspense, useEffect, useState, type CSSProperties} from 'react';
import {Theme} from '@astryxdesign/core/theme';
import {Layout, LayoutContent, VStack} from '@astryxdesign/core/Layout';
import {themes, defaultThemeSlug} from '../astryx-themes';
import {I18nProvider, useI18n, type Bi} from './i18n';
import {readStore, writeStore} from './storage';
import {withViewTransition} from './viewTransition';
import {Header} from './components/Header';
import {Hero} from './components/Hero';
import {Subjects} from './components/Subjects';
import {Features} from './components/Features';
import {Footer} from './components/Footer';
import {setPageMeta} from './seo';

// Route pages are code-split: only the home page ships in the first bundle.
const MathHub = lazy(() => import('./components/MathHub'));
const MathTeaser = lazy(() => import('./components/MathTeaser'));
const TakuzuBattle = lazy(() => import('./components/TakuzuBattle'));
const SubjectPage = lazy(() => import('./components/SubjectPage'));
const ScratchGroupPage = lazy(() => import('./components/ScratchCatalog'));

export type ThemeMode = 'light' | 'dark' | 'system';

const MODE_KEY = 'kuibu.mode';

type Route = {
  page:
    | 'home'
    | 'math'
    | 'math-dash'
    | 'math-takuzu'
    | 'chinese'
    | 'coding'
    | 'coding-group';
  anchor: string | null;
  group: string | null;
};

/**
 * Hash routing, deliberately tiny:
 * - '#/math' → math playground hub; '#/math/dash' → the mental-math game
 * - '#/chinese', '#/coding' → subject pages; '#/coding/<group>' → one
 *   Scratch group's project list
 * - '#subjects', '#features' → in-page anchors on the home page
 * - '#/' or empty → home
 */
function parseHash(): Route {
  const hash = window.location.hash;
  if (hash.startsWith('#/math/dash')) return {page: 'math-dash', anchor: null, group: null};
  if (hash.startsWith('#/math/takuzu')) return {page: 'math-takuzu', anchor: null, group: null};
  if (hash.startsWith('#/math')) return {page: 'math', anchor: null, group: null};
  if (hash.startsWith('#/chinese')) return {page: 'chinese', anchor: null, group: null};
  if (hash.startsWith('#/coding/')) {
    const group = hash.slice('#/coding/'.length);
    if (['a33', 'b31', 'book'].includes(group)) {
      return {page: 'coding-group', anchor: null, group};
    }
  }
  if (hash.startsWith('#/coding')) return {page: 'coding', anchor: null, group: null};
  if (hash.length > 1 && !hash.startsWith('#/')) {
    return {page: 'home', anchor: hash.slice(1), group: null};
  }
  return {page: 'home', anchor: null, group: null};
}

/**
 * Per-route + per-language document title and meta description. Lives inside
 * I18nProvider so it can pick up both route and language changes (verified
 * audit finding: meta used to stay Chinese after switching to English).
 */
function SeoSync({route}: {route: Route}) {
  const {t, lang} = useI18n();
  useEffect(() => {
    const SEO: Partial<Record<Route['page'], {title: Bi; description: Bi}>> = {
      math: {
        title: {zh: '数学乐园', en: 'Math Playground'},
        description: {
          zh: '口算冲关、⭕️❌大战等数学小游戏，按难度递进，适合小学生。',
          en: 'Mental-math sprints and Takuzu logic puzzles that level up with your kid.',
        },
      },
      'math-dash': {
        title: {zh: '口算冲关', en: 'Math Sprint'},
        description: {
          zh: '加减乘混合口算小游戏：五个难度级别、60 秒冲刺、连对纪录。',
          en: 'A 60-second mental-math sprint with difficulty levels and streak records.',
        },
      },
      'math-takuzu': {
        title: {zh: '⭕️❌大战 — Takuzu / Binary 逻辑谜题', en: '⭕️❌ Battle — Takuzu / Binary Logic Puzzle'},
        description: {
          zh: '⭕️❌大战（Takuzu / Binary 谜题）是经典逻辑填格游戏：每行每列 ⭕ 与 ❌ 成对出现、不许三连、行列互不重复。四种棋盘尺寸与五个难度级别，免费在线玩。',
          en: 'Takuzu (Binary) is a classic logic grid puzzle: pairs of ⭕ and ❌ in every row and column, no triads, no duplicate lines. Four board sizes, free to play.',
        },
      },
      chinese: {
        title: {zh: '语文', en: 'Chinese'},
        description: {
          zh: '跬步诗词与拼音识字、阅读理解，每天进步一点点。',
          en: 'Kuibu poetry, pinyin literacy and reading comprehension — a little progress every day.',
        },
      },
      coding: {
        title: {zh: '少儿编程', en: 'Coding for Kids'},
        description: {
          zh: '152 个 Scratch 课程项目：A 阶段、B 阶段与《从入门到精通》。',
          en: '152 Scratch course projects: Stage A, Stage B and the beginner-to-pro track.',
        },
      },
    };
    const info =
      route.page === 'coding-group'
        ? {
            title: {zh: 'Scratch 课程列表', en: 'Scratch course list'},
            description: SEO.coding!.description,
          }
        : SEO[route.page];
    // Home (and any route without its own entry) gets the localized default.
    setPageMeta(
      info
        ? {title: t(info.title), description: t(info.description)}
        : {
            title: t({zh: '每天进步一点点', en: 'Little steps, big journeys'}),
            description: t({
              zh: '专为小学生打造的语文、数学、英语、科学和 AI 学习乐园：口算冲关、⭕️❌大战等趣味小游戏，中英双语，无需登录。',
              en: 'A playful learning home for primary-school kids: math sprints, Takuzu puzzles and more. Bilingual, no sign-up.',
            }),
          },
    );
  }, [route, lang, t]);
  return null;
}

export default function App() {
  const [mode, setMode] = useState<ThemeMode>(() => {
    const saved = readStore(MODE_KEY);
    return saved === 'light' || saved === 'dark' ? saved : 'system';
  });
  const [route, setRoute] = useState<Route>(parseHash);

  // Effective color scheme: the user's explicit choice wins; 'system'
  // follows the OS preference (live).
  const [osDark, setOsDark] = useState(
    () => window.matchMedia('(prefers-color-scheme: dark)').matches,
  );
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => setOsDark(mq.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);
  const scheme: 'light' | 'dark' =
    mode === 'dark' ? 'dark' : mode === 'light' ? 'light' : osDark ? 'dark' : 'light';

  useEffect(() => {
    writeStore(MODE_KEY, mode);
  }, [mode]);

  // Theme switches crossfade through the View Transitions API (see
  // withViewTransition); falls back to the instant swap when unsupported.
  function changeMode(next: ThemeMode) {
    withViewTransition(() => setMode(next));
  }

  useEffect(() => {
    const onHashChange = () => setRoute(parseHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Scroll to in-page anchors after the target section has mounted
  // (needed when arriving from another page). Reduced-motion users get
  // the instant jump instead of the smooth scroll.
  useEffect(() => {
    if (route.anchor) {
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      document
        .getElementById(route.anchor)
        ?.scrollIntoView({behavior: reduce ? 'auto' : 'smooth'});
    }
  }, [route]);

  // Per-route titles and descriptions for bookmarks and search engines —
  // MOVED into <SeoSync> (below), which lives inside I18nProvider so the
  // meta text also follows the UI language.

  return (
    <I18nProvider>
      <SeoSync route={route} />
      <Theme theme={themes[defaultThemeSlug]} mode={mode}>
        <Layout
          height="auto"
          contentWidth={1120}
          header={
            <VStack paddingBlockStart={4} paddingBlockEnd={6} paddingInline={4}>
              <Header mode={mode} onModeChange={changeMode} />
            </VStack>
          }
          content={
            <LayoutContent role="main" padding={6} isScrollable={false}>
              <Suspense fallback={null}>
                {route.page === 'math' ? (
                  <MathHub />
                ) : route.page === 'math-dash' ? (
                  <MathTeaser />
                ) : route.page === 'math-takuzu' ? (
                  <TakuzuBattle />
                ) : route.page === 'chinese' ? (
                  <SubjectPage slug="chinese" />
                ) : route.page === 'coding' ? (
                  <SubjectPage slug="coding" />
                ) : route.page === 'coding-group' && route.group ? (
                  <ScratchGroupPage groupKey={route.group} />
                ) : (
                  <VStack gap={10}>
                    <Hero scheme={scheme} />
                    <Subjects />
                    <Features />
                  </VStack>
                )}
              </Suspense>
            </LayoutContent>
          }
          footer={<Footer />}
        />
      </Theme>
    </I18nProvider>
  );
}
