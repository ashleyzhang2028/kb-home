import {useEffect, useRef, useState} from 'react';
import {VStack, HStack} from '@astryxdesign/core/Layout';
import {Grid} from '@astryxdesign/core/Grid';
import {Text, Heading} from '@astryxdesign/core/Text';
import {Button} from '@astryxdesign/core/Button';
import {Badge} from '@astryxdesign/core/Badge';
import {Card} from '@astryxdesign/core/Card';
import {Icon} from '@astryxdesign/core/Icon';
import {Section} from '@astryxdesign/core/Section';
import {SegmentedControl, SegmentedControlItem} from '@astryxdesign/core/SegmentedControl';
import {Selector} from '@astryxdesign/core/Selector';
import {
  ArrowPathIcon,
  CheckCircleIcon,
  ClockIcon,
  FireIcon,
  TrophyIcon,
} from '@heroicons/react/24/solid';
import {useI18n, type Bi} from '../i18n';
import {useReveal, revealProps} from '../useReveal';
import {readNumber} from '../storage';
import {saveProgress} from '../cloud/progress';
import {
  isSoundOn,
  playClick,
  playCorrect,
  playFinish,
  playStart,
  playTick,
  playWrong,
  startBgm,
  stopBgm,
} from '../audio';

const LEVEL_KEY = 'kuibu.math.level';
const SPRINT_SECONDS = 60;
const TICK_MS = 50;

type Question = {text: string; answer: number; options: number[]};
type Feedback = {kind: 'success' | 'error'; message: Bi} | null;
type Mode = 'practice' | 'sprint';

/** Progressive levels, matching the primary-and-middle-school arithmetic ladder. */
const LEVELS: {level: number; label: Bi}[] = [
  {level: 1, label: {zh: '10以内加减', en: '± within 10'}},
  {level: 2, label: {zh: '20以内·不进位', en: '±20, no carry'}},
  {level: 3, label: {zh: '20以内·进位退位', en: '±20, carry'}},
  {level: 4, label: {zh: '100以内·不进位', en: '±100, no carry'}},
  {level: 5, label: {zh: '100以内·进位退位', en: '±100, carry'}},
  {level: 6, label: {zh: '表内乘法', en: '× tables'}},
  {level: 7, label: {zh: '表内除法', en: '÷ tables'}},
];

const rand = (min: number, max: number) =>
  min + Math.floor(Math.random() * (max - min + 1));

/**
 * Random question generator per level:
 * 1  add/sub within 10
 * 2  add/sub within 20, no carrying/borrowing
 * 3  add/sub within 20, with carrying/borrowing
 * 4  add/sub within 100, no carrying/borrowing
 * 5  add/sub within 100, with carrying/borrowing
 * 6  multiplication table (2–9 × 2–9)
 * 7  division table (exact, within the tables)
 */
