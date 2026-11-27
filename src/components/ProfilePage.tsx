import {useState} from 'react';
import {VStack, HStack} from '@astryxdesign/core/Layout';
import {Text, Heading} from '@astryxdesign/core/Text';
import {Button} from '@astryxdesign/core/Button';
import {Badge} from '@astryxdesign/core/Badge';
import {Card} from '@astryxdesign/core/Card';
import {Avatar} from '@astryxdesign/core/Avatar';
import {Section} from '@astryxdesign/core/Section';
import {TextInput} from '@astryxdesign/core/TextInput';
import {useAuth} from '../cloud/auth';
import {useI18n} from '../i18n';
import {isSyncableKey} from '../cloud/progress';

/** The user's cloud-synced progress, read from localStorage (kept in sync
 * by the progress layer). Grouped per game for a friendly overview. */
function progressGroups(t: (s: {zh: string; en: string}) => string) {
  const groups: {title: string; items: string[]}[] = [];
  const buckets: Record<string, {title: string; items: string[]}> = {
    takuzu: {title: t({zh: '⭕️❌大战', en: 'Circle & Cross'}), items: []},
    sudoku: {title: t({zh: '数独', en: 'Sudoku'}), items: []},
    killer: {title: t({zh: '杀手数独', en: 'Killer Sudoku'}), items: []},
    lightsout: {title: t({zh: '点亮星星', en: 'Lights Out'}), items: []},
    game24: {title: t({zh: '24 点', en: 'Make 24'}), items: []},
    'math-dash': {title: t({zh: '口算冲关', en: 'Math Sprint'}), items: []},
  };
  for (let i = 0; i < window.localStorage.length; i++) {
    const key = window.localStorage.key(i);
    if (!key || !isSyncableKey(key)) continue;
    const game = key.split('.')[1];
    const bucket = buckets[game];
    if (!bucket) continue;
    const value = window.localStorage.getItem(key);
    if (value === null) continue;
    bucket.items.push(`${key.replace(/^kuibu\./, '')} = ${value}`);
  }
  for (const b of Object.values(buckets)) {
    if (b.items.length) groups.push(b);
  }
  return groups;
}

export function ProfilePage() {
  const {t} = useI18n();
  const {user, displayName, rename, signOut} = useAuth();
  const [name, setName] = useState(displayName ?? user?.email?.split('@')[0] ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const email = user?.email ?? '';
  const provider = user?.app_metadata?.provider as string | undefined;
  const groups = progressGroups(t);

  async function saveName() {
    if (busy || !name.trim()) return;
    setBusy(true);
    setError(null);
    setSaved(false);
    const err = await rename(name);
    setBusy(false);
    if (err) setError(t(err.bi));
    else setSaved(true);
  }

  return (
    <Section variant="transparent" padding={0} paddingInline={6}>
      <VStack gap={5} hAlign="center">
        <Heading level={1} type="display-2" justify="center">
          {t({zh: '我的资料', en: 'My profile'})}
        </Heading>

        <Card variant="muted" maxWidth={520}>
          <VStack gap={4}>
            <HStack gap={3} vAlign="center">
              <Avatar
                name={displayName || email}
                size="lg"
              />
              <VStack gap={0.5} hAlign="start">
                <Text type="body" color="primary">
                  {displayName || email}
                </Text>
                <Text type="body" color="secondary">
                  {email}
                </Text>
                {provider ? (
                  <Badge
                    variant="neutral"
                    label={
                      provider === 'github'
                        ? t({zh: '通过 GitHub 登录', en: 'via GitHub'})
                        : provider === 'google'
                          ? t({zh: '通过 Google 登录', en: 'via Google'})
                          : t({zh: '邮箱账号', en: 'Email account'})
                    }
                  />
                ) : null}
              </VStack>
            </HStack>

            {error ? <Badge variant="error" label={error} role="status" /> : null}
            {saved ? (
              <Badge
                variant="success"
                label={t({zh: '已保存', en: 'Saved'})}
                role="status"
               
              />
            ) : null}

            <TextInput
              label={t({zh: '昵称', en: 'Display name'})}
              value={name}
              onChange={setName}
              description={t({
                zh: '排行榜上显示的名字（即将上线）',
                en: 'Shown on leaderboards (coming soon)',
              })}
            />
            <Button
              variant="primary"
             
              isLoading={busy}
              label={t({zh: '保存昵称', en: 'Save name'})}
              onClick={saveName}
            />

            <Button
              variant="secondary"
             
              label={t({zh: '退出登录', en: 'Sign out'})}
              onClick={() => signOut()}
            />
          </VStack>
        </Card>

        <Card variant="muted" maxWidth={520}>
          <VStack gap={2} align="start">
            <Text type="body" color="primary">
              {t({zh: '云端同步的游戏进度', en: 'Cloud-synced game progress'})}
            </Text>
            {groups.length ? (
              groups.map((g) => (
                <VStack key={g.title} gap={1} align="start">
                  <Text type="body" color="secondary">
                    {g.title}
                  </Text>
                  {g.items.map((item) => (
                    <Text key={item} type="body" color="secondary">
                      · {item}
                    </Text>
                  ))}
                </VStack>
              ))
            ) : (
              <Text type="body" color="secondary">
                {t({zh: '还没有可同步的纪录，先去玩一局吧！', en: 'No records yet — go play a round!'})}
              </Text>
            )}
          </VStack>
        </Card>
      </VStack>
    </Section>
  );
}

export default ProfilePage;
