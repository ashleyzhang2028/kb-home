import {useEffect, useRef, useState} from 'react';
import {VStack, HStack} from '@astryxdesign/core/Layout';
import {Text, Heading} from '@astryxdesign/core/Text';
import {Button} from '@astryxdesign/core/Button';
import {Badge} from '@astryxdesign/core/Badge';
import {Card} from '@astryxdesign/core/Card';
import {Icon} from '@astryxdesign/core/Icon';
import {Section} from '@astryxdesign/core/Section';
import {
  ArrowPathIcon,
  ArrowUturnLeftIcon,
  CheckCircleIcon,
  LightBulbIcon,
  QuestionMarkCircleIcon,
} from '@heroicons/react/24/outline';
import {
  OPS,
  drawRound,
  hintStep,
  isTwentyFour,
  merge,
  type Fraction,
  type Op,
} from '../data/game24';
import {useI18n} from '../i18n';
import {useReveal, revealProps} from '../useReveal';
import {readNumber} from '../storage';
import {saveProgress} from '../cloud/progress';
import {Celebration} from './Celebration';
import {playClick, playCorrect, playWin, playWrong, startTrackBgm, stopTrackBgm} from '../audio';

type Working = {value: Fraction; label: string};
type Step = {
  expr: string;
  /** Working list BEFORE this merge (for undo). */
  snapshot: Working[];
};

function fmt(f: Fraction): string {
  if (f.den === 1) return String(f.num);
  return `${f.num}/${f.den}`;
}