function makeQuestion(level: number): Question {
  let a: number;
  let b: number;
  let answer: number;
  let op: '+' | '−' | '×' | '÷';
  const plus = Math.random() < 0.5;

  switch (level) {
    case 2: {
      op = plus ? '+' : '−';
      if (plus) {
        a = 10 + rand(1, 8); // 11–18
        b = rand(1, 9 - (a % 10)); // no carry into the tens
      } else {
        a = rand(11, 19);
        b = Math.random() < 0.5 && a % 10 >= 2
          ? 10 + rand(1, a % 10) // same tens, no borrow
          : rand(1, a % 10); // single digit, no borrow
      }
      answer = plus ? a + b : a - b;
      break;
    }
    case 3: {
      op = plus ? '+' : '−';
      if (plus) {
        // two single digits that sum to 11–18 → carry
        a = rand(3, 9);
        b = rand(11 - a, 9);
      } else {
        // borrow: the units of b exceed the units of a
        a = rand(11, 18);
        b = rand((a % 10) + 1, 9);
      }
      answer = plus ? a + b : a - b;
      break;
    }
    case 4: {
      op = plus ? '+' : '−';
      if (plus) {
        const t1 = rand(1, 4);
        const u1 = rand(1, 8);
        const t2 = rand(1, 9 - t1); // tens stay below 10
        const u2 = rand(1, 9 - u1); // units stay below 10
        a = t1 * 10 + u1;
        b = t2 * 10 + u2;
      } else {
        const t1 = rand(2, 9);
        const u1 = rand(1, 8);
        const t2 = rand(1, t1 - 1); // b < a guaranteed
        const u2 = rand(1, u1); // no borrow
        a = t1 * 10 + u1;
        b = t2 * 10 + u2;
      }
      answer = plus ? a + b : a - b;
      break;
    }
    case 5: {
      op = plus ? '+' : '−';
      if (plus) {
        const t1 = rand(1, 7);
        const u1 = rand(1, 8);
        const t2 = rand(1, 8 - t1);
        const u2 = rand(10 - u1, 9); // units carry
        a = t1 * 10 + u1;
        b = t2 * 10 + u2;
      } else {
        const t1 = rand(2, 9);
        const u1 = rand(0, 8);
        const t2 = rand(1, t1 - 1); // b < a
        const u2 = rand(u1 + 1, 9); // units borrow
        a = t1 * 10 + u1;
        b = t2 * 10 + u2;
      }
      answer = plus ? a + b : a - b;
      break;
    }
    case 6: {
      op = '×';
      a = rand(2, 9);
      b = rand(2, 9);
      answer = a * b;
      break;
    }
    case 7: {
      op = '÷';
      b = rand(2, 9);
      answer = rand(2, 9); // the quotient
      a = b * answer; // exact division
      break;
    }
    default: {
      // level 1: add/sub within 10
      op = plus ? '+' : '−';
      if (plus) {
        a = rand(1, 9);
        b = rand(1, 10 - a);
      } else {
        a = rand(2, 10);
        b = rand(1, a - 1);
      }
      answer = plus ? a + b : a - b;
    }
  }

  const options = new Set<number>([answer]);
  while (options.size < 4) {
    const delta = 1 + Math.floor(Math.random() * 10);
    const candidate = Math.random() < 0.5 ? answer - delta : answer + delta;
    if (candidate >= 0 && candidate !== answer) options.add(candidate);
  }

  return {
    text: `${a} ${op} ${b}`,
    answer,
    options: [...options].sort(() => Math.random() - 0.5),
  };
}

