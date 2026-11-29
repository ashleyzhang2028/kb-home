import {useState} from 'react';
import {TopNav, TopNavItem} from '@astryxdesign/core/TopNav';
import {DropdownMenu, DropdownMenuItem} from '@astryxdesign/core/DropdownMenu';
import {Button} from '@astryxdesign/core/Button';
import {Icon} from '@astryxdesign/core/Icon';
import {Avatar} from '@astryxdesign/core/Avatar';
import {HStack} from '@astryxdesign/core/Layout';
import {
  Bars3Icon,
  CheckIcon,
  MoonIcon,
  SpeakerWaveIcon,
  SpeakerXMarkIcon,
  SunIcon,
  UserCircleIcon,
} from '@heroicons/react/24/outline';
import {isSoundOn, setSoundOn} from '../audio';
import {withViewTransition} from '../viewTransition';
import {KuibuLogo} from './Logo';
import {useI18n, LANGUAGES, localizedPath} from '../i18n';
import {useAuth} from '../cloud/auth';
import type {ThemeMode} from '../App';

/** Shared nav destinations: inline on desktop, dropdown on mobile. */
function useNavItems() {
  const {t} = useI18n();
  return [
    {href: '/chinese', label: {zh: '语文', en: 'Chinese'}},
    {href: '/math', label: {zh: '数学', en: 'Math'}},
    {href: '/coding', label: {zh: '编程', en: 'Coding'}},
    {href: '#features', label: {zh: '关于', en: 'Why Kuibu'}},
  ];
}

export function Header({
  mode,
  onModeChange,
}: {
  mode: ThemeMode;
  onModeChange: (mode: ThemeMode) => void;
}) {
  const {lang, t} = useI18n();
  const {cloudEnabled, authReady, session, displayName, signOut} = useAuth();
  const isDark = mode === 'dark';
  const navItems = useNavItems();
  // The trigger shows the active language's flag; the menu lists them all.
  const currentLang = LANGUAGES.find((l) => l.id === lang) ?? LANGUAGES[0];
  const [sound, setSound] = useState(isSoundOn());

  return (
    <TopNav
      label={t({zh: '跬步主导航', en: 'Kuibu main navigation'})}
      heading={
        <HStack gap={2} vAlign="center">
          <a
            href="https://kuibu.app"
            aria-label={t({zh: '跬步 Kuibu 主页', en: 'Kuibu home'})}>
            <KuibuLogo height={34} />
          </a>
        </HStack>
      }
      startContent={
        <HStack className="kuibu-nav-desktop" gap={1} vAlign="center">
          {navItems.map((item) => (
            <TopNavItem
              key={item.href}
              label={t(item.label)}
              href={item.href}
            />
          ))}
        </HStack>
      }
      endContent={
        <HStack gap={1} vAlign="center">
          <Button
            size="sm"
            variant="ghost"
            isIconOnly
            icon={
              <Icon
                icon={sound ? SpeakerWaveIcon : SpeakerXMarkIcon}
                size="sm"
                color="inherit"
              />
            }
            label={
              sound
                ? t({zh: '关闭音效', en: 'Turn sounds off'})
                : t({zh: '开启音效', en: 'Turn sounds on'})
            }
            onClick={() => {
              const next = !sound;
              setSound(next);
              setSoundOn(next);
            }}
          />
          <DropdownMenu
            presentation="popover"
            placement="below"
            alignment="end"
            menuWidth={180}
            hasChevron={false}
            button={{
              label: t({zh: '切换语言', en: 'Change language'}),
              variant: 'ghost',
              size: 'sm',
              isIconOnly: true,
              className: 'kuibu-lang-toggle',
              icon: (
                <span
                  className={`fi fi-${currentLang.flag} kuibu-lang-flag`}
                  aria-hidden="true"
                />
              ),
            }}>
            {LANGUAGES.map((l) => (
              <DropdownMenuItem
                key={l.id}
                label={l.label}
                icon={
                  <span
                    className={`fi fi-${l.flag} kuibu-lang-flag`}
                    aria-hidden="true"
                  />
                }
                endContent={
                  l.id === lang ? (
                    <Icon icon={CheckIcon} size="sm" color="inherit" />
                  ) : undefined
                }
                onClick={() => {
                  if (l.id === lang) return;
                  withViewTransition(() => {
                    // Language switch = navigation to the same page's URL in
                    // the target language (SEO: each language owns its URLs).
                    history.pushState(
                      {},
                      '',
                      localizedPath(window.location.pathname, l.id),
                    );
                    window.dispatchEvent(new PopStateEvent('popstate'));
                  });
                }}
              />
            ))}
          </DropdownMenu>
          <Button
            size="sm"
            variant="ghost"
            isIconOnly
            icon={
              <Icon
                icon={isDark ? SunIcon : MoonIcon}
                size="sm"
                color="inherit"
              />
            }
            label={
              isDark
                ? t({zh: '切换到浅色主题', en: 'Switch to light theme'})
                : t({zh: '切换到深色主题', en: 'Switch to dark theme'})
            }
            onClick={() => onModeChange(isDark ? 'light' : 'dark')}
          />
          {cloudEnabled && authReady ? (
            session ? (
              <DropdownMenu
                presentation="popover"
                placement="below"
                alignment="end"
                menuWidth={220}
                hasChevron={false}
                button={{
                  label: t({
                    zh: '打开账号菜单',
                    en: 'Open account menu',
                  }),
                  variant: 'ghost',
                  size: 'sm',
                  isIconOnly: true,
                  icon: (
                    <Avatar
                      name={displayName || session.user.email || ''}
                      size="sm"
                    />
                  ),
                }}>
                <DropdownMenuItem
                  label={t({zh: '个人资料', en: 'My profile'})}
                  href="/profile"
                />
                <DropdownMenuItem
                  label={t({zh: '退出登录', en: 'Sign out'})}
                  onClick={() => {
                    signOut().then(() => {
                      history.pushState({}, '', '/');
                      window.dispatchEvent(new PopStateEvent('popstate'));
                    });
                  }}
                />
              </DropdownMenu>
            ) : (
              <Button
                size="sm"
                variant="ghost"
                isIconOnly
                className="kuibu-icon-lg"
                icon={<Icon icon={UserCircleIcon} size="md" color="inherit" />}
                label={t({zh: '登录 / 注册', en: 'Sign in'})}
                onClick={() => {
                  history.pushState({}, '', '/login');
                  window.dispatchEvent(new PopStateEvent('popstate'));
                }}
              />
            )
          ) : null}
          <HStack className="kuibu-nav-mobile" vAlign="center">
            <DropdownMenu
              presentation="popover"
              placement="below"
              alignment="end"
              menuWidth={220}
              hasChevron={false}
              button={{
                label: t({zh: '打开导航菜单', en: 'Open navigation menu'}),
                variant: 'ghost',
                size: 'sm',
                isIconOnly: true,
                icon: <Icon icon={Bars3Icon} size="md" color="inherit" />,
              }}
              items={navItems.map((item) => ({
                id: item.href,
                label: t(item.label),
                href: item.href,
              }))}
            />
          </HStack>
        </HStack>
      }
    />
  );
}
