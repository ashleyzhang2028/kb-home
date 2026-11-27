import {useEffect, useState} from 'react';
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
} from '@heroicons/react/24/outline';
import {
  LIGHTS_SIZES,
  generateBoard,
  isSolved,
  lightsOn,
  tap,
  type LightsBoard,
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
  const [board, setBoard] = useState<LightsBoard>(() =>
    generateBoard(LIGHTS_SIZES[0]),
  );
  const [taps, setTaps] = useState(0);
  const [won, setWon] = useState(false);

  const size = LIGHTS_SIZES[sizeIdx];
  const n = size.n;

  function newPuzzle() {
    setBoard(generateBoard(size));
    setTaps(0);
    setWon(false);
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

  function click(r: number, c: number) {
    if (won) return;
    const next = tap(board, r, c);
    setBoard(next);
    setTaps((x) => x + 1);
    playClick();
    if (isSolved(next)) {
      setWon(true);
      playWin();
    }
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
            {won ? (
              <Button
                variant="primary"
                label={t({zh: '再来一局', en: 'Play another'})}
                onClick={newPuzzle}
              />
            ) : null}
          </HStack>
        </VStack>

        <Card variant="muted" width="100%" maxWidth={520} {...revealProps(shown, 0.25)}>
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
      </VStack>
      {won ? <Celebration /> : null}
    </Section>
  );
}

export default LightsOut;
