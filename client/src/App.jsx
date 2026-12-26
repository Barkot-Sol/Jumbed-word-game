import { useState, useRef, useEffect, useCallback, useId } from 'react';

const MODE_CONFIG = {
  timed: {
    label: 'Timed',
    desc: 'Beat the clock per word with speed & streak bonuses',
    duration: 20,
    isTimed: true
  },
  casual: {
    label: 'Casual',
    desc: 'Relaxed untimed play with Wordle-style letter checks',
    duration: null
  },
  endless: {
    label: 'Endless',
    desc: 'Nonstop run (+5s per solve, -5s per skip)',
    duration: null,
    isEndless: true
  }
};

const SEEN_WORDS_STORAGE_KEY = 'jumble_seen_words_v1';
const MAX_SEEN_WORDS = 500;

function SvgIcon({ children, size = 16, className = '' }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {children}
    </svg>
  );
}

const IconBulb = ({ size = 15 }) => (
  <SvgIcon size={size}>
    <path d="M9 18h6" />
    <path d="M10 22h4" />
    <path d="M15.09 14c.18-.98.65-1.74 1.41-2.5A4.65 4.65 0 0 0 18 8 6 6 0 0 0 6 8c0 1 .23 2.23 1.5 3.5A4.61 4.61 0 0 1 8.91 14" />
  </SvgIcon>
);

const IconBook = ({ size = 15 }) => (
  <SvgIcon size={size}>
    <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
  </SvgIcon>
);

const IconFirstLetter = ({ size = 15 }) => (
  <SvgIcon size={size}>
    <path d="M4 20h16" />
    <path d="m6 16 6-12 6 12" />
    <path d="M8 12h8" />
  </SvgIcon>
);

const IconSparkle = ({ size = 15 }) => (
  <SvgIcon size={size}>
    <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z" />
  </SvgIcon>
);

const IconCheck = ({ size = 14 }) => (
  <SvgIcon size={size}>
    <path d="M20 6 9 17l-5-5" />
  </SvgIcon>
);

const IconClose = ({ size = 18 }) => (
  <SvgIcon size={size}>
    <path d="M18 6 6 18" />
    <path d="m6 6 12 12" />
  </SvgIcon>
);

const IconClock = ({ size = 14 }) => (
  <SvgIcon size={size}>
    <circle cx="12" cy="12" r="10" />
    <polyline points="12 6 12 12 16 14" />
  </SvgIcon>
);

const IconSkip = ({ size = 14 }) => (
  <SvgIcon size={size}>
    <polygon points="5 4 15 12 5 20 5 4" />
    <line x1="19" x2="19" y1="5" y2="19" />
  </SvgIcon>
);

const IconStar = ({ size = 13 }) => (
  <svg
    aria-hidden="true"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="currentColor"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
  </svg>
);

const IconChart = ({ size = 15 }) => (
  <SvgIcon size={size}>
    <path d="M3 3v18h18" />
    <path d="M18 17V9" />
    <path d="M13 17V5" />
    <path d="M8 17v-3" />
  </SvgIcon>
);

const IconPanelToggle = ({ collapsed, size = 18 }) => (
  <SvgIcon size={size}>
    <rect width="18" height="18" x="3" y="3" rx="2" />
    <path d="M9 3v18" />
    {collapsed ? <path d="m14 9 3 3-3 3" /> : <path d="m16 9-3 3 3 3" />}
  </SvgIcon>
);

const IconLogOut = ({ size = 16 }) => (
  <SvgIcon size={size}>
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
    <polyline points="16 17 21 12 16 7" />
    <line x1="21" x2="9" y1="12" y2="12" />
  </SvgIcon>
);

const HERO_TILES = [
  { char: 'J', tone: 'emerald' },
  { char: 'U', tone: 'plum' },
  { char: 'M', tone: 'teal' },
  { char: 'B', tone: 'gold' },
  { char: 'L', tone: 'coral' },
  { char: 'E', tone: 'emerald' },
  { char: 'D', tone: 'plum' }
];

const TIMED_SUBMODES = [
  { id: 'speed', label: 'Speed (20s)', duration: 20 },
  { id: 'blitz', label: 'Blitz (10s)', duration: 10 },
  { id: '30', label: '30s', duration: 30 },
  { id: '60', label: '60s', duration: 60 },
  { id: 'custom', label: 'Custom', duration: null }
];

const DIFFICULTY_CONFIG = {
  easy: { label: 'Easy', desc: '4-6 letters', basePoints: 10, badgeClass: 'easy' },
  medium: { label: 'Medium', desc: '7-8 letters', basePoints: 12, badgeClass: 'medium' },
  hard: { label: 'Hard', desc: '9+ letters', basePoints: 15, badgeClass: 'hard' },
  random: { label: 'Random', desc: 'Mixed', basePoints: 12, badgeClass: 'random' }
};

const WORD_COUNT_OPTIONS = [
  { id: '10', label: '10', count: 10 },
  { id: '15', label: '15', count: 15 },
  { id: '20', label: '20', count: 20 },
  { id: 'custom', label: 'Custom', count: null }
];

