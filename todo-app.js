(function () {
  var KEY = 'todo-list-v1';
  var tasks = [];
  var filter = 'all';
  var storageOk = true;

  // Живёт только в памяти страницы: после перезагрузки снова false,
  // поэтому окно подтверждения появляется опять.
  var skipConfirm = false;
  var pendingId = null;

  var form = document.getElementById('form');
  var input = document.getElementById('input');
  var list = document.getElementById('list');
  var count = document.getElementById('count');
  var clearBtn = document.getElementById('clear');
  var sub = document.getElementById('sub');
  var bar = document.getElementById('bar');
  var note = document.getElementById('note');

  var dlg = document.getElementById('confirm');
  var dlgText = document.getElementById('confirm-text');
  var dlgSkip = document.getElementById('confirm-skip');
  var dlgYes = document.getElementById('confirm-yes');
  var dlgNo = document.getElementById('confirm-no');

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) {
        var data = JSON.parse(raw);
        if (Array.isArray(data)) {
          tasks = data.filter(function (t) { return t && typeof t.text === 'string'; })
                      .map(function (t) { return { id: String(t.id), text: t.text, done: !!t.done }; });
        }
      }
    } catch (e) { tasks = []; storageOk = false; }
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(tasks)); storageOk = true; }
    catch (e) { storageOk = false; }
    note.hidden = storageOk;
  }

  function plural(n, one, few, many) {
    var m10 = n % 10, m100 = n % 100;
    if (m10 === 1 && m100 !== 11) return one;
    if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
    return many;
  }

  var CHECK = '<svg viewBox="0 0 14 14" fill="none" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 7.5l3 3 6-7"/></svg>';
  var TRASH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 002 2h6a2 2 0 002-2l1-12M9 7V4h6v3"/></svg>';

  function render() {
    var total = tasks.length;
    var doneN = tasks.filter(function (t) { return t.done; }).length;
    var activeN = total - doneN;

    var visible = tasks.filter(function (t) {
      return filter === 'all' || (filter === 'active' ? !t.done : t.done);
    });

    list.innerHTML = '';
    if (!visible.length) {
      var li = document.createElement('li');
      li.className = 'empty';
      li.textContent = total === 0 ? 'Пока пусто. Напишите задачу выше и нажмите Enter.'
        : filter === 'active' ? 'Все задачи выполнены.' : 'Выполненных задач пока нет.';
      list.appendChild(li);
    }

    visible.forEach(function (t) {
      var li = document.createElement('li');
      li.className = 'task' + (t.done ? ' done' : '');

      var num = document.createElement('span');
      num.className = 'num';
      num.setAttribute('aria-hidden', 'true');

      var label = document.createElement('label');
      label.className = 'check';
      var cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = t.done;
      cb.setAttribute('aria-label', 'Выполнено: ' + t.text);
      cb.addEventListener('change', function () { toggle(t.id); });
      var box = document.createElement('span');
      box.className = 'box';
      box.innerHTML = CHECK;
      label.appendChild(cb); label.appendChild(box);

      var span = document.createElement('span');
      span.className = 'text';
      span.textContent = t.text;

      var del = document.createElement('button');
      del.type = 'button';
      del.className = 'del';
      del.setAttribute('aria-label', 'Удалить задачу: ' + t.text);
      del.innerHTML = TRASH;
      del.addEventListener('click', function () { askDelete(t.id); });

      li.appendChild(num); li.appendChild(label); li.appendChild(span); li.appendChild(del);
      list.appendChild(li);
    });

    count.textContent = total === 0 ? '' :
      'Осталось: ' + activeN + ' ' + plural(activeN, 'задача', 'задачи', 'задач');
    clearBtn.hidden = doneN === 0;
    bar.style.width = (total ? Math.round(doneN / total * 100) : 0) + '%';
    sub.textContent = total === 0 ? 'Добавьте первую задачу'
      : activeN === 0 ? 'Всё сделано. Отличная работа!'
      : 'Выполнено ' + doneN + ' из ' + total;

    document.querySelectorAll('.filters button').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.f === filter));
    });
  }

  function add(text) {
    tasks.unshift({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), text: text, done: false });
    save(); render();
  }
  function toggle(id) {
    tasks.forEach(function (t) { if (t.id === id) t.done = !t.done; });
    save(); render();
  }
  function remove(id) {
    tasks = tasks.filter(function (t) { return t.id !== id; });
    save(); render();
  }

  // ---- Подтверждение удаления ----
  function openDialog() {
    if (typeof dlg.showModal === 'function') dlg.showModal();
    else dlg.setAttribute('open', '');
  }
  function closeDialog() {
    if (typeof dlg.close === 'function') dlg.close();
    else dlg.removeAttribute('open');
  }

  function askDelete(id) {
    if (skipConfirm || !dlg || !dlgYes || !dlgNo || !dlgSkip || !dlgText) { remove(id); return; }
    var task = tasks.filter(function (t) { return t.id === id; })[0];
    if (!task) return;
    pendingId = id;
    dlgText.textContent = task.text;
    dlgSkip.checked = false;
    openDialog();
    dlgNo.focus();
  }

  if (dlg && dlgYes && dlgNo && dlgSkip && dlgText) {
    dlgYes.addEventListener('click', function () {
      if (dlgSkip.checked) skipConfirm = true;
      var id = pendingId;
      pendingId = null;
      closeDialog();
      if (id) remove(id);
    });
    dlgNo.addEventListener('click', function () { pendingId = null; closeDialog(); });
    dlg.addEventListener('cancel', function () { pendingId = null; }); // клавиша Esc
    dlg.addEventListener('click', function (e) {                       // клик по затемнению
      if (e.target === dlg) { pendingId = null; closeDialog(); }
    });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var text = input.value.trim();
    if (!text) { input.focus(); return; }
    add(text);
    input.value = '';
    input.focus();
  });

  clearBtn.addEventListener('click', function () {
    tasks = tasks.filter(function (t) { return !t.done; });
    save(); render();
  });

  document.querySelectorAll('.filters button').forEach(function (b) {
    b.addEventListener('click', function () { filter = b.dataset.f; render(); });
  });

  load();
  note.hidden = storageOk;
  render();
})();
