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
  BackspaceIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  LightBulbIcon,
  QuestionMarkCircleIcon,
} from '@heroicons/react/24/outline';
import {
  SUDOKU_SIZES,
  SUDOKU_LEVELS,
  checkBoard,
  generatePuzzle,
  boxOf,
  type Grid,
  type SudokuPuzzle,
} from '../data/sudoku';
import {useI18n, type Bi} from '../i18n';
import {useReveal, revealProps} from '../useReveal';
import {readNumber} from '../storage';
import {saveProgress} from '../cloud/progress';
import {Celebration} from './Celebration';
import {playClick, playWin, playWrong, startTrackBgm, stopTrackBgm} from '../audio';

type Move = {r: number; c: number; prev: number | null; next: number | null};
type Check = ReturnType<typeof checkBoard>;

export function SudokuPlay() {
  const {t} = useI18n();
  const {ref, shown} = useReveal<HTMLDivElement>();
  const [sizeIdx, setSizeIdx] = useState<number>(() => {
    const saved = readNumber('kuibu.sudoku.size') ?? 0;
    return Math.max(0, Math.min(saved, SUDOKU_SIZES.length - 1));
  });
  const [levelIdx, setLevelIdx] = useState<number>(() => {
    const saved = readNumber('kuibu.sudoku.level') ?? 0;
    return Math.max(0, Math.min(saved, SUDOKU_LEVELS.length - 1));
  });
  const [puzzle, setPuzzle] = useState<SudokuPuzzle>(() =>
    generatePuzzle(SUDOKU_SIZES[0], SUDOKU_LEVELS[0]),
  );
  const [board, setBoard] = useState<Grid>(() =>
    puzzle.board.map((row) => row.slice()),
  );
  const [selected, setSelected] = useState<{r: number; c: number} | null>(null);
  const [history, setHistory] = useState<Move[]>([]);
  const [redoStack, setRedoStack] = useState<Move[]>([]);
  const [result, setResult] = useState<Check | null>(null);
  const [celebrating, setCelebrating] = useState(false);
  const [submitSeq, setSubmitSeq] = useState(0);
  const [showRules, setShowRules] = useState(false);
  const [hinted, setHinted] = useState<Set<string>>(() => new Set());
  const boardRef = useRef<Grid>(board);

  const size = SUDOKU_SIZES[sizeIdx];
  const level = SUDOKU_LEVELS[levelIdx];

  function setBoardNext(next: Grid) {
    boardRef.current = next;
    setBoard(next);
  }

  function newPuzzle() {
    const p = generatePuzzle(size, level);
    setPuzzle(p);
    setBoardNext(p.board.map((row) => row.slice()));
    setSelected(null);
    setHistory([]);
    setRedoStack([]);
    setResult(null);
    setCelebrating(false);
    setHinted(new Set());
  }

  useEffect(() => {
    newPuzzle();
    saveProgress('kuibu.sudoku.size', String(sizeIdx));
    saveProgress('kuibu.sudoku.level', String(levelIdx));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sizeIdx, levelIdx]);

  useEffect(() => {
    startTrackBgm();
    return () => stopTrackBgm();
  }, []);

  function place(
    r: number,
    c: number,
    value: number | null,
    fromHint = false,
  ) {
    if (puzzle.givenMask[r][c] || celebrating) return;
    const prev = boardRef.current[r][c];
    if (prev === value) return;
    const move: Move = {r, c, prev, next: value};
    setBoardNext(
      boardRef.current.map((row, rr) =>
        row.map((v, cc) => (rr === r && cc === c ? value : v)),
      ),
    );
    setHistory((h) => [...h, move]);
    setRedoStack([]);
    setResult(null);
    if (!fromHint) {
      const key = `${r}-${c}`;
      setHinted((prevHinted) => {
        if (!prevHinted.has(key)) return prevHinted;
        const next = new Set(prevHinted);
        next.delete(key);
        return next;
      });
    }
    playClick();
  }

  /** Reveal one random empty cell from the unique solution. */
  function hint() {
    if (celebrating) return;
    const empties: [number, number][] = [];
    for (let r = 0; r < size.n; r++) {
      for (let c = 0; c < size.n; c++) {
        if (boardRef.current[r][c] === null && !puzzle.givenMask[r][c]) {
          empties.push([r, c]);
        }
      }
    }
    if (!empties.length) return;
    const [r, c] = empties[Math.floor(Math.random() * empties.length)];
    const value = puzzle.solution[r][c];
    if (value === null) return;
    place(r, c, value, true);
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
    const check = checkBoard(boardRef.current, size.n, size.boxW, size.boxH);
    setResult(check);
    setSubmitSeq((s) => s + 1);
    if (check.ok) {
      setCelebrating(true);
      playWin();
    } else {
      playWrong();
    }
  }

  // Desktop nicety: digits fill the selected cell, Backspace clears it.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!selected || celebrating) return;
      if (/^[1-9]$/.test(e.key)) {
        const v = Number(e.key);
        if (v <= size.n) place(selected.r, selected.c, v);
      } else if (e.key === 'Backspace' || e.key === 'Delete') {
        place(selected.r, selected.c, null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, celebrating, size.n]);

  const n = size.n;
  const boxesPerRow = n / size.boxW;
  const selValue =
    selected && result === null ? board[selected.r][selected.c] : null;
  const rules: Bi[] = [
    {zh: '每行、每列数字 1 到 ' + n + ' 各出现一次。', en: `Digits 1–${n} appear once in every row and column.`},
    {zh: `每个 ${size.boxW}×${size.boxH} 宫内也一样。`, en: `The same holds for every ${size.boxW}×${size.boxH} box.`},
  ];

  const cellBad = (r: number, c: number): boolean => {
    if (!result || result.ok) return false;
    const b = boxOf(r, c, size.boxW, size.boxH, boxesPerRow);
    return Boolean(result.badRows[r] || result.badCols[c] || result.badBoxes[b]);
  };

  return (
    <Section variant="transparent" padding={0} paddingInline={6}>
      <VStack ref={ref} gap={5} hAlign="center">
        <VStack {...revealProps(shown, 0)} gap={2} hAlign="center">
          <Heading level={1} type="display-2" justify="center" className="kuibu-game-title">
            {t({zh: '数独 Sudoku', en: 'Sudoku'})}
          </Heading>
        </VStack>

        <HStack gap={3} wrap="wrap" vAlign="center" hAlign="center" justify="center" width="100%">
          <SegmentedControl
            value={String(sizeIdx)}
            onChange={(v) => setSizeIdx(Number(v))}
            label={t({zh: '棋盘大小', en: 'Board size'})}
            size="sm">
            {SUDOKU_SIZES.map((s, i) => (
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
            {SUDOKU_LEVELS.map((l, i) => (
              <SegmentedControlItem
                key={l.label.en}
                value={String(i)}
                label={t(l.label)}
              />
            ))}
          </SegmentedControl>
        </HStack>

        {result ? (
          <Badge
            key={`result-${submitSeq}`}
            className="kuibu-pop"
            role="status"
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
                      zh: '品红格子违反了规则，改一改再提交。',
                      en: 'The magenta cells break a rule — fix and submit again.',
                    })
                  : t({zh: '还有空格没填满。', en: 'There are empty cells left.'})
            }
          />
        ) : null}

        <VStack gap={3} width="100%" hAlign="center">
          <div
            className="kuibu-sd-board"
            role="group"
            aria-label={t({zh: '数独棋盘', en: 'Sudoku board'})}
            style={{gridTemplateColumns: `repeat(${n}, 1fr)`}}>
            {/* Box separators: one continuous 2px line per 3×3 boundary —
                percentages account for the 2px padding and grid gaps. */}
            {Array.from({length: n / size.boxW - 1}, (_, i) => (
              <div
                key={`box-v-${i}`}
                aria-hidden="true"
                className="kuibu-sd-boxline kuibu-sd-boxline-v"
                style={{
                  left: `calc(${(i + 1) * size.boxW} * ((100% - ${(n - 1) * 1.5}px) / ${n} + 1.5px) - 1.5px)`,
                }}
              />
            ))}
            {Array.from({length: Math.ceil(n / size.boxH) - 1}, (_, i) => (
              <div
                key={`box-h-${i}`}
                aria-hidden="true"
                className="kuibu-sd-boxline kuibu-sd-boxline-h"
                style={{
                  top: `calc(${(i + 1) * size.boxH} * ((100% - ${(n - 1) * 1.5}px) / ${n} + 1.5px) - 1.5px)`,
                }}
              />
            ))}
            {board.map((row, r) =>
              row.map((v, c) => {
                const isSel = selected?.r === r && selected?.c === c;
                const same = v !== null && v === selValue && !isSel;
                return (
                  <button
                    key={`${r}-${c}`}
                    type="button"
                    data-hinted={hinted.has(r + '-' + c) || undefined}
                    className={`kuibu-sd-cell ${puzzle.givenMask[r][c] ? 'kuibu-sd-given' : ''} ${
                      isSel ? 'kuibu-sd-selected' : ''
                    } ${same ? 'kuibu-sd-same' : ''} ${
                      cellBad(r, c) ? 'kuibu-sd-bad' : ''
                    } ${celebrating ? 'kuibu-sd-shine' : ''}`}
                    style={
                      celebrating
                        ? ({'--shine-i': r * n + c, '--shine-step': `${Math.max(4, Math.round(500 / (n * n)))}ms`} as CSSProperties)
                        : undefined
                    }
                    aria-label={`R${r + 1}C${c + 1} ${
                      v === null
                        ? t({zh: '空', en: 'empty'})
                        : String(v)
                    }${puzzle.givenMask[r][c] ? ` ${t({zh: '提示格', en: 'given'})}` : ''}`}
                    onClick={() => {
                      if (puzzle.givenMask[r][c]) {
                        setSelected({r, c});
                        playClick();
                        return;
                      }
                      setSelected({r, c});
                      if (v !== null) place(r, c, null);
                    }}
                    disabled={celebrating}>
                    {v ?? ''}
                  </button>
                );
              }),
            )}
          </div>

          {/* Number pad */}
          <HStack gap={1.5} wrap="wrap" hAlign="center" justify="center" paddingBlock={2}>
            {Array.from({length: n}, (_, i) => i + 1).map((v) => (
              <Button
                key={v}
                size="sm"
                variant="secondary"
                className="kuibu-btn-idle"
                label={String(v)}
                isDisabled={celebrating || !selected}
                onClick={() => {
                  if (selected) place(selected.r, selected.c, v);
                }}
              />
            ))}
            <Button
              size="sm"
              variant="ghost"
              isIconOnly
              className="kuibu-btn-idle"
              isDisabled={celebrating || !selected}
              icon={<Icon icon={BackspaceIcon} size="sm" color="inherit" />}
              label={t({zh: '擦掉这个数字', en: 'Erase this number'})}
              onClick={() => {
                if (selected) place(selected.r, selected.c, null);
              }}
            />
          </HStack>

          <HStack gap={2} wrap="wrap" vAlign="center" hAlign="center" justify="center">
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
                celebrating || board.every((row) => row.every((v) => v !== null))
              }
              icon={<Icon icon={LightBulbIcon} size="sm" color="inherit" />}
              label={t({zh: '提示一格', en: 'Hint one cell'})}
              onClick={hint}
            />
            <Button
              variant="primary"
              isDisabled={celebrating}
              label={t({zh: '提交', en: 'Submit'})}
              onClick={submit}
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
                  ? t({zh: '隐藏规则', en: 'Hide rules'})
                  : t({zh: '查看规则', en: 'Show rules'})
              }
              aria-expanded={showRules}
              onClick={() => setShowRules((v) => !v)}
            />
          </HStack>
        </VStack>

        {showRules ? (
          <Card className="kuibu-rules kuibu-pop" width="100%" maxWidth={520}>
            <VStack gap={1.5} align="start">
              <Text type="body" color="secondary">
                {t({zh: '数独规则', en: 'Sudoku rules'})}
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
                zh: '太棒了！数独完成！',
                en: 'Amazing! Sudoku solved!',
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

export default SudokuPlay;
