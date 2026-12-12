/* ---------------------------------------------------------------
   MCQ Exam — 60 questions, one at a time, shuffled on every load
---------------------------------------------------------------- */

const $ = (id) => document.getElementById(id);
const LETTERS = ["A", "B", "C", "D"];
const TOTAL = QUESTIONS.length;

let questions = [];   // shuffled questions (options shuffled too)
let answers = [];     // chosen option index per question, null = unanswered
let current = 0;
let revealed = false; // true after Submit -> answers locked & correctness shown

/* Fisher–Yates: return a new shuffled array */
function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function buildSet() {
  const base = QUESTIONS.map((q, i) => ({ ...q, orig: i + 1 }));
  questions = shuffle(base).map((q) => {
    const pairs = q.options.map((text, i) => ({ text, correct: i === q.answer }));
    const mixed = shuffle(pairs);
    return {
      ...q,
      options: mixed.map((p) => p.text),
      answer: mixed.findIndex((p) => p.correct)
    };
  });
  answers = new Array(TOTAL).fill(null);
  current = 0;
  revealed = false;
}

function counts() {
  let correct = 0, wrong = 0, answered = 0;
  answers.forEach((a, i) => {
    if (a === null) return;
    answered++;
    if (a === questions[i].answer) correct++; else wrong++;
  });
  return { correct, wrong, answered, left: TOTAL - answered };
}

function show(view) {
  document.querySelectorAll(".view").forEach((v) => v.classList.remove("active"));
  $(view).classList.add("active");
  window.scrollTo({ top: 0, behavior: "instant" });
}

/* ---------------- Exam rendering ---------------- */
function render() {
  const q = questions[current];
  const c = counts();

  $("currentNo").textContent = current + 1;
  $("qBadgeNo").textContent = current + 1;
  $("categoryPill").textContent = catName(q.cat);
  $("qCategory").textContent = catName(q.cat) + "  ·  ORIGINAL #" + q.orig;
  $("questionText").textContent = q.q;

  const status = $("qStatus");
  if (revealed) {
    status.textContent = answers[current] === null ? "Skipped" : (answers[current] === q.answer ? "Correct" : "Wrong");
    status.className = "q-status answered";
  } else if (answers[current] !== null) {
    status.textContent = "Answered";
    status.className = "q-status answered";
  } else {
    status.textContent = "Not answered";
    status.className = "q-status";
  }

  // options
  const wrap = $("options");
  wrap.innerHTML = "";
  q.options.forEach((text, i) => {
    const btn = document.createElement("button");
    btn.className = "option";
    const letter = document.createElement("span");
    letter.className = "opt-letter";
    letter.textContent = LETTERS[i];
    const label = document.createElement("span");
    label.textContent = text;
    btn.append(letter, label);

    if (revealed) {
      wrap.classList.add("revealed");
      if (i === q.answer) btn.classList.add("correct-answer");
      else if (i === answers[current]) btn.classList.add("wrong-pick");
      btn.disabled = true;
    } else {
      wrap.classList.remove("revealed");
      if (i === answers[current]) btn.classList.add("selected");
      btn.addEventListener("click", () => selectOption(i));
    }
    wrap.appendChild(btn);
  });

  // navigation
  $("backBtn").disabled = current === 0;
  $("nextBtn").disabled = current === TOTAL - 1;
  $("submitBtn").hidden = !(c.answered === TOTAL);

  // tally + progress
  $("tallyCorrect").textContent = c.correct;
  $("tallyWrong").textContent = c.wrong;
  $("tallyLeft").textContent = c.left;
  $("progressFill").style.width = (c.answered / TOTAL) * 100 + "%";
  $("examHint").textContent = c.left === 0
    ? "All questions answered — your Submit button is ready."
    : `${c.left} question${c.left === 1 ? "" : "s"} left before you can submit.`;

  renderNumbers();
}

