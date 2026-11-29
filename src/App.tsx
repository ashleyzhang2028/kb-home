import {lazy, Suspense, useEffect, useState, type CSSProperties} from 'react';
import {Theme} from '@astryxdesign/core/theme';
import {Layout, LayoutContent, VStack} from '@astryxdesign/core/Layout';
import {themes, defaultThemeSlug} from '../astryx-themes';
import {I18nProvider, useI18n, langFromPath, localizedPath, LANG_PREFIXES, type Bi, type Lang} from './i18n';
import {readStore, writeStore} from './storage';
import {withViewTransition} from './viewTransition';
import {Header} from './components/Header';
import {Hero} from './components/Hero';
import {Subjects} from './components/Subjects';
import {Features} from './components/Features';
import {Footer} from './components/Footer';
import {setPageMeta} from './seo';
import {AuthProvider, useAuth} from './cloud/auth';

// Route pages are code-split: only the home page ships in the first bundle.
const MathHub = lazy(() => import('./components/MathHub'));
const MathTeaser = lazy(() => import('./components/MathTeaser'));
const TakuzuBattle = lazy(() => import('./components/TakuzuBattle'));
const SudokuPlay = lazy(() => import('./components/SudokuPlay'));
const KillerPlay = lazy(() => import('./components/KillerPlay'));
const Game24 = lazy(() => import('./components/Game24'));
const LightsOut = lazy(() => import('./components/LightsOut'));
const SubjectPage = lazy(() => import('./components/SubjectPage'));
const ScratchGroupPage = lazy(() => import('./components/ScratchCatalog'));
const LoginPage = lazy(() => import('./components/LoginPage'));
const ResetPasswordPage = lazy(() => import('./components/ResetPasswordPage'));
const AuthCallback = lazy(() => import('./components/AuthCallback'));
const ProfilePage = lazy(() => import('./components/ProfilePage'));

export type ThemeMode = 'light' | 'dark' | 'system';

const MODE_KEY = 'kuibu.mode';

type Route = {
  page:
    | 'home'
    | 'math'
    | 'math-dash'
    | 'math-takuzu'
    | 'sudoku'
    | 'killer'
    | 'game24'
    | 'lightsout'
    | 'chinese'
    | 'coding'
    | 'coding-group'
    | 'login'
    | 'reset-password'
    | 'auth-callback'
    | 'profile';
  anchor: string | null;
  group: string | null;
  lang: Lang;
};

/**
 * Path routing (migrated from hash routes so every page can be indexed and
 * prerendered):
 * - '/math' → math playground hub; '/math/dash' → the mental-math game
 * - '/chinese', '/coding' → subject pages; '/coding/<group>' → one Scratch
 *   group's project list
 * - '/' → home; '#subjects' / '#features' remain in-page anchors on home
 * - trailing slashes are normalized ('/math/' → '/math')
 */
function parsePath(): Route {
  // Legacy '#/...' hash links from the pre-migration site: rewrite them to
  // their path equivalent (replaceState keeps back/forward clean) and follow
  // the path route instead of landing on home.
  const legacy = window.location.hash;
  if (legacy.startsWith('#/')) {
    const mapped = legacy.slice(1);
    history.replaceState({}, '', mapped);
    window.location.hash = '';
  }
  const pathname = window.location.pathname.replace(/\/+$/, '') || '/';
  const lang = langFromPath(pathname);
  // Strip the language prefix ('/en') for route matching.
  let path = pathname;
  for (const p of LANG_PREFIXES) {
    if (path === p || path.startsWith(p + '/')) {
      path = path.slice(p.length) || '/';
      break;
    }
  }
  const hash = window.location.hash;
  const anchor = path === '/' && hash.length > 1 ? hash.slice(1) : null;
  if (path === '/math/dash') return {page: 'math-dash', anchor: null, group: null, lang};
  if (path === '/math/takuzu') return {page: 'math-takuzu', anchor: null, group: null, lang};
  if (path === '/math/sudoku') return {page: 'sudoku', anchor: null, group: null, lang};
  if (path === '/math/killer') return {page: 'killer', anchor: null, group: null, lang};
  if (path === '/math/24') return {page: 'game24', anchor: null, group: null, lang};
  if (path === '/math/lightsout') return {page: 'lightsout', anchor: null, group: null, lang};
  if (path === '/login') return {page: 'login', anchor: null, group: null, lang};
  if (path === '/reset-password') return {page: 'reset-password', anchor: null, group: null, lang};
  if (path === '/auth/callback') return {page: 'auth-callback', anchor: null, group: null, lang};
  if (path === '/profile') return {page: 'profile', anchor: null, group: null, lang};
  if (path === '/math') return {page: 'math', anchor: null, group: null, lang};
  if (path === '/chinese') return {page: 'chinese', anchor: null, group: null, lang};
  if (path.startsWith('/coding/')) {
    const group = path.slice('/coding/'.length);
    if (['a33', 'b31', 'book'].includes(group)) {
      return {page: 'coding-group', anchor: null, group, lang};
    }
  }
  if (path === '/coding') return {page: 'coding', anchor: null, group: null, lang};
  return {page: 'home', anchor, group: null, lang};
}

