import {useState} from 'react';
import type {CSSProperties} from 'react';
import {VStack, HStack} from '@astryxdesign/core/Layout';
import {Grid} from '@astryxdesign/core/Grid';
import {Text, Heading} from '@astryxdesign/core/Text';
import {Button} from '@astryxdesign/core/Button';
import {Badge} from '@astryxdesign/core/Badge';
import {ClickableCard} from '@astryxdesign/core/ClickableCard';
import {Icon} from '@astryxdesign/core/Icon';
import {Section} from '@astryxdesign/core/Section';
import {
  BookOpenIcon,
  BoltIcon,
  RocketLaunchIcon,
} from '@heroicons/react/24/outline';
import type {ComponentType, SVGProps} from 'react';
import {useI18n, type Bi} from '../i18n';
import {useReveal, revealProps} from '../useReveal';
import {
  SCRATCH_GROUPS,
  editorUrl,
  type ScratchExt,
} from '../data/scratchProjects';

const EXT_VARIANT: Record<ScratchExt, 'blue' | 'orange' | 'green'> = {
  sb3: 'blue',
  sb2: 'orange',
  sb: 'green',
};

export type ScratchGroupKey = 'a33' | 'b31' | 'book';

export const SCRATCH_GROUP_META: Record<
  ScratchGroupKey,
  {
    icon: ComponentType<SVGProps<SVGSVGElement>>;
    variant: 'blue' | 'orange' | 'green';
    hue: 'blue' | 'orange' | 'green';
    desc: Bi;
  }
> = {
  a33: {
    icon: RocketLaunchIcon,
    variant: 'blue',
    hue: 'blue',
    desc: {
      zh: '33 个项目，从海底世界到太空大战。',
      en: '33 projects, from Underwater World to Space Battle.',
    },
  },
  b31: {
    icon: BoltIcon,
    variant: 'orange',
    hue: 'orange',
    desc: {
      zh: '34 个项目，从打蝙蝠到一维世界。',
      en: '34 projects, from Bats to a One-Dimensional World.',
    },
  },
  book: {
    icon: BookOpenIcon,
    variant: 'green',
    hue: 'green',
    desc: {
      zh: '85 个项目，按第 1–15 章循序渐进。',
      en: '85 projects across chapters 1–15.',
    },
  },
};

/** kuibuapp@163.com, stored as char codes so crawlers never see the address. */
const EMAIL_CODES = [107, 117, 105, 98, 117, 97, 112, 112, 64, 49, 54, 51, 46, 99, 111, 109];

function CopyrightNote({reveal}: {reveal: {className: string; style: CSSProperties}}) {
  const {t} = useI18n();
  const [copied, setCopied] = useState(false);

  async function copyEmail() {
    const email = String.fromCharCode(...EMAIL_CODES);
    try {
      await navigator.clipboard.writeText(email);
    } catch {
      // Clipboard API blocked (permissions, http): fall back silently.
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2500);
  }

  return (
    <VStack
      gap={1}
      hAlign="center"
      width="100%"
      {...reveal}>
      <Text type="body" color="secondary" justify="center" textWrap="balance">
        {t({
          zh: '内容来源于网络，若有侵权，请',
          en: 'Content is collected from the web. If anything infringes, please ',
        })}
        <Button
          size="sm"
          variant="ghost"
          label={
            copied
              ? t({zh: '已复制邮箱', en: 'Email copied'})
              : t({zh: '告知', en: 'let us know'})
          }
          onClick={copyEmail}
        />
        {t({
          zh: '，我们会及时删除。',
          en: ' — we will remove it promptly.',
        })}
      </Text>
    </VStack>
  );
}

/** One group's project list page: back link, header, chapter grids. */
export function ScratchGroupPage({groupKey}: {groupKey: string}) {
  const {t} = useI18n();
  const group = SCRATCH_GROUPS.find((g) => g.key === groupKey);
  const {ref, shown} = useReveal<HTMLDivElement>();
  if (!group) return null;
  const meta = SCRATCH_GROUP_META[groupKey as ScratchGroupKey];
  const count = group.subgroups.reduce((s, g) => s + g.items.length, 0);

  return (
    <Section variant="transparent" padding={0} paddingInline={3}>
      <VStack ref={ref} gap={5} hAlign="center">
        <VStack {...revealProps(shown, 0)} gap={2} hAlign="center">
          <HStack gap={2} vAlign="center" hAlign="center">
            <Icon icon={meta.icon} size="lg" color={meta.hue} />
            <Heading level={1} type="display-2" justify="center">
              {t(group.label)}
            </Heading>
          </HStack>
          <Badge variant="info" label={t({zh: `${count} 个项目`, en: `${count} projects`})} />
        </VStack>
        {group.subgroups.map((sub, si) => (
          <VStack
            key={sub.title ? sub.title.zh : `root-${si}`}
            gap={2}
            width="100%"
            {...revealProps(shown, Math.min(0.3, 0.1 * (si + 1)))}>
            {sub.title ? (
              <Text type="body" color="secondary">
                {t(sub.title)}
              </Text>
            ) : null}
            <Grid
              columns={{minWidth: 230, max: 3}}
              gap={2}
              width="100%"
              justify="stretch"
              align="stretch">
              {sub.items.map((item, i) => (
                <ClickableCard
                  key={item.url}
                  label={t({
                    zh: `打开 Scratch 项目 ${item.label}`,
                    en: `Open Scratch project ${item.label}`,
                  })}
                  href={editorUrl(item.url)}
                  variant={EXT_VARIANT[item.ext]}
                  padding={3}
                  {...revealProps(shown, Math.min(0.3, 0.02 * (i + 1)))}
                >
                  <VStack gap={1.5} align="start">
                    <HStack gap={2} vAlign="center">
                      <Badge
                        variant={EXT_VARIANT[item.ext]}
                        label={item.ext.toUpperCase()}
                      />
                      <Heading
                        level={2}
                        style={{
                          fontSize: 'var(--text-heading-4-size)',
                          lineHeight: 'var(--text-heading-4-leading)',
                          fontWeight: 'var(--text-heading-4-weight)',
                        }}>
                        {item.label}
                      </Heading>
                    </HStack>
                  </VStack>
                </ClickableCard>
              ))}
            </Grid>
          </VStack>
        ))}
        <CopyrightNote
          reveal={revealProps(shown, 0.4)}
        />
      </VStack>
    </Section>
  );
}

export default ScratchGroupPage;