function renderNumbers() {
  const grid = $("numbersGrid");
  grid.innerHTML = "";
  questions.forEach((_, i) => {
    const btn = document.createElement("button");
    btn.className = "num";
    btn.textContent = i + 1;
    btn.title = `Go to question ${i + 1}`;
    if (i === current) btn.classList.add("current");

    if (revealed) {
      if (answers[i] === null) btn.classList.add("skipped");
      else if (answers[i] === questions[i].answer) btn.classList.add("correct");
      else btn.classList.add("wrong");
    } else if (answers[i] !== null) {
      btn.classList.add("answered");
    }

    btn.addEventListener("click", () => {
      current = i;
      render();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
    grid.appendChild(btn);
  });
}

function catName(id) {
  const c = CATEGORIES.find((x) => x.id === id);
  return c ? c.name.toUpperCase() : id.toUpperCase();
}

function selectOption(i) {
  if (revealed) return;
  answers[current] = i;
  render();
}

/* ---------------- Answer sheet ---------------- */
function submitExam() {
  const c = counts();
  if (c.answered !== TOTAL) return;
  revealed = true;

  const pct = Math.round((c.correct / TOTAL) * 100);
  $("scorePct").textContent = pct + "%";
  $("scoreCircle").style.setProperty("--pct", pct + "%");
  $("sheetSummary").textContent = `You got ${c.correct} right and ${c.wrong} wrong out of ${TOTAL} questions.`;
  $("finalCorrect").textContent = c.correct;
  $("finalWrong").textContent = c.wrong;
  $("finalSkipped").textContent = c.left;
  $("finalTotal").textContent = TOTAL;

  const list = $("sheetList");
  list.innerHTML = "";
  questions.forEach((q, i) => {
    const pick = answers[i];
    const item = document.createElement("div");
    item.className = "sheet-item " + (pick === null ? "skip" : (pick === q.answer ? "ok" : "no"));

    const head = document.createElement("div");
    head.className = "sheet-q";
    const num = document.createElement("b");
    num.textContent = `#${i + 1}`;
    const text = document.createElement("span");
    text.textContent = q.q;
    head.append(num, text);

    const body = document.createElement("div");
    body.className = "sheet-answers";
    const yours = document.createElement("div");
    if (pick === null) {
      yours.className = "skip";
      yours.textContent = "✕ You did not answer this question.";
    } else {
      yours.className = pick === q.answer ? "yes" : "no";
      yours.append(document.createTextNode(`${pick === q.answer ? "✓" : "✕"} Your answer: `));
      const code = document.createElement("code");
      code.textContent = q.options[pick];
      yours.appendChild(code);
    }
    body.appendChild(yours);

    if (pick !== q.answer) {
      const right = document.createElement("div");
      right.className = "yes";
      right.append(document.createTextNode("✓ Correct answer: "));
      const code = document.createElement("code");
      code.textContent = q.options[q.answer];
      right.appendChild(code);
      body.appendChild(right);
    }

    item.append(head, body);
    list.appendChild(item);
  });

  show("sheetView");
}

/* ---------------- Events ---------------- */
$("backBtn").addEventListener("click", () => { if (current > 0) { current--; render(); } });
$("nextBtn").addEventListener("click", () => { if (current < TOTAL - 1) { current++; render(); } });
$("submitBtn").addEventListener("click", submitExam);
$("backToExamBtn").addEventListener("click", () => { show("examView"); render(); });
$("newSetBtn").addEventListener("click", () => { buildSet(); show("examView"); render(); });
$("reshuffleBtn").addEventListener("click", () => {
  const c = counts();
  if (c.answered > 0 && !revealed && !window.confirm("Start a new shuffled set? Your current answers will be lost.")) return;
  buildSet();
  show("examView");
  render();
});

document.addEventListener("keydown", (e) => {
  if (!$("examView").classList.contains("active")) return;
  if (!revealed) {
    const map = { "1": 0, "2": 1, "3": 2, "4": 3, a: 0, b: 1, c: 2, d: 3 };
    const k = e.key.toLowerCase();
    if (k in map) { e.preventDefault(); selectOption(map[k]); }
  }
  if (e.key === "ArrowLeft" && current > 0) { current--; render(); }
  if (e.key === "ArrowRight" && current < TOTAL - 1) { current++; render(); }
});

/* ---------------- Start ---------------- */
buildSet();
render();