/**
 * True when a path (or bare href) is one of the app's routes — used to keep
 * the language prefix on internal navigation while leaving asset URLs
 * (/img, /mp3, favicon…) untouched.
 */
function isKnownPath(path: string): boolean {
  let p = path.replace(/\/+$/, '') || '/';
  for (const prefix of LANG_PREFIXES) {
    if (p === prefix || p.startsWith(prefix + '/')) {
      p = p.slice(prefix.length) || '/';
      break;
    }
  }
  return (
    p === '/' ||
    p === '/math' ||
    p === '/math/dash' ||
    p === '/math/takuzu' ||
    p === '/math/sudoku' ||
    p === '/math/killer' ||
    p === '/math/24' ||
    p === '/math/lightsout' ||
    p === '/chinese' ||
    p === '/coding' ||
    p === '/login' ||
    p === '/reset-password' ||
    p === '/auth/callback' ||
    p === '/profile' ||
    /^\/coding\/(a33|b31|book)$/.test(p)
  );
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
          zh: '口算冲关、Takuzu (Binary / Binairo) 等数学小游戏，按难度递进，适合中小学生。',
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
      sudoku: {
        title: {zh: '数独 Sudoku', en: 'Sudoku'},
        description: {
          zh: '在线数独游戏：4×4、6×6、9×9 三种棋盘，入门到大师三个难度，唯一解保证，免费在线玩，适合中小学生逻辑启蒙。',
          en: 'Free online Sudoku with 4×4, 6×6 and 9×9 boards and three difficulty levels. Every puzzle has a unique solution — perfect logic practice for kids.',
        },
      },
      killer: {
        title: {zh: '杀手数独 Killer Sudoku', en: 'Killer Sudoku'},
        description: {
          zh: '杀手数独（Killer Sudoku）在线玩：数独规则加上笼内数字求和，6×6 与 9×9 棋盘、三个难度，免费在线玩。',
          en: 'Play Killer Sudoku online: Sudoku rules plus cage sums, on 6×6 and 9×9 boards with three difficulty levels. Free.',
        },
      },
      game24: {
        title: {zh: '24 点 — 算术扑克小游戏', en: 'Make 24 — Arithmetic Card Game'},
        description: {
          zh: '24 点小游戏：用加减乘除把四个数字算成 24，经典口算心算训练，免费在线玩，适合中小学生。',
          en: 'The classic 24 game: combine four numbers with + − × ÷ to make 24. Great mental-math practice for kids, free to play.',
        },
      },
      lightsout: {
        title: {zh: '点亮星星 Lights Out', en: 'Lights Out'},
        description: {
          zh: '点灯小游戏 Lights Out：点亮/熄灭格子与相邻四格联动，把灯全部熄灭即过关，3×3 到 5×5 棋盘，免费在线玩。',
          en: 'Lights Out puzzle: tapping a cell flips it and its neighbours — turn every light off. 3×3 to 5×5 boards, free to play.',
        },
      },
      chinese: {
        title: {zh: '语文', en: 'Chinese'},
        description: {
          zh: '跬步语文学习页：古诗词朗读、拼音识字与阅读理解练习，为中小学生设计。',
          en: 'Kuibu Chinese-language page: poem read-alouds, pinyin literacy and reading practice for primary and middle school kids.',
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
    // Auth pages carry no content for crawlers — keep them out of the index.
    const AUTH_PAGES: Partial<Record<Route['page'], {title: Bi}>> = {
      login: {title: {zh: '登录 / 注册', en: 'Sign in'}},
      'reset-password': {title: {zh: '重设密码', en: 'Reset password'}},
      'auth-callback': {title: {zh: '正在登录', en: 'Signing in'}},
      profile: {title: {zh: '我的资料', en: 'My profile'}},
    };
    const info =
      route.page === 'coding-group'
        ? {
            title: {zh: 'Scratch 课程列表', en: 'Scratch course list'},
            description: SEO.coding!.description,
          }
        : SEO[route.page];
    if (AUTH_PAGES[route.page]) {
      setPageMeta(
        {
          title: t(AUTH_PAGES[route.page]!.title),
          description: t({
            zh: '登录跬步，游戏进度云端保存。',
            en: 'Sign in to Kuibu to keep game progress in the cloud.',
          }),
        },
        lang,
      );
      document
        .querySelector('meta[name="robots"]')
        ?.setAttribute('content', 'noindex, nofollow');
      return () =>
        document
          .querySelector('meta[name="robots"]')
          ?.setAttribute('content', 'index, follow');
    }
    document
      .querySelector('meta[name="robots"]')
      ?.setAttribute('content', 'index, follow');
    // Home (and any route without its own entry) gets the localized default.
    setPageMeta(
      info
        ? {title: t(info.title), description: t(info.description)}
        : {
            title: t({zh: '每天进步一点点', en: 'Little steps, big journeys'}),
            description: t({
              zh: '专为中小学生打造的语文、数学、英语、科学和 AI 学习乐园：口算冲关、Takuzu (Binary / Binairo) 等趣味小游戏，中英双语，无需登录。',
              en: 'A playful learning home for primary and middle school kids: math sprints, Takuzu puzzles and more. Bilingual, no sign-up.',
            }),
          },
      lang,
    );
  }, [route, lang, t]);
  return null;
}

