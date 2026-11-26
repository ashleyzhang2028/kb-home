import type {ComponentType, CSSProperties, SVGProps} from 'react';
import {VStack, HStack} from '@astryxdesign/core/Layout';
import {Grid} from '@astryxdesign/core/Grid';
import {Text, Heading} from '@astryxdesign/core/Text';
import {Badge} from '@astryxdesign/core/Badge';
import {Card} from '@astryxdesign/core/Card';
import {ClickableCard} from '@astryxdesign/core/ClickableCard';
import {Icon} from '@astryxdesign/core/Icon';
import {Section} from '@astryxdesign/core/Section';
import {AspectRatio} from '@astryxdesign/core/AspectRatio';
import {
  BookOpenIcon,
  CodeBracketIcon,
  LanguageIcon,
  SparklesIcon,
} from '@heroicons/react/24/outline';
import {useI18n, type Bi} from '../i18n';
import {useReveal, revealProps} from '../useReveal';
import {ScratchGroupPage, SCRATCH_GROUP_META} from './ScratchCatalog';
import {SCRATCH_EDITOR_URL, SCRATCH_GROUPS} from '../data/scratchProjects';

type SubjectSlug = 'chinese' | 'coding';

type CardVariant = 'yellow' | 'blue' | 'green' | 'teal' | 'purple' | 'pink';
type Hue = CardVariant;

type Topic = {
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  variant: CardVariant;
  hue: Hue;
  name: Bi;
  desc: Bi;
  badge?: Bi;
  badgeVariant?: 'neutral' | 'success';
  /** Route the card opens (for topics with their own page). */
  href?: string;
  /** Image rendered inside the card, at the given aspect ratio. */
  image?: string;
  imageRatio?: number;
};

type SubjectPageDef = {
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  hue: Hue;
  name: Bi;
  intro: Bi;
  topics?: Topic[];
};

const SUBJECTS: Record<SubjectSlug, SubjectPageDef> = {
  chinese: {
    icon: BookOpenIcon,
    hue: 'blue',
    name: {zh: '语文', en: 'Chinese'},
    intro: {
      zh: '拼音识字、古诗词、阅读理解与看图表达。',
      en: 'Pinyin, characters, classic poems and reading.',
    },
    topics: [
      {
        icon: SparklesIcon,
        variant: 'green',
        hue: 'green',
        name: {zh: '跬步诗词', en: 'Kuibu Poems'},
        desc: {
          zh: '古诗卡牌，每天读一读、背一背。',
          en: 'A poem card a day — read and recite.',
        },
        image: '/img/kuibu_poem.png',
        imageRatio: 2172 / 800,
      },
      {
        icon: LanguageIcon,
        variant: 'blue',
        hue: 'blue',
        name: {zh: '拼音识字', en: 'Pinyin'},
        desc: {
          zh: '声母韵母和常用汉字小卡。',
          en: 'Pinyin and first characters.',
        },
        badge: {zh: '规划中', en: 'Planned'},
        badgeVariant: 'neutral',
      },
      {
        icon: BookOpenIcon,
        variant: 'yellow',
        hue: 'yellow',
        name: {zh: '阅读理解', en: 'Reading'},
        desc: {
          zh: '读短文，答问题，攒星星。',
          en: 'Short passages and little quizzes.',
        },
        badge: {zh: '规划中', en: 'Planned'},
        badgeVariant: 'neutral',
      },
    ],
  },
  coding: {
    icon: CodeBracketIcon,
    hue: 'teal',
    name: {zh: '少儿编程', en: 'Coding'},
    intro: {
      zh: '点击任意项目卡片，在 Scratch 编辑器里打开学习。',
      en: 'Tap any project card to open it in the Scratch editor.',
    },
  },
};

function TopicCard({
  topic,
  reveal,
}: {
  topic: Topic;
  reveal: {className: string; style: CSSProperties};
}) {
  const {t} = useI18n();
  const content = (
    <VStack gap={2} align="start">
      <HStack gap={2} vAlign="center">
        <Icon icon={topic.icon} size="lg" color={topic.hue} />
        <Heading
          level={2}
          style={{
            fontSize: 'var(--text-heading-3-size)',
            lineHeight: 'var(--text-heading-3-leading)',
            fontWeight: 'var(--text-heading-3-weight)',
          }}>
          {t(topic.name)}
        </Heading>
      </HStack>
      <Text type="body" color="secondary">
        {t(topic.desc)}
      </Text>
      {topic.badge ? (
        <Badge
          variant={topic.badgeVariant ?? 'neutral'}
          label={t(topic.badge)}
        />
      ) : null}
      {topic.image ? (
        <AspectRatio
          ratio={topic.imageRatio ?? 3 / 2}
          style={{
            width: '100%',
            borderRadius: 'var(--radius-element)',
            overflow: 'hidden',
          }}>
          <img
            src={topic.image}
            alt={t(topic.name)}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              display: 'block',
            }}
          />
        </AspectRatio>
      ) : null}
    </VStack>
  );

  return topic.href ? (
    <ClickableCard
      label={t({zh: `进入${topic.name.zh}`, en: `Open ${topic.name.en}`})}
      href={topic.href}
      variant={topic.variant}
      className={`kuibu-lift ${reveal.className}`}
      style={reveal.style}
    >
      {content}
    </ClickableCard>
  ) : (
    <Card
      variant={topic.variant}
      className={`kuibu-lift ${reveal.className}`}
      style={reveal.style}
    >
      {content}
    </Card>
  );
}

