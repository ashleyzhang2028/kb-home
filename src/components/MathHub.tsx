import type {ComponentType, CSSProperties, SVGProps} from 'react';
import {VStack, HStack} from '@astryxdesign/core/Layout';
import {Grid} from '@astryxdesign/core/Grid';
import {Text, Heading} from '@astryxdesign/core/Text';
import {Badge} from '@astryxdesign/core/Badge';
import {Card} from '@astryxdesign/core/Card';
import {ClickableCard} from '@astryxdesign/core/ClickableCard';
import {Icon} from '@astryxdesign/core/Icon';
import {Section} from '@astryxdesign/core/Section';
import {
  CalculatorIcon,
  CubeIcon,
  PuzzlePieceIcon,
  XCircleIcon,
} from '@heroicons/react/24/outline';
import {useI18n, type Bi} from '../i18n';
import {useReveal, revealProps} from '../useReveal';
type CardVariant = 'yellow' | 'purple' | 'green' | 'blue' | 'cyan' | 'pink' | 'teal' | 'orange';
type Hue = CardVariant;

type GameCardDef = {
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  variant: CardVariant;
  hue: Hue;
  name: Bi;
  desc: Bi;
  badge: Bi;
  badgeVariant: 'neutral' | 'success';
  href?: string;
};

const GAMES: GameCardDef[] = [
  {
    icon: CalculatorIcon,
    variant: 'yellow',
    hue: 'yellow',
    name: {zh: '口算冲关', en: 'Mental Math Dash'},
    desc: {
      zh: '加减乘混合口算，连续答对刷新纪录。',
      en: 'Mixed mental math — build your streak.',
    },
    badge: {zh: '进入', en: 'Open'},
    badgeVariant: 'success',
    href: '/math/dash',
  },
  {
    icon: XCircleIcon,
    variant: 'cyan',
    hue: 'cyan',
    name: {zh: 'Takuzu (Binary / Binairo)', en: 'Takuzu (Binary / Binairo)'},
    desc: {
      zh: '经典 Takuzu / Binary 谜题：行列成对、不许三连。',
      en: 'Classic Takuzu / Binary puzzle: balanced rows and columns.',
    },
    badge: {zh: '进入', en: 'Open'},
    badgeVariant: 'success',
    href: '/math/takuzu',
  },
  {
    icon: CubeIcon,
    variant: 'purple',
    hue: 'purple',
    name: {zh: '图形认知', en: 'Shapes'},
    desc: {
      zh: '认一认三角形、正方形和立体图形。',
      en: 'Spot triangles, squares and solids.',
    },
    badge: {zh: '规划中', en: 'Planned'},
    badgeVariant: 'neutral',
  },
  {
    icon: PuzzlePieceIcon,
    variant: 'green',
    hue: 'green',
    name: {zh: '逻辑推理', en: 'Logic'},
    desc: {
      zh: '找规律、排顺序、玩一玩推理小游戏。',
      en: 'Patterns, order and little puzzles.',
    },
    badge: {zh: '规划中', en: 'Planned'},
    badgeVariant: 'neutral',
  },
];

function GameCard({
  game,
  reveal,
}: {
  game: GameCardDef;
  reveal: {className: string; style: CSSProperties};
}) {
  const {t} = useI18n();
  const content = (
    <VStack gap={2} align="start">
      <HStack gap={2} vAlign="center">
        <Icon icon={game.icon} size="lg" color={game.hue} />
        {/* h2 semantics, h3 visuals: tokens pin the card-title scale so the
            level bump does not change the approved design. */}
        <Heading
          level={2}
          style={{
            fontSize: 'var(--text-heading-3-size)',
            lineHeight: 'var(--text-heading-3-leading)',
            fontWeight: 'var(--text-heading-3-weight)',
          }}>
          {t(game.name)}
        </Heading>
      </HStack>
      <Text type="body" color="secondary">
        {t(game.desc)}
      </Text>
      <Badge variant={game.badgeVariant} label={t(game.badge)} />
    </VStack>
  );

  return game.href ? (
    <ClickableCard
      label={t({zh: `进入${game.name.zh}`, en: `Open ${game.name.en}`})}
      href={game.href}
      variant={game.variant}
      className={`kuibu-lift ${reveal.className}`}
      style={reveal.style}
    >
      {content}
    </ClickableCard>
  ) : (
    <Card
      variant={game.variant}
      className={`kuibu-lift ${reveal.className}`}
      style={reveal.style}
    >
      {content}
    </Card>
  );
}

export function MathHub() {
  const {t} = useI18n();
  const {ref, shown} = useReveal<HTMLDivElement>();

  return (
    <Section variant="transparent" padding={0} paddingInline={6}>
      <VStack ref={ref} gap={5} hAlign="center">
        <VStack {...revealProps(shown, 0)} gap={2} hAlign="center">
          <HStack gap={2} vAlign="center" hAlign="center">
            <Icon icon={CalculatorIcon} size="lg" color="yellow" />
            <Heading level={1} type="display-2" justify="center">
              {t({zh: '数学乐园', en: 'Math Playground'})}
            </Heading>
          </HStack>
          <Text type="body" color="secondary" justify="center" textWrap="balance">
            {t({
              zh: '第一个游戏已经开门，更多玩法一点点长出来。',
              en: 'The first game is open — more are on the way.',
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
          {GAMES.map((game, i) => (
            <GameCard
              key={game.name.en}
              game={game}
              reveal={revealProps(shown, 0.08 * (i + 1))}
            />
          ))}
        </Grid>
      </VStack>
    </Section>
  );
}

export default MathHub;