export function MathTeaser() {
  const {t} = useI18n();
  // #074 entrance, staggered on mount when the page opens.
  const {ref, shown} = useReveal<HTMLDivElement>();
  const [level, setLevel] = useState<number>(() => readNumber(LEVEL_KEY) ?? 1);
  const [question, setQuestion] = useState<Question>(() => makeQuestion(1));
  const [streak, setStreak] = useState(0);
  const [best, setBest] = useState<number>(0);
  const [feedback, setFeedback] = useState<Feedback>(null);
  // The option tapped last that was wrong, plus an attempt counter so a
  // repeated wrong tap on the same option replays the shake.
  const [wrongPick, setWrongPick] = useState<{value: number; n: number} | null>(
    null,
  );
  // Increments on every answer so verdict/counter badges remount and their
  // pop replays for each new event.
  const [pulse, setPulse] = useState(0);
  const [mode, setMode] = useState<Mode>('practice');
  const [timeLeftMs, setTimeLeftMs] = useState<number | null>(null);
  const [solved, setSolved] = useState(0);
  const [sprintOver, setSprintOver] = useState(false);
  const [sprintBest, setSprintBest] = useState(0);

  const bestKey = `kuibu.math.best.l${level}`;
  const sprintKey = `kuibu.math.sprint.l${level}`;

  // Millisecond-precision clock refs for the sprint.
  const timerRef = useRef<number | null>(null);
  const sprintEndRef = useRef(0);
  const lastTickRef = useRef(SPRINT_SECONDS);
  const solvedRef = useRef(0);

  // Persist the chosen level; regenerate a question for it.
  useEffect(() => {
    saveProgress(LEVEL_KEY, String(level));
    setQuestion(makeQuestion(level));
    setStreak(0);
    setFeedback(null);
    setWrongPick(null);
    setBest(readNumber(`kuibu.math.best.l${level}`) ?? 0);
  }, [level]);

  // Keep the best streak for this level in localStorage — no account needed.
  useEffect(() => {
    saveProgress(bestKey, String(best));
  }, [best, bestKey]);

  // Leave nothing running when the page unmounts.
  useEffect(() => () => stopBgm(), []);

  function stopTimer() {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }

  function startPractice() {
    stopTimer();
    setMode('practice');
    setSprintOver(false);
    setTimeLeftMs(null);
    stopBgm();
    setStreak(0);
    solvedRef.current = 0;
    setSolved(0);
    setFeedback(null);
    setWrongPick(null);
    setQuestion(makeQuestion(level));
  }

  function startSprint() {
    stopTimer();
    setMode('sprint');
    setSprintOver(false);
    solvedRef.current = 0;
    setSolved(0);
    setStreak(0);
    setFeedback(null);
    setWrongPick(null);
    setSprintBest(readNumber(sprintKey) ?? 0);
    setQuestion(makeQuestion(level));
    sprintEndRef.current = performance.now() + SPRINT_SECONDS * 1000;
    lastTickRef.current = SPRINT_SECONDS;
    setTimeLeftMs(SPRINT_SECONDS * 1000);
    playStart();
    startBgm();
    timerRef.current = window.setInterval(() => {
      const remaining = sprintEndRef.current - performance.now();
      if (remaining <= 0) {
        setTimeLeftMs(0);
        endSprint();
      } else {
        setTimeLeftMs(remaining);
        const whole = Math.ceil(remaining / 1000);
        if (whole !== lastTickRef.current) {
          lastTickRef.current = whole;
          if (whole <= 5) playTick();
        }
      }
    }, TICK_MS);
  }

  function endSprint() {
    stopTimer();
    setTimeLeftMs(0);
    setSprintOver(true);
    stopBgm();
    playFinish();
    const record = Math.max(solvedRef.current, readNumber(sprintKey) ?? 0);
    saveProgress(sprintKey, String(record));
    setSprintBest(record);
  }

  function answer(value: number) {
    playClick();
    setPulse((p) => p + 1);
    if (value === question.answer) {
      const next = streak + 1;
      setStreak(next);
      if (next > best) setBest(next);
      if (mode === 'sprint') {
        solvedRef.current += 1;
        setSolved(solvedRef.current);
      }
      setFeedback({
        kind: 'success',
        message: {zh: '答对啦！继续！', en: 'Correct! Keep going!'},
      });
      setWrongPick(null);
      setQuestion(makeQuestion(level));
      playCorrect();
    } else {
      setStreak(0);
      setFeedback({
        kind: 'error',
        message: {zh: '差一点点，再试一次！', en: 'So close — try again!'},
      });
      setWrongPick({value, n: (wrongPick?.n ?? 0) + 1});
      if (mode === 'sprint') setQuestion(makeQuestion(level)); // keep the pace
      playWrong();
    }
  }

  function skip() {
    setQuestion(makeQuestion(level));
    setFeedback(null);
    setWrongPick(null);
  }

  const sprintRunning = mode === 'sprint' && !sprintOver;
  // The last five seconds: the clock badge turns red and pulses once a
  // second so the urgency reads before the ticks do.
  const urgent = sprintRunning && (timeLeftMs ?? 0) <= 5000;

  return (
    <Section
      variant="transparent"
      maxWidth={860}
      paddingBlock={6}
      paddingInline={0}
      style={{marginInline: 'auto'}}
    >
      <VStack ref={ref} gap={5} hAlign="center">
        <VStack {...revealProps(shown, 0)} gap={2} hAlign="center">
          <Heading level={1} type="display-2" justify="center" textWrap="balance" className="kuibu-game-title">
            {t({zh: '口算冲关', en: 'Mental Math Dash'})}
          </Heading>
        </VStack>

        {/* Mode + live counters */}
        <HStack gap={2} {...revealProps(shown, 0.15)} wrap="wrap" hAlign="center" justify="center">
          <Button
            size="sm"
            variant={mode === 'practice' ? 'primary' : 'secondary'}
            label={t({zh: '练习模式', en: 'Practice'})}
            onClick={startPractice}
          />
          <Button
            size="sm"
            variant={sprintRunning ? 'primary' : 'secondary'}
            label={t({zh: '60秒冲刺', en: '60s Sprint'})}
            onClick={startSprint}
          />
          {mode === 'sprint' ? (
            <>
              <Badge
                key="clock"
                variant={urgent ? 'error' : 'info'}
                className={urgent ? 'kuibu-urgent' : undefined}
                icon={<Icon icon={ClockIcon} size="sm" color="inherit" />}
                label={`${((timeLeftMs ?? 0) / 1000).toFixed(3)} s`}
              />
              <Badge
                key={`solved-${solved}`}
                variant="success"
                className="kuibu-pop"
                icon={<Icon icon={CheckCircleIcon} size="sm" color="inherit" />}
                label={t({zh: `已对 ${solved} 题`, en: `${solved} solved`})}
              />
            </>
          ) : null}
          <Badge
            key={`streak-${streak}`}
            variant="orange"
            className="kuibu-pop"
            icon={<Icon icon={FireIcon} size="sm" color="inherit" />}
            label={t({zh: `连对 ${streak} 题`, en: `Streak ${streak}`})}
          />
          <Badge
            variant="yellow"
            icon={<Icon icon={TrophyIcon} size="sm" color="inherit" />}
            label={t({zh: `最佳 ${best} 题`, en: `Best ${best}`})}
          />
        </HStack>

        {/* Parent settings: the arithmetic ladder */}
        <VStack {...revealProps(shown, 0.25)} gap={2} hAlign="center" width="100%">
          {/* Wide screens: the full ladder, all seven levels visible */}
          <VStack className="kuibu-levels-desktop" hAlign="center" width="100%">
            <SegmentedControl
              value={String(level)}
              onChange={(v) => setLevel(Number(v))}
              label={t({zh: '难度选择', en: 'Difficulty'})}
              size="sm"
            >
              {LEVELS.map((l) => (
                <SegmentedControlItem
                  key={l.level}
                  value={String(l.level)}
                  label={t(l.label)}
                />
              ))}
            </SegmentedControl>
          </VStack>
          {/* Phones: a compact dropdown with the same seven levels */}
          <VStack className="kuibu-levels-mobile" hAlign="center" width="100%">
            <Selector
              label={t({zh: '难度选择', en: 'Difficulty'})}
              isLabelHidden
              variant="secondary"
              size="sm"
              value={String(level)}
              onChange={(v) => {
                if (v !== null) setLevel(Number(v));
              }}
              options={LEVELS.map((l) => ({
                value: String(l.level),
                label: `${l.level} · ${t(l.label)}`,
              }))}
            />
          </VStack>
        </VStack>

        <Card
          width="100%"
          maxWidth={520}
          className={`kuibu-question-card ${revealProps(shown, 0.35).className}`}
          style={revealProps(shown, 0.35).style}>
          <VStack gap={4} hAlign="center" width="100%">
            {sprintOver ? (
              <VStack className="kuibu-settle" gap={4} hAlign="center" width="100%">
                <Heading level={2} type="display-2" justify="center">
                  {t({zh: '时间到！', en: "Time's up!"})}
                </Heading>
                <Badge
                  variant="success"
                  icon={<Icon icon={TrophyIcon} size="sm" color="inherit" />}
                  label={t({
                    zh: `本轮答对 ${solved} 题 · 最佳 ${sprintBest} 题`,
                    en: `${solved} solved this run · best ${sprintBest}`,
                  })}
                />
                <Button
                  variant="primary"
                  label={t({zh: '再来一次', en: 'Play again'})}
                  onClick={startSprint}
                />
              </VStack>
            ) : (
              <>
                <Heading
                  key={question.text}
                  level={2}
                  type="display-2"
                  justify="center"
                  className="kuibu-settle">
                  {question.text} = ?
                </Heading>
                <Grid columns={2} gap={2} width="100%">
                  {question.options.map((option, i) => (
                    <Button
                      key={`${option}-${wrongPick?.value === option ? wrongPick.n : 0}`}
                      size="lg"
                      variant="secondary"
                      label={String(option)}
                      className={`kuibu-option kuibu-option-${i} ${
                        wrongPick?.value === option ? 'kuibu-shake' : ''
                      }`.trimEnd()}
                      onClick={() => answer(option)}
                    />
                  ))}
                </Grid>
                {/* role="status": answer feedback is announced politely by
                    screen readers instead of only flashing visually. */}
                <div role="status">
                  {feedback ? (
                    <Badge
                      key={`fb-${pulse}`}
                      variant={feedback.kind}
                      className="kuibu-pop"
                      label={t(feedback.message)}
                    />
                  ) : null}
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  icon={<Icon icon={ArrowPathIcon} size="sm" color="inherit" />}
                  label={t({zh: '换题', en: 'New question'})}
                  onClick={skip}
                />
              </>
            )}
          </VStack>
        </Card>
      </VStack>
    </Section>
  );
}

export default MathTeaser;
