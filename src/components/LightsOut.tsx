import {useEffect, useRef, useState} from 'react';
import {VStack, HStack} from '@astryxdesign/core/Layout';
import {Text, Heading} from '@astryxdesign/core/Text';
import {Button} from '@astryxdesign/core/Button';
import {Badge} from '@astryxdesign/core/Badge';
import {Card} from '@astryxdesign/core/Card';
import {Icon} from '@astryxdesign/core/Icon';
import {Section} from '@astryxdesign/core/Section';
import {
  SegmentedControl,
  SegmentedControlItem,
} from '@astryxdesign/core/SegmentedControl';
import {
  ArrowPathIcon,
  CheckCircleIcon,
  LightBulbIcon,
  QuestionMarkCircleIcon,
} from '@heroicons/react/24/outline';
import {
  LIGHTS_SIZES,
  generatePuzzle,
  isSolved,
  lightsOn,
  tap,
} from '../data/lightsout';
import {useI18n} from '../i18n';
import {useReveal, revealProps} from '../useReveal';
import {readNumber} from '../storage';
import {saveProgress} from '../cloud/progress';
import {Celebration} from './Celebration';
import {playClick, playWin, startTrackBgm, stopTrackBgm} from '../audio';

export function LightsOut() {
  const {t} = useI18n();
  const {ref, shown} = useReveal<HTMLDivElement>();
  const [sizeIdx, setSizeIdx] = useState<number>(() => {
    const saved = readNumber('kuibu.lights.size') ?? 0;
    return Math.max(0, Math.min(saved, LIGHTS_SIZES.length - 1));
  });
  const [game, setGame] = useState(() => generatePuzzle(LIGHTS_SIZES[0]));
  const [taps, setTaps] = useState(0);
  const [won, setWon] = useState(false);
  const [showRules, setShowRules] = useState(false);
  const [hinted, setHinted] = useState<string | null>(null);
  // Parity of the player's taps, so a hint can name a tap that still helps.
  const tapLog = useRef<Map<string, number>>(new Map());

  const size = LIGHTS_SIZES[sizeIdx];
  const n = size.n;
  const board = game.board;

  function newPuzzle() {
    setGame(generatePuzzle(size));
    setTaps(0);
    setWon(false);
    setHinted(null);
    tapLog.current.clear();
  }

  useEffect(() => {
    newPuzzle();
    saveProgress('kuibu.lights.size', String(sizeIdx));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sizeIdx]);

  useEffect(() => {
    startTrackBgm();
    return () => stopTrackBgm();
  }, []);

  function click(r: number, c: number, fromHint = false) {
    if (won) return;
    const next = tap(game.board, r, c);
    setGame({...game, board: next});
    setTaps((x) => x + 1);
    const key = `${r}-${c}`;
    tapLog.current.set(key, (tapLog.current.get(key) ?? 0) + 1);
    setHinted(fromHint ? key : null);
    playClick();
    if (isSolved(next)) {
      setWon(true);
      playWin();
    }
  }

  /** Press one cell that still belongs to the puzzle's solution. */
  function hint() {
    if (won) return;
    const counts = new Map<string, number>();
    for (const t of game.seed) {
      const key = `${t.r}-${t.c}`;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    for (const [key, count] of tapLog.current) {
      counts.set(key, (counts.get(key) ?? 0) + count);
    }
    const required = [...counts.entries()].filter(([, count]) => count % 2 === 1);
    if (!required.length) return;
    const [key] = required[Math.floor(Math.random() * required.length)];
    const [r, c] = key.split('-').map(Number);
    click(r, c, true);
  }

  const on = lightsOn(board);

  return (
    <Section variant="transparent" padding={0} paddingInline={6}>
      <VStack ref={ref} gap={5} hAlign="center">
        <VStack {...revealProps(shown, 0)} gap={2} hAlign="center">
          <Heading level={1} type="display-2" justify="center" className="kuibu-game-title">
            {t({zh: '点亮星星 Lights Out', en: 'Lights Out'})}
          </Heading>
          <Text type="body" color="secondary" justify="center" textWrap="balance">
            {t({
              zh: '点一个格子，它和上下左右的灯会一起亮或灭。把灯全部熄灭就赢！',
              en: 'Tapping a cell flips it and its neighbours. Turn every light off to win!',
            })}
          </Text>
        </VStack>

        <HStack gap={3} wrap="wrap" vAlign="center" hAlign="center" justify="center" width="100%">
          <SegmentedControl
            value={String(sizeIdx)}
            onChange={(v) => setSizeIdx(Number(v))}
            label={t({zh: '棋盘大小', en: 'Board size'})}
            size="sm">
            {LIGHTS_SIZES.map((s, i) => (
              <SegmentedControlItem
                key={s.label.en}
                value={String(i)}
                label={t(s.label)}
              />
            ))}
          </SegmentedControl>
          <Badge
            variant="blue"
            label={t({zh: `还亮着 ${on} 盏`, en: `${on} lights on`})}
          />
        </HStack>

        <VStack gap={3} width="100%" hAlign="center">
          <div
            className="kuibu-ls-board"
            role="group"
            aria-label={t({zh: '点灯棋盘', en: 'Lights Out board'})}
            style={{gridTemplateColumns: `repeat(${n}, 1fr)`}}>
            {board.map((row, r) =>
              row.map((v, c) => (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  data-hinted={hinted === r + '-' + c || undefined}
                  className={`kuibu-ls-cell ${v ? 'kuibu-ls-on' : ''}`}
                  aria-label={`R${r + 1}C${c + 1} ${
                    v
                      ? t({zh: '亮', en: 'on'})
                      : t({zh: '灭', en: 'off'})
                  }`}
                  aria-pressed={v}
                  onClick={() => click(r, c)}
                  disabled={won}
                />
              )),
            )}
          </div>

          <HStack gap={2} wrap="wrap" vAlign="center" hAlign="center" justify="center">
            <Badge
              variant="neutral"
              label={t({zh: `已点 ${taps} 次`, en: `${taps} taps`})}
            />
            <Button
              size="sm"
              variant="ghost"
              icon={<Icon icon={ArrowPathIcon} size="sm" color="inherit" />}
              label={t({zh: '换一局', en: 'New game'})}
              onClick={newPuzzle}
            />
            <Button
              size="sm"
              variant="secondary"
              isIconOnly
              className="kuibu-btn-idle"
              isDisabled={won}
              icon={<Icon icon={LightBulbIcon} size="sm" color="inherit" />}
              label={t({zh: '提示一步', en: 'Hint one step'})}
              onClick={hint}
            />
            <Button
              size="sm"
              variant="ghost"
              isIconOnly
              icon={
                <Icon icon={QuestionMarkCircleIcon} size="sm" color="inherit" />
              }
              label={
                showRules
                  ? t({zh: '隐藏提示', en: 'Hide tips'})
                  : t({zh: '查看提示', en: 'Show tips'})
              }
              aria-expanded={showRules}
              onClick={() => setShowRules((v) => !v)}
            />
            {won ? (
              <Button
                variant="primary"
                label={t({zh: '再来一局', en: 'Play another'})}
                onClick={newPuzzle}
              />
            ) : null}
          </HStack>
        </VStack>

        {showRules ? (
          <Card className="kuibu-rules kuibu-pop" width="100%" maxWidth={520}>
            <VStack gap={1.5} align="start">
              <Text type="body" color="secondary">
                {t({zh: '小提示', en: 'Tips'})}
              </Text>
              <Text type="body" color="secondary">
                1. {t({zh: '每一盏灯只受它自己和相邻四格的影响。', en: 'Each light is affected only by itself and its four neighbours.'})}
              </Text>
              <Text type="body" color="secondary">
                2. {t({zh: '点过的格子可以再点回去 —— 想想哪种顺序能全灭。', en: 'Taps cancel out — think about the order that turns everything off.'})}
              </Text>
            </VStack>
          </Card>
        ) : null}
      </VStack>
      {won ? <Celebration /> : null}
    </Section>
  );
}

export default LightsOut;