export default function App() {
  const [mode, setMode] = useState<ThemeMode>(() => {
    const saved = readStore(MODE_KEY);
    return saved === 'light' || saved === 'dark' ? saved : 'system';
  });
  const [route, setRoute] = useState<Route>(parsePath);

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

  // History-API routing: back/forward buttons, plus a global click
  // interceptor so plain <a href="/math"> links pushState instead of
  // reloading the whole app. Same-page anchors scroll natively; anchors
  // clicked from another page navigate home first.
  useEffect(() => {
    const onPop = () => setRoute(parsePath());
    const onClick = (e: MouseEvent) => {
      if (
        e.defaultPrevented ||
        e.button !== 0 ||
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey ||
        e.altKey
      ) {
        return;
      }
      const link = (e.target as Element | null)?.closest?.(
        'a[href]',
      ) as HTMLAnchorElement | null;
      if (!link || link.target || link.hasAttribute('download')) return;
      const href = link.getAttribute('href') ?? '';
      // Preserve the current language prefix on internal navigation (links
      // in the markup are written for the default language).
      const currentLang = langFromPath(window.location.pathname);
      if (href.startsWith('#') && !href.startsWith('#/')) {
        // '#subjects' on home: the browser scrolls by itself. Elsewhere:
        // go home (in the current language) and scroll to the anchor.
        if (window.location.pathname !== '/' && window.location.pathname !== '/en') {
          e.preventDefault();
          history.pushState(
            {},
            '',
            `${localizedPath('/', currentLang)}#${href.slice(1)}`,
          );
          setRoute(parsePath());
        }
        return;
      }
      if (!href.startsWith('/')) return; // external, mailto, editor links…
      const target = isKnownPath(href)
        ? localizedPath(href, currentLang)
        : href;
      e.preventDefault();
      history.pushState({}, '', target);
      setRoute(parsePath());
      window.scrollTo({top: 0, behavior: 'auto'});
    };
    window.addEventListener('popstate', onPop);
    document.addEventListener('click', onClick);
    return () => {
      window.removeEventListener('popstate', onPop);
      document.removeEventListener('click', onClick);
    };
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
    <I18nProvider lang={route.lang}>
      <SeoSync route={route} />
      <AuthProvider>
        <AppShell route={route} scheme={scheme} mode={mode} changeMode={changeMode} />
      </AuthProvider>
    </I18nProvider>
  );
}

/** Everything inside the auth provider (needs the session for guards). */
function AppShell({
  route,
  scheme,
  mode,
  changeMode,
}: {
  route: Route;
  scheme: 'light' | 'dark';
  mode: ThemeMode;
  changeMode: (next: ThemeMode) => void;
}) {
  const {cloudEnabled, authReady, session} = useAuth();

  // Sign-in migration: pull cloud progress over local records (cloud wins
  // per key, local fills gaps) — idempotent on every sign-in.
  useEffect(() => {
    if (authReady && session) {
      void import('./cloud/progress').then((m) => m.syncProgressOnLogin());
    }
  }, [authReady, session?.user?.id]);

  // /profile guard: signed-out visitors go to /login (with a return path).
  useEffect(() => {
    if (route.page !== 'profile' || !cloudEnabled || !authReady) return;
    if (!session) {
      history.replaceState({}, '', '/login?next=/profile');
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
  }, [route.page, cloudEnabled, authReady, session]);

  return (
    <Theme theme={themes[defaultThemeSlug]} mode={mode}>
      <Layout
        height="auto"
        contentWidth={1120}
        header={
          <VStack
            className="kuibu-header"
            paddingBlockStart={4}
            paddingBlockEnd={6}
            paddingInline={2}>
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
              ) : route.page === 'sudoku' ? (
                <SudokuPlay />
              ) : route.page === 'killer' ? (
                <KillerPlay />
              ) : route.page === 'game24' ? (
                <Game24 />
              ) : route.page === 'lightsout' ? (
                <LightsOut />
              ) : route.page === 'login' ? (
                <LoginPage />
              ) : route.page === 'reset-password' ? (
                <ResetPasswordPage />
              ) : route.page === 'auth-callback' ? (
                <AuthCallback />
              ) : route.page === 'profile' ? (
                <ProfilePage />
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
  );
}
