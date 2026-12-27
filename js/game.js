/* ==========================================================================
   ORIGAMI DERBY — Origami Tasting Challenge Mini-Game (Pure Vanilla JS)
   - 5-round Japanese illustrated food-name matching game (from pool of 8 dishes)
   - Zero external audio files: Web Audio API Japanese pentatonic koto & chime synth
   - Pure CSS/JS origami confetti burst, card pop/shake animations
   - Full live trilingual support (EN · 繁體中文 · 日本語)
   ========================================================================== */

(function () {
  'use strict';

  const DISH_POOL = [
    { id: 'temaki', img: 'assets/images/game/game-temaki.png' },
    { id: 'unagi', img: 'assets/images/game/game-unagi.png' },
    { id: 'katsuCurry', img: 'assets/images/game/game-katsu-curry.png' },
    { id: 'oyster', img: 'assets/images/game/game-oyster.png' },
    { id: 'takoyaki', img: 'assets/images/game/game-takoyaki.png' },
    { id: 'gyoza', img: 'assets/images/game/game-gyoza.png' },
    { id: 'yakitori', img: 'assets/images/game/game-yakitori.png' },
    { id: 'matcha', img: 'assets/images/game/game-matcha.png' }
  ];

  const TOTAL_ROUNDS = 5;

  /* ---------- Lightweight Web Audio API Japanese Sound Synthesizer ---------- */
  const SoundFX = (function () {
    let ctx = null;
    let muted = false;

    function ensureCtx() {
      if (muted) return null;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!ctx) {
        ctx = new AudioCtx();
      }
      if (ctx.state === 'suspended') {
        ctx.resume().catch(function () {});
      }
      return ctx;
    }

    function playNote(freq, startOffset, duration, type, peakGain) {
      const ac = ensureCtx();
      if (!ac) return;
      const now = ac.currentTime + startOffset;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type || 'triangle';
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(peakGain || 0.14, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    return {
      isMuted: function () { return muted; },
      toggleMute: function () {
        muted = !muted;
        if (!muted) {
          this.playTap();
        }
        return muted;
      },
      playTap: function () {
        playNote(587.33, 0, 0.08, 'sine', 0.07); // D5 gentle pluck
      },
      playStart: function () {
        // Ascending Japanese pentatonic koto strum (D5 - E5 - A5 - D6)
        playNote(587.33, 0.00, 0.24, 'triangle', 0.11);
        playNote(659.25, 0.07, 0.24, 'triangle', 0.11);
        playNote(880.00, 0.14, 0.28, 'triangle', 0.12);
        playNote(1174.66, 0.21, 0.42, 'sine', 0.13);
      },
      playCorrect: function () {
        // Bright joyful Japanese chime arpeggio (E5 - G#5 - B5 - E6)
        playNote(659.25, 0.00, 0.26, 'triangle', 0.13);
        playNote(830.61, 0.07, 0.28, 'triangle', 0.13);
        playNote(987.77, 0.14, 0.34, 'sine', 0.13);
        playNote(1318.51, 0.21, 0.52, 'sine', 0.14);
      },
      playWrong: function () {
        // Soft polite wooden hyoshigi low knock
        playNote(233.08, 0.00, 0.16, 'sine', 0.11);
        playNote(185.00, 0.10, 0.24, 'triangle', 0.10);
      },
      playFanfare: function (highScore) {
        const notes = highScore
          ? [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98]
          : [523.25, 587.33, 659.25, 783.99, 1046.5];
        notes.forEach(function (n, idx) {
          playNote(n, idx * 0.085, 0.42, idx % 2 === 0 ? 'triangle' : 'sine', 0.12);
        });
      }
    };
  })();

  /* ---------- Helpers ---------- */
  function shuffle(list) {
    const arr = list.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  function getStrings() {
    const lang = window.ORIGAMI_LANG || 'en';
    const all = window.ORIGAMI_I18N || {};
    return all[lang] || all.en || {};
  }

  function formatStr(tpl, map) {
    if (!tpl) return '';
    return tpl.replace(/\{(\w+)\}/g, function (_, k) {
      return map && map[k] !== undefined ? map[k] : '';
    });
  }

  /* ---------- Origami Confetti Burst (Zero Canvas Overhead) ---------- */
  function spawnConfetti(containerEl, count) {
    if (!containerEl) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const colors = ['#DEC08B', '#C8A165', '#B43828', '#F6F1E8', '#7FA86D'];
    const wrap = document.createElement('div');
    wrap.className = 'confetti-burst';
    wrap.setAttribute('aria-hidden', 'true');

    for (let i = 0; i < count; i++) {
      const p = document.createElement('span');
      p.className = 'confetti-piece';
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const dist = 55 + Math.random() * 95;
      const tx = Math.cos(angle) * dist;
      const ty = Math.sin(angle) * dist - 22;
      const rot = Math.round((Math.random() - 0.5) * 320);

      p.style.backgroundColor = colors[i % colors.length];
      p.style.setProperty('--tx', tx.toFixed(1) + 'px');
      p.style.setProperty('--ty', ty.toFixed(1) + 'px');
      p.style.setProperty('--rot', rot + 'deg');
      p.style.animationDelay = (Math.random() * 0.08).toFixed(2) + 's';
      wrap.appendChild(p);
    }

    containerEl.appendChild(wrap);
    window.setTimeout(function () {
      if (wrap.parentNode) wrap.parentNode.removeChild(wrap);
    }, 950);
  }

  /* ---------- Game Controller ---------- */
  const stageEl = document.getElementById('gameStage');
  if (!stageEl) return;

  const startView = document.getElementById('gameStartView');
  const playView = document.getElementById('gamePlayView');
  const resultView = document.getElementById('gameResultView');

  const startBtn = document.getElementById('gameStartBtn');
  const soundBtn = document.getElementById('gameSoundBtn');
  const soundBtnText = document.getElementById('gameSoundText');
  const roundCounter = document.getElementById('gameRoundCounter');
  const scoreCounter = document.getElementById('gameScoreCounter');
  const progressFill = document.getElementById('gameProgressFill');

  const promptName = document.getElementById('gamePromptName');
  const promptJp = document.getElementById('gamePromptJp');
  const promptClue = document.getElementById('gamePromptClue');
  const optionsGrid = document.getElementById('gameOptionsGrid');
  const feedbackBox = document.getElementById('gameFeedback');
  const feedbackText = document.getElementById('gameFeedbackText');
  const nextBtn = document.getElementById('gameNextBtn');

  const resultBadge = document.getElementById('gameResultScoreBadge');
  const resultRank = document.getElementById('gameResultRank');
  const resultSub = document.getElementById('gameResultSub');
  const resultSummaryText = document.getElementById('gameResultSummaryText');
  const resultRecap = document.getElementById('gameResultRecap');
  const playAgainBtn = document.getElementById('gamePlayAgainBtn');

  const state = {
    phase: 'start', // 'start' | 'play' | 'result'
    rounds: [],
    currentIdx: 0,
    score: 0,
    answered: false,
    lastAnswer: null, // { correct, pickedId, targetId }
    history: [] // [{ id, img, correct }]
  };

  function updateSoundButtonUI() {
    const s = getStrings();
    const isMuted = SoundFX.isMuted();
    if (soundBtn) {
      soundBtn.classList.toggle('is-muted', isMuted);
      soundBtn.setAttribute('aria-pressed', String(!isMuted));
    }
    if (soundBtnText) {
      soundBtnText.textContent = isMuted ? (s.gameSoundOff || 'Muted') : (s.gameSoundOn || 'Sound On');
    }
  }

  function showPhase(phase) {
    state.phase = phase;
    if (startView) startView.hidden = phase !== 'start';
    if (playView) playView.hidden = phase !== 'play';
    if (resultView) resultView.hidden = phase !== 'result';
  }

  function buildGameSession() {
    const targets = shuffle(DISH_POOL).slice(0, TOTAL_ROUNDS);
    state.rounds = targets.map(function (target) {
      const decoys = shuffle(DISH_POOL.filter(function (d) { return d.id !== target.id; })).slice(0, 3);
      return {
        target: target,
        options: shuffle([target].concat(decoys))
      };
    });
    state.currentIdx = 0;
    state.score = 0;
    state.answered = false;
    state.lastAnswer = null;
    state.history = [];
  }

  function renderCurrentRound(preserveAnswerState) {
    const s = getStrings();
    const dishDict = s.gameDishes || {};
    const round = state.rounds[state.currentIdx];
    if (!round) return;

    const targetMeta = dishDict[round.target.id] || { name: round.target.id, jp: '', clue: '', fact: '' };

    if (roundCounter) roundCounter.textContent = (state.currentIdx + 1) + ' / ' + TOTAL_ROUNDS;
    if (scoreCounter) scoreCounter.textContent = String(state.score);
    if (progressFill) {
      const pct = ((state.currentIdx + (state.answered ? 1 : 0)) / TOTAL_ROUNDS) * 100;
      progressFill.style.width = pct.toFixed(0) + '%';
    }

    if (promptName) promptName.textContent = targetMeta.name;
    if (promptJp) promptJp.textContent = targetMeta.jp;
    if (promptClue) promptClue.textContent = targetMeta.clue;

    if (!preserveAnswerState) {
      state.answered = false;
      state.lastAnswer = null;
      if (feedbackBox) {
        feedbackBox.hidden = true;
        feedbackBox.classList.remove('is-correct', 'is-wrong');
      }
      if (optionsGrid) {
        optionsGrid.innerHTML = '';
        round.options.forEach(function (opt, idx) {
          const optMeta = dishDict[opt.id] || { name: opt.id };
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'karuta-card';
          btn.setAttribute('data-dish-id', opt.id);
          btn.style.animationDelay = (idx * 0.06) + 's';
          btn.setAttribute('aria-label', 'Option ' + (idx + 1));

          btn.innerHTML =
            '<span class="karuta-card__fold" aria-hidden="true"></span>' +
            '<span class="karuta-card__stamp" aria-hidden="true"></span>' +
            '<span class="karuta-card__media">' +
              '<img src="' + opt.img + '" alt="" width="320" height="320" />' +
            '</span>' +
            '<span class="karuta-card__reveal-name">' + optMeta.name + '</span>';

          btn.addEventListener('click', function () {
            handleChoice(opt, btn);
          });
          optionsGrid.appendChild(btn);
        });
      }
    } else {
      // Language switched mid-round: update revealed labels & feedback text cleanly
      if (optionsGrid) {
        Array.from(optionsGrid.querySelectorAll('.karuta-card')).forEach(function (card) {
          const id = card.getAttribute('data-dish-id');
          const lbl = card.querySelector('.karuta-card__reveal-name');
          if (lbl && dishDict[id]) lbl.textContent = dishDict[id].name;
        });
      }
      if (state.answered && state.lastAnswer) {
        updateFeedbackCopy();
      }
    }

    if (nextBtn) {
      const isLast = state.currentIdx >= TOTAL_ROUNDS - 1;
      nextBtn.textContent = isLast ? (s.gameFinishBtn || 'See Results') : (s.gameNextBtn || 'Next Dish');
    }
  }

  function updateFeedbackCopy() {
    const s = getStrings();
    const dishDict = s.gameDishes || {};
    if (!state.lastAnswer || !feedbackText) return;
    const tMeta = dishDict[state.lastAnswer.targetId] || {};
    const pMeta = dishDict[state.lastAnswer.pickedId] || {};

    if (state.lastAnswer.correct) {
      feedbackText.textContent = formatStr(s.gameCorrectMsg, { fact: tMeta.fact || '' });
    } else {
      feedbackText.textContent = formatStr(s.gameWrongMsg, {
        picked: pMeta.name || '',
        correct: tMeta.name || ''
      });
    }
  }

  function handleChoice(option, clickedCard) {
    if (state.answered) return;
    state.answered = true;

    const round = state.rounds[state.currentIdx];
    const isCorrect = option.id === round.target.id;

    state.lastAnswer = {
      correct: isCorrect,
      pickedId: option.id,
      targetId: round.target.id
    };
    state.history.push({
      id: round.target.id,
      img: round.target.img,
      correct: isCorrect
    });

    if (isCorrect) {
      state.score += 1;
      SoundFX.playCorrect();
      clickedCard.classList.add('is-correct');
      const stamp = clickedCard.querySelector('.karuta-card__stamp');
      if (stamp) stamp.textContent = '正解';
      spawnConfetti(clickedCard, 16);
    } else {
      SoundFX.playWrong();
      clickedCard.classList.add('is-wrong');
      const stamp = clickedCard.querySelector('.karuta-card__stamp');
      if (stamp) stamp.textContent = '✕';
      // Illuminate the true answer so guest learns the dish
      const trueCard = optionsGrid.querySelector('[data-dish-id="' + round.target.id + '"]');
      if (trueCard) {
        trueCard.classList.add('is-reveal-correct');
        const trueStamp = trueCard.querySelector('.karuta-card__stamp');
        if (trueStamp) trueStamp.textContent = '✓';
      }
    }

    // Lock cards and reveal dish names
    Array.from(optionsGrid.querySelectorAll('.karuta-card')).forEach(function (card) {
      card.disabled = true;
      card.classList.add('is-revealed');
    });

    if (scoreCounter) scoreCounter.textContent = String(state.score);
    if (progressFill) {
      progressFill.style.width = (((state.currentIdx + 1) / TOTAL_ROUNDS) * 100).toFixed(0) + '%';
    }

    updateFeedbackCopy();
    if (feedbackBox) {
      feedbackBox.hidden = false;
      feedbackBox.classList.toggle('is-correct', isCorrect);
      feedbackBox.classList.toggle('is-wrong', !isCorrect);
    }
    if (nextBtn) {
      const s = getStrings();
      const isLast = state.currentIdx >= TOTAL_ROUNDS - 1;
      nextBtn.textContent = isLast ? (s.gameFinishBtn || 'See Results') : (s.gameNextBtn || 'Next Dish');
    }
  }

  function renderResults(playSound) {
    const s = getStrings();
    const dishDict = s.gameDishes || {};
    showPhase('result');

    if (resultBadge) resultBadge.textContent = state.score + ' / ' + TOTAL_ROUNDS;

    let rank = s.gameRankLow || 'Origami Explorer';
    let sub = s.gameRankLowSub || '';
    if (state.score === TOTAL_ROUNDS) {
      rank = s.gameRankHigh || 'Master Itamae';
      sub = s.gameRankHighSub || '';
    } else if (state.score >= 3) {
      rank = s.gameRankMid || 'Washoku Connoisseur';
      sub = s.gameRankMidSub || '';
    }

    if (resultRank) resultRank.textContent = rank;
    if (resultSub) resultSub.textContent = sub;
    if (resultSummaryText) {
      resultSummaryText.textContent = formatStr(s.gameResultScore, {
        score: state.score,
        total: TOTAL_ROUNDS
      });
    }

    if (resultRecap) {
      resultRecap.innerHTML = '';
      state.history.forEach(function (item) {
        const meta = dishDict[item.id] || { name: item.id };
        const pill = document.createElement('div');
        pill.className = 'recap-chip ' + (item.correct ? 'is-ok' : 'is-miss');
        pill.innerHTML =
          '<img src="' + item.img + '" alt="" width="44" height="44" />' +
          '<span>' + meta.name + '</span>' +
          '<em>' + (item.correct ? '✓' : '✕') + '</em>';
        resultRecap.appendChild(pill);
      });
    }

    if (playSound) {
      SoundFX.playFanfare(state.score >= 4);
      if (state.score >= 3 && resultView) {
        spawnConfetti(resultView, 24);
      }
    }
  }

  function startNewGame() {
    SoundFX.playStart();
    buildGameSession();
    showPhase('play');
    renderCurrentRound(false);
  }

  if (startBtn) {
    startBtn.addEventListener('click', startNewGame);
  }

  if (playAgainBtn) {
    playAgainBtn.addEventListener('click', startNewGame);
  }

  if (soundBtn) {
    soundBtn.addEventListener('click', function () {
      SoundFX.toggleMute();
      updateSoundButtonUI();
    });
  }

  if (nextBtn) {
    nextBtn.addEventListener('click', function () {
      SoundFX.playTap();
      if (state.currentIdx < TOTAL_ROUNDS - 1) {
        state.currentIdx += 1;
        renderCurrentRound(false);
      } else {
        renderResults(true);
      }
    });
  }

  // Expose live language refresh hook called by main.js when language changes
  window.ORIGAMI_GAME_REFRESH_LANG = function () {
    updateSoundButtonUI();
    if (state.phase === 'play') {
      renderCurrentRound(true);
    } else if (state.phase === 'result') {
      renderResults(false);
    }
  };

  updateSoundButtonUI();
  showPhase('start');
})();
