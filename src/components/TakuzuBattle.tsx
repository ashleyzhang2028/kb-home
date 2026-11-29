import {useEffect, useRef, useState, type CSSProperties} from 'react';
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
  ArrowUturnLeftIcon,
  ArrowUturnRightIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  LightBulbIcon,
  QuestionMarkCircleIcon,
  XCircleIcon,
} from '@heroicons/react/24/outline';
import {
  TAKUZU_SIZES,
  TAKUZU_LEVELS,
  checkBoard,
  generatePuzzle,
  type Grid,
  type Sym,
  type TakuzuPuzzle,
} from '../data/takuzu';
import {useI18n, type Bi} from '../i18n';
import {useReveal, revealProps} from '../useReveal';
import {readNumber} from '../storage';
import {saveProgress} from '../cloud/progress';
import {Celebration} from './Celebration';
import {
  playCircle,
  playClick,
  playCross,
  playWin,
  playWrong,
  startTrackBgm,
  stopTrackBgm,
} from '../audio';

type Move = {r: number; c: number; prev: Sym | null; next: Sym | null};
type Check = ReturnType<typeof checkBoard>;

const LETTERS = 'ABCDEFGHIJ'.split('');

export function TakuzuBattle() {
  const {t} = useI18n();
  const {ref, shown} = useReveal<HTMLDivElement>();
  const [sizeIdx, setSizeIdx] = useState<number>(() => {
    const saved = readNumber('kuibu.takuzu.size') ?? 0;
    return Math.max(0, Math.min(saved, TAKUZU_SIZES.length - 1));
  });
  const [levelIdx, setLevelIdx] = useState<number>(() => {
    const saved = readNumber('kuibu.takuzu.level') ?? 0;
    return Math.max(0, Math.min(saved, TAKUZU_LEVELS.length - 1));
  });
  const [puzzle, setPuzzle] = useState<TakuzuPuzzle>(() =>
    generatePuzzle(TAKUZU_SIZES[0], TAKUZU_LEVELS[0]),
  );
  const [board, setBoard] = useState<Grid>(() =>
    puzzle.board.map((row) => row.slice()),
  );
  const [history, setHistory] = useState<Move[]>([]);
  const [redoStack, setRedoStack] = useState<Move[]>([]);
  const [result, setResult] = useState<Check | null>(null);
  const [celebrating, setCelebrating] = useState(false);
  // Increments on every submit so the verdict badge remounts and its pop
  // replays for each attempt.
  const [submitSeq, setSubmitSeq] = useState(0);
  const [showRules, setShowRules] = useState(false);
  const [hinted, setHinted] = useState<Set<string>>(() => new Set());
  // Keep a synchronous copy of the board for click handling, so rapid
  // taps never race the state updates.
  const boardRef = useRef<Grid>(board);

  const size = TAKUZU_SIZES[sizeIdx];
  const level = TAKUZU_LEVELS[levelIdx];

  function setBoardNext(next: Grid) {
    boardRef.current = next;
    setBoard(next);
  }

  function newPuzzle() {
    const p = generatePuzzle(size, level);
    setPuzzle(p);
    setBoardNext(p.board.map((row) => row.slice()));
    setHistory([]);
    setRedoStack([]);
    setResult(null);
    setCelebrating(false);
    setHinted(new Set());
  }

  // New puzzle whenever the size or level changes.
  useEffect(() => {
    newPuzzle();
    saveProgress('kuibu.takuzu.size', String(sizeIdx));
    saveProgress('kuibu.takuzu.level', String(levelIdx));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sizeIdx, levelIdx]);

  // Ambient background track: starts on entry while sound is on, stops on
  // page leave or when the global sound is switched off.
  useEffect(() => {
    startTrackBgm();
    return () => stopTrackBgm();
  }, []);

  function commit(
    r: number,
    c: number,
    next: Sym | null,
    fromHint = false,
  ) {
    if (puzzle.givenMask[r][c] || celebrating) return;
    const prev = boardRef.current[r][c];
    if (prev === next) return;
    const move: Move = {r, c, prev, next};
    setBoardNext(
      boardRef.current.map((row, rr) =>
        row.map((v, cc) => (rr === r && cc === c ? next : v)),
      ),
    );
    setHistory((h) => [...h, move]);
    setRedoStack([]);
    setResult(null);
    if (!fromHint) {
      const key = `${r}-${c}`;
      setHinted((prevHinted) => {
        if (!prevHinted.has(key)) return prevHinted;
        const nextHinted = new Set(prevHinted);
        nextHinted.delete(key);
        return nextHinted;
      });
    }
    if (next === 'O') playCircle();
    else if (next === 'X') playCross();
    else playClick();
  }

  function place(r: number, c: number) {
    const prev = boardRef.current[r][c];
    const next: Sym | null = prev === null ? 'O' : prev === 'O' ? 'X' : null;
    commit(r, c, next);
  }

  /** Reveal one random empty cell from the unique solution. */
  function hint() {
    if (celebrating) return;
    const empties: [number, number][] = [];
    for (let r = 0; r < size.rows; r++) {
      for (let c = 0; c < size.cols; c++) {
        if (boardRef.current[r][c] === null && !puzzle.givenMask[r][c]) {
          empties.push([r, c]);
        }
      }
    }
    if (!empties.length) return;
    const [r, c] = empties[Math.floor(Math.random() * empties.length)];
    const value = puzzle.solution[r][c];
    if (!value) return;
    commit(r, c, value, true);
    setHinted((prev) => new Set(prev).add(`${r}-${c}`));
  }

  function undo() {
    if (!history.length) return;
    const m = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setRedoStack((r) => [...r, m]);
    setBoardNext(
      boardRef.current.map((row, rr) =>
        row.map((v, cc) => (rr === m.r && cc === m.c ? m.prev : v)),
      ),
    );
    setHinted((prev) => {
      const key = `${m.r}-${m.c}`;
      if (!prev.has(key)) return prev;
      const next = new Set(prev);
      next.delete(key);
      return next;
    });
    setResult(null);
    playClick();
  }

  function redo() {
    if (!redoStack.length) return;
    const m = redoStack[redoStack.length - 1];
    setRedoStack((r) => r.slice(0, -1));
    setHistory((h) => [...h, m]);
    setBoardNext(
      boardRef.current.map((row, rr) =>
        row.map((v, cc) => (rr === m.r && cc === m.c ? m.next : v)),
      ),
    );
    setHinted((prev) => {
      const key = `${m.r}-${m.c}`;
      if (!prev.has(key)) return prev;
      const next = new Set(prev);
      next.delete(key);
      return next;
    });
    setResult(null);
    playClick();
  }

  function submit() {
    const check = checkBoard(boardRef.current, size.rows, size.cols);
    setResult(check);
    setSubmitSeq((s) => s + 1);
    if (check.ok) {
      setCelebrating(true);
      playWin();
    } else {
      playWrong();
    }
  }

  const filled = board.every((row) => row.every((v) => v !== null));
  const letters = LETTERS.slice(0, size.cols);
  const rules: Bi[] = [
    {
      zh: '每行每列的 ⭕ 和 ❌ 数量相同。',
      en: 'Every row and column has the same number of ⭕ and ❌.',
    },
    {
      zh: '不能出现三个连续的 ⭕ 或 ❌。',
      en: 'No three identical symbols in a row.',
    },
    {
      zh: '任何两行、两列不能完全相同。',
      en: 'No two rows or columns are identical.',
    },
  ];

  return (
    <Section variant="transparent" padding={0} paddingInline={6}>
      <VStack ref={ref} gap={5} hAlign="center">
        <VStack {...revealProps(shown, 0)} gap={2} hAlign="center">
          <HStack gap={2} vAlign="center" hAlign="center">
            <Heading level={1} type="display-3" justify="center" className="kuibu-tk-title">
              {t({zh: 'Takuzu (Binary / Binairo)', en: 'Takuzu (Binary / Binairo)'})}
            </Heading>
          </HStack>
        </VStack>

        {/* Board size + level: two segmented controls in one row */}
        <HStack gap={3} wrap="wrap" vAlign="center" hAlign="center" justify="center" width="100%">
          <SegmentedControl
            value={String(sizeIdx)}
            onChange={(v) => setSizeIdx(Number(v))}
            label={t({zh: '棋盘大小', en: 'Board size'})}
            size="sm">
            {TAKUZU_SIZES.map((s, i) => (
              <SegmentedControlItem
                key={s.label.en}
                value={String(i)}
                label={t(s.label)}
              />
            ))}
          </SegmentedControl>
          <SegmentedControl
            value={String(levelIdx)}
            onChange={(v) => setLevelIdx(Number(v))}
            label={t({zh: '难度选择', en: 'Difficulty level'})}
            size="sm">
            {TAKUZU_LEVELS.map((l, i) => (
              <SegmentedControlItem
                key={l.label.en}
                value={String(i)}
                label={t(l.label)}
              />
            ))}
          </SegmentedControl>
        </HStack>

        {/* Result badge */}
        {result ? (
          <Badge
            key={`result-${submitSeq}`}
            className="kuibu-pop"
            variant={result.ok ? 'success' : result.complete ? 'error' : 'warning'}
            icon={
              <Icon
                icon={result.ok ? CheckCircleIcon : ExclamationTriangleIcon}
                size="sm"
                color="inherit"
              />
            }
            label={
              result.ok
                ? t({zh: '全部规则通过！', en: 'All rules passed!'})
                : result.complete
                  ? t({
                      zh: '有红色标出的行/列违反规则，改一改再提交。',
                      en: 'Red rows/columns break a rule — fix and submit again.',
                    })
                  : t({zh: '还有空格没填满。', en: 'There are empty cells left.'})
            }
          />
        ) : null}

        {/* Board */}
        {puzzle ? (
          <VStack gap={3} width="100%" hAlign="center">
            <div
              className="kuibu-tk-board"
              role="group"
              aria-label={t({zh: '游戏棋盘', en: 'Game board'})}>
              <div
                className="kuibu-tk-row"
                style={{
                  gridTemplateColumns: `var(--tk-label-w) repeat(${size.cols}, 1fr)`,
                }}>
                <span className="kuibu-tk-label" />
                {letters.map((L) => (
                  <span key={L} className="kuibu-tk-label">
                    {L}
                  </span>
                ))}
              </div>
              {board.map((row, r) => (
                <div
                  key={r}
                  className={`kuibu-tk-row ${result?.badRows[r] ? 'kuibu-tk-badrow' : ''} ${
                    celebrating ? 'kuibu-tk-shine' : ''
                  }`}
                  style={{
                    gridTemplateColumns: `var(--tk-label-w) repeat(${size.cols}, 1fr)`,
                    ...(celebrating
                      ? ({animationDelay: `${r * Math.round(400 / board.length)}ms`} as CSSProperties)
                      : {}),
                  }}>
                  <span className="kuibu-tk-label">{r + 1}</span>
                  {row.map((v, c) => (
                    <button
                      key={c}
                      type="button"
                      data-hinted={hinted.has(r + '-' + c) || undefined}
                      className={`kuibu-tk-cell ${
                        puzzle.givenMask[r][c] ? 'kuibu-tk-given' : ''
                      } ${result?.badCols[c] ? 'kuibu-tk-badcol' : ''}`}
                      data-value={v ?? ''}
                      aria-label={`${letters[c]}${r + 1} ${
                        v === 'O'
                          ? t({zh: '圆圈', en: 'circle'})
                          : v === 'X'
                            ? t({zh: '叉', en: 'cross'})
                            : t({zh: '空', en: 'empty'})
                      }`}
                      onClick={() => place(r, c)}>
                      {v ? (
                        <span key={v} className="kuibu-tk-sym" aria-hidden="true">
                          {v === 'O' ? '⭕' : '❌'}
                        </span>
                      ) : null}
                    </button>
                  ))}
                </div>
              ))}
            </div>

            {/* Controls */}
            <HStack
              gap={2}
              wrap="wrap"
              vAlign="center"
              hAlign="center"
              justify="center"
              paddingBlock={5}>
              <Button
                size="sm"
                variant="secondary"
                isIconOnly
                className="kuibu-btn-idle"
                isDisabled={!history.length}
                icon={<Icon icon={ArrowUturnLeftIcon} size="sm" color="inherit" />}
                label={t({zh: '撤销一步', en: 'Undo'})}
                onClick={undo}
              />
              <Button
                size="sm"
                variant="secondary"
                isIconOnly
                className="kuibu-btn-idle"
                isDisabled={!redoStack.length}
                icon={<Icon icon={ArrowUturnRightIcon} size="sm" color="inherit" />}
                label={t({zh: '重做一步', en: 'Redo'})}
                onClick={redo}
              />
              <Button
                size="sm"
                variant="ghost"
                icon={<Icon icon={ArrowPathIcon} size="sm" color="inherit" />}
                label={t({zh: '换题', en: 'New puzzle'})}
                onClick={newPuzzle}
              />
              <Button
                size="sm"
                variant="secondary"
                isIconOnly
                className="kuibu-btn-idle"
                isDisabled={
                  celebrating ||
                  board.every((row) => row.every((v) => v !== null))
                }
                icon={<Icon icon={LightBulbIcon} size="sm" color="inherit" />}
                label={t({zh: '提示一格', en: 'Hint one cell'})}
                onClick={hint}
              />
              <Button
                variant="primary"
                label={t({zh: '提交', en: 'Submit'})}
                onClick={submit}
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
                    ? t({zh: '隐藏规则', en: 'Hide rules'})
                    : t({zh: '查看规则', en: 'Show rules'})
                }
                aria-expanded={showRules}
                onClick={() => setShowRules((v) => !v)}
              />
            </HStack>
          </VStack>
        ) : null}

        {/* Rules */}
        {showRules ? (
          <Card className="kuibu-rules kuibu-pop" width="100%" maxWidth={520}>
            <VStack gap={1.5} align="start">
              <Text type="body" color="secondary">
                {t({zh: 'Takuzu / Binary 谜题', en: 'Takuzu / Binary puzzle'})}
              </Text>
              {rules.map((rule, i) => (
                <Text key={i} type="body" color="secondary">
                  {i + 1}. {t(rule)}
                </Text>
              ))}
            </VStack>
          </Card>
        ) : null}

        {celebrating ? (
          <>
            <Badge
              className="kuibu-pop"
              variant="success"
              icon={<Icon icon={CheckCircleIcon} size="sm" color="inherit" />}
              label={t({
                zh: '太棒了！全部规则通过！',
                en: 'Amazing! All rules passed!',
              })}
            />
            <Button
              variant="primary"
              label={t({zh: '再来一题', en: 'Play another'})}
              onClick={newPuzzle}
            />
          </>
        ) : null}
      </VStack>
      {celebrating ? <Celebration /> : null}
    </Section>
  );
}

export default TakuzuBattle;