export function Game24() {
  const {t} = useI18n();
  const {ref, shown} = useReveal<HTMLDivElement>();
  const [numbers, setNumbers] = useState<number[]>(() => drawRound());
  const [working, setWorking] = useState<Working[]>(() =>
    numbers.map((x) => ({value: {num: x, den: 1}, label: String(x)})),
  );
  const [first, setFirst] = useState<number | null>(null);
  const [second, setSecond] = useState<number | null>(null);
  const [steps, setSteps] = useState<Step[]>([]);
  const [won, setWon] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [solved, setSolved] = useState<number>(() => readNumber('kuibu.g24.solved') ?? 0);
  const [showRules, setShowRules] = useState(false);
  const workingRef = useRef<Working[]>(working);

  function newRound() {
    const nums = drawRound();
    setNumbers(nums);
    const fresh = nums.map((x) => ({value: {num: x, den: 1}, label: String(x)}));
    setWorking(fresh);
    workingRef.current = fresh;
    setFirst(null);
    setSecond(null);
    setSteps([]);
    setWon(false);
    setError(null);
  }

  useEffect(() => {
    startTrackBgm();
    return () => stopTrackBgm();
  }, []);

  function pick(i: number) {
    if (won) return;
    setError(null);
    if (first === i) {
      setFirst(null);
      playClick();
      return;
    }
    if (second === i) {
      setSecond(null);
      playClick();
      return;
    }
    if (first === null) {
      setFirst(i);
      playClick();
      return;
    }
    if (second === null) {
      setSecond(i);
      playClick();
      return;
    }
    // Both slots full: the tap replaces the second choice.
    setSecond(i);
    playClick();
  }

  function commitMerge(i: number, j: number, op: Op) {
    if (won) return;
    const a = workingRef.current[i];
    const b = workingRef.current[j];
    if (!a || !b) return;
    const {value, ok} = merge(a.value, op, b.value);
    if (!ok) {
      setError(t({zh: '不能除以 0。', en: 'Cannot divide by 0.'}));
      playWrong();
      return;
    }
    const label = `${a.label} ${op} ${b.label}`;
    const snapshot = workingRef.current.map((w) => ({...w}));
    const next = workingRef.current
      .map((w, k) => (k === i ? {value, label} : w))
      .filter((_, k) => k !== j);
    workingRef.current = next;
    setWorking(next);
    setSteps((s) => [...s, {expr: `${label} = ${fmt(value)}`, snapshot}]);
    setFirst(null);
    setSecond(null);
    setError(null);
    if (isTwentyFour(value) && next.length === 1) {
      setWon(true);
      const nextSolved = solved + 1;
      setSolved(nextSolved);
      saveProgress('kuibu.g24.solved', String(nextSolved));
      playWin();
    } else {
      playCorrect();
    }
  }

  function applyOp(op: Op) {
    if (first === null || second === null) return;
    commitMerge(first, second, op);
  }

  /** Play one correct merge from the current working list. */
  function hint() {
    if (won) return;
    const step = hintStep(workingRef.current.map((w) => w.value));
    if (!step) {
      setError(
        t({
          zh: '这条路走不通了，撤销几步再试试。',
          en: 'This path is stuck — undo a few steps and try again.',
        }),
      );
      playWrong();
      return;
    }
    commitMerge(step.i, step.j, step.op);
  }

  function undo() {
    if (!steps.length || won) return;
    const last = steps[steps.length - 1];
    setSteps((s) => s.slice(0, -1));
    workingRef.current = last.snapshot;
    setWorking(last.snapshot);
    setFirst(null);
    setSecond(null);
    setError(null);
    playClick();
  }

  const oneLeft = working.length === 1;

  return (
    <Section variant="transparent" padding={0} paddingInline={6}>
      <VStack ref={ref} gap={5} hAlign="center">
        <VStack {...revealProps(shown, 0)} gap={2} hAlign="center">
          <Heading level={1} type="display-2" justify="center" className="kuibu-game-title">
            {t({zh: '24 点', en: 'Make 24'})}
          </Heading>
          <Text type="body" color="secondary" justify="center" textWrap="balance">
            {t({
              zh: '用 + − × ÷ 把四个数算成 24。先点两个数，再点运算符号。',
              en: 'Turn four numbers into 24 with + − × ÷. Tap two numbers, then an operation.',
            })}
          </Text>
        </VStack>

        <HStack gap={2} vAlign="center">
          <Badge
            variant="blue"
            label={t({
              zh: `已解出 ${solved} 题`,
              en: `${solved} solved`,
            })}
          />
        </HStack>

        {won ? (
          <Badge
            className="kuibu-pop"
            variant="success"
            icon={<Icon icon={CheckCircleIcon} size="sm" color="inherit" />}
            label={t({
              zh: '太棒了，正好 24！',
              en: 'Amazing — exactly 24!',
            })}
          />
        ) : null}

        <Card variant="muted" width="100%" maxWidth={520}>
          <VStack gap={4} hAlign="center" width="100%">
            {/* Current numbers */}
            <HStack gap={2} wrap="wrap" hAlign="center" justify="center">
              {working.map((w, i) => (
                <button
                  key={`${i}-${w.label}`}
                  type="button"
                  className={`kuibu-g24-tile ${
                    first === i || second === i ? 'kuibu-g24-active' : ''
                  }`}
                  style={{fontSize: w.label.length > 3 ? 16 : 24}}
                  aria-label={t({zh: `数字 ${w.label}`, en: `number ${w.label}`})}
                  aria-pressed={first === i || second === i}
                  onClick={() => pick(i)}
                  disabled={won}>
                  {w.label}
                </button>
              ))}
            </HStack>

            {/* Operations */}
            {!won ? (
              <HStack gap={2} wrap="wrap" hAlign="center" justify="center">
                {OPS.map((op) => (
                  <Button
                    key={op}
                    size="md"
                    variant="primary"
                    isDisabled={first === null || second === null}
                    label={op}
                    onClick={() => applyOp(op)}
                  />
                ))}
              </HStack>
            ) : null}

            {error ? (
              <Text type="body" color="secondary" role="status">
                {error}
              </Text>
            ) : null}

            {/* Expression history */}
            {steps.length ? (
              <Text
                type="body"
                color="secondary"
                className="kuibu-g24-result"
                justify="center"
                textWrap="balance">
                {steps.map((s) => s.expr).join('；')}
              </Text>
            ) : null}

            <HStack gap={2} wrap="wrap" vAlign="center" hAlign="center" justify="center">
              <Button
                size="sm"
                variant="secondary"
                isIconOnly
                isDisabled={!steps.length || won}
                icon={<Icon icon={ArrowUturnLeftIcon} size="sm" color="inherit" />}
                label={t({zh: '撤销一步', en: 'Undo'})}
                onClick={undo}
              />
              <Button
                size="sm"
                variant="ghost"
                icon={<Icon icon={ArrowPathIcon} size="sm" color="inherit" />}
                label={t({zh: '换一组', en: 'New numbers'})}
                onClick={newRound}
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
                  <Icon
                    icon={QuestionMarkCircleIcon}
                    size="sm"
                    color="inherit"
                  />
                }
                label={
                  showRules
                    ? t({zh: '隐藏玩法', en: 'Hide how to play'})
                    : t({zh: '查看玩法', en: 'Show how to play'})
                }
                aria-expanded={showRules}
                onClick={() => setShowRules((v) => !v)}
              />
              {won ? (
                <Button
                  variant="primary"
                  label={t({zh: '再来一局', en: 'Play another'})}
                  onClick={newRound}
                />
              ) : null}
            </HStack>

            {oneLeft && !won ? (
              <Text type="body" color="secondary" role="status">
                {t({
                  zh: '只剩一个数了，但不是 24 —— 撤销几步换条路。',
                  en: 'One number left, but not 24 — undo a few steps and try another path.',
                })}
              </Text>
            ) : null}
          </VStack>
        </Card>

        {showRules ? (
          <Card className="kuibu-rules kuibu-pop" width="100%" maxWidth={520}>
            <VStack gap={1.5} align="start">
              <Text type="body" color="secondary">
                {t({zh: '玩法', en: 'How to play'})}
              </Text>
              <Text type="body" color="secondary">
                1. {t({zh: '点选两个数字，再点一个运算符号，两数合并成结果。', en: 'Tap two numbers, then an operation — they merge into the result.'})}
              </Text>
              <Text type="body" color="secondary">
                2. {t({zh: '重复直到只剩一个数。正好是 24 就赢！', en: 'Repeat until one number remains. Exactly 24 wins!'})}
              </Text>
              <Text type="body" color="secondary">
                3. {t({zh: '中间出现分数也没关系，结果可以再继续算。', en: 'Fractions along the way are fine — keep calculating.'})}
              </Text>
            </VStack>
          </Card>
        ) : null}
      </VStack>
      {won ? <Celebration /> : null}
    </Section>
  );
}

export default Game24;