export function SubjectPage({slug}: {slug: SubjectSlug}) {  const {t} = useI18n();
  const page = SUBJECTS[slug];
  const {ref, shown} = useReveal<HTMLDivElement>();

  // Coding hub cards: the Scratch editor itself first, then the three
  // course groups.
  const editorCard = {
    key: 'editor',
    emoji: '🐱' as string | null,
    variant: 'purple' as const,
    hue: 'purple' as const,
    label: {zh: 'Scratch 编辑器', en: 'Scratch Editor'},
    desc: {
      zh: '打开编辑器自由创作，或从下面的课程卡片加载项目。',
      en: 'Open the editor to create freely, or load a lesson from the cards below.',
    },
    href: SCRATCH_EDITOR_URL,
    count: null as number | null,
  };
  const codingCards = [
    editorCard,
    ...SCRATCH_GROUPS.map((group) => {
      const meta =
        SCRATCH_GROUP_META[group.key as keyof typeof SCRATCH_GROUP_META];
      const count = group.subgroups.reduce((s, g) => s + g.items.length, 0);
      return {
        key: group.key,
        emoji: null as string | null,
        variant: meta.variant,
        hue: meta.hue,
        label: group.label,
        desc: meta.desc,
        href: `#/coding/${group.key}`,
        count: count as number | null,
      };
    }),
  ];

  return (
    <Section variant="transparent" padding={0} paddingInline={6}>
      <VStack ref={ref} gap={5} hAlign="center">
        <VStack {...revealProps(shown, 0)} gap={2} hAlign="center">
          <HStack gap={2} vAlign="center" hAlign="center">
            <Icon icon={page.icon} size="lg" color={page.hue} />
            <Heading level={1} type="display-2" justify="center">
              {t(page.name)}
            </Heading>
          </HStack>
          <Text type="body" color="secondary" justify="center" textWrap="balance">
            {t(page.intro)}
          </Text>
        </VStack>
        {slug === 'coding' ? (
          <Grid
            columns={{minWidth: 250, max: 3}}
            gap={3}
            width="100%"
            justify="stretch"
            align="stretch">
            {codingCards.map((card, i) => {
              const rv = revealProps(shown, 0.08 * (i + 1));
              return (
                <ClickableCard
                  key={card.key}
                  label={t({
                    zh: `进入${card.label.zh}`,
                    en: `Open ${card.label.en}`,
                  })}
                  href={card.href}
                  variant={card.variant}
                  className={`kuibu-lift ${rv.className}`}
                  style={rv.style}>
                  <VStack gap={2} align="start">
                    <HStack gap={2} vAlign="center">
                      {card.emoji ? (
                        <span
                          role="img"
                          aria-label="Scratch"
                          style={{fontSize: 26, lineHeight: 1}}>
                          {card.emoji}
                        </span>
                      ) : (
                        <Icon
                          icon={
                            SCRATCH_GROUP_META[
                              card.key as keyof typeof SCRATCH_GROUP_META
                            ].icon
                          }
                          size="lg"
                          color={card.hue!}
                        />
                      )}
                      <Heading
                        level={2}
                        style={{
                          fontSize: 'var(--text-heading-3-size)',
                          lineHeight: 'var(--text-heading-3-leading)',
                          fontWeight: 'var(--text-heading-3-weight)',
                        }}>
                        {t(card.label)}
                      </Heading>
                    </HStack>
                    <Text type="body" color="secondary">
                      {t(card.desc)}
                    </Text>
                    <HStack gap={1}>
                      <Badge
                        variant="success"
                        label={t({zh: '进入', en: 'Open'})}
                      />
                      {card.count !== null ? (
                        <Badge variant="neutral" label={String(card.count)} />
                      ) : null}
                    </HStack>
                  </VStack>
                </ClickableCard>
              );
            })}
          </Grid>
        ) : (
          <>
            <Grid
              columns={{minWidth: 250, max: 3}}
              gap={3}
              width="100%"
              justify="stretch"
              align="stretch"
            >
              {(page.topics ?? []).map((topic, i) => (
                <TopicCard
                  key={topic.name.en}
                  topic={topic}
                  reveal={revealProps(shown, 0.08 * (i + 1))}
                />
              ))}
            </Grid>
          </>
        )}
      </VStack>
    </Section>
  );
}

export default SubjectPage;
