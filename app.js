/* WhyWrong UI — vanilla JS, no dependencies, works offline. */
(function () {
  "use strict";
  var W = window.WhyWrong;
  var STORAGE_KEY = "whywrong-state-v1";
  var app = document.getElementById("app");

  var params = new URLSearchParams(window.location.search);
  var isDemo = params.get("demo") === "1";
  var state = loadState();
  var view = params.get("view") || "home";
  var session = null; // { question, selected, answered, result, checkSelected, checkDone }

  function loadState() {
    if (isDemo) return W.demoState();
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      return raw ? W.deserializeState(raw) : W.createState();
    } catch (e) { return W.createState(); }
  }
  function saveState() {
    if (isDemo) return; // demo/screenshot mode never overwrites real progress
    try { window.localStorage.setItem(STORAGE_KEY, W.serializeState(state)); } catch (e) { /* private mode */ }
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function conceptChip(conceptId) {
    var c = W.conceptById(conceptId);
    return '<span class="chip"><span class="concept-dot" style="background:' + c.color + '"></span>' +
      esc(c.name) + "</span>";
  }

  function navigate(nextView) {
    view = nextView;
    var url = "?view=" + nextView + (isDemo ? "&demo=1" : "");
    window.history.pushState(null, "", url);
    render();
    document.getElementById("main").focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
  document.querySelectorAll("[data-nav]").forEach(function (el) {
    el.addEventListener("click", function (e) { e.preventDefault(); navigate(el.getAttribute("data-nav")); });
  });
  window.addEventListener("popstate", function () {
    var p = new URLSearchParams(window.location.search);
    view = p.get("view") || "home";
    render();
  });

  /* ---------------- Home ---------------- */
  function renderHome() {
    var answered = state.answers.length;
    var conceptCards = W.CONCEPTS.map(function (c) {
      var n = W.QUESTIONS.filter(function (q) { return q.concept === c.id; }).length;
      var prereq = c.prerequisites.length
        ? "Builds on " + c.prerequisites.map(function (p) { return W.conceptById(p).name; }).join(" + ")
        : "Foundation concept";
      return '<article class="card"><h3><span class="concept-dot" style="background:' + c.color +
        '"></span>' + esc(c.name) + "</h3><p>" + esc(c.tagline) + "</p><p class=\"hint\" style=\"margin-top:10px\">" +
        n + " diagnostic questions · " + esc(prereq) + "</p></article>";
    }).join("");

    app.innerHTML =
      '<section class="hero">' +
        '<p class="eyebrow">ConstructEd 2026 · Understand and Diagnose</p>' +
        "<h1>Wrong answers are clues. We read them.</h1>" +
        '<p class="lede">Most tutors mark an answer wrong and move on. WhyWrong asks <strong>why</strong>: ' +
        "every wrong option in our question bank is engineered to expose one specific misconception — " +
        "like adding denominators, or distributing an exponent over a sum — then teaches the exact " +
        "60-second fix and checks that it landed.</p>" +
        '<div class="hero-actions">' +
          '<button type="button" class="btn btn-primary" id="start-btn">' +
            (answered ? "Continue diagnostic (" + answered + " answered)" : "Start diagnostic") + "</button>" +
          '<button type="button" class="btn btn-ghost" id="demo-btn">See a sample profile</button>' +
        "</div>" +
        '<div class="hero-stats">' +
          "<div><strong>" + W.QUESTIONS.length + "</strong><span>diagnostic questions</span></div>" +
          "<div><strong>" + Object.keys(W.MISCONCEPTIONS).length + "</strong><span>named misconceptions</span></div>" +
          "<div><strong>" + W.CONCEPTS.length + "</strong><span>concepts, adaptively sequenced</span></div>" +
          "<div><strong>100%</strong><span>offline, no account, no tracking</span></div>" +
        "</div>" +
      "</section>" +

      '<h2 class="section-title">How diagnosis works</h2>' +
      '<p class="section-sub">A wrong answer is not one thing. 1/2 + 1/3 = 2/5 and 1/2 + 1/3 = 1/6 are ' +
      "different misunderstandings that need different teaching. WhyWrong tells them apart.</p>" +
      '<div class="grid grid-3">' +
        '<article class="card"><div class="step-num" aria-hidden="true">1</div><h3>Answer</h3>' +
        "<p>Each question's wrong options are built from documented misconceptions, not random numbers. " +
        "Which wrong answer you pick is the diagnostic signal.</p></article>" +
        '<article class="card"><div class="step-num" aria-hidden="true">2</div><h3>Get diagnosed</h3>' +
        "<p>We name the misconception, explain the faulty reasoning in plain language, and teach a " +
        "targeted micro-lesson with a worked example and a follow-up check.</p></article>" +
        '<article class="card"><div class="step-num" aria-hidden="true">3</div><h3>Adapt</h3>' +
        "<p>The next question targets your weakest concept. Your profile maps mastery and recurring " +
        "misconceptions, and exports a teacher-ready summary.</p></article>" +
      "</div>" +

      '<h2 class="section-title">Four concepts, one prerequisite map</h2>' +
      '<p class="section-sub">Fractions underpin percentages and algebra; exponents feed algebra too. ' +
      "The concept map on your profile page colors each node by mastery so gaps are visible at a glance.</p>" +
      '<div class="grid grid-4">' + conceptCards + "</div>";

    document.getElementById("start-btn").addEventListener("click", function () { navigate("session"); });
    document.getElementById("demo-btn").addEventListener("click", function () {
      isDemo = true; state = W.demoState(); navigate("dashboard");
    });
  }

  /* ---------------- Session ---------------- */
  function startQuestion() {
    var question = W.selectNextQuestion(state);
    session = question
      ? { question: question, selected: null, answered: false, result: null, checkSelected: null, checkDone: false }
      : null;
  }

  function renderSession() {
    if (!session || (session.answered && session.done)) startQuestion();
    var total = W.QUESTIONS.length;
    var answered = state.answers.length;

    if (!session) {
      app.innerHTML =
        '<section class="card empty"><h2>Diagnostic complete</h2>' +
        "<p>You answered all " + total + " questions. Your misconception profile is ready.</p>" +
        '<div class="session-actions" style="justify-content:center">' +
        '<button type="button" class="btn btn-primary" id="to-dashboard">View my profile</button>' +
        '<button type="button" class="btn" id="restart">Start over</button></div></section>';
      document.getElementById("to-dashboard").addEventListener("click", function () { navigate("dashboard"); });
      document.getElementById("restart").addEventListener("click", resetAll);
      return;
    }

    var q = session.question;
    var pct = Math.round((answered / total) * 100);
    var letters = ["A", "B", "C", "D"];
    var optionsHtml = q.options.map(function (o, i) {
      var cls = "option";
      if (session.answered && o.correct) cls += " is-correct";
      if (session.answered && session.selected === i && !o.correct) cls += " is-wrong";
      return '<button type="button" class="' + cls + '" data-option="' + i + '"' +
        ' aria-pressed="' + (session.selected === i) + '"' + (session.answered ? " disabled" : "") + ">" +
        '<span class="key" aria-hidden="true">' + letters[i] + "</span><span>" + esc(o.text) + "</span></button>";
    }).join("");

    var html =
      '<div class="session-head"><h1>Diagnostic session</h1>' +
      '<span class="hint">Question ' + Math.min(answered + 1, total) + " of " + total +
      " · adapts to your weakest concept</span></div>" +
      '<div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="' + total +
      '" aria-valuenow="' + answered + '" aria-label="Diagnostic progress"><div style="width:' + pct + '%"></div></div>' +
      '<section class="card question-card" aria-label="Question">' + conceptChip(q.concept) +
      '<p class="prompt">' + esc(q.prompt) + "</p>" +
      '<div class="options" role="group" aria-label="Answer options">' + optionsHtml + "</div>";

    if (!session.answered) {
      html += '<div class="session-actions">' +
        '<button type="button" class="btn btn-primary" id="check-btn"' +
        (session.selected === null ? " disabled" : "") + ">Check answer</button>" +
        '<span class="hint">Pick the answer you honestly believe — a wrong pick still teaches us something.</span></div>';
    } else {
      html += diagnosisHtml(q, session.selected, true);
    }
    html += "</section>";
    app.innerHTML = html;

    app.querySelectorAll("[data-option]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        session.selected = Number(btn.getAttribute("data-option"));
        renderSession();
      });
    });
    var checkBtn = document.getElementById("check-btn");
    if (checkBtn) checkBtn.addEventListener("click", function () {
      var result = W.recordAnswer(state, q.id, session.selected);
      state = result.state;
      session.result = result;
      session.answered = true;
      saveState();
      renderSession();
    });
    wireDiagnosis(q);
  }

  /* Diagnosis + micro-lesson + follow-up check, shared by session & result views. */
  function diagnosisHtml(question, optionIndex, withNext) {
    var option = question.options[optionIndex];
    var html = "";
    if (option.correct) {
      html += '<div class="diagnosis good" role="status"><p class="eyebrow">Correct — and here is why</p>' +
        "<h2>That reasoning is solid.</h2><p>" + esc(question.explanation) + "</p></div>";
    } else {
      var m = W.MISCONCEPTIONS[option.misconceptionId];
      html += '<div class="diagnosis bad" role="status"><p class="eyebrow">Diagnosis</p>' +
        '<h2>Likely misconception: <span class="misc-name">' + esc(m.name) + "</span></h2>" +
        "<p>" + esc(option.why) + "</p><p>" + esc(m.explanation) + "</p>" +
        "<p><strong>Correct answer:</strong> " +
        esc(question.options.filter(function (o) { return o.correct; })[0].text) +
        " — " + esc(question.explanation) + "</p></div>" +
        '<div class="lesson"><p class="eyebrow">60-second micro-lesson</p>' +
        "<h3>" + esc(m.lesson.title) + "</h3><p>" + esc(m.lesson.body) + "</p>" +
        '<p class="example">' + esc(m.lesson.example) + "</p>" +
        '<div class="check"><h3>Quick check</h3><p>' + esc(m.check.prompt) + "</p>" +
        '<div class="options" role="group" aria-label="Follow-up check options">' +
        m.check.options.map(function (text, i) {
          var cls = "option";
          if (session && session.checkDone && i === m.check.correctIndex) cls += " is-correct";
          if (session && session.checkDone && session.checkSelected === i && i !== m.check.correctIndex) cls += " is-wrong";
          return '<button type="button" class="' + cls + '" data-check="' + i + '"' +
            ' aria-pressed="' + (!!session && session.checkSelected === i) + '"' +
            (session && session.checkDone ? " disabled" : "") + ">" +
            '<span class="key" aria-hidden="true">' + "ABCD"[i] + "</span><span>" + esc(text) + "</span></button>";
        }).join("") + "</div>" +
        (session && session.checkDone
          ? '<p class="check-feedback ' + (session.checkSelected === m.check.correctIndex ? "good" : "bad") +
            '" role="status">' +
            (session.checkSelected === m.check.correctIndex ? "Exactly — the fix landed. " : "Not yet — ") +
            esc(m.check.explanation) + "</p>"
          : "") +
        "</div></div>";
    }
    if (withNext) {
      var remaining = W.QUESTIONS.length - state.answers.length;
      html += '<div class="session-actions">' +
        (remaining > 0
          ? '<button type="button" class="btn btn-primary" id="next-btn">Next question (targets your weakest concept)</button>'
          : '<button type="button" class="btn btn-primary" id="next-btn">See my profile</button>') +
        '<button type="button" class="btn" id="profile-btn">View profile so far</button></div>';
    }
    return html;
  }

  function wireDiagnosis(question) {
    var option = session && session.selected !== null ? question.options[session.selected] : null;
    if (option && !option.correct) {
      var m = W.MISCONCEPTIONS[option.misconceptionId];
      app.querySelectorAll("[data-check]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          session.checkSelected = Number(btn.getAttribute("data-check"));
          session.checkDone = true;
          state = W.recordCheck(state, option.misconceptionId, session.checkSelected === m.check.correctIndex);
          saveState();
          renderSession();
        });
      });
    }
    var nextBtn = document.getElementById("next-btn");
    if (nextBtn) nextBtn.addEventListener("click", function () {
      if (W.QUESTIONS.length - state.answers.length > 0) { session.done = true; renderSession(); }
      else navigate("dashboard");
    });
    var profileBtn = document.getElementById("profile-btn");
    if (profileBtn) profileBtn.addEventListener("click", function () { navigate("dashboard"); });
  }

  /* ---------------- Result (single diagnosis, for sharing/screenshots) ---------------- */
  function renderResult() {
    var last = state.answers[state.answers.length - 1];
    if (!last) { navigate("session"); return; }
    var question = W.questionById(last.questionId);
    session = { question: question, selected: last.optionIndex, answered: true,
                result: null, checkSelected: null, checkDone: false, done: false };
    app.innerHTML =
      '<div class="session-head"><h1>Diagnosis result</h1>' + conceptChip(question.concept) + "</div>" +
      '<section class="card question-card" style="margin-top:18px">' +
      '<p class="prompt" style="margin-top:0">' + esc(question.prompt) + "</p>" +
      "<p class=\"hint\">Your answer: <strong>" + esc(question.options[last.optionIndex].text) + "</strong></p>" +
      diagnosisHtml(question, last.optionIndex, false) +
      '<div class="session-actions">' +
      '<button type="button" class="btn btn-primary" id="continue-btn">Continue diagnostic</button>' +
      '<button type="button" class="btn" id="profile-btn2">View my profile</button></div></section>';
    document.getElementById("continue-btn").addEventListener("click", function () { session = null; navigate("session"); });
    document.getElementById("profile-btn2").addEventListener("click", function () { navigate("dashboard"); });
    /* wire follow-up check without the session next-button logic */
    var option = question.options[last.optionIndex];
    if (!option.correct) {
      var m = W.MISCONCEPTIONS[option.misconceptionId];
      app.querySelectorAll("[data-check]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          session.checkSelected = Number(btn.getAttribute("data-check"));
          session.checkDone = true;
          state = W.recordCheck(state, option.misconceptionId, session.checkSelected === m.check.correctIndex);
          saveState();
          renderResult();
        });
      });
    }
  }

  /* ---------------- Dashboard ---------------- */
  function masteryColor(mastery) {
    if (mastery === null) return "#c3c9dc";
    if (mastery >= 80) return "#059669";
    if (mastery >= 50) return "#d97706";
    return "#dc2626";
  }

  function conceptMapSvg(mastery) {
    var nodes = {};
    W.CONCEPTS.forEach(function (c) { nodes[c.id] = c; });
    var edges = "";
    W.CONCEPTS.forEach(function (c) {
      c.prerequisites.forEach(function (p) {
        var from = nodes[p];
        edges += '<line x1="' + (from.x + 62) + '" y1="' + from.y + '" x2="' + (c.x - 66) +
          '" y2="' + c.y + '" stroke="#b9c0da" stroke-width="2.5" marker-end="url(#arrow)"/>';
      });
    });
    var nodeSvg = W.CONCEPTS.map(function (c) {
      var m = mastery[c.id];
      var fill = masteryColor(m.mastery);
      var label = m.mastery === null ? "not diagnosed" : m.mastery + "% mastery";
      return '<g><rect x="' + (c.x - 64) + '" y="' + (c.y - 34) + '" width="128" height="68" rx="14" ' +
        'fill="' + fill + '"/><text x="' + c.x + '" y="' + (c.y - 4) +
        '" text-anchor="middle" fill="#ffffff" font-size="16" font-weight="700">' + esc(c.name) + "</text>" +
        '<text x="' + c.x + '" y="' + (c.y + 17) +
        '" text-anchor="middle" fill="#ffffff" font-size="12.5">' + label + "</text></g>";
    }).join("");
    return '<svg class="concept-map" viewBox="0 0 520 400" role="img" ' +
      'aria-label="Concept prerequisite map colored by mastery">' +
      '<defs><marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" ' +
      'orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#b9c0da"/></marker></defs>' +
      edges + nodeSvg + "</svg>" +
      '<p class="hint">Arrows point from prerequisite to the concept that builds on it. ' +
      "Green ≥ 80% · amber 50–79% · red &lt; 50% · grey = not yet diagnosed.</p>";
  }

  function renderDashboard() {
    if (state.answers.length === 0) {
      app.innerHTML = '<section class="card empty"><h2>No diagnosis yet</h2>' +
        "<p>Answer a few diagnostic questions and your misconception profile will appear here.</p>" +
        '<div class="session-actions" style="justify-content:center">' +
        '<button type="button" class="btn btn-primary" id="start-btn">Start diagnostic</button>' +
        '<button type="button" class="btn" id="demo-btn">See a sample profile</button></div></section>';
      document.getElementById("start-btn").addEventListener("click", function () { navigate("session"); });
      document.getElementById("demo-btn").addEventListener("click", function () {
        isDemo = true; state = W.demoState(); renderDashboard();
      });
      return;
    }
    var mastery = W.getMastery(state);
    var profile = W.getMisconceptionProfile(state);
    var total = state.answers.length;
    var correct = state.answers.filter(function (a) { return a.correct; }).length;
    var weak = W.getWeakestConcept(state);

    var masteryRows = W.CONCEPTS.map(function (c) {
      var m = mastery[c.id];
      var pct = m.mastery === null ? 0 : m.mastery;
      return '<div class="mastery-row"><span><span class="concept-dot" style="background:' + c.color +
        '"></span><strong>' + esc(c.name) + '</strong></span>' +
        '<div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct +
        '" aria-label="' + esc(c.name) + ' mastery"><div style="width:' + pct + "%;background:" +
        masteryColor(m.mastery) + '"></div></div>' +
        '<span class="mastery-val">' + (m.mastery === null ? "—" : m.mastery + "% · " + m.correct + "/" + m.attempted) +
        "</span></div>";
    }).join("");

    var miscHtml = profile.length
      ? profile.map(function (p) {
          return '<div class="misc-item"><span class="misc-count" aria-label="seen ' + p.count +
            ' times">×' + p.count + '</span><div><h3>' + esc(p.misconception.name) +
            ' <span class="hint">· ' + esc(W.conceptById(p.misconception.concept).name) + "</span></h3><p>" +
            esc(p.misconception.explanation) + "</p><p class=\"hint\" style=\"margin-top:6px\">Micro-lesson: " +
            esc(p.misconception.lesson.title) + "</p></div></div>";
        }).join("")
      : "<p>No misconceptions detected yet — every answer so far was correct.</p>";

    app.innerHTML =
      '<div class="session-head"><h1>Misconception profile</h1>' +
      '<span class="hint">' + correct + "/" + total + " correct" +
      (weak ? " · next focus: <strong>" + esc(W.conceptById(weak).name) + "</strong>" : "") +
      (isDemo ? " · sample data" : "") + "</span></div>" +
      '<div class="grid grid-2" style="margin-top:20px">' +
        '<section class="card" aria-label="Mastery by concept"><h3>Mastery by concept</h3>' + masteryRows + "</section>" +
        '<section class="card" aria-label="Concept map"><h3>Concept map</h3><div class="map-wrap">' +
          conceptMapSvg(mastery) + "</div></section>" +
      "</div>" +
      '<section class="card" style="margin-top:16px" aria-label="Misconceptions found">' +
        "<h3>Misconceptions found</h3>" + miscHtml + "</section>" +
      '<section class="card" style="margin-top:16px" aria-label="Teacher summary">' +
        "<h3>Teacher summary</h3>" +
        '<p class="hint" style="margin-bottom:12px">Copy this into a gradebook, email, or lesson plan. ' +
        "It names the exact misconceptions to reteach, not just a score.</p>" +
        '<label class="hint" for="summary-text">Summary text</label>' +
        '<textarea class="summary" id="summary-text" readonly>' + esc(W.buildTeacherSummary(state)) + "</textarea>" +
        '<div class="session-actions">' +
          '<button type="button" class="btn btn-primary" id="copy-btn">Copy summary</button>' +
          '<button type="button" class="btn" id="continue-btn">Continue diagnostic</button>' +
          '<button type="button" class="btn" id="reset-btn">Reset progress</button>' +
          '<span class="hint" id="copy-status" role="status"></span>' +
        "</div></section>";

    document.getElementById("copy-btn").addEventListener("click", function () {
      var text = document.getElementById("summary-text").value;
      var status = document.getElementById("copy-status");
      function done() { status.textContent = "Copied to clipboard."; }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(); });
      } else fallbackCopy();
      function fallbackCopy() {
        var ta = document.getElementById("summary-text");
        ta.focus(); ta.select();
        try { document.execCommand("copy"); done(); }
        catch (e) { status.textContent = "Select the text and copy manually."; }
      }
    });
    document.getElementById("continue-btn").addEventListener("click", function () { session = null; navigate("session"); });
    document.getElementById("reset-btn").addEventListener("click", resetAll);
  }

  function resetAll() {
    state = W.createState();
    session = null;
    isDemo = false;
    try { window.localStorage.removeItem(STORAGE_KEY); } catch (e) { /* ignore */ }
    navigate("home");
  }

  function render() {
    document.querySelectorAll(".nav-btn").forEach(function (btn) {
      if (btn.getAttribute("data-nav") === view) btn.setAttribute("aria-current", "page");
      else btn.removeAttribute("aria-current");
    });
    if (view === "session") renderSession();
    else if (view === "dashboard") renderDashboard();
    else if (view === "result") renderResult();
    else renderHome();
  }

  render();
})();
