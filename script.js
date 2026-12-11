(function () {
  /* ---------- page routing ---------- */
  var pages = ['home', 'about', 'projects', 'contact'];
  var navLinks = document.querySelectorAll('nav a');
  var current = '';

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      e.target.querySelectorAll('.bar i').forEach(function (b) { b.style.width = b.dataset.w + '%'; });
      io.unobserve(e.target);
    });
  }, { threshold: 0.15 });

  function countUp() {
    document.querySelectorAll('[data-n]').forEach(function (el) {
      var target = +el.dataset.n, start = null;
      function step(ts) {
        start = start || ts;
        var p = Math.min((ts - start) / 1200, 1);
        el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    });
  }

  var wipe = document.getElementById('wipe');
  function show(name) {
    if (pages.indexOf(name) < 0) name = 'home';
    if (name === current) return;
    var first = current === '';
    current = name;
    navLinks.forEach(function (a) { a.classList.toggle('active', a.dataset.p === name); });
    if (first || matchMedia('(prefers-reduced-motion:reduce)').matches) return swap(name);
    wipe.classList.remove('go'); void wipe.offsetWidth; wipe.classList.add('go');
    setTimeout(function () { swap(name); }, 440);
  }
  function swap(name) {
    document.querySelectorAll('.page').forEach(function (p) { p.classList.toggle('active', p.id === name); });
    navLinks.forEach(function (a) { a.classList.toggle('active', a.dataset.p === name); });
    window.scrollTo({ top: 0, behavior: 'smooth' });
    var pg = document.getElementById(name);
    pg.querySelectorAll('.rv').forEach(function (el) { el.classList.remove('in'); io.unobserve(el); io.observe(el); });
    pg.querySelectorAll('.bar i').forEach(function (b) { b.style.width = '0'; });
    if (name === 'home') countUp();
  }
  function route() { show((location.hash || '#home').slice(1)); }
  window.addEventListener('hashchange', route);
  route();

  /* ---------- diri nga section para mo gana ang typing effect ---------- */
  var words = ['Front-end developer', 'Second-year IT student', 'MOBA player', 'Korean learner'];
  var wi = 0, ci = 0, deleting = false, typeEl = document.getElementById('type');
  function tick() {
    var w = words[wi];
    typeEl.textContent = w.slice(0, ci);
    if (!deleting && ci === w.length) { deleting = true; return setTimeout(tick, 1500); }
    if (deleting && ci === 0) { deleting = false; wi = (wi + 1) % words.length; }
    ci += deleting ? -1 : 1;
    setTimeout(tick, deleting ? 35 : 75);
  }
  tick();

  /* ---------- naa diri nga section ang scroll progress, back to top og cursor glow ---------- */
  var progress = document.getElementById('progress'), topBtn = document.getElementById('top');
  window.addEventListener('scroll', function () {
    var h = document.documentElement.scrollHeight - innerHeight;
    progress.style.width = (h > 0 ? scrollY / h * 100 : 0) + '%';
    topBtn.classList.toggle('show', scrollY > 500);
  }, { passive: true });
  topBtn.onclick = function () { window.scrollTo({ top: 0, behavior: 'smooth' }); };
  var glow = document.getElementById('glow');
  window.addEventListener('pointermove', function (e) { glow.style.left = e.clientX + 'px'; glow.style.top = e.clientY + 'px'; });

  /* ---------- diria ang contact form  ---------- */
  document.getElementById('form').addEventListener('submit', function (e) {
    e.preventDefault();
    var ok = document.getElementById('ok');
    ok.textContent = 'Thanks, ' + document.getElementById('fn').value.trim() + '! Your message was sent.';
    ok.style.display = 'block';
    e.target.reset();
  });

  /* diri nga section ang dark and light theme */
  var rootEl = document.documentElement, themeBtn = document.getElementById('theme');
  function isDark() {
    var t = rootEl.getAttribute('data-theme');
    return t ? t === 'dark' : matchMedia('(prefers-color-scheme:dark)').matches;
  }
  try { var saved = localStorage.getItem('theme'); if (saved) rootEl.setAttribute('data-theme', saved); } catch (e) {}
  function syncTheme() { themeBtn.setAttribute('aria-pressed', isDark()); themeBtn.title = isDark() ? 'Switch to light mode' : 'Switch to dark mode'; }
  themeBtn.addEventListener('click', function () {
    var next = isDark() ? 'light' : 'dark';
    rootEl.setAttribute('data-theme', next);
    try { localStorage.setItem('theme', next); } catch (e) {}
    syncTheme();
  });
  syncTheme();

  /* profile photo tilt ni diria */
  var orb = document.querySelector('.orb');
  if (orb && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
    orb.addEventListener('pointermove', function (e) {
      var r = orb.getBoundingClientRect();
      orb.style.setProperty('--rx', ((e.clientY - r.top) / r.height - .5) * -14 + 'deg');
      orb.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * 14 + 'deg');
    });
    orb.addEventListener('pointerleave', function () { orb.style.setProperty('--rx', '0deg'); orb.style.setProperty('--ry', '0deg'); });
  }

  /* ================= diri ang nag handle sa calculation sa calculator ================= */
  var modal = document.getElementById('modal');
  var exprEl = document.getElementById('expr');
  var resultEl = document.getElementById('result');
  var screen = document.getElementById('screen');
  var histList = document.getElementById('histList');
  var expr = '';          // what the user typed (display symbols)
  var justEvaluated = false;
  var history = [];

  var OPS = '+−×÷';

  function evaluate(str) {
    var s = str.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-');
    var i = 0;
    function peek() { return s[i]; }
    function number() {
      var st = i;
      while (i < s.length && /[0-9.]/.test(s[i])) i++;
      if (st === i) throw new Error('syntax');
      var n = parseFloat(s.slice(st, i));
      if (isNaN(n)) throw new Error('syntax');
      return n;
    }
    function primary() {
      if (peek() === '(') {
        i++;
        var v = expression();
        if (peek() !== ')') throw new Error('syntax');
        i++;
        return v;
      }
      return number();
    }
    function postfix() {
      var v = primary();
      while (peek() === '%') { i++; v = v / 100; }
      return v;
    }
    function unary() {
      if (peek() === '-') { i++; return -unary(); }
      if (peek() === '+') { i++; return unary(); }
      return postfix();
    }
    function term() {
      var v = unary();
      while (peek() === '*' || peek() === '/') {
        var op = s[i++], r = unary();
        if (op === '/') { if (r === 0) throw new Error('div0'); v = v / r; } else v = v * r;
      }
      return v;
    }
    function expression() {
      var v = term();
      while (peek() === '+' || peek() === '-') {
        var op = s[i++], r = term();
        v = op === '+' ? v + r : v - r;
      }
      return v;
    }
    var out = expression();
    if (i < s.length) throw new Error('syntax');
    return out;
  }

  function fmt(n) {
    if (!isFinite(n)) throw new Error('syntax');
    var r = parseFloat(n.toPrecision(12));
    var str = String(r);
    if (str.indexOf('e') > -1) return r.toExponential(6);
    var parts = str.split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return parts.join('.');
  }

  function autoClose(str) {
    var open = (str.match(/\(/g) || []).length - (str.match(/\)/g) || []).length;
    while (open-- > 0) str += ')';
    return str;
  }

  function render() {
    exprEl.textContent = expr || '0';
    var len = (expr || '0').length;
    exprEl.className = 'expr' + (len > 22 ? ' xs' : len > 12 ? ' sm' : '');
    if (justEvaluated) return;
    resultEl.className = 'result';
    resultEl.textContent = '';
    if (/[+−×÷%()]/.test(expr)) {
      try {
        var v = evaluate(autoClose(expr).replace(/[+−×÷(]+$/, function (m) { return ''; }));
        resultEl.textContent = '= ' + fmt(v);
      } catch (e) { /* hide preview while incomplete */ }
    }
  }

  function lastNumber() {
    var m = expr.match(/[0-9.]*$/);
    return m ? m[0] : '';
  }

  function input(k) {
    var last = expr.slice(-1);
    if (justEvaluated) {
      // e keep niya ang result if ang operator is na type og dili mo start sya balik 
      if (OPS.indexOf(k) < 0 && k !== '%') expr = '';
      justEvaluated = false;
    }
    if (/[0-9]/.test(k)) {
      if (last === ')' || last === '%') expr += '×';
      expr += k;
    } else if (k === '.') {
      if (lastNumber().indexOf('.') > -1) return;
      if (last === ')' || last === '%') expr += '×';
      expr += (lastNumber() === '' ? '0.' : '.');
    } else if (OPS.indexOf(k) > -1) {
      if (expr === '') { if (k === '−') expr = '−'; else return; }
      else if (OPS.indexOf(last) > -1 || last === '(') {
        if (last === '(' && k !== '−') return;
        if (last === '(' ) expr += k; else expr = expr.slice(0, -1) + k;
        if (expr === '−') {}
      } else expr += k;
    } else if (k === '%') {
      if (!/[0-9)%]/.test(last)) return;
      expr += '%';
    } else if (k === '(') {
      if (/[0-9.)%]/.test(last)) expr += '×';
      expr += '(';
    } else if (k === ')') {
      var open = (expr.match(/\(/g) || []).length - (expr.match(/\)/g) || []).length;
      if (open <= 0 || !/[0-9)%]/.test(last)) return;
      expr += ')';
    }
    render();
  }

  function equals() {
    if (!expr || justEvaluated) return;
    var full = autoClose(expr);
    try {
      var v = evaluate(full);
      var shown = fmt(v);
      addHistory(full, shown);
      resultEl.className = 'result final';
      resultEl.textContent = shown;
      exprEl.textContent = full;
      exprEl.className = 'expr xs';
      expr = String(parseFloat(v.toPrecision(12)));
      if (expr.indexOf('e') > -1) expr = '';
      expr = expr.replace('-', '−');
      justEvaluated = true;
    } catch (e) {
      resultEl.className = 'result';
      resultEl.textContent = e.message === 'div0' ? 'Can’t divide by 0' : 'Check your expression';
      screen.classList.remove('err'); void screen.offsetWidth; screen.classList.add('err');
    }
  }

  function backspace() {
    if (justEvaluated) { clearAll(); return; }
    expr = expr.slice(0, -1);
    render();
  }
  function clearAll() { expr = ''; justEvaluated = false; render(); }

  function addHistory(e, r) {
    history.unshift({ e: e, r: r });
    if (history.length > 30) history.pop();
    drawHistory();
  }
  function drawHistory() {
    histList.innerHTML = '';
    if (!history.length) {
      histList.innerHTML = '<li class="empty">Your calculations will show up here. Click one to reuse it.</li>';
      return;
    }
    history.forEach(function (h) {
      var li = document.createElement('li');
      li.textContent = h.e;
      var b = document.createElement('b');
      b.textContent = h.r;
      li.appendChild(b);
      li.onclick = function () {
        expr = h.r.replace(/,/g, '').replace('-', '−');
        justEvaluated = false;
        render();
      };
      histList.appendChild(li);
    });
  }
  document.getElementById('clearHist').onclick = function () { history = []; drawHistory(); };

  function press(k) {
    if (k === 'clear') clearAll();
    else if (k === 'back') backspace();
    else if (k === '=') equals();
    else input(k);
  }

  /* click + ripple */
  document.getElementById('keys').addEventListener('click', function (e) {
    var btn = e.target.closest('button');
    if (!btn) return;
    var r = btn.getBoundingClientRect();
    var d = document.createElement('span');
    d.className = 'rip';
    var size = Math.max(r.width, r.height);
    d.style.cssText = 'width:' + size + 'px;height:' + size + 'px;left:' + (e.clientX - r.left - size / 2) + 'px;top:' + (e.clientY - r.top - size / 2) + 'px';
    btn.appendChild(d);
    setTimeout(function () { d.remove(); }, 600);
    press(btn.dataset.k);
    var c = document.getElementById('calc');
    c.dataset.k = btn.classList.contains('op') ? 'op' : 'n';
    c.classList.remove('t'); void c.offsetWidth; c.classList.add('t');
  });

  /* keyboard support */
  var keyMap = { '*': '×', '/': '÷', '-': '−', 'x': '×' };
  function flash(k) {
    var b = document.querySelector('#keys [data-k="' + k + '"]');
    if (!b) return;
    b.classList.add('press');
    setTimeout(function () { b.classList.remove('press'); }, 110);
  }
  document.addEventListener('keydown', function (e) {
    if (modal.hidden) return;
    if (e.key === 'Escape') { closeCalc(); return; }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var k = null;
    if (/^[0-9]$/.test(e.key) || e.key === '.' || e.key === '+' || e.key === '%' || e.key === '(' || e.key === ')') k = e.key;
    else if (keyMap[e.key]) k = keyMap[e.key];
    else if (e.key === 'Enter' || e.key === '=') k = '=';
    else if (e.key === 'Backspace') k = 'back';
    else if (e.key === 'Delete' || e.key.toLowerCase() === 'c') k = 'clear';
    if (k === null) return;
    e.preventDefault();
    flash(k);
    press(k);
  });

  /* open / close */
  var opener = document.getElementById('openCalc');
  function openCalc() {
    modal.hidden = false;
    document.body.classList.add('lock');
    modal.querySelector('.x').focus();
  }
  function closeCalc() {
    modal.hidden = true;
    document.body.classList.remove('lock');
    opener.focus();
  }
  opener.addEventListener('click', openCalc);
  modal.querySelectorAll('[data-close]').forEach(function (el) { el.addEventListener('click', closeCalc); });
  render();
})();
