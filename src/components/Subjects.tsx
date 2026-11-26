import type {ComponentType, SVGProps} from 'react';
import {VStack, HStack} from '@astryxdesign/core/Layout';
import {Grid} from '@astryxdesign/core/Grid';
import {Text, Heading} from '@astryxdesign/core/Text';
import {Badge} from '@astryxdesign/core/Badge';
import {Card} from '@astryxdesign/core/Card';
import {ClickableCard} from '@astryxdesign/core/ClickableCard';
import {Icon} from '@astryxdesign/core/Icon';
import {Section} from '@astryxdesign/core/Section';
import {
  BeakerIcon,
  BookOpenIcon,
  CalculatorIcon,
  CodeBracketIcon,
  CpuChipIcon,
  LanguageIcon,
  SparklesIcon,
} from '@heroicons/react/24/outline';
import {useI18n, type Bi} from '../i18n';
import {useReveal, revealProps} from '../useReveal';
import type {CSSProperties} from 'react';

type CardVariant =
  | 'default'
  | 'muted'
  | 'blue'
  | 'cyan'
  | 'green'
  | 'orange'
  | 'pink'
  | 'purple'
  | 'red'
  | 'teal'
  | 'yellow';

type SubjectHue =
  | 'blue'
  | 'cyan'
  | 'green'
  | 'orange'
  | 'pink'
  | 'purple'
  | 'red'
  | 'teal'
  | 'yellow';

type Subject = {
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  variant: CardVariant;
  hue: SubjectHue;
  name: Bi;
  subtitle: Bi;
  desc: Bi;
  badge: Bi;
  badgeVariant: 'neutral' | 'success';
  href?: string;
};

const SUBJECTS: Subject[] = [
  {
    icon: BookOpenIcon,
    variant: 'blue',
    hue: 'blue',
    name: {zh: '语文', en: 'Chinese'},
    subtitle: {zh: 'Chinese', en: '语文'},
    desc: {
      zh: '拼音识字、古诗词、阅读理解与看图表达。',
      en: 'Pinyin, characters, classic poems and reading.',
    },
    badge: {zh: '进入', en: 'Open'},
    badgeVariant: 'success',
    href: '#/chinese',
  },
  {
    icon: CalculatorIcon,
    variant: 'yellow',
    hue: 'yellow',
    name: {zh: '数学', en: 'Math'},
    subtitle: {zh: 'Math', en: '数学'},
    desc: {
      zh: '口算冲关、图形认知、逻辑思维小游戏。',
      en: 'Mental math, shapes and logic games.',
    },
    badge: {zh: '进入', en: 'Open'},
    badgeVariant: 'success',
    href: '#/math',
  },
  {
    icon: LanguageIcon,
    variant: 'green',
    hue: 'green',
    name: {zh: '英语', en: 'English'},
    subtitle: {zh: 'English', en: '英语'},
    desc: {
      zh: '字母与自然拼读、单词卡片、绘本跟读。',
      en: 'Letters, phonics, word cards and stories.',
    },
    badge: {zh: '规划中', en: 'Planned'},
    badgeVariant: 'neutral',
  },
  {
    icon: BeakerIcon,
    variant: 'cyan',
    hue: 'cyan',
    name: {zh: '科学', en: 'Science'},
    subtitle: {zh: 'Science', en: '科学'},
    desc: {
      zh: '身边的自然、动手小实验、观察与提问。',
      en: 'Nature around us, mini experiments, asking why.',
    },
    badge: {zh: '规划中', en: 'Planned'},
    badgeVariant: 'neutral',
  },
  {
    icon: CpuChipIcon,
    variant: 'purple',
    hue: 'purple',
    name: {zh: 'AI', en: 'AI'},
    subtitle: {zh: 'AI', en: 'AI'},
    desc: {
      zh: '认识 AI 是什么，学会和 AI 一起学习与创造。',
      en: 'What AI is, and how to learn and create with it.',
    },
    badge: {zh: '规划中', en: 'Planned'},
    badgeVariant: 'neutral',
  },
  {
    icon: CodeBracketIcon,
    variant: 'teal',
    hue: 'teal',
    name: {zh: '少儿编程', en: 'Coding'},
    subtitle: {zh: 'Coding', en: '编程'},
    desc: {
      zh: '图形化编程启蒙，做出自己的小动画和小游戏。',
      en: 'Block-based coding: make your own animations and games.',
    },
    badge: {zh: '进入', en: 'Open'},
    badgeVariant: 'success',
    href: '#/coding',
  },
  {
    icon: SparklesIcon,
    variant: 'pink',
    hue: 'pink',
    name: {zh: '更多精彩', en: 'And more'},
    subtitle: {zh: 'More', en: '更多'},
    desc: {
      zh: '美术、音乐……慢慢生长的新科目。',
      en: 'Art, music, and more subjects growing soon.',
    },
    badge: {zh: '规划中', en: 'Planned'},
    badgeVariant: 'neutral',
  },
];

function SubjectCard({
  subject,
  reveal,
}: {
  subject: Subject;
  reveal: {className: string; style: CSSProperties};
}) {
  const {t} = useI18n();
  const content = (
    <VStack gap={2} align="start">
      <HStack gap={2} vAlign="center">
        <Icon icon={subject.icon} size="lg" color={subject.hue} />
        <Heading level={3}>{t(subject.name)}</Heading>
      </HStack>
      <Text type="body" color="secondary">
        {t(subject.subtitle)}
      </Text>
      <Text type="body" color="secondary">
        {t(subject.desc)}
      </Text>
      <Badge variant={subject.badgeVariant} label={t(subject.badge)} />
    </VStack>
  );

  return subject.href ? (
    <ClickableCard
      label={t({
        zh: `进入${subject.name.zh}`,
        en: `Open ${subject.name.en}`,
      })}
      href={subject.href}
      variant={subject.variant}
      className={`kuibu-lift ${reveal.className}`}
      style={reveal.style}
    >
      {content}
    </ClickableCard>
  ) : (
    <Card
      variant={subject.variant}
      className={`kuibu-lift ${reveal.className}`}
      style={reveal.style}
    >
      {content}
    </Card>
  );
}

export function Subjects() {
  const {t} = useI18n();
  // #074: heading, blurb and cards rise in as the section scrolls into view.
  const {ref, shown} = useReveal<HTMLDivElement>();

  return (
    <Section id="subjects" variant="transparent" padding={0} paddingInline={6}>
      <VStack ref={ref} gap={5} hAlign="center">
        <VStack {...revealProps(shown, 0)} gap={2} hAlign="center">
          <Heading level={2} justify="center" textWrap="balance">
            {t({zh: '科目', en: 'What will you learn?'})}
          </Heading>
          <Text type="body" color="secondary" justify="center" textWrap="balance">
            {t({
              zh: '从跬步诗词、口算小游戏以及 Scratch 少儿编程开始。更多科目会一点点长出来。',
              en: 'Starting with Kuibu poetry, a mental-math game and Scratch coding for kids. More subjects are on the way.',
            })}
          </Text>
        </VStack>
        <Grid
          columns={{minWidth: 250, max: 3}}
          gap={3}
          width="100%"
          justify="stretch"
          align="stretch"
        >
          {SUBJECTS.map((subject, i) => (
            <SubjectCard
              key={subject.subtitle.en}
              subject={subject}
              reveal={revealProps(shown, 0.08 * (i + 1))}
            />
          ))}
        </Grid>
      </VStack>
    </Section>
  );
}
