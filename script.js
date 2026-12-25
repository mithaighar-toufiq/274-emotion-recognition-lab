"use strict";
/* 274 Emotion Recognition Lab - transparent rule-based demo.
   The user DESCRIBES an expression with sliders or quiz answers. No camera,
   no face detection, no person identification, no trained model.
   Classification = nearest hand-written prototype by weighted distance. */

var STORAGE_KEY = "emotion-lab-assessments-v1";

var FEATURES = [
  { key: "brow", label: "Eyebrow position", low: "lowered / furrowed", high: "raised high", weight: 1 },
  { key: "eyes", label: "Eye openness", low: "squinting / nearly closed", high: "wide open", weight: 1 },
  { key: "mouthCurve", label: "Mouth curve", low: "strong frown", high: "big smile", weight: 2 },
  { key: "mouthOpen", label: "Mouth openness", low: "lips closed", high: "mouth wide open", weight: 1 },
  { key: "nose", label: "Nose wrinkling", low: "none", high: "strong wrinkle", weight: 1 },
  { key: "cheeks", label: "Cheek raising", low: "cheeks flat", high: "cheeks raised high", weight: 1 },
  { key: "jaw", label: "Jaw tension", low: "relaxed", high: "clenched tight", weight: 1 }
];

/* Hand-written prototypes from textbook facial action descriptions.
   Values are feature levels 0-100 in FEATURES order. */
var PROTOTYPES = {
  happiness: { label: "Happiness", values: { brow: 55, eyes: 45, mouthCurve: 95, mouthOpen: 40, nose: 0, cheeks: 90, jaw: 5 } },
  sadness:   { label: "Sadness",   values: { brow: 62, eyes: 35, mouthCurve: 10, mouthOpen: 10, nose: 0, cheeks: 5, jaw: 15 } },
  anger:     { label: "Anger",     values: { brow: 10, eyes: 40, mouthCurve: 20, mouthOpen: 15, nose: 30, cheeks: 0, jaw: 95 } },
  fear:      { label: "Fear",      values: { brow: 85, eyes: 90, mouthCurve: 25, mouthOpen: 45, nose: 10, cheeks: 0, jaw: 60 } },
  surprise:  { label: "Surprise",  values: { brow: 95, eyes: 95, mouthCurve: 55, mouthOpen: 85, nose: 0, cheeks: 10, jaw: 5 } },
  disgust:   { label: "Disgust",   values: { brow: 30, eyes: 35, mouthCurve: 15, mouthOpen: 20, nose: 95, cheeks: 20, jaw: 30 } },
  neutral:   { label: "Neutral",   values: { brow: 50, eyes: 50, mouthCurve: 50, mouthOpen: 10, nose: 0, cheeks: 10, jaw: 10 } }
};

var QUIZ = [
  {
    id: "qBrow", question: "1. What are the eyebrows doing?",
    options: [
      { text: "Lowered and pulled together", set: { brow: 12 } },
      { text: "Inner corners raised, like a worried slope", set: { brow: 62 } },
      { text: "Roughly level and relaxed", set: { brow: 50 } },
      { text: "Raised high up the forehead", set: { brow: 92 } }
    ]
  },
  {
    id: "qEyes", question: "2. What are the eyes doing?",
    options: [
      { text: "Narrowed or squinting", set: { eyes: 32 } },
      { text: "Normal, relaxed opening", set: { eyes: 50 } },
      { text: "Wide open, staring", set: { eyes: 93 } }
    ]
  },
  {
    id: "qMouth", question: "3. What is the mouth doing?",
    options: [
      { text: "Corners pulled up into a smile, cheeks raised", set: { mouthCurve: 92, cheeks: 85, mouthOpen: 35 } },
      { text: "Corners pulled down, lips trembling or flat", set: { mouthCurve: 12, cheeks: 5, mouthOpen: 12 } },
      { text: "Lips pressed tight, jaw clenched", set: { mouthCurve: 22, jaw: 92, mouthOpen: 8 } },
      { text: "Mouth hanging open in an O shape", set: { mouthCurve: 52, mouthOpen: 85, jaw: 8 } },
      { text: "Upper lip raised, mouth twisted to one side", set: { mouthCurve: 18, mouthOpen: 22, nose: 88 } },
      { text: "Relaxed and mostly straight", set: { mouthCurve: 50, mouthOpen: 10, cheeks: 10, jaw: 10 } }
    ]
  },
  {
    id: "qNose", question: "4. What about the nose and jaw?",
    options: [
      { text: "Nose wrinkled, like smelling something bad", set: { nose: 92 } },
      { text: "Jaw tight and tense, teeth possibly clenched", set: { jaw: 85, nose: 15 } },
      { text: "Nothing notable, both relaxed", set: { nose: 2, jaw: 10 } }
    ]
  }
];

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}

