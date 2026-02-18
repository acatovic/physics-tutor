const scenarios = {
  walking: {
    label: "Jane standing/walking",
    image: "assets/jane-walking.png",
    force: 620,
    area: 0.018,
    caption: "Walking uses a small contact area, so pressure is high.",
  },
  snowshoes: {
    label: "Jane with snowshoes",
    image: "assets/jane-snowshoes.png",
    force: 620,
    area: 0.26,
    caption: "Snowshoes increase area, so pressure drops a lot.",
  },
  lying: {
    label: "Jane lying down",
    image: "assets/jane-lyingdown.png",
    force: 620,
    area: 0.72,
    caption: "Lying down spreads force over the largest area, so pressure is lowest.",
  },
};

const questions = [
  {
    prompt: "Which situation gives the highest pressure?",
    options: ["Jane standing/walking", "Jane with snowshoes", "Jane lying down"],
    answer: 0,
    explain: "Same force, smallest area -> highest pressure.",
  },
  {
    prompt: "Pressure is calculated with:",
    options: ["p = F / A", "p = A / F", "p = F x A"],
    answer: 0,
    explain: "Pressure is force divided by area.",
  },
  {
    prompt: "What is the pressure when F = 620 N and A = 0.26 m^2?",
    options: ["2.4 kPa", "24 kPa", "0.24 kPa"],
    answer: 0,
    explain: "620 / 0.26 = 2385 Pa, about 2.4 kPa.",
  },
  {
    prompt: "If force stays the same and area increases, pressure will:",
    options: ["Increase", "Decrease", "Stay the same"],
    answer: 1,
    explain: "Pressure and area move in opposite directions.",
  },
  {
    prompt: "Why are snowshoes helpful on soft snow?",
    options: [
      "They lower pressure by increasing area",
      "They increase your force",
      "They reduce gravity",
    ],
    answer: 0,
    explain: "Snowshoes do not change gravity, they change contact area.",
  },
];

const presetButtons = Array.from(document.querySelectorAll(".preset-btn"));
const calcForce = document.getElementById("calc-force");
const calcArea = document.getElementById("calc-area");
const calcEquation = document.getElementById("calc-equation");
const pressureReadout = document.getElementById("pressure-readout");
const pressureMessage = document.getElementById("pressure-message");
const sceneCaption = document.getElementById("scene-caption");
const simulatorHost = document.getElementById("pixi-host");

const quizPanel = document.querySelector(".quiz-panel");
const quizProgressText = document.getElementById("quiz-progress-text");
const quizMeterFill = document.getElementById("quiz-meter-fill");
const quizCard = document.getElementById("quiz-card");
const quizFeedback = document.getElementById("quiz-feedback");
const quizNext = document.getElementById("quiz-next");
const quizResult = document.getElementById("quiz-result");

const state = {
  scenarioKey: "walking",
};

const quizState = {
  index: 0,
  score: 0,
  locked: false,
  timerId: null,
};

simulatorHost.innerHTML = `
  <div class="sim-stage">
    <div id="sim-glow" class="sim-glow"></div>
    <img id="sim-image" class="sim-image" alt="Jane pressure scenario" />
    <div id="sim-pressure-badge" class="sim-pressure-badge"></div>
  </div>
`;

const simGlow = document.getElementById("sim-glow");
const simImage = document.getElementById("sim-image");
const simPressureBadge = document.getElementById("sim-pressure-badge");

function getScenario() {
  return scenarios[state.scenarioKey];
}

function pressurePa() {
  const scenario = getScenario();
  return scenario.force / scenario.area;
}

function pressureTone(kPa) {
  if (kPa < 2) return { text: "Very low pressure.", color: "#75efb0" };
  if (kPa < 8) return { text: "Low pressure.", color: "#5ce5a3" };
  if (kPa < 20) return { text: "Medium pressure.", color: "#f4ce59" };
  return { text: "High pressure.", color: "#ff6f66" };
}

function updateCalculationPanel() {
  const scenario = getScenario();
  const pa = pressurePa();
  const kPa = pa / 1000;
  const tone = pressureTone(kPa);
  const areaCm2 = Math.round(scenario.area * 10000);

  calcForce.textContent = `Force (F): ${scenario.force} N`;
  calcArea.textContent = `Area (A): ${scenario.area.toFixed(3)} m^2 (${areaCm2.toLocaleString()} cm^2)`;
  calcEquation.textContent = `p = F / A = ${scenario.force} / ${scenario.area.toFixed(3)} = ${Math.round(pa).toLocaleString()} Pa`;
  pressureReadout.textContent = `Pressure: ${kPa.toFixed(1)} kPa`;
  pressureMessage.textContent = tone.text;
  sceneCaption.textContent = scenario.caption;
}