function App() {
  const [gameStarted, setGameStarted] = useState(false);
  const [currentWord, setCurrentWord] = useState(null);
  const [userInput, setUserInput] = useState('');
  const [letters, setLetters] = useState([]);
  const [isWrong, setIsWrong] = useState(false);
  const [loading, setLoading] = useState(false);

  // Difficulty: 'easy' | 'medium' | 'hard' | 'random'
  const [difficulty, setDifficulty] = useState('random');

  // Hardcore difficulty setting (Strict inventory rules, available for all modes except casual)
  const [isHardcore, setIsHardcore] = useState(false);

  // Game Mode: 'timed' | 'casual' | 'endless'
  const [mode, setMode] = useState('timed');

  // Timed Mode Sub-mode Settings ('speed' | 'blitz' | '15' | '30' | '45' | '60' | 'custom')
  const [timedOption, setTimedOption] = useState('speed');
  const [customTimedSeconds, setCustomTimedSeconds] = useState(30);

  // Endless Mode Timer Settings ('untimed' | '60' | '120' | 'custom')
  const [endlessTimerOption, setEndlessTimerOption] = useState('60');
  const [customEndlessTime, setCustomEndlessTime] = useState(90);
  const [endlessInitialDuration, setEndlessInitialDuration] = useState(60);

  // Word Count Limits (for non-endless modes)
  const [wordCountOption, setWordCountOption] = useState('10');
  const [customWordCount, setCustomWordCount] = useState(10);

  // Round Progression Tracking
  const [currentWordNumber, setCurrentWordNumber] = useState(1);
  const [roundSolvedCount, setRoundSolvedCount] = useState(0);
  const [isRoundComplete, setIsRoundComplete] = useState(false);

  // Tries and Accuracy Tracking
  const [_currentWordTries, setCurrentWordTries] = useState(0);
  const [totalTries, setTotalTries] = useState(0);
  const [totalCorrectTries, setTotalCorrectTries] = useState(0);
  const [wordTriesHistory, setWordTriesHistory] = useState([]);
  const [showBreakdownModal, setShowBreakdownModal] = useState(false);

  // Hints State: category, definition, first-letter for current word
  const [hints, setHints] = useState({
    category: null,
    definition: null,
    'first-letter': null
  });
  const [loadingHint, setLoadingHint] = useState(null);

  // Locked letter indices (revealed by the "Reveal Letter" hint - locked for the current word, released on pass/skip/fail)
  const [lockedIndices, setLockedIndices] = useState([]);

  // Reveal Letter Hint: tracked per word for standard play (reverted back to 2 per word)
  const [wordRandomLettersUsed, setWordRandomLettersUsed] = useState(0);

  // Hardcore Session Limits: 3 skips total & limited hints for the entire run
  const [hardcoreSkipsLeft, setHardcoreSkipsLeft] = useState(3);
  const [hardcoreHintsLeft, setHardcoreHintsLeft] = useState({
    category: 1,
    definition: 1,
    'first-letter': 1,
    'random-letter': 1
  });

  // Countdown Timer
  const [timeLeft, setTimeLeft] = useState(20);
  const [isTimeUp, setIsTimeUp] = useState(false);
  const [revealedAnswer, setRevealedAnswer] = useState(null);

  // Score & Streak tracking (Individual streak & best streak per mode/submode; casual mode has no streaks)
  const [score, setScore] = useState(0);
  const [streaks, setStreaks] = useState({
    speed: 0,
    blitz: 0,
    custom_timed: 0,
    endless: 0
  });
  const [bestStreaks, setBestStreaks] = useState(() => {
    const saved = localStorage.getItem('jumble_best_streaks_v2');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Failed to parse best streaks:', e);
      }
    }
    const legacyBest = parseInt(localStorage.getItem('jumble_best_streak') || '0', 10);
    return {
      speed: legacyBest,
      blitz: 0,
      custom_timed: 0,
      endless: 0
    };
  });
  const [highScores, setHighScores] = useState(() => {
    const saved = localStorage.getItem('jumble_high_scores_v2');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Failed to parse high scores:', e);
      }
    }
    const legacyHigh = parseInt(localStorage.getItem('jumble_high_score') || '0', 10);
    return {
      speed: legacyHigh,
      blitz: 0,
      custom_timed: 0,
      casual: 0,
      endless: 0
    };
  });

  // Key used for per-mode/submode streaks and high scores
  const activeStatsKey =
    mode === 'timed'
      ? timedOption === 'speed'
        ? 'speed'
        : timedOption === 'blitz'
          ? 'blitz'
          : 'custom_timed'
      : mode;

  const currentStreak = mode === 'casual' ? 0 : (streaks[activeStatsKey] || 0);
  const currentBestStreak = mode === 'casual' ? 0 : (bestStreaks[activeStatsKey] || 0);
  const currentHighScore = highScores[activeStatsKey] || 0;

  // Non-blocking quick feedback
  const [successToast, setSuccessToast] = useState(null);
  const [isInputFlashing, setIsInputFlashing] = useState(false);
  const [streakBrokenNotice, setStreakBrokenNotice] = useState(false);
  const [skipPenaltyNotice, setSkipPenaltyNotice] = useState(false);

  // Collapsible Left Mode Sidebar & Responsive Overlay Drawer + Hints Pop-Out
  const [isMenuCollapsed, setIsMenuCollapsed] = useState(false);
  const [isCompactViewport, setIsCompactViewport] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 820px)').matches : false
  );
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);
  const [showHintsPopout, setShowHintsPopout] = useState(false);

  // Quit confirmation & clock pause state
  const [showQuitModal, setShowQuitModal] = useState(false);

  const inputRef = useRef(null);
  const arenaCardRef = useRef(null);
  const wordleRowRef = useRef(null);
  const lastCenteredWordKeyRef = useRef(null);
  const pendingHintRecenterRef = useRef(false);
  const recenterTimeoutRef = useRef(null);
  const boxRefs = useRef([]);
  const quitDialogRef = useRef(null);
  const breakdownDialogRef = useRef(null);
  const breakdownPressedOutsideRef = useRef(false);
  const hintsDialogRef = useRef(null);
  const hintsPressedOutsideRef = useRef(false);
  const timedCustomId = useId();
  const endlessCustomId = useId();
  const wordCountCustomId = useId();
  const sidebarContentId = useId();
  const modeDrawerId = useId();
  const timerRef = useRef(null);
  const endTimeRef = useRef(null);
  const pausedRemainingMsRef = useRef(null);
  const toastTimeoutRef = useRef(null);
  const currentWordRef = useRef(null);
  const currentWordTriesRef = useRef(0);
  const currentWordNumberRef = useRef(1);
  const seenWordsRef = useRef(null);
  if (seenWordsRef.current === null) {
    let initial = [];
    if (typeof window !== 'undefined') {
      try {
        const saved = sessionStorage.getItem(SEEN_WORDS_STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) {
            initial = parsed
              .filter((w) => typeof w === 'string' && w.trim())
              .map((w) => w.trim().toLowerCase())
              .slice(-MAX_SEEN_WORDS);
          }
        }
      } catch {
        // Ignore corrupt sessionStorage
      }
    }
    seenWordsRef.current = initial;
  }
  const lettersRef = useRef([]);

  const recordSeenWord = useCallback((answer) => {
    const clean = (answer || '').trim().toLowerCase();
    if (!clean) return;
    const filtered = seenWordsRef.current.filter((w) => w !== clean);
    filtered.push(clean);
    if (filtered.length > MAX_SEEN_WORDS) {
      filtered.splice(0, filtered.length - MAX_SEEN_WORDS);
    }
    seenWordsRef.current = filtered;
    try {
      sessionStorage.setItem(SEEN_WORDS_STORAGE_KEY, JSON.stringify(filtered));
    } catch {
      // Ignore storage quota/availability errors
    }
  }, []);
  const lockedIndicesRef = useRef([]);
  const wordRandomLettersUsedRef = useRef(0);

  // Synchronized setters to prevent stale-closure / rapid-click race conditions on letters & locks
  const updateLetters = useCallback((nextLetters) => {
    lettersRef.current = nextLetters;
    setLetters(nextLetters);
    setUserInput(nextLetters.join(''));
  }, []);

  const updateLockedIndices = useCallback((nextLocked) => {
    lockedIndicesRef.current = nextLocked;
    setLockedIndices(nextLocked);
  }, []);

  const updateWordRandomLettersUsed = useCallback((nextCount) => {
    wordRandomLettersUsedRef.current = nextCount;
    setWordRandomLettersUsed(nextCount);
  }, []);

  // Overall accuracy based on total correct answers vs total submitted tries
  const accuracyPercent = totalTries > 0 ? Math.round((totalCorrectTries / totalTries) * 100) : 0;

  // Effective round target word count
  const isEndlessMode = mode === 'endless';
  const isEndlessTimed = isEndlessMode && endlessTimerOption !== 'untimed';
  const targetWordsCount = isEndlessMode
    ? Infinity
    : wordCountOption === 'custom'
      ? Math.max(3, parseInt(customWordCount, 10) || 3)
      : parseInt(wordCountOption, 10) || 10;

  // Timed Mode per-word duration (Speed 20s, Blitz 10s, presets, or Custom 5-300s)
  const getTimedDuration = useCallback(
    (option = timedOption) => {
      if (option === 'speed') return 20;
      if (option === 'blitz') return 10;
      if (option === 'custom') {
        return Math.max(5, Math.min(300, parseInt(customTimedSeconds, 10) || 30));
      }
      return parseInt(option, 10) || 30;
    },
    [timedOption, customTimedSeconds]
  );

  // Initial duration for endless timed mode
  const getEndlessInitialDuration = useCallback(() => {
    if (endlessTimerOption === '60') return 60;
    if (endlessTimerOption === '120') return 120;
    if (endlessTimerOption === 'custom') {
      return Math.max(5, parseInt(customEndlessTime, 10) || 60);
    }
    return null;
  }, [endlessTimerOption, customEndlessTime]);

  // Active duration for timer based on mode
  const getActiveDuration = useCallback(
    (targetMode = mode) => {
      if (targetMode === 'endless') {
        return endlessTimerOption !== 'untimed' ? getEndlessInitialDuration() : null;
      }
      if (targetMode === 'timed') {
        return getTimedDuration();
      }
      return MODE_CONFIG[targetMode]?.duration || null;
    },
    [mode, endlessTimerOption, getEndlessInitialDuration, getTimedDuration]
  );

  // Green check mark shown for all modes and difficulties unless in Hardcore mode
  const allowGreenCheck = !isHardcore;

  // Maximum reveal letter hints allowed per word for standard play (reverted back to 2)
  const maxRandomLettersForWord = 2;
  const maxHcRandomLetterHints = (difficulty === 'hard') ? 2 : 1;

  // Remaining reveal letter hints: strict run-scoped inventory in Hardcore; 2 per word in standard modes
  const randomLetterHintsLeft = isHardcore
    ? (hardcoreHintsLeft['random-letter'] !== undefined ? hardcoreHintsLeft['random-letter'] : maxHcRandomLetterHints)
    : Math.max(0, maxRandomLettersForWord - wordRandomLettersUsed);

  // Check if all non-first letters (indices 1..len-1) are already locked/revealed (index 0 is reserved for 1st Letter hint)
  const nonFirstTotal = Math.max(0, (currentWord?.answer?.length || 0) - 1);
  const lockedNonFirstCount = lockedIndices.filter((idx) => idx >= 1).length;
  const allLettersRevealed = Boolean(currentWord?.answer) && lockedNonFirstCount >= nonFirstTotal;

  // Disabled check for Reveal Letter hint
  const isRandomLetterDisabled = randomLetterHintsLeft <= 0 || allLettersRevealed;

  // User is locked in settings while a game is actively running
  const isLocked = gameStarted && !isTimeUp && !isRoundComplete;

  // Center the active game area on mobile/compact viewports (<= 1079px) using visualViewport
  // so the letter boxes stay centered even when the soft keyboard or below-game hints resize the page.
  const shouldCenterGameArea = useCallback(
    () =>
      isCompactViewport ||
      (typeof window !== 'undefined' && window.matchMedia('(max-width: 1079px)').matches),
    [isCompactViewport]
  );

  const performCenterScroll = useCallback(() => {
    const cardEl = arenaCardRef.current;
    const rowEl = wordleRowRef.current;
    if (!cardEl && !rowEl) return;

    const vv = typeof window !== 'undefined' ? window.visualViewport : null;
    const viewportHeight = vv ? vv.height : window.innerHeight;
    const viewportOffsetTop = vv ? vv.offsetTop : 0;

    const cardRect = cardEl?.getBoundingClientRect();
    const rowRect = rowEl?.getBoundingClientRect();
    const useCard = Boolean(cardRect && cardRect.height <= viewportHeight - 16);
    const rect = useCard ? cardRect : (rowRect || cardRect);
    if (!rect) return;

    const targetTopInDoc = rect.top + window.scrollY;
    const desiredScrollY = Math.max(
      0,
      targetTopInDoc - viewportOffsetTop - (viewportHeight - rect.height) / 2
    );

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({
      top: desiredScrollY,
      behavior: prefersReducedMotion ? 'auto' : 'smooth'
    });
  }, []);

  const centerGameArea = useCallback(() => {
    if (!shouldCenterGameArea()) return;
    performCenterScroll();

    // Re-center once after soft keyboard animation / hint card render settles
    if (recenterTimeoutRef.current) {
      clearTimeout(recenterTimeoutRef.current);
    }
    recenterTimeoutRef.current = setTimeout(() => {
      recenterTimeoutRef.current = null;
      performCenterScroll();
    }, 280);
  }, [shouldCenterGameArea, performCenterScroll]);

  useEffect(() => {
    return () => {
      if (recenterTimeoutRef.current) {
        clearTimeout(recenterTimeoutRef.current);
      }
    };
  }, []);

  // Helper to focus the current active/empty letter box (or the end of the word when full or requested)
  const focusActiveBox = useCallback((preferEnd = false, { preventScroll = false } = {}) => {
    if (!gameStarted || isTimeUp || isRoundComplete || showQuitModal) return;
    const currentLetters = lettersRef.current;
    const currentLocked = lockedIndicesRef.current;
    const emptyIndex = currentLetters.findIndex((l, idx) => !l && !currentLocked.includes(idx));

    let targetIdx = -1;
    if (emptyIndex !== -1 && !preferEnd) {
      targetIdx = emptyIndex;
    } else {
      // Find the last unlocked box (end of word)
      for (let i = currentLetters.length - 1; i >= 0; i--) {
        if (!currentLocked.includes(i)) {
          targetIdx = i;
          break;
        }
      }
      if (targetIdx === -1) {
        targetIdx = emptyIndex !== -1 ? emptyIndex : 0;
      }
    }

    const targetEl = boxRefs.current[targetIdx] || inputRef.current;
    if (targetEl) {
      targetEl.focus(preventScroll ? { preventScroll: true } : undefined);
      targetEl.select?.();
    }
  }, [gameStarted, isTimeUp, isRoundComplete, showQuitModal]);

  // Fetch word reveal when time runs out (Loss in timed mode)
  const handleTimeUp = useCallback(async (wordId) => {
    setIsTimeUp(true);
    setIsWrong(false);
    setShowHintsPopout(false);
    updateLockedIndices([]);
    updateWordRandomLettersUsed(0);
    endTimeRef.current = null;
    pausedRemainingMsRef.current = null;

    if (timerRef.current) {
      clearInterval(timerRef.current);
    }

    // Break active streak for current mode/submode (casual mode has no streak)
    if (mode !== 'casual') {
      setStreaks((prev) => {
        if ((prev[activeStatsKey] || 0) > 0) {
          setStreakBrokenNotice(true);
          setTimeout(() => setStreakBrokenNotice(false), 3000);
        }
        return { ...prev, [activeStatsKey]: 0 };
      });
    }

    let revealed = null;
    try {
      const res = await fetch('/api/words/reveal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: wordId })
      });
      if (res.ok) {
        const data = await res.json();
        revealed = data.answer;
        setRevealedAnswer(data.answer);
      }
    } catch (err) {
      console.error('Error revealing answer:', err);
    }

    // Record timed-out word into tries history
    const targetWord = currentWordRef.current;
    const triesCount = currentWordTriesRef.current;
    const wordNum = currentWordNumberRef.current;
    setWordTriesHistory((prev) => [
      ...prev,
      {
        wordNumber: wordNum,
        wordId: targetWord?.id || wordId,
        answer: revealed || targetWord?.answer || 'Unknown',
        jumbled: targetWord?.jumbled,
        difficulty: targetWord?.difficulty || 'medium',
        tries: triesCount,
        status: 'time_up'
      }
    ]);
    setCurrentWordTries(0);
    currentWordTriesRef.current = 0;
  }, [mode, activeStatsKey, updateLockedIndices, updateWordRandomLettersUsed]);

  // Fetch a new jumbled word from Express backend by difficulty
  const fetchNewWord = useCallback(
    async (activeMode = mode, activeDifficulty = difficulty, isInitialStart = false) => {
      setLoading(true);
      setIsWrong(false);
      setIsTimeUp(false);
      setShowHintsPopout(false);
      setRevealedAnswer(null);
      updateLetters([]);
      updateLockedIndices([]);
      updateWordRandomLettersUsed(0);
      setHints({ category: null, definition: null, 'first-letter': null });
      setLoadingHint(null);

      // Initialize countdown timer with precision timestamp
      if (activeMode === 'endless') {
        if (endlessTimerOption !== 'untimed') {
          if (isInitialStart) {
            const duration = getEndlessInitialDuration();
            setEndlessInitialDuration(duration);
            endTimeRef.current = Date.now() + duration * 1000;
            pausedRemainingMsRef.current = null;
            setTimeLeft(duration);
          }
        } else {
          endTimeRef.current = null;
          pausedRemainingMsRef.current = null;
          setTimeLeft(null);
        }
      } else {
        const duration = getActiveDuration(activeMode);
        if (duration) {
          endTimeRef.current = Date.now() + duration * 1000;
          pausedRemainingMsRef.current = null;
          setTimeLeft(duration);
        } else {
          endTimeRef.current = null;
          pausedRemainingMsRef.current = null;
          setTimeLeft(null);
        }
      }

      const fetchStart = Date.now();
      try {
        const res = await fetch('/api/words/random', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            difficulty: activeDifficulty,
            exclude: seenWordsRef.current
          })
        });
        if (!res.ok) throw new Error('Failed to load word');
        const data = await res.json();
        recordSeenWord(data.answer);
        setCurrentWord(data);
        currentWordRef.current = data;
      } catch (err) {
        console.error('Error fetching random word:', err);
      } finally {
        if (activeMode === 'endless' && endlessTimerOption !== 'untimed' && !isInitialStart && endTimeRef.current) {
          const latency = Date.now() - fetchStart;
          endTimeRef.current += latency;
        }
        setLoading(false);
      }
    },
    [
      mode,
      difficulty,
      endlessTimerOption,
      getEndlessInitialDuration,
      getActiveDuration,
      recordSeenWord,
      updateLetters,
      updateLockedIndices,
      updateWordRandomLettersUsed
    ]
  );

  // Synchronize letters array whenever current word updates (releases locks on next word)
  useEffect(() => {
    if (currentWord?.jumbled) {
      const len = currentWord.jumbled.length;
      updateLetters(Array(len).fill(''));
      updateLockedIndices([]);
      updateWordRandomLettersUsed(0);
    } else {
      updateLetters([]);
      updateLockedIndices([]);
      updateWordRandomLettersUsed(0);
    }
  }, [currentWord, updateLetters, updateLockedIndices, updateWordRandomLettersUsed]);

  // Request a specific hint from server
  const handleGetHint = async (type) => {
    if (!currentWord || loadingHint || showQuitModal) return;

    // If first-letter hint was already revealed, ensure box 0 stays filled & locked and never remove it
    if (type === 'first-letter' && hints['first-letter']) {
      const firstChar = hints['first-letter'].charAt(0).toUpperCase();
      const len = currentWord.jumbled?.length || currentWord.answer?.length || lettersRef.current.length;
      const nextLetters = lettersRef.current.length === len ? [...lettersRef.current] : Array(len).fill('');
      nextLetters[0] = firstChar;
      updateLetters(nextLetters);
      if (!lockedIndicesRef.current.includes(0)) {
        updateLockedIndices([...lockedIndicesRef.current, 0]);
      }
      focusActiveBox(false, { preventScroll: shouldCenterGameArea() });
      centerGameArea();
      return;
    }

    if (hints[type]) return;

    // In hardcore difficulty, check remaining hint inventory
    if (isHardcore && (hardcoreHintsLeft[type] || 0) <= 0) {
      return;
    }

    setLoadingHint(type);
    try {
      const res = await fetch('/api/words/hint', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: currentWord.id,
          type
        })
      });
      let hintValue = null;
      if (res.ok) {
        const data = await res.json();
        hintValue = data.hint;
      } else if (type === 'first-letter' && currentWord.answer) {
        hintValue = currentWord.answer.charAt(0).toUpperCase();
      }

      if (hintValue) {
        setHints((prev) => ({
          ...prev,
          [type]: hintValue
        }));

        // Place and lock the first letter directly into box 0
        if (type === 'first-letter') {
          const firstChar = hintValue.charAt(0).toUpperCase();
          const len = currentWord.jumbled?.length || currentWord.answer?.length || lettersRef.current.length;
          const nextLetters = lettersRef.current.length === len ? [...lettersRef.current] : Array(len).fill('');
          nextLetters[0] = firstChar;
          updateLetters(nextLetters);
          if (!lockedIndicesRef.current.includes(0)) {
            updateLockedIndices([...lockedIndicesRef.current, 0]);
          }
        }

        // Deduct 1 hint from Hardcore inventory
        if (isHardcore) {
          setHardcoreHintsLeft((prev) => ({
            ...prev,
            [type]: Math.max(0, (prev[type] || 1) - 1)
          }));
        }
      }
    } catch (err) {
      console.error('Error fetching hint:', err);
    } finally {
      setLoadingHint(null);
      setTimeout(() => {
        focusActiveBox(false, { preventScroll: shouldCenterGameArea() });
        centerGameArea();
      }, 50);
    }
  };

  // Handle Reveal Letter Hint: answers a random letter and locks it into its box
  const handleRandomLetterHint = () => {
    if (
      !currentWord ||
      !currentWord.answer ||
      loading ||
      isTimeUp ||
      isRoundComplete ||
      showQuitModal
    ) {
      return;
    }

    const currentUsed = wordRandomLettersUsedRef.current;
    const currentLocked = lockedIndicesRef.current;
    const len = currentWord.answer.length;
    const currentLetters =
      lettersRef.current.length === len ? [...lettersRef.current] : Array(len).fill('');

    // Check remaining quota synchronously (prevents rapid double-click race conditions)
    const remaining = isHardcore
      ? (hardcoreHintsLeft['random-letter'] !== undefined ? hardcoreHintsLeft['random-letter'] : maxHcRandomLetterHints)
      : Math.max(0, maxRandomLettersForWord - currentUsed);

    // Collect non-first indices (1..len-1) where letter is not yet locked
    // Index 0 is reserved exclusively for the 1st Letter hint so they never overlap
    const unlockedIndices = [];
    for (let i = 1; i < len; i++) {
      if (!currentLocked.includes(i)) {
        unlockedIndices.push(i);
      }
    }

    if (remaining <= 0 || unlockedIndices.length === 0) {
      if (unlockedIndices.length === 0) {
        if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
        setSuccessToast({
          points: 0,
          message: 'All other letters in this word are already revealed!'
        });
        toastTimeoutRef.current = setTimeout(() => setSuccessToast(null), 2000);
      }
      return;
    }

    // Prioritize indices that aren't yet filled with the correct letter
    const incorrectOrEmpty = unlockedIndices.filter(
      (i) => currentLetters[i]?.toUpperCase() !== currentWord.answer[i]?.toUpperCase()
    );
    const candidatePool = incorrectOrEmpty.length > 0 ? incorrectOrEmpty : unlockedIndices;

    // Randomly choose one unrevealed index from candidate pool
    const chosenIdx = candidatePool[Math.floor(Math.random() * candidatePool.length)];
    const correctChar = currentWord.answer[chosenIdx].toUpperCase();

    currentLetters[chosenIdx] = correctChar;
    const nextLocked = currentLocked.includes(chosenIdx)
      ? currentLocked
      : [...currentLocked, chosenIdx];

    updateLetters(currentLetters);
    updateLockedIndices(nextLocked);
    updateWordRandomLettersUsed(currentUsed + 1);

    if (isHardcore) {
      setHardcoreHintsLeft((prev) => ({
        ...prev,
        'random-letter': Math.max(0, (prev['random-letter'] || 1) - 1)
      }));
    }

    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    setSuccessToast({
      points: 0,
      message: `Letter #${chosenIdx + 1} revealed & locked: "${correctChar}"`
    });
    toastTimeoutRef.current = setTimeout(() => setSuccessToast(null), 2000);

    setTimeout(() => {
      focusActiveBox(false, { preventScroll: shouldCenterGameArea() });
      centerGameArea();
    }, 50);
  };

  // Precision countdown timer interval
  useEffect(() => {
    const duration = getActiveDuration(mode);

    if (timerRef.current) {
      clearInterval(timerRef.current);
    }

    if (
      !duration ||
      !gameStarted ||
      loading ||
      isTimeUp ||
      isRoundComplete ||
      !currentWord ||
      !endTimeRef.current ||
      showQuitModal
    ) {
      return;
    }

    const checkTimer = () => {
      if (!endTimeRef.current || showQuitModal) return;
      const remainingMs = endTimeRef.current - Date.now();
      const remainingSec = Math.max(0, Math.ceil(remainingMs / 1000));
      setTimeLeft(remainingSec);

      if (remainingSec <= 0) {
        if (timerRef.current) {
          clearInterval(timerRef.current);
        }
        handleTimeUp(currentWord.id);
      }
    };

    // Check timer every 200ms to guarantee zero lag or drifting
    timerRef.current = setInterval(checkTimer, 200);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [
    mode,
    gameStarted,
    loading,
    isTimeUp,
    isRoundComplete,
    currentWord,
    showQuitModal,
    getActiveDuration,
    handleTimeUp
  ]);

  // Reset all game state back to idle so "Play" button is shown
  const resetToIdleState = useCallback(() => {
    setGameStarted(false);
    setIsRoundComplete(false);
    setIsTimeUp(false);
    setRevealedAnswer(null);
    setCurrentWord(null);
    currentWordRef.current = null;
    lastCenteredWordKeyRef.current = null;
    updateLetters([]);
    updateLockedIndices([]);
    updateWordRandomLettersUsed(0);
    setHints({ category: null, definition: null, 'first-letter': null });
    setScore(0);
    setCurrentWordNumber(1);
    currentWordNumberRef.current = 1;
    setRoundSolvedCount(0);
    setSuccessToast(null);
    setStreakBrokenNotice(false);
    setSkipPenaltyNotice(false);
    setWordTriesHistory([]);
    setCurrentWordTries(0);
    currentWordTriesRef.current = 0;
    setTotalTries(0);
    setTotalCorrectTries(0);
    setShowBreakdownModal(false);
    if (timerRef.current) {
      clearInterval(timerRef.current);
    }
    endTimeRef.current = null;
    pausedRemainingMsRef.current = null;
  }, [updateLetters, updateLockedIndices, updateWordRandomLettersUsed]);

  // Start the game on clicking "Play"
  const handleStartGame = async () => {
    if (isHardcore) {
      setHardcoreSkipsLeft(3);
      const maxHcRandom = (difficulty === 'hard') ? 2 : 1;
      setHardcoreHintsLeft({
        category: 1,
        definition: 1,
        'first-letter': 1,
        'random-letter': maxHcRandom
      });
    }

    setScore(0);
    if (mode !== 'casual') {
      setStreaks((prev) => ({ ...prev, [activeStatsKey]: 0 }));
    }
    setCurrentWordNumber(1);
    currentWordNumberRef.current = 1;
    setRoundSolvedCount(0);
    setIsRoundComplete(false);
    setIsTimeUp(false);
    setRevealedAnswer(null);
    setGameStarted(true);
    setStreakBrokenNotice(false);
    setSkipPenaltyNotice(false);
    setSuccessToast(null);
    setWordTriesHistory([]);
    setCurrentWordTries(0);
    currentWordTriesRef.current = 0;
    setTotalTries(0);
    setTotalCorrectTries(0);
    setShowBreakdownModal(false);
    updateLockedIndices([]);
    updateWordRandomLettersUsed(0);
    lastCenteredWordKeyRef.current = null;
    await fetchNewWord(mode, difficulty, true);
  };

  // Restart round for current mode (from round complete or time up)
  const handleRestartRound = async () => {
    if (isHardcore) {
      setHardcoreSkipsLeft(3);
      const maxHcRandom = (difficulty === 'hard') ? 2 : 1;
      setHardcoreHintsLeft({
        category: 1,
        definition: 1,
        'first-letter': 1,
        'random-letter': maxHcRandom
      });
    }

    setScore(0);
    if (mode !== 'casual') {
      setStreaks((prev) => ({ ...prev, [activeStatsKey]: 0 }));
    }
    setCurrentWordNumber(1);
    currentWordNumberRef.current = 1;
    setRoundSolvedCount(0);
    setIsRoundComplete(false);
    setIsTimeUp(false);
    setRevealedAnswer(null);
    setStreakBrokenNotice(false);
    setSkipPenaltyNotice(false);
    setSuccessToast(null);
    setWordTriesHistory([]);
    setCurrentWordTries(0);
    currentWordTriesRef.current = 0;
    setTotalTries(0);
    setTotalCorrectTries(0);
    setShowBreakdownModal(false);
    updateLockedIndices([]);
    updateWordRandomLettersUsed(0);
    lastCenteredWordKeyRef.current = null;
    await fetchNewWord(mode, difficulty, true);
  };

  // Focus input (and center the game area on mobile) when a new word finishes loading
  useEffect(() => {
    if (
      !gameStarted ||
      loading ||
      isTimeUp ||
      isRoundComplete ||
      showQuitModal ||
      !currentWord
    ) {
      return;
    }

    const targetEl = inputRef.current || boxRefs.current[0];
    const wordKey = `${currentWord.id ?? currentWord.jumbled}-${currentWordNumber}`;
    const isNewWord = lastCenteredWordKeyRef.current !== wordKey;

    if (shouldCenterGameArea()) {
      if (isNewWord) {
        const rafId = requestAnimationFrame(() => {
          lastCenteredWordKeyRef.current = wordKey;
          targetEl?.focus({ preventScroll: true });
          centerGameArea();
        });
        return () => cancelAnimationFrame(rafId);
      }
      targetEl?.focus({ preventScroll: true });
      return;
    }

    targetEl?.focus();
  }, [
    currentWord,
    currentWordNumber,
    gameStarted,
    loading,
    isTimeUp,
    isRoundComplete,
    showQuitModal,
    shouldCenterGameArea,
    centerGameArea
  ]);

  // Handle typing and auto-advancing across Wordle letter boxes (skipping locked boxes)
  const handleBoxChange = (index, e) => {
    if (lockedIndicesRef.current.includes(index)) return;

    const val = e.target.value;
    const char = val.slice(-1).toUpperCase();

    if (!val) {
      const newLetters = [...lettersRef.current];
      newLetters[index] = '';
      updateLetters(newLetters);
      if (isWrong) setIsWrong(false);
      return;
    }

    if (!/^[A-Z]$/.test(char)) return;

    const newLetters = [...lettersRef.current];
    newLetters[index] = char;
    updateLetters(newLetters);
    if (isWrong) setIsWrong(false);

    // Auto-advance to the next unlocked box
    let nextIdx = -1;
    for (let i = index + 1; i < newLetters.length; i++) {
      if (!lockedIndicesRef.current.includes(i)) {
        nextIdx = i;
        break;
      }
    }
    if (nextIdx !== -1) {
      boxRefs.current[nextIdx]?.focus();
      boxRefs.current[nextIdx]?.select();
    }
  };

  const handleBoxKeyDown = (index, e) => {
    if (isWrong) setIsWrong(false);
    const currentLetters = lettersRef.current;
    const currentLocked = lockedIndicesRef.current;

    // If currently focused on a locked box, prevent direct edits or deletions
    if (currentLocked.includes(index)) {
      if (e.key === 'Backspace' || e.key === 'Delete') {
        e.preventDefault();
        let prevUnlocked = -1;
        for (let i = index - 1; i >= 0; i--) {
          if (!currentLocked.includes(i)) {
            prevUnlocked = i;
            break;
          }
        }
        if (prevUnlocked !== -1) {
          boxRefs.current[prevUnlocked]?.focus();
          boxRefs.current[prevUnlocked]?.select();
        }
        return;
      }

      if (/^[a-zA-Z]$/.test(e.key)) {
        e.preventDefault();
        let nextUnlocked = -1;
        for (let i = index + 1; i < currentLetters.length; i++) {
          if (!currentLocked.includes(i)) {
            nextUnlocked = i;
            break;
          }
        }
        if (nextUnlocked === -1) {
          nextUnlocked = currentLetters.findIndex((_, i) => !currentLocked.includes(i));
        }
        if (nextUnlocked !== -1) {
          const char = e.key.toUpperCase();
          const newLetters = [...currentLetters];
          newLetters[nextUnlocked] = char;
          updateLetters(newLetters);
          boxRefs.current[nextUnlocked]?.focus();
          boxRefs.current[nextUnlocked]?.select();
        }
        return;
      }
    }

    if (e.key === 'Backspace') {
      e.preventDefault();

      let prevUnlocked = -1;
      for (let i = index - 1; i >= 0; i--) {
        if (!currentLocked.includes(i)) {
          prevUnlocked = i;
          break;
        }
      }

      if (currentLetters[index] && !currentLocked.includes(index)) {
        // Clear current box and move focus to previous unlocked box
        const newLetters = [...currentLetters];
        newLetters[index] = '';
        updateLetters(newLetters);

        if (prevUnlocked !== -1) {
          boxRefs.current[prevUnlocked]?.focus();
          boxRefs.current[prevUnlocked]?.select?.();
        }
      } else if (!currentLetters[index] && prevUnlocked !== -1) {
        // Current box is already empty: clear previous unlocked box and focus it
        const newLetters = [...currentLetters];
        newLetters[prevUnlocked] = '';
        updateLetters(newLetters);
        boxRefs.current[prevUnlocked]?.focus();
        boxRefs.current[prevUnlocked]?.select?.();
      }
      return;
    } else if (e.key === 'ArrowLeft' && index > 0) {
      e.preventDefault();
      boxRefs.current[index - 1]?.focus();
      boxRefs.current[index - 1]?.select();
    } else if (e.key === 'ArrowRight' && index < currentLetters.length - 1) {
      e.preventDefault();
      boxRefs.current[index + 1]?.focus();
      boxRefs.current[index + 1]?.select();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  const handleBoxPaste = (index, e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').trim().replace(/[^a-zA-Z]/g, '').toUpperCase();
    if (!pasted) return;

    const currentLetters = lettersRef.current;
    const currentLocked = lockedIndicesRef.current;
    const newLetters = [...currentLetters];
    let pasteCharIdx = 0;
    let lastModifiedIdx = index;

    for (let i = index; i < currentLetters.length && pasteCharIdx < pasted.length; i++) {
      if (!currentLocked.includes(i)) {
        newLetters[i] = pasted[pasteCharIdx];
        lastModifiedIdx = i;
        pasteCharIdx++;
      }
    }

    updateLetters(newLetters);
    if (isWrong) setIsWrong(false);

    let nextFocus = -1;
    for (let i = lastModifiedIdx + 1; i < currentLetters.length; i++) {
      if (!currentLocked.includes(i)) {
        nextFocus = i;
        break;
      }
    }
    if (nextFocus !== -1) {
      boxRefs.current[nextFocus]?.focus();
      boxRefs.current[nextFocus]?.select();
    }
  };

  // Handle checking submitted answer
  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    const answerAttempt = letters.join('').trim() || userInput.trim();
    if (!currentWord || !answerAttempt || loading || isTimeUp || isRoundComplete || showQuitModal) return;

    try {
      const res = await fetch('/api/words/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: currentWord.id,
          answer: answerAttempt
        })
      });

      const data = await res.json();

      if (data.correct) {
        setIsWrong(false);
        setStreakBrokenNotice(false);
        setSkipPenaltyNotice(false);

        // Flash input border green for quick delightful feedback
        setIsInputFlashing(true);
        setTimeout(() => setIsInputFlashing(false), 300);

        // Record tries for this word (including this correct try)
        const triesForThisWord = currentWordTriesRef.current + 1;
        setWordTriesHistory((prev) => [
          ...prev,
          {
            wordNumber: currentWordNumber,
            wordId: currentWord.id,
            answer: currentWord.answer || answerAttempt,
            jumbled: currentWord.jumbled,
            difficulty: currentWord.difficulty || (difficulty === 'random' ? 'medium' : difficulty),
            tries: triesForThisWord,
            status: 'solved'
          }
        ]);
        setTotalTries((prev) => prev + 1);
        setTotalCorrectTries((prev) => prev + 1);
        setCurrentWordTries(0);
        currentWordTriesRef.current = 0;

        // In endless timed mode, gain 5 seconds!
        if (isEndlessTimed && endTimeRef.current) {
          endTimeRef.current += 5000;
          setTimeLeft((prev) => (prev !== null ? prev + 5 : 5));
        }

        // Word difficulty base points (10 easy, 12 medium, 15 hard)
        const wordDiff = currentWord.difficulty || (difficulty === 'random' ? 'medium' : difficulty);
        const basePts = DIFFICULTY_CONFIG[wordDiff]?.basePoints || 12;

        let pointsEarned = basePts;
        let hasSpeedBonus = false;
        let newStreak = 0;

        // Streaks and streak bonus are completely disabled for casual mode
        if (mode !== 'casual') {
          newStreak = (streaks[activeStatsKey] || 0) + 1;
          setStreaks((prev) => ({ ...prev, [activeStatsKey]: newStreak }));

          const streakBonus = (newStreak - 1) * 2;
          pointsEarned += streakBonus;

          if (isHardcore) {
            pointsEarned += 5;
          }

          if (mode !== 'endless') {
            const maxTime = getActiveDuration(mode);
            if (maxTime && timeLeft >= Math.floor(maxTime / 2)) {
              pointsEarned += 5;
              hasSpeedBonus = true;
            }
          }

          if (newStreak > (bestStreaks[activeStatsKey] || 0)) {
            setBestStreaks((prev) => {
              const updated = { ...prev, [activeStatsKey]: newStreak };
              localStorage.setItem('jumble_best_streaks_v2', JSON.stringify(updated));
              return updated;
            });
          }
        }

        const newScore = score + pointsEarned;
        setScore(newScore);

        // Update high score per mode/submode
        if (newScore > (highScores[activeStatsKey] || 0)) {
          setHighScores((prev) => {
            const updated = { ...prev, [activeStatsKey]: newScore };
            localStorage.setItem('jumble_high_scores_v2', JSON.stringify(updated));
            return updated;
          });
        }

        // Increment solved counter for this round
        const newSolvedCount = roundSolvedCount + 1;
        setRoundSolvedCount(newSolvedCount);

        // Release all locks and reset hint counter for next word
        updateLockedIndices([]);
        updateWordRandomLettersUsed(0);

        // Floating toast (hide streak info in casual mode)
        if (toastTimeoutRef.current) {
          clearTimeout(toastTimeoutRef.current);
        }
        setSuccessToast({
          points: pointsEarned,
          streak: mode === 'casual' ? 0 : newStreak,
          speedBonus: mode === 'casual' ? false : hasSpeedBonus,
          timeBonus: isEndlessTimed ? 5 : null
        });
        toastTimeoutRef.current = setTimeout(() => {
          setSuccessToast(null);
        }, 1800);

        // Check if round limit reached
        if (!isEndlessMode && currentWordNumber >= targetWordsCount) {
          setIsRoundComplete(true);
          if (timerRef.current) clearInterval(timerRef.current);
          endTimeRef.current = null;
          return;
        }

        // Advance to next word
        setCurrentWordNumber((prev) => {
          const next = prev + 1;
          currentWordNumberRef.current = next;
          return next;
        });
        fetchNewWord(mode, difficulty, false);
      } else {
        // Red shaking of text boxes on wrong answer
        setIsWrong(true);
        setTimeout(() => {
          setIsWrong(false);
        }, 550);
        setCurrentWordTries((prev) => {
          const next = prev + 1;
          currentWordTriesRef.current = next;
          return next;
        });
        setTotalTries((prev) => prev + 1);
        focusActiveBox(true);
      }
    } catch (err) {
      console.error('Error checking answer:', err);
    }
  };

  // Handle Skip Word
  const handleSkipWord = () => {
    if (showQuitModal) return;

    if (isHardcore) {
      if (hardcoreSkipsLeft <= 0) return;
      setHardcoreSkipsLeft((prev) => prev - 1);
    }

    // In endless timed, user loses 5 seconds
    if (isEndlessTimed && endTimeRef.current) {
      endTimeRef.current -= 5000;
      const remainingMs = endTimeRef.current - Date.now();
      const remainingSec = Math.ceil(remainingMs / 1000);

      if (remainingSec <= 0) {
        setTimeLeft(0);
        handleTimeUp(currentWord?.id);
        return;
      }

      setTimeLeft(remainingSec);
      setSkipPenaltyNotice(true);
      setTimeout(() => setSkipPenaltyNotice(false), 2500);
    }

    // Record skipped word
    const triesCount = currentWordTriesRef.current;
    setWordTriesHistory((prev) => [
      ...prev,
      {
        wordNumber: currentWordNumber,
        wordId: currentWord?.id,
        answer: currentWord?.answer || 'Skipped',
        jumbled: currentWord?.jumbled,
        difficulty: currentWord?.difficulty || (difficulty === 'random' ? 'medium' : difficulty),
        tries: triesCount,
        status: 'skipped'
      }
    ]);
    setCurrentWordTries(0);
    currentWordTriesRef.current = 0;

    if (mode !== 'casual') {
      const activeStreak = streaks[activeStatsKey] || 0;
      if (!isTimeUp && activeStreak > 0) {
        setStreaks((prev) => ({ ...prev, [activeStatsKey]: 0 }));
        setStreakBrokenNotice(true);
        setTimeout(() => setStreakBrokenNotice(false), 3000);
      } else {
        setStreakBrokenNotice(false);
      }
    } else {
      setStreakBrokenNotice(false);
    }

    // Release all locks and reset hint counter on skip
    updateLockedIndices([]);
    updateWordRandomLettersUsed(0);

    // Check if skipping the last word completes the round
    if (!isEndlessMode && currentWordNumber >= targetWordsCount) {
      setIsRoundComplete(true);
      if (timerRef.current) clearInterval(timerRef.current);
      endTimeRef.current = null;
      return;
    }

    setCurrentWordNumber((prev) => {
      const next = prev + 1;
      currentWordNumberRef.current = next;
      return next;
    });
    fetchNewWord(mode, difficulty, false);
  };

  // Request to quit mode: pauses the clock and displays confirmation popout
  const handleRequestQuit = () => {
    // Pause the clock
    if (timerRef.current) {
      clearInterval(timerRef.current);
    }

    if (endTimeRef.current) {
      const remainingMs = Math.max(0, endTimeRef.current - Date.now());
      pausedRemainingMsRef.current = remainingMs;
      setTimeLeft(Math.max(0, Math.ceil(remainingMs / 1000)));
    }

    setShowQuitModal(true);
  };

  // Cancel quit: resumes the clock exactly where it paused
  const handleCancelQuit = useCallback(() => {
    setShowQuitModal(false);

    const activeDuration = getActiveDuration(mode);
    if (pausedRemainingMsRef.current && activeDuration) {
      endTimeRef.current = Date.now() + pausedRemainingMsRef.current;
      pausedRemainingMsRef.current = null;
    }
  }, [getActiveDuration, mode]);

  // Confirmed quit: exits mode and unlocks selector
  const handleConfirmQuit = () => {
    setShowQuitModal(false);
    if (mode !== 'casual') {
      setStreaks((prev) => ({ ...prev, [activeStatsKey]: 0 }));
    }
    resetToIdleState();
    setTimeLeft(mode === 'endless' ? (endlessTimerOption === 'untimed' ? null : getEndlessInitialDuration()) : getActiveDuration(mode));
  };

  // Switch game mode (Only allowed when not locked in active gameplay; resets ended game to "Play")
  const handleModeChange = (newMode) => {
    if (isLocked || newMode === mode) return;
    resetToIdleState();
    setMode(newMode);
    if (newMode === 'casual' && isHardcore) {
      setIsHardcore(false);
    }
    if (newMode === 'endless') {
      setTimeLeft(endlessTimerOption !== 'untimed' ? getEndlessInitialDuration() : null);
    } else if (newMode === 'timed') {
      setTimeLeft(getTimedDuration());
    } else {
      setTimeLeft(MODE_CONFIG[newMode]?.duration || null);
    }
  };

  // Switch timed sub-mode option ('speed' | 'blitz' | '15' | '30' | '45' | '60' | 'custom')
  const handleTimedOptionChange = (option) => {
    if (isLocked) return;
    if (gameStarted) {
      resetToIdleState();
    }
    setTimedOption(option);
    setTimeLeft(getTimedDuration(option));
  };

  const handleCustomTimedSecondsChange = (e) => {
    const raw = e.target.value;
    if (raw === '') {
      setCustomTimedSeconds('');
      return;
    }
    const parsed = parseInt(raw, 10);
    if (isNaN(parsed)) return;
    const clamped = Math.min(300, Math.max(1, parsed));
    setCustomTimedSeconds(clamped);
    if (timedOption === 'custom' && clamped >= 5) {
      setTimeLeft(clamped);
    }
  };

  const handleCustomTimedSecondsBlur = () => {
    const val = Math.max(5, Math.min(300, parseInt(customTimedSeconds, 10) || 30));
    setCustomTimedSeconds(val);
    if (timedOption === 'custom') {
      setTimeLeft(val);
    }
  };

  // Toggle Hardcore difficulty rules (available for all modes except casual)
  const handleToggleHardcore = () => {
    if (isLocked || mode === 'casual') return;
    if (gameStarted) {
      resetToIdleState();
    }
    setIsHardcore((prev) => !prev);
  };

  // Switch endless timer mode option ('untimed' | '60' | '120' | 'custom')
  const handleEndlessTimerOptionChange = (option) => {
    if (isLocked) return;
    if (gameStarted) {
      resetToIdleState();
    }
    setEndlessTimerOption(option);
    if (option === 'untimed') {
      setTimeLeft(null);
    } else if (option === '60') {
      setTimeLeft(60);
      setEndlessInitialDuration(60);
    } else if (option === '120') {
      setTimeLeft(120);
      setEndlessInitialDuration(120);
    } else if (option === 'custom') {
      const val = Math.max(10, parseInt(customEndlessTime, 10) || 60);
      setTimeLeft(val);
      setEndlessInitialDuration(val);
    }
  };

  const handleCustomEndlessTimeChange = (e) => {
    const raw = e.target.value;
    if (raw === '') {
      setCustomEndlessTime('');
      return;
    }
    const parsed = parseInt(raw, 10);
    if (isNaN(parsed)) return;
    const clamped = Math.min(600, Math.max(1, parsed));
    setCustomEndlessTime(clamped);
    if (endlessTimerOption === 'custom' && clamped >= 10) {
      setTimeLeft(clamped);
      setEndlessInitialDuration(clamped);
    }
  };

  const handleCustomEndlessTimeBlur = () => {
    const val = Math.max(10, Math.min(600, parseInt(customEndlessTime, 10) || 90));
    setCustomEndlessTime(val);
    if (endlessTimerOption === 'custom') {
      setTimeLeft(val);
      setEndlessInitialDuration(val);
    }
  };

  // Switch difficulty level (Only allowed when not locked in active gameplay; resets ended game to "Play")
  const handleDifficultyChange = (newDiff) => {
    if (isLocked || newDiff === difficulty) return;
    if (gameStarted) {
      resetToIdleState();
    }
    setDifficulty(newDiff);
  };

  // Switch word count option for non-endless modes (resets ended game to "Play")
  const handleWordCountOptionChange = (optId) => {
    if (isLocked) return;
    if (gameStarted) {
      resetToIdleState();
    }
    setWordCountOption(optId);
  };

  const handleCustomWordCountChange = (e) => {
    const raw = e.target.value;
    if (raw === '') {
      setCustomWordCount('');
      return;
    }
    const val = parseInt(raw, 10);
    setCustomWordCount(isNaN(val) ? 3 : Math.max(3, Math.min(100, val)));
  };

  const handleCustomWordCountBlur = () => {
    if (!customWordCount || customWordCount < 3) {
      setCustomWordCount(3);
    }
  };

  // Sync native <dialog> modals cleanly with React state
  useEffect(() => {
    const dlg = quitDialogRef.current;
    if (!dlg) return;
    if (showQuitModal && !dlg.open) {
      dlg.showModal();
    } else if (!showQuitModal && dlg.open) {
      dlg.close();
    }
  }, [showQuitModal]);

  useEffect(() => {
    const dlg = breakdownDialogRef.current;
    if (!dlg) return;
    if (showBreakdownModal && !dlg.open) {
      dlg.showModal();
    } else if (!showBreakdownModal && dlg.open) {
      dlg.close();
    }
  }, [showBreakdownModal]);

  const showHintsSidebar = Boolean(gameStarted && !loading && !isTimeUp && !isRoundComplete && currentWord);
  const isHintsPopoutOpen = Boolean(showHintsPopout && showHintsSidebar && !showQuitModal && !showBreakdownModal);

  useEffect(() => {
    const dlg = hintsDialogRef.current;
    if (!dlg) return;
    if (isHintsPopoutOpen) {
      if (!dlg.open) dlg.showModal();
    } else {
      if (dlg.open) dlg.close();
      if (pendingHintRecenterRef.current) {
        const rafId = requestAnimationFrame(() => {
          pendingHintRecenterRef.current = false;
          focusActiveBox(false, { preventScroll: shouldCenterGameArea() });
          centerGameArea();
        });
        return () => cancelAnimationFrame(rafId);
      }
    }
  }, [isHintsPopoutOpen, shouldCenterGameArea, focusActiveBox, centerGameArea]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const mq = window.matchMedia('(max-width: 820px)');
    const handleChange = (e) => {
      setIsCompactViewport(e.matches);
      if (!e.matches) {
        setIsMobileDrawerOpen(false);
      }
    };
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  useEffect(() => {
    if (!isCompactViewport || !isMobileDrawerOpen) return undefined;
    const handleEscape = (e) => {
      if (e.key === 'Escape') {
        setIsMobileDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [isCompactViewport, isMobileDrawerOpen]);

  // Keep focus on active box when clicking anywhere on website (excluding controls/modals)
  useEffect(() => {
    const handleGlobalClick = (e) => {
      if (
        !gameStarted ||
        isTimeUp ||
        isRoundComplete ||
        showQuitModal ||
        showBreakdownModal ||
        isHintsPopoutOpen ||
        (isCompactViewport && isMobileDrawerOpen)
      ) {
        return;
      }
      if (e.target.closest('input, select, textarea, button, dialog, .mode-sidebar')) return;
      focusActiveBox();
    };

    window.addEventListener('click', handleGlobalClick);
    return () => window.removeEventListener('click', handleGlobalClick);
  }, [
    focusActiveBox,
    gameStarted,
    isTimeUp,
    isRoundComplete,
    showQuitModal,
    showBreakdownModal,
    isHintsPopoutOpen,
    isCompactViewport,
    isMobileDrawerOpen
  ]);

  // Global keydown listener so typing letters, Backspace, or Enter always types into boxes
  useEffect(() => {
    const handleGlobalKeyDown = (e) => {
      if (
        !gameStarted ||
        isTimeUp ||
        isRoundComplete ||
        showQuitModal ||
        showBreakdownModal ||
        isHintsPopoutOpen ||
        (isCompactViewport && isMobileDrawerOpen) ||
        loading
      ) {
        return;
      }

      const activeEl = document.activeElement;
      if (activeEl?.classList?.contains('wordle-box')) return;
      if (['input', 'textarea', 'select'].includes(activeEl?.tagName?.toLowerCase())) return;

      if (e.key === 'Enter') {
        e.preventDefault();
        handleSubmit();
        return;
      }

      if (e.key === 'Backspace') {
        e.preventDefault();
        const currentLetters = lettersRef.current;
        const currentLocked = lockedIndicesRef.current;
        let lastFilled = -1;
        for (let i = currentLetters.length - 1; i >= 0; i--) {
          if (currentLetters[i] && !currentLocked.includes(i)) {
            lastFilled = i;
            break;
          }
        }
        if (lastFilled !== -1) {
          const newLetters = [...currentLetters];
          newLetters[lastFilled] = '';
          updateLetters(newLetters);

          let prevUnlocked = -1;
          for (let i = lastFilled - 1; i >= 0; i--) {
            if (!currentLocked.includes(i)) {
              prevUnlocked = i;
              break;
            }
          }
          const focusTarget = prevUnlocked !== -1 ? prevUnlocked : lastFilled;
          boxRefs.current[focusTarget]?.focus();
          boxRefs.current[focusTarget]?.select?.();
        } else {
          const firstUnlocked = currentLetters.findIndex((_, i) => !currentLocked.includes(i));
          if (firstUnlocked !== -1) {
            boxRefs.current[firstUnlocked]?.focus();
          }
        }
        return;
      }

      if (/^[a-zA-Z]$/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        const char = e.key.toUpperCase();
        const currentLetters = lettersRef.current;
        const currentLocked = lockedIndicesRef.current;
        let targetIdx = currentLetters.findIndex((l, i) => !l && !currentLocked.includes(i));
        if (targetIdx === -1) {
          for (let i = currentLetters.length - 1; i >= 0; i--) {
            if (!currentLocked.includes(i)) {
              targetIdx = i;
              break;
            }
          }
        }
        if (targetIdx !== -1) {
          const newLetters = [...currentLetters];
          newLetters[targetIdx] = char;
          updateLetters(newLetters);
          if (isWrong) setIsWrong(false);

          let nextFocus = -1;
          for (let i = targetIdx + 1; i < currentLetters.length; i++) {
            if (!currentLocked.includes(i)) {
              nextFocus = i;
              break;
            }
          }
          const focusIdx = nextFocus !== -1 ? nextFocus : targetIdx;
          boxRefs.current[focusIdx]?.focus();
          boxRefs.current[focusIdx]?.select();
        }
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [
    gameStarted,
    isTimeUp,
    isRoundComplete,
    showQuitModal,
    showBreakdownModal,
    isHintsPopoutOpen,
    isCompactViewport,
    isMobileDrawerOpen,
    loading,
    letters,
    isWrong,
    lockedIndices
  ]);

  // Timer color severity and display
  const maxDuration = isEndlessTimed
    ? endlessInitialDuration || getEndlessInitialDuration() || 60
    : getActiveDuration(mode);
  const timerPercentage = maxDuration ? Math.min(100, Math.max(0, (timeLeft / maxDuration) * 100)) : 100;
  const isWarning = isEndlessTimed
    ? timeLeft <= 15 && timeLeft > 5
    : maxDuration && timeLeft <= Math.ceil(maxDuration * 0.45) && timeLeft > 4;
  const isCritical = maxDuration && timeLeft <= (isEndlessTimed ? 5 : 4);

  const timerStatusClass = showQuitModal
    ? 'paused'
    : isCritical
      ? 'critical'
      : isWarning
        ? 'warning'
        : '';

  const formatTimeBadge = (seconds) => {
    if (showQuitModal) return 'Paused';
    if (seconds === null || seconds === undefined) return '';
    if (seconds >= 60) {
      const mins = Math.floor(seconds / 60);
      const secs = seconds % 60;
      return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
    }
    return `${seconds}s`;
  };

  // Get active display difficulty for badge
  const displayDifficulty = currentWord?.difficulty || (difficulty === 'random' ? 'medium' : difficulty);

  // Clean summary labels for setup preview & compact gameplay header
  const timedSubLabel =
    timedOption === 'speed'
      ? 'Speed 20s'
      : timedOption === 'blitz'
        ? 'Blitz 10s'
        : `${timedOption === 'custom' ? (parseInt(customTimedSeconds, 10) || 30) : timedOption}s / word`;

  const endlessSubLabel = isEndlessTimed
    ? endlessTimerOption === '60'
      ? '1 Min'
      : endlessTimerOption === '120'
        ? '2 Mins'
        : `${parseInt(customEndlessTime, 10) || 90}s`
    : 'Untimed';

  const activeModeBadge =
    mode === 'endless'
      ? `Endless • ${endlessSubLabel}`
      : mode === 'timed'
        ? `Timed • ${timedSubLabel}`
        : 'Casual';

  // Pointer tracking for light-dismiss fallback on breakdown dialog when browser lacks closedby="any"
  const isOutsideDialog = (e, dlg) => {
    const r = dlg.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };

  const revealedHintCount = [hints.category, hints.definition, hints['first-letter']].filter(Boolean).length;
  const hasBelowGameHints = Boolean(
    hints.category || hints.definition || hints['first-letter'] || loadingHint
  );

  const renderHintButtons = (closeAfterPress = false) => (
    <div className="hint-buttons-stack">
      <button
        type="button"
        className={`hint-btn ${hints.category ? 'revealed' : ''}`}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => {
          if (closeAfterPress) pendingHintRecenterRef.current = true;
          handleGetHint('category');
          if (closeAfterPress) setShowHintsPopout(false);
        }}
        disabled={
          Boolean(hints.category) ||
          (isHardcore && hardcoreHintsLeft.category <= 0) ||
          loadingHint === 'category' ||
          showQuitModal
        }
      >
        {hints.category ? <IconCheck /> : <IconBulb />}
        <span>
          {hints.category
            ? 'Category Revealed'
            : isHardcore
              ? `Category (${hardcoreHintsLeft.category})`
              : loadingHint === 'category'
                ? 'Loading...'
                : 'Category'}
        </span>
      </button>

      <button
        type="button"
        className={`hint-btn ${hints.definition ? 'revealed' : ''}`}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => {
          if (closeAfterPress) pendingHintRecenterRef.current = true;
          handleGetHint('definition');
          if (closeAfterPress) setShowHintsPopout(false);
        }}
        disabled={
          Boolean(hints.definition) ||
          (isHardcore && hardcoreHintsLeft.definition <= 0) ||
          loadingHint === 'definition' ||
          showQuitModal
        }
      >
        {hints.definition ? <IconCheck /> : <IconBook />}
        <span>
          {hints.definition
            ? 'Definition Revealed'
            : isHardcore
              ? `Definition (${hardcoreHintsLeft.definition})`
              : loadingHint === 'definition'
                ? 'Loading...'
                : 'Definition'}
        </span>
      </button>

      <button
        type="button"
        className={`hint-btn ${hints['first-letter'] ? 'revealed' : ''}`}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => {
          if (closeAfterPress) pendingHintRecenterRef.current = true;
          handleGetHint('first-letter');
          if (closeAfterPress) setShowHintsPopout(false);
        }}
        disabled={
          Boolean(hints['first-letter']) ||
          (isHardcore && hardcoreHintsLeft['first-letter'] <= 0) ||
          loadingHint === 'first-letter' ||
          showQuitModal
        }
      >
        {hints['first-letter'] ? <IconCheck /> : <IconFirstLetter />}
        <span>
          {hints['first-letter']
            ? `Starts with "${hints['first-letter']}"`
            : isHardcore
              ? `1st Letter (${hardcoreHintsLeft['first-letter']})`
              : loadingHint === 'first-letter'
                ? 'Loading...'
                : '1st Letter'}
        </span>
      </button>

      <button
        type="button"
        className={`hint-btn ${isRandomLetterDisabled ? 'revealed' : ''}`}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => {
          if (closeAfterPress) pendingHintRecenterRef.current = true;
          handleRandomLetterHint();
          if (closeAfterPress) setShowHintsPopout(false);
        }}
        disabled={
          isRandomLetterDisabled ||
          showQuitModal ||
          loading
        }
        title={
          isHardcore
            ? `Reveal a letter (${randomLetterHintsLeft} left for entire run)`
            : allLettersRevealed
              ? 'All letters in this word are revealed'
              : `Reveal a letter (${randomLetterHintsLeft} left for this word)`
        }
      >
        {allLettersRevealed ? <IconCheck /> : <IconSparkle />}
        <span>
          {allLettersRevealed
            ? 'All Letters Revealed'
            : `Reveal Letter (${randomLetterHintsLeft})`}
        </span>
      </button>
    </div>
  );

  const renderRevealedHints = (showLoadingState = false) => {
    const hasCards = Boolean(hints.category || hints.definition || hints['first-letter']);
    if (!hasCards && !(showLoadingState && loadingHint)) return null;
    return (
      <div className="hint-cards" onMouseDown={(e) => e.preventDefault()}>
        {hints.category && (
          <div className="hint-card category">
            <span className="hint-card-label">Category:</span>
            <span className="hint-card-content">{hints.category}</span>
          </div>
        )}
        {hints.definition && (
          <div className="hint-card definition">
            <span className="hint-card-label">Definition:</span>
            <span className="hint-card-content">{hints.definition}</span>
          </div>
        )}
        {hints['first-letter'] && (
          <div className="hint-card first-letter">
            <span className="hint-card-label">First Letter:</span>
            <span className="hint-card-content">
              Starts with <strong>{hints['first-letter']}</strong>
            </span>
          </div>
        )}
        {showLoadingState && loadingHint && !hints[loadingHint] && (
          <div className="hint-loading-note" role="status">
            Loading {loadingHint === 'first-letter' ? 'first letter' : loadingHint} hint...
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      className={`workspace-layout ${!isCompactViewport && isMenuCollapsed ? 'sidebar-collapsed' : ''} ${showHintsSidebar ? 'has-hints-sidebar' : ''}`}
    >
      {/* COMPACT TOP TRIGGER BAR ON NARROW SCREENS (<= 820px): opens Modes & Rules overlay sidebar without pushing content down */}
      <div className="mode-mobile-bar">
        <button
          type="button"
          className="sidebar-toggle-btn mode-mobile-trigger"
          aria-expanded={isMobileDrawerOpen}
          aria-controls={modeDrawerId}
          onClick={() => setIsMobileDrawerOpen((prev) => !prev)}
        >
          <IconPanelToggle collapsed={!isMobileDrawerOpen} size={18} />
          <span>Modes &amp; Rules</span>
        </button>
        <div className="mode-mobile-summary">
          <span className="mode-mobile-pill">{activeModeBadge}</span>
          <span className="mode-mobile-pill">{DIFFICULTY_CONFIG[difficulty]?.label}</span>
          {isHardcore && <span className="mode-mobile-pill hc">HC</span>}
        </div>
      </div>

      {isCompactViewport && isMobileDrawerOpen && (
        <div
          className="mode-drawer-backdrop"
          aria-hidden="true"
          onClick={() => setIsMobileDrawerOpen(false)}
        />
      )}

      {/* LEFT COLLAPSIBLE MODE & SETTINGS SIDEBAR (Overlay drawer on <= 820px, sticky sidebar on desktop) */}
      <aside
        id={modeDrawerId}
        className={`mode-sidebar ${!isCompactViewport && isMenuCollapsed ? 'collapsed' : ''} ${isCompactViewport && isMobileDrawerOpen ? 'drawer-open' : ''}`}
        aria-label="Game Modes & Settings"
        aria-hidden={isCompactViewport && !isMobileDrawerOpen ? true : undefined}
        inert={isCompactViewport && !isMobileDrawerOpen ? true : undefined}
      >
        <div className="sidebar-top">
          {(isCompactViewport || !isMenuCollapsed) && (
            <h2 className="sidebar-heading">Modes &amp; Rules</h2>
          )}
          <button
            type="button"
            className="sidebar-toggle-btn"
            aria-expanded={isCompactViewport ? isMobileDrawerOpen : !isMenuCollapsed}
            aria-controls={sidebarContentId}
            onClick={() => {
              if (isCompactViewport) {
                setIsMobileDrawerOpen(false);
              } else {
                setIsMenuCollapsed((prev) => !prev);
              }
            }}
            title={
              isCompactViewport
                ? 'Close mode menu'
                : isMenuCollapsed
                  ? 'Expand mode menu'
                  : 'Collapse mode menu'
            }
          >
            {isCompactViewport ? (
              <>
                <IconClose size={16} />
                <span className="sidebar-toggle-text">Close</span>
              </>
            ) : (
              <>
                <IconPanelToggle collapsed={isMenuCollapsed} size={18} />
                <span className="sidebar-toggle-text">
                  {isMenuCollapsed ? 'Modes' : 'Collapse'}
                </span>
              </>
            )}
          </button>
        </div>

        {/* Compact Rail Summary when Collapsed on Desktop */}
        {!isCompactViewport && isMenuCollapsed && (
          <div className="sidebar-rail-status" aria-hidden="true">
            <span className={`rail-badge mode-${mode}`} title={activeModeBadge}>
              {MODE_CONFIG[mode]?.label?.charAt(0)}
            </span>
            <span className={`rail-badge diff-${difficulty}`} title={DIFFICULTY_CONFIG[difficulty]?.label}>
              {DIFFICULTY_CONFIG[difficulty]?.label?.charAt(0)}
            </span>
            {isHardcore && (
              <span className="rail-badge rail-hc" title="Hardcore ON">
                HC
              </span>
            )}
          </div>
        )}

        {/* Full Collapsible Controls */}
        <div
          id={sidebarContentId}
          className="sidebar-content"
          hidden={!isCompactViewport && isMenuCollapsed}
        >
          {isLocked && (
            <div className="sidebar-lock-banner" role="status">
              Round in progress — quit or finish to change mode
            </div>
          )}

          {/* Mode Selection (Compact 3-tab row + active caption so whole menu fits without scrolling) */}
          <div className="sidebar-section">
            <span className="sidebar-label">Choose Mode</span>
            <div className="sidebar-mode-tabs" role="group" aria-label="Game Mode">
              {Object.entries(MODE_CONFIG).map(([key, config]) => {
                const active = mode === key;
                return (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={active}
                    className={`sidebar-mode-tab ${key} ${active ? 'active' : ''}`}
                    disabled={isLocked && !active}
                    onClick={() => handleModeChange(key)}
                  >
                    {config.label}
                  </button>
                );
              })}
            </div>
            <p className="sidebar-mode-caption">{MODE_CONFIG[mode]?.desc}</p>
          </div>

          {/* Timed Sub-modes */}
          {mode === 'timed' && (
            <div className="sidebar-section">
              <span className="sidebar-label">Time per Word</span>
              <div className="sidebar-chips" role="group" aria-label="Timed Sub-mode">
                {TIMED_SUBMODES.map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    aria-pressed={timedOption === sub.id}
                    className={`chip-btn ${timedOption === sub.id ? 'active' : ''}`}
                    disabled={isLocked}
                    onClick={() => handleTimedOptionChange(sub.id)}
                  >
                    {sub.label}
                  </button>
                ))}
              </div>
              {timedOption === 'custom' && (
                <div className="custom-input-row">
                  <label htmlFor={timedCustomId} className="custom-input-label">
                    Seconds (5–300):
                  </label>
                  <input
                    id={timedCustomId}
                    type="number"
                    min="5"
                    max="300"
                    step="5"
                    className="custom-count-input"
                    value={customTimedSeconds}
                    onChange={handleCustomTimedSecondsChange}
                    onBlur={handleCustomTimedSecondsBlur}
                    disabled={isLocked}
                  />
                  <span className="custom-time-unit">s</span>
                </div>
              )}
            </div>
          )}

          {/* Endless Clock Options */}
          {mode === 'endless' && (
            <div className="sidebar-section">
              <span className="sidebar-label">Endless Clock</span>
              <div className="sidebar-chips" role="group" aria-label="Endless Timer Mode">
                {[
                  { id: 'untimed', label: 'Untimed' },
                  { id: '60', label: '1 Min' },
                  { id: '120', label: '2 Mins' },
                  { id: 'custom', label: 'Custom' }
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={endlessTimerOption === opt.id}
                    className={`chip-btn ${endlessTimerOption === opt.id ? 'active' : ''}`}
                    disabled={isLocked}
                    onClick={() => handleEndlessTimerOptionChange(opt.id)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              {endlessTimerOption === 'custom' && (
                <div className="custom-input-row">
                  <label htmlFor={endlessCustomId} className="custom-input-label">
                    Seconds (10–600):
                  </label>
                  <input
                    id={endlessCustomId}
                    type="number"
                    min="10"
                    max="600"
                    step="5"
                    className="custom-count-input"
                    value={customEndlessTime}
                    onChange={handleCustomEndlessTimeChange}
                    onBlur={handleCustomEndlessTimeBlur}
                    disabled={isLocked}
                  />
                  <span className="custom-time-unit">s</span>
                </div>
              )}
            </div>
          )}

          {/* Words per Round */}
          {mode !== 'endless' && (
            <div className="sidebar-section">
              <span className="sidebar-label">Words per Round</span>
              <div className="sidebar-chips" role="group" aria-label="Words Goal">
                {WORD_COUNT_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={wordCountOption === opt.id}
                    className={`chip-btn ${wordCountOption === opt.id ? 'active' : ''}`}
                    disabled={isLocked}
                    onClick={() => handleWordCountOptionChange(opt.id)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              {wordCountOption === 'custom' && (
                <div className="custom-input-row">
                  <label htmlFor={wordCountCustomId} className="custom-input-label">
                    Words (3–100):
                  </label>
                  <input
                    id={wordCountCustomId}
                    type="number"
                    min="3"
                    max="100"
                    className="custom-count-input"
                    value={customWordCount}
                    onChange={handleCustomWordCountChange}
                    onBlur={handleCustomWordCountBlur}
                    disabled={isLocked}
                  />
                </div>
              )}
            </div>
          )}

          {/* Difficulty Selection */}
          <div className="sidebar-section">
            <span className="sidebar-label">Difficulty</span>
            <div className="sidebar-diff-grid" role="group" aria-label="Difficulty Level">
              {Object.entries(DIFFICULTY_CONFIG).map(([key, config]) => {
                const active = difficulty === key;
                return (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={active}
                    className={`diff-card-btn ${key} ${active ? 'active' : ''}`}
                    disabled={isLocked && !active}
                    onClick={() => handleDifficultyChange(key)}
                  >
                    <span className="diff-card-name">{config.label}</span>
                    <span className="diff-card-desc">{config.desc}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Hardcore Toggle */}
          {mode !== 'casual' && (
            <div className="sidebar-section">
              <button
                type="button"
                aria-pressed={isHardcore}
                className={`hardcore-toggle-card ${isHardcore ? 'active' : ''}`}
                disabled={isLocked}
                onClick={handleToggleHardcore}
              >
                <div className="hardcore-toggle-info">
                  <span className="hardcore-toggle-title">
                    <span>Hardcore Rules</span>
                  </span>
                  <span className="hardcore-toggle-desc">
                    3 skips and 1 hint each
                  </span>
                </div>
                <span className="hardcore-switch" aria-hidden="true">
                  <span className="hardcore-switch-thumb" />
                </span>
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* CENTER MAIN PLAY AREA */}
      <main className="center-stage">
        <header className="hero-header">
          <h1 className="brand-emblem" aria-label="Jumbled">
            {HERO_TILES.map((t, idx) => (
              <span key={idx} className={`hero-tile hero-tile--${t.tone}`} aria-hidden="true">
                {t.char}
              </span>
            ))}
          </h1>
          <p className="brand-subtitle">
            {gameStarted
              ? activeModeBadge
              : 'Unscramble the word before time runs out.'}
          </p>
        </header>

        {/* IDLE / READY TO PLAY STAGE IN THE MIDDLE */}
        {!gameStarted && (
          <section className="stage-section" aria-label="Ready to Play">
            <div className="surface-card lobby-card">
              <div className="lobby-summary-block">
                <h2 className="lobby-heading">Start a Round</h2>
                <p className="launch-summary">
                  <span>{activeModeBadge}</span>
                  {!isEndlessMode && <span>{targetWordsCount} words</span>}
                  <span>
                    {DIFFICULTY_CONFIG[difficulty]?.label} ({DIFFICULTY_CONFIG[difficulty]?.desc})
                  </span>
                  {isHardcore && <span className="launch-summary-hc">Hardcore</span>}
                </p>
              </div>

              <div className="lobby-records">
                <div className="lobby-stat-item">
                  <span className="record-label">High score</span>
                  <span className="record-value">{currentHighScore}</span>
                </div>
                {mode !== 'casual' && (
                  <div className="lobby-stat-item">
                    <span className="record-label">Best streak</span>
                    <span className="record-value record-value--best">{currentBestStreak}</span>
                  </div>
                )}
              </div>

              <button
                type="button"
                id="start-btn"
                className="start-cta-btn"
                onClick={handleStartGame}
              >
                Play Game
              </button>
            </div>
          </section>
        )}

        {/* ACTIVE GAMEPLAY & SUMMARY VIEW IN THE MIDDLE */}
        {gameStarted && (
          <section className="game-view result" aria-label="Gameplay">
            {/* Unified Live Scoreboard */}
            <div className="scoreboard" aria-label="Scoreboard">
              <div className="stat-card">
                <span className="stat-label">Score</span>
                <span className="stat-value score">{score}</span>
              </div>
              {mode !== 'casual' && (
                <>
                  <div className={`stat-card ${currentStreak > 0 ? 'streak-active' : ''}`}>
                    <span className="stat-label">Streak</span>
                    <span className="stat-value streak">{currentStreak}</span>
                  </div>
                  <div className="stat-card">
                    <span className="stat-label">Best streak</span>
                    <span className="stat-value best">{currentBestStreak}</span>
                  </div>
                </>
              )}
              <div className="stat-card">
                <span className="stat-label">High score</span>
                <span className="stat-value high">{currentHighScore}</span>
              </div>
            </div>

            {/* Light-Theme Hardcore Run Inventory */}
            {isHardcore && !isRoundComplete && !isTimeUp && (
              <div className="hardcore-hud" aria-label="Hardcore inventory">
                <span className="hardcore-hud-title">
                  <span>Hardcore Inventory</span>
                </span>
                <div className="hardcore-badges">
                  <span className={`hardcore-pill ${hardcoreSkipsLeft > 0 ? 'active' : 'empty'}`}>
                    Skips: {hardcoreSkipsLeft}/3
                  </span>
                  <span className={`hardcore-pill ${hardcoreHintsLeft.category > 0 ? 'active' : 'empty'}`}>
                    Category: {hardcoreHintsLeft.category}/1
                  </span>
                  <span className={`hardcore-pill ${hardcoreHintsLeft.definition > 0 ? 'active' : 'empty'}`}>
                    Definition: {hardcoreHintsLeft.definition}/1
                  </span>
                  <span className={`hardcore-pill ${hardcoreHintsLeft['first-letter'] > 0 ? 'active' : 'empty'}`}>
                    1st Letter: {hardcoreHintsLeft['first-letter']}/1
                  </span>
                  <span className={`hardcore-pill ${hardcoreHintsLeft['random-letter'] > 0 ? 'active' : 'empty'}`}>
                    Reveal: {hardcoreHintsLeft['random-letter']}/{maxHcRandomLetterHints}
                  </span>
                </div>
              </div>
            )}

            {/* Loading State inside Arena Card */}
            {loading && (
              <div className="surface-card arena-card arena-card--loading">
                <div className="loading-spinner" aria-hidden="true" />
                <p className="loading">Loading next word...</p>
                <button
                  type="button"
                  className="danger-btn quit-action-btn"
                  onClick={handleRequestQuit}
                >
                  <IconLogOut size={16} />
                  <span>Quit Mode</span>
                </button>
              </div>
            )}

            {/* Round Complete / Time's Up Summary Card */}
            {!loading && (isRoundComplete || isTimeUp) && (
              <div className={`surface-card round-complete-card ${isTimeUp ? 'time-up' : ''}`}>
                <h2 className={`round-complete-title ${isTimeUp ? 'time-up' : ''}`}>
                  {isRoundComplete
                    ? 'Round Complete!'
                    : isHardcore
                      ? 'Hardcore Run Ended'
                      : isEndlessTimed
                        ? 'Time Expired!'
                        : "Time's Up!"}
                </h2>

                {isRoundComplete && (
                  <p className="round-complete-desc">You finished all {targetWordsCount} words!</p>
                )}

                {isTimeUp && revealedAnswer && (
                  <div className="revealed-answer-block">
                    <span className="revealed-answer-label">Correct Answer</span>
                    <div className="revealed-answer-tiles" aria-label={`Answer: ${revealedAnswer}`}>
                      {revealedAnswer.toUpperCase().split('').map((ch, idx) => (
                        <span key={idx} className="answer-tile">{ch}</span>
                      ))}
                    </div>
                  </div>
                )}

                {isTimeUp && (
                  <p className="round-complete-desc">
                    {isEndlessMode
                      ? `Endless run ended at word ${currentWordNumber}.`
                      : `Round ended at word ${currentWordNumber} of ${targetWordsCount}.`}
                  </p>
                )}

                <div className="round-stats-grid">
                  <div className="round-stat-item">
                    <div className="round-stat-item-label">Words Solved</div>
                    <div className="round-stat-item-value">
                      {isEndlessMode
                        ? roundSolvedCount
                        : `${roundSolvedCount} / ${targetWordsCount}`}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="round-stat-item clickable"
                    onClick={() => setShowBreakdownModal(true)}
                  >
                    <div className="round-stat-item-label">
                      Accuracy <span className="stat-clickable-hint">Details</span>
                    </div>
                    <div className="round-stat-item-value">{accuracyPercent}%</div>
                    <div className="round-stat-item-sub">
                      {totalCorrectTries} / {totalTries} {totalTries === 1 ? 'try' : 'tries'}
                    </div>
                  </button>
                  <div className="round-stat-item">
                    <div className="round-stat-item-label">Final Score</div>
                    <div className="round-stat-item-value">{score}</div>
                  </div>
                  {mode !== 'casual' && (
                    <div className="round-stat-item">
                      <div className="round-stat-item-label">Best Streak</div>
                      <div className="round-stat-item-value">{currentBestStreak}</div>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  className="breakdown-trigger-btn"
                  onClick={() => setShowBreakdownModal(true)}
                >
                  <IconChart size={16} />
                  <span>View Tries Breakdown per Word</span>
                </button>

                <div className="button-group">
                  <button id="again-btn" type="button" onClick={handleRestartRound}>
                    Play Again
                  </button>
                  <button
                    type="button"
                    className="secondary-btn"
                    onClick={handleConfirmQuit}
                  >
                    Back to Lobby
                  </button>
                </div>
              </div>
            )}

            {/* Active Word Puzzle Arena Card */}
            {!loading && !isTimeUp && !isRoundComplete && currentWord && (
              <div ref={arenaCardRef} className="surface-card arena-card">
                {/* Word Progress & Difficulty Badges */}
                <div className="arena-badges-row">
                  <span className={`progress-badge ${isEndlessMode ? 'endless' : ''}`}>
                    {isEndlessMode
                      ? `Word ${currentWordNumber} • Endless`
                      : `Word ${currentWordNumber} of ${targetWordsCount}`}
                  </span>
                  <span className={`difficulty-tag ${DIFFICULTY_CONFIG[displayDifficulty]?.badgeClass}`}>
                    {difficulty === 'random'
                      ? `Random (${displayDifficulty.toUpperCase()})`
                      : DIFFICULTY_CONFIG[displayDifficulty]?.label}
                  </span>
                  {isHardcore && <span className="difficulty-tag hardcore">Hardcore</span>}
                </div>

                {/* Countdown Timer Bar */}
                {maxDuration && (
                  <div className="timer-container">
                    <div className="timer-header">
                      <span className="timer-label">
                        <IconClock size={15} />
                        <span>Time Remaining</span>
                      </span>
                      <span className={`timer-badge ${timerStatusClass}`}>
                        {formatTimeBadge(timeLeft)}
                      </span>
                    </div>
                    <div className="timer-bar-track">
                      <div
                        className={`timer-bar-fill ${timerStatusClass}`}
                        style={{ width: `${timerPercentage}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* Fixed-Height Live Feedback Slot */}
                <div className="feedback-slot" aria-live="polite">
                  {successToast ? (
                    <div className="success-toast">
                      {successToast.message ? (
                        <span>{successToast.message}</span>
                      ) : (
                        <>
                          <span>Correct! +{successToast.points} pts</span>
                          {successToast.timeBonus && (
                            <span className="time-bonus-toast">+{successToast.timeBonus}s</span>
                          )}
                          {mode !== 'casual' && successToast.streak > 1 && (
                            <span>(Streak x{successToast.streak})</span>
                          )}
                          {mode !== 'casual' && successToast.speedBonus && <span>(Speed Bonus!)</span>}
                        </>
                      )}
                    </div>
                  ) : skipPenaltyNotice ? (
                    <p className="time-penalty-notice">-5 seconds penalty for skip!</p>
                  ) : mode !== 'casual' && streakBrokenNotice ? (
                    <p className="streak-notice">Streak reset to 0!</p>
                  ) : null}
                </div>

                {/* Scrambled Word Tile Rack */}
                <div
                  className="outcome scramble-rack"
                  aria-label={`Scrambled letters: ${currentWord.jumbled.split('').join(' ')}`}
                >
                  {currentWord.jumbled.split('').map((char, idx) => (
                    <span key={idx} className="scramble-tile" aria-hidden="true">
                      {char}
                    </span>
                  ))}
                </div>

                {/* Letter Boxes Input & Action Buttons */}
                <form onSubmit={handleSubmit} className="wordle-form">
                  <div
                    ref={wordleRowRef}
                    className={`wordle-row ${isWrong ? 'shake' : ''} ${isInputFlashing ? 'bounce' : ''}`}
                    style={{ '--word-len': currentWord.jumbled.length }}
                    role="group"
                    aria-label="Word letters input"
                  >
                    {Array.from({ length: currentWord.jumbled.length }).map((_, index) => {
                      const letter = letters[index] || '';
                      const isLockedLetter = lockedIndices.includes(index);
                      const isCorrectPlace =
                        (allowGreenCheck || isLockedLetter) &&
                        Boolean(currentWord.answer) &&
                        Boolean(letter) &&
                        letter.toLowerCase() === currentWord.answer[index]?.toLowerCase();
                      const isGreen = isCorrectPlace || isInputFlashing;

                      return (
                        <input
                          key={index}
                          ref={(el) => {
                            boxRefs.current[index] = el;
                            if (index === 0) inputRef.current = el;
                          }}
                          type="text"
                          inputMode="text"
                          maxLength={1}
                          autoComplete="off"
                          autoCorrect="off"
                          autoCapitalize="characters"
                          spellCheck="false"
                          id={index === 0 ? 'input' : `input-${index}`}
                          className={`wordle-box ${letter ? 'has-letter' : ''} ${isGreen ? 'box-correct' : ''} ${isLockedLetter ? 'box-locked' : ''}`}
                          value={letter}
                          readOnly={isLockedLetter}
                          onChange={(e) => handleBoxChange(index, e)}
                          onKeyDown={(e) => handleBoxKeyDown(index, e)}
                          onPaste={(e) => handleBoxPaste(index, e)}
                          onFocus={(e) => e.target.select()}
                          disabled={showQuitModal}
                          title={isLockedLetter ? `Revealed letter "${letter}" (Locked)` : undefined}
                          aria-label={`Letter ${index + 1} of ${currentWord.jumbled.length}${isLockedLetter ? ' (Revealed and Locked)' : ''}`}
                        />
                      );
                    })}
                  </div>

                  <div className="button-group">
                    <button type="submit" id="submit-btn" disabled={showQuitModal}>
                      Submit Answer
                    </button>
                    <button
                      type="button"
                      id="again-btn"
                      className="secondary-btn"
                      onClick={handleSkipWord}
                      disabled={
                        showQuitModal ||
                        (isHardcore && hardcoreSkipsLeft <= 0)
                      }
                    >
                      {isHardcore
                        ? hardcoreSkipsLeft > 0
                          ? `Skip (${hardcoreSkipsLeft} left)`
                          : 'No Skips Left'
                        : isEndlessTimed
                          ? 'Skip Word (-5s)'
                          : 'Skip Word'}
                    </button>
                    <button
                      type="button"
                      className="hints-popout-trigger"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => setShowHintsPopout(true)}
                      disabled={showQuitModal}
                      aria-haspopup="dialog"
                      aria-expanded={isHintsPopoutOpen}
                    >
                      <IconBulb size={16} />
                      <span>{revealedHintCount > 0 ? `Hints (${revealedHintCount})` : 'Hints'}</span>
                    </button>
                    <button
                      type="button"
                      className="danger-btn quit-action-btn"
                      onClick={handleRequestQuit}
                    >
                      <IconLogOut size={16} />
                      <span>Quit Mode</span>
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Revealed Hints Displayed Below Game on <= 1079px Screens */}
            {!loading && !isTimeUp && !isRoundComplete && currentWord && hasBelowGameHints && (
              <section className="below-game-hints surface-card" aria-label="Revealed Hints">
                <div className="below-game-hints-header">
                  <h2 className="sidebar-heading">Hints</h2>
                  {isHardcore && <span className="hints-hc-note">Strict run inventory</span>}
                </div>
                {renderRevealedHints(true)}
              </section>
            )}
          </section>
        )}
      </main>

      {/* RIGHT HINTS SIDEBAR (Side-by-side on wide desktop >= 1080px) */}
      {showHintsSidebar && (
        <aside
          className="hints-sidebar surface-card"
          aria-label="Word Hints"
          onMouseDown={(e) => e.preventDefault()}
        >
          <div className="hints-sidebar-header">
            <h2 className="sidebar-heading">Hints</h2>
            {isHardcore && <span className="hints-hc-note">Strict run inventory</span>}
          </div>

          {renderHintButtons(false)}
          {renderRevealedHints(false)}
        </aside>
      )}

      {/* Native <dialog>: Hints Pop-Out (for <= 1079px screens; closes automatically after a hint is pressed) */}
      <dialog
        ref={hintsDialogRef}
        className="app-dialog app-dialog--hints"
        closedby="any"
        aria-labelledby="hints-dialog-title"
        onCancel={(e) => {
          e.preventDefault();
          setShowHintsPopout(false);
        }}
        onClose={() => {
          if (showHintsPopout) setShowHintsPopout(false);
        }}
        onPointerDown={(e) => {
          if (hintsDialogRef.current) {
            hintsPressedOutsideRef.current = isOutsideDialog(e, hintsDialogRef.current);
          }
        }}
        onPointerUp={(e) => {
          if (
            hintsPressedOutsideRef.current &&
            hintsDialogRef.current &&
            isOutsideDialog(e, hintsDialogRef.current)
          ) {
            setShowHintsPopout(false);
          }
          hintsPressedOutsideRef.current = false;
        }}
      >
        <div className="dialog-body dialog-body--hints">
          <div className="breakdown-modal-header">
            <div>
              <h2 id="hints-dialog-title" className="sidebar-heading">Hints</h2>
              {isHardcore && <span className="hints-hc-note">Strict run inventory</span>}
            </div>
            <button
              type="button"
              className="modal-close-icon"
              onClick={() => setShowHintsPopout(false)}
              aria-label="Close hints"
            >
              <IconClose size={20} />
            </button>
          </div>
          {renderHintButtons(true)}
        </div>
      </dialog>

      {/* Native <dialog>: Quit Confirmation with Clock Pausing */}
      <dialog
        ref={quitDialogRef}
        className="app-dialog"
        closedby="closerequest"
        aria-labelledby="quit-dialog-title"
        onCancel={(e) => {
          e.preventDefault();
          handleCancelQuit();
        }}
        onClose={() => {
          if (showQuitModal) handleCancelQuit();
        }}
      >
        <div className="dialog-body">
          <span className="modal-paused-tag">Clock Paused</span>
          <h1 id="quit-dialog-title" className="modal-title">Quit Current Mode?</h1>
          <p className="modal-message">
            {mode !== 'casual' && currentStreak > 0
              ? `Are you sure you want to quit? Your active streak of ${currentStreak} will be reset.`
              : 'Are you sure you want to quit and return to game setup?'}
          </p>
          <div className="modal-actions">
            <button
              type="button"
              className="modal-resume-btn"
              onClick={handleCancelQuit}
              autoFocus
            >
              Resume Game
            </button>
            <button
              type="button"
              className="danger-btn modal-quit-btn"
              onClick={handleConfirmQuit}
            >
              Quit Mode
            </button>
          </div>
        </div>
      </dialog>

      {/* Native <dialog>: Word Tries Breakdown */}
      <dialog
        ref={breakdownDialogRef}
        className="app-dialog app-dialog--wide"
        closedby="any"
        aria-labelledby="breakdown-modal-title"
        onCancel={(e) => {
          e.preventDefault();
          setShowBreakdownModal(false);
        }}
        onClose={() => {
          if (showBreakdownModal) setShowBreakdownModal(false);
        }}
        onPointerDown={(e) => {
          if (breakdownDialogRef.current) {
            breakdownPressedOutsideRef.current = isOutsideDialog(e, breakdownDialogRef.current);
          }
        }}
        onPointerUp={(e) => {
          if (
            breakdownPressedOutsideRef.current &&
            breakdownDialogRef.current &&
            isOutsideDialog(e, breakdownDialogRef.current)
          ) {
            setShowBreakdownModal(false);
          }
          breakdownPressedOutsideRef.current = false;
        }}
      >
        <div className="dialog-body dialog-body--breakdown">
          <div className="breakdown-modal-header">
            <div>
              <h1 id="breakdown-modal-title" className="modal-title">Word Tries Breakdown</h1>
              <p className="breakdown-subtitle">See how many tries each word took to solve</p>
            </div>
            <button
              type="button"
              className="modal-close-icon"
              onClick={() => setShowBreakdownModal(false)}
              aria-label="Close breakdown"
            >
              <IconClose size={20} />
            </button>
          </div>

          <div className="breakdown-list">
            {wordTriesHistory.length === 0 ? (
              <p className="breakdown-empty">No word attempts recorded this round.</p>
            ) : (
              wordTriesHistory.map((item, index) => (
                <div
                  key={`${item.wordId || index}-${index}`}
                  className={`breakdown-card status-${item.status}`}
                >
                  <div className="breakdown-card-left">
                    <span className="breakdown-word-index">#{item.wordNumber || index + 1}</span>
                    <span className="breakdown-word-answer">{item.answer?.toUpperCase()}</span>
                    {item.difficulty && (
                      <span className={`breakdown-diff-tag ${item.difficulty}`}>
                        {item.difficulty}
                      </span>
                    )}
                  </div>
                  <div className="breakdown-card-right">
                    <span className="breakdown-tries-badge">
                      {item.tries} {item.tries === 1 ? 'try' : 'tries'}
                      {item.status === 'solved' && item.tries === 1 && (
                        <span className="first-try-star" title="Solved on first try!">
                          <IconStar size={13} />
                        </span>
                      )}
                    </span>
                    <span className={`breakdown-status-badge ${item.status}`}>
                      {item.status === 'solved' ? (
                        <>
                          <IconCheck size={12} />
                          <span>Solved</span>
                        </>
                      ) : item.status === 'skipped' ? (
                        <>
                          <IconSkip size={12} />
                          <span>Skipped</span>
                        </>
                      ) : (
                        <>
                          <IconClock size={12} />
                          <span>Time Up</span>
                        </>
                      )}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="breakdown-summary-footer">
            <div className="breakdown-summary-stat">
              <span className="breakdown-summary-label">Words</span>
              <span className="breakdown-summary-val">{wordTriesHistory.length}</span>
            </div>
            <div className="breakdown-summary-stat">
              <span className="breakdown-summary-label">Total Tries</span>
              <span className="breakdown-summary-val">{totalTries}</span>
            </div>
            <div className="breakdown-summary-stat">
              <span className="breakdown-summary-label">Avg Tries / Word</span>
              <span className="breakdown-summary-val">
                {wordTriesHistory.length > 0
                  ? (totalTries / wordTriesHistory.length).toFixed(1)
                  : '0'}
              </span>
            </div>
            <div className="breakdown-summary-stat">
              <span className="breakdown-summary-label">Accuracy</span>
              <span className="breakdown-summary-val highlight">{accuracyPercent}%</span>
            </div>
          </div>

          <div className="modal-actions">
            <button
              type="button"
              className="modal-resume-btn"
              onClick={() => setShowBreakdownModal(false)}
              autoFocus
            >
              Close Breakdown
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}

export default App;