function clampFeature(v) {
  var n = Number(v);
  if (isNaN(n)) return null;
  return Math.max(0, Math.min(100, n));
}

/* Core classifier. input: {brow, eyes, mouthCurve, mouthOpen, nose, cheeks, jaw}
   Returns {ranked:[{key,label,score}], top, margin, closeCall, matches, differs}
   Throws on missing/invalid feature values. */
function classify(input) {
  if (!input || typeof input !== "object") throw new Error("No feature values given.");
  var clean = {};
  FEATURES.forEach(function (f) {
    var v = clampFeature(input[f.key]);
    if (v === null) throw new Error("Feature '" + f.label + "' is missing or not a number.");
    clean[f.key] = v;
  });
  var totalWeight = FEATURES.reduce(function (s, f) { return s + f.weight; }, 0);
  var ranked = Object.keys(PROTOTYPES).map(function (key) {
    var proto = PROTOTYPES[key].values;
    var weightedDiff = FEATURES.reduce(function (s, f) {
      return s + f.weight * Math.abs(clean[f.key] - proto[f.key]);
    }, 0);
    var score = Math.round((100 - weightedDiff / totalWeight) * 10) / 10;
    return { key: key, label: PROTOTYPES[key].label, score: score };
  }).sort(function (a, b) { return b.score - a.score; });

  var top = ranked[0];
  var margin = Math.round((ranked[0].score - ranked[1].score) * 10) / 10;
  var protoTop = PROTOTYPES[top.key].values;
  var matches = [], differs = [];
  FEATURES.forEach(function (f) {
    var diff = Math.abs(clean[f.key] - protoTop[f.key]);
    if (diff <= 15) matches.push(f.label.toLowerCase());
    else if (diff > 35) differs.push(f.label.toLowerCase());
  });
  return {
    ranked: ranked, top: top, margin: margin,
    closeCall: margin < 5, matches: matches, differs: differs, input: clean
  };
}

/* Apply quiz answers: answers = {qBrow: optionIndex, ...} starting from neutral.
   Throws if a question is unanswered or the option is invalid. */
function applyQuiz(answers) {
  var values = {};
  FEATURES.forEach(function (f) { values[f.key] = PROTOTYPES.neutral.values[f.key]; });
  QUIZ.forEach(function (q) {
    var idx = answers ? answers[q.id] : undefined;
    if (idx === undefined || idx === null || idx === "") {
      throw new Error("Please answer every quiz question.");
    }
    var opt = q.options[Number(idx)];
    if (!opt) throw new Error("Invalid answer for: " + q.question);
    Object.keys(opt.set).forEach(function (k) { values[k] = opt.set[k]; });
  });
  return values;
}

function loadHistory() {
  try {
    var raw = window.localStorage.getItem(STORAGE_KEY);
    var parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) { return []; }
}

function saveHistory(items) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    return true;
  } catch (e) { return false; }
}

/* ---------------- UI layer ---------------- */
var state = { lastResult: null };
function el(id) { return document.getElementById(id); }