function updateSimulator() {
  const scenario = getScenario();
  const kPa = pressurePa() / 1000;
  const tone = pressureTone(kPa);

  simImage.src = scenario.image;
  simImage.alt = scenario.label;
  simPressureBadge.textContent = `${kPa.toFixed(1)} kPa`;
  simPressureBadge.style.borderColor = tone.color;
  simPressureBadge.style.color = "#f6fbff";
  simPressureBadge.style.background = "rgba(6, 24, 38, 0.56)";

  simGlow.style.borderColor = tone.color;
  simGlow.style.boxShadow = `0 0 0 2px ${tone.color}55, 0 0 24px ${tone.color}66`;
}

function applyScenario(key) {
  if (!scenarios[key]) return;
  state.scenarioKey = key;
  presetButtons.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.scenario === key);
  });
  updateCalculationPanel();
  updateSimulator();
}

presetButtons.forEach((button) => {
  button.addEventListener("click", () => applyScenario(button.dataset.scenario));
});

function setQuizFlash(good) {
  quizPanel.classList.remove("quiz-flash-good", "quiz-flash-bad");
  void quizPanel.offsetWidth;
  quizPanel.classList.add(good ? "quiz-flash-good" : "quiz-flash-bad");
}

function renderQuizQuestion() {
  if (quizState.index >= questions.length) {
    const percent = Math.round((quizState.score / questions.length) * 100);
    quizProgressText.textContent = `Complete: ${questions.length}/${questions.length}`;
    quizMeterFill.style.width = "100%";
    quizCard.innerHTML = `<p class="quiz-question">Quiz complete.</p>`;
    quizFeedback.textContent = "";
    quizNext.style.display = "none";
    quizResult.classList.remove("pass", "mid", "low");
    quizResult.classList.add(percent >= 80 ? "pass" : percent >= 50 ? "mid" : "low");
    quizResult.innerHTML = `<strong>Your score: ${quizState.score}/${questions.length} (${percent}%)</strong>`;
    return;
  }

  const q = questions[quizState.index];
  quizState.locked = false;
  quizProgressText.textContent = `Question ${quizState.index + 1} of ${questions.length}`;
  quizMeterFill.style.width = `${(quizState.index / questions.length) * 100}%`;
  quizResult.textContent = "";
  quizFeedback.textContent = "";
  quizFeedback.className = "quiz-feedback";
  quizNext.disabled = true;
  quizNext.textContent = "Next Question";
  quizNext.style.display = "inline-block";

  const optionsHtml = q.options
    .map((option, i) => `<button class="quiz-option" type="button" data-option="${i}">${option}</button>`)
    .join("");
  quizCard.innerHTML = `
    <p class="quiz-question">${q.prompt}</p>
    <div class="quiz-options">${optionsHtml}</div>
  `;

  Array.from(quizCard.querySelectorAll(".quiz-option")).forEach((button) => {
    button.addEventListener("click", () => handleQuizChoice(Number(button.dataset.option)));
  });
}

function goToNextQuestion() {
  if (quizState.timerId) {
    clearTimeout(quizState.timerId);
    quizState.timerId = null;
  }
  quizState.index += 1;
  renderQuizQuestion();
}

function handleQuizChoice(chosen) {
  if (quizState.locked) return;
  quizState.locked = true;
  const q = questions[quizState.index];
  const isCorrect = chosen === q.answer;
  const buttons = Array.from(quizCard.querySelectorAll(".quiz-option"));

  buttons.forEach((button) => {
    button.disabled = true;
    const optionIndex = Number(button.dataset.option);
    if (optionIndex === chosen) {
      button.classList.add(isCorrect ? "correct" : "wrong");
    }
    if (!isCorrect && optionIndex === q.answer) {
      button.classList.add("reveal-correct");
    }
  });

  if (isCorrect) quizState.score += 1;

  quizFeedback.classList.add(isCorrect ? "good" : "bad");
  quizFeedback.textContent = isCorrect ? `Correct! ${q.explain}` : `Not quite. ${q.explain}`;
  setQuizFlash(isCorrect);
  quizNext.disabled = false;
  quizNext.textContent = quizState.index === questions.length - 1 ? "See Results" : "Next Question";
  quizState.timerId = setTimeout(goToNextQuestion, 1300);
}

quizNext.addEventListener("click", goToNextQuestion);

applyScenario("walking");
renderQuizQuestion();