function buildSliders() {
  el("sliderBox").innerHTML = FEATURES.map(function (f) {
    return '<div class="sliderRow">' +
      '<label for="feat-' + f.key + '">' + escapeHtml(f.label) +
      ' <span id="val-' + f.key + '">50</span></label>' +
      '<input type="range" id="feat-' + f.key + '" min="0" max="100" value="50">' +
      '<div class="ends"><span>' + escapeHtml(f.low) + '</span><span>' + escapeHtml(f.high) + '</span></div>' +
      "</div>";
  }).join("");
  FEATURES.forEach(function (f) {
    el("feat-" + f.key).addEventListener("input", function () {
      el("val-" + f.key).textContent = el("feat-" + f.key).value;
      drawFace(readSliders());
    });
  });
}

function buildQuiz() {
  el("quizBox").innerHTML = QUIZ.map(function (q) {
    var opts = q.options.map(function (o, i) {
      return '<label><input type="radio" name="' + q.id + '" value="' + i + '"> ' +
        escapeHtml(o.text) + "</label>";
    }).join("");
    return '<div class="quizQ"><p>' + escapeHtml(q.question) + "</p>" + opts + "</div>";
  }).join("");
}

function readSliders() {
  var values = {};
  FEATURES.forEach(function (f) { values[f.key] = parseInt(el("feat-" + f.key).value, 10); });
  return values;
}

function setSliders(values) {
  FEATURES.forEach(function (f) {
    el("feat-" + f.key).value = values[f.key];
    el("val-" + f.key).textContent = values[f.key];
  });
  drawFace(values);
}

/* Redraw the schematic face from feature values. Diagram only. */
function drawFace(v) {
  var browY = 92 - v.brow * 0.34;              /* raised brow = higher on face */
  var browTilt = (50 - v.brow) * 0.16;         /* lowered brow angles down toward centre */
  el("browL").setAttribute("d", "M48 " + (browY - browTilt) + " L82 " + (browY + browTilt));
  el("browR").setAttribute("d", "M118 " + (browY + browTilt) + " L152 " + (browY - browTilt));
  var eyeRy = 1.5 + v.eyes * 0.085;
  el("eyeL").setAttribute("ry", eyeRy);
  el("eyeR").setAttribute("ry", eyeRy);
  var curve = (v.mouthCurve - 50) * 0.55;      /* smile bends down in SVG coords at centre */
  el("mouth").setAttribute("d", "M70 " + (162 - curve * 0.35) + " Q100 " + (162 + curve) + " 130 " + (162 - curve * 0.35));
  var openRy = v.mouthOpen * 0.16;
  el("mouthOpenShape").setAttribute("ry", Math.max(0.5, openRy));
  el("mouthOpenShape").setAttribute("cy", 164 + openRy * 0.4);
  el("mouthOpenShape").setAttribute("opacity", v.mouthOpen > 8 ? "0.85" : "0");
  el("noseWrinkle").setAttribute("opacity", (v.nose / 100).toFixed(2));
  el("cheekL").setAttribute("opacity", (0.08 + v.cheeks * 0.007).toFixed(2));
  el("cheekR").setAttribute("opacity", (0.08 + v.cheeks * 0.007).toFixed(2));
  el("jawLine").setAttribute("opacity", (0.15 + v.jaw * 0.007).toFixed(2));
}

function showResult(result) {
  state.lastResult = result;
  var headline = "Closest match: " + result.top.label + " (similarity " + result.top.score + " / 100)";
  if (result.closeCall) {
    headline += " - close call with " + result.ranked[1].label +
      " (" + result.ranked[1].score + "). These rules cannot reliably separate them.";
  }
  el("resultBox").textContent = headline;
  el("scoreBars").innerHTML = result.ranked.map(function (r, i) {
    return '<div class="barRow' + (i === 0 ? " top" : "") + '">' +
      "<span>" + escapeHtml(r.label) + "</span>" +
      '<span class="barTrack"><span class="barFill" style="display:block;width:' +
      Math.max(0, Math.min(100, r.score)) + '%"></span></span>' +
      "<span>" + r.score + "</span></div>";
  }).join("");
  var explain = "Why: your description matches the " + result.top.label.toLowerCase() +
    " prototype on " + (result.matches.length ? result.matches.join(", ") : "no feature closely") + ".";
  if (result.differs.length) {
    explain += " It differs from that prototype on " + result.differs.join(", ") +
      ", which is why the score is not higher.";
  }
  explain += " Margin over second place: " + result.margin +
    " points. Remember, this matched your description to hand-written rules; it did not read a real face or a real feeling.";
  el("explainBox").textContent = explain;
}

function runClassify() {
  el("errorBox").textContent = "";
  try {
    showResult(classify(readSliders()));
  } catch (err) {
    el("errorBox").textContent = "Could not classify: " + err.message;
  }
}

function renderHistory() {
  var items = loadHistory();
  if (!items.length) {
    el("historyInfo").textContent = "No saved assessments yet. Saved items stay in this browser only.";
    el("historyList").innerHTML = "";
    return;
  }
  el("historyInfo").textContent = items.length + " saved assessment(s) in this browser.";
  el("historyList").innerHTML = items.map(function (it) {
    return "<li><strong>" + escapeHtml(it.label) + "</strong> - " + escapeHtml(it.emotion) +
      " (similarity " + escapeHtml(it.score) + ", margin " + escapeHtml(it.margin) + ") - " +
      escapeHtml(it.when) + "</li>";
  }).join("");
}

function init() {
  buildSliders();
  buildQuiz();
  setSliders(PROTOTYPES.neutral.values);

  Array.prototype.forEach.call(document.querySelectorAll(".presetBtn"), function (btn) {
    btn.addEventListener("click", function () {
      var key = btn.getAttribute("data-preset");
      if (PROTOTYPES[key]) {
        setSliders(PROTOTYPES[key].values);
        runClassify();
      }
    });
  });
  el("classifyBtn").addEventListener("click", runClassify);
  el("resetBtn").addEventListener("click", function () {
    setSliders(PROTOTYPES.neutral.values);
    el("resultBox").textContent = "Reset to neutral. Move the sliders, then classify.";
    el("scoreBars").innerHTML = "";
    el("explainBox").textContent = "";
    state.lastResult = null;
  });
  el("quizBtn").addEventListener("click", function () {
    el("quizError").textContent = "";
    var answers = {};
    QUIZ.forEach(function (q) {
      var picked = document.querySelector('input[name="' + q.id + '"]:checked');
      answers[q.id] = picked ? picked.value : null;
    });
    try {
      var values = applyQuiz(answers);
      setSliders(values);
      runClassify();
    } catch (err) {
      el("quizError").textContent = err.message;
    }
  });
  el("saveBtn").addEventListener("click", function () {
    if (!state.lastResult) {
      el("errorBox").textContent = "Classify an expression first, then save it.";
      return;
    }
    var label = el("saveLabel").value.trim() || ("Assessment: " + state.lastResult.top.label);
    if (label.length > 60) label = label.slice(0, 60);
    var items = loadHistory();
    items.unshift({
      label: label,
      emotion: state.lastResult.top.label,
      score: state.lastResult.top.score,
      margin: state.lastResult.margin,
      when: new Date().toLocaleString()
    });
    items = items.slice(0, 30);
    if (!saveHistory(items)) {
      el("errorBox").textContent = "Could not save: browser storage is unavailable or full.";
      return;
    }
    el("errorBox").textContent = "";
    el("saveLabel").value = "";
    renderHistory();
  });
  el("clearHistoryBtn").addEventListener("click", function () {
    saveHistory([]);
    renderHistory();
  });
  renderHistory();
}

window.EmotionLab = {
  FEATURES: FEATURES, PROTOTYPES: PROTOTYPES, QUIZ: QUIZ,
  classify: classify, applyQuiz: applyQuiz, escapeHtml: escapeHtml
};

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}
