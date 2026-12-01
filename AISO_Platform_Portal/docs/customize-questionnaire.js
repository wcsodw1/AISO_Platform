/* Requirements questionnaire: fill in online, saved in this browser only, download as CSV or JSON, import again, and send the head count to the sizing pages. */
(function () {
  "use strict";
  var KEY = "aiso.questionnaire.v1", PEOPLE = "aiso.people", PEAK = "aiso.peak";
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var data = null, ans = {}, openQ = {};
  /* Two modes. Local (no server address in questionnaire-config.js): answers stay in this browser. Company (server address set): the customer signs in with a company id and its own
     password, and the answers are stored on the server under that company only; nothing is kept in the browser except the session token. */
  var API = (window.QZ_API || "").replace(/\/+$/, ""), REMOTE = !!API && document.documentElement.dataset.qz === "customer", TOKEN_KEY = "aiso.qz.token", token = "", saveTimer = 0;
  if (REMOTE) document.documentElement.classList.add("qz-remote");
  function api(method, path, body) {
    return fetch(API + path, { method: method, headers: Object.assign({ "Content-Type": "application/json" }, token ? { Authorization: "Bearer " + token } : {}), body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) { var e = new Error(j.error || "Request failed"); e.status = r.status; throw e; } return j; }); });
  }
  function status(html) { var s = $("qzSave"); if (s) s.innerHTML = html; }
  function remoteSave() {
    clearTimeout(saveTimer); status("Saving…<small class=\"zhs\">儲存中</small>");
    saveTimer = setTimeout(function () {
      api("PUT", "/api/answers", { answers: ans }).then(function () { status("Saved " + new Date().toLocaleTimeString() + "<small class=\"zhs\">已儲存</small>"); })
        .catch(function (e) { if (e.status === 401) { signOut(); say("Please sign in again. 請重新登入。"); } else status("Save failed. Check the connection.<small class=\"zhs\">儲存失敗，請檢查網路</small>"); });
    }, 700);
  }
  function load() { if (REMOTE) { ans = {}; return; } try { ans = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { ans = {}; } }
  function save() { if (REMOTE) { remoteSave(); return; } try { localStorage.setItem(KEY, JSON.stringify(ans)); } catch (e) {} }
  function signOut() { token = ""; try { sessionStorage.removeItem(TOKEN_KEY); } catch (e) {} ans = {}; document.documentElement.classList.add("qz-locked"); showLogin(); }
  function showLogin(msg) {
    $("qzBody").innerHTML = '<form class="qz-login" id="qzLogin" autocomplete="off"><h2>Sign in<small class="zhs">登入</small></h2><p>Use the company id and password TPI gave you.<small class="zhs">請使用 TPI 提供的公司代號與密碼。</small></p><label for="qzCo"><span>Company id<small class="zhs">公司代號</small></span><input id="qzCo" type="text" autocapitalize="none" spellcheck="false" required></label><label for="qzPw"><span>Password<small class="zhs">密碼</small></span><input id="qzPw" type="password" required></label><p class="qz-err" id="qzErr" aria-live="polite">' + (msg ? esc(msg) : "") + '</p><button type="submit" class="qz-primary">Enter<small class="zhs">進入</small></button></form>';
    $("qzLogin").addEventListener("submit", function (e) {
      e.preventDefault(); var co = $("qzCo").value.trim().toLowerCase(), pw = $("qzPw").value; $("qzPw").value = "";
      api("POST", "/api/login", { company: co, password: pw }).then(function (r) { token = r.token; try { sessionStorage.setItem(TOKEN_KEY, token); } catch (x) {} enter(r.name); })
        .catch(function (x) { $("qzErr").textContent = x.status === 429 ? "Too many attempts. Try again in a few minutes. 嘗試次數過多，請稍後再試。" : "Wrong company id or password. 公司代號或密碼不正確。"; });
    });
  }
  function enter(name) {
    api("GET", "/api/answers").then(function (r) { ans = r.answers || {}; document.documentElement.classList.remove("qz-locked"); var n = $("qzCompanyName"); if (n) n.textContent = name || ""; render(); status(r.updated ? "Last saved " + new Date(r.updated).toLocaleString() + "<small class=\"zhs\">上次儲存</small>" : ""); })
      .catch(function () { signOut(); showLogin("Please sign in again. 請重新登入。"); });
  }
  var meta = function () { return ans.meta || (ans.meta = { company: "", contact: "" }); };
  function fillMeta() { var c = document.getElementById("qzCompany"), t = document.getElementById("qzContact"); if (c) c.value = meta().company || ""; if (t) t.value = meta().contact || ""; }
  var get = function (no) { return ans[no] || (ans[no] = { c: [], t: "" }); };
  var isDone = function (no) { var a = ans[no]; return !!a && (a.c.length > 0 || a.t.trim() !== ""); };
  var all = function () { return data.sections.reduce(function (l, s) { return l.concat(s.qs); }, []); };
  function progress() {
    var qs = all(), n = qs.filter(function (q) { return isDone(q.no); }).length;
    $("qzProg").textContent = n + " / " + qs.length;
    qs.forEach(function (q) { var el = document.querySelector('[data-q="' + q.no + '"]'); if (el) el.classList.toggle("done", isDone(q.no)); });
  }
  function render() {
    $("qzBody").innerHTML = data.sections.map(function (s) {
      return '<h2 class="qz-sec">' + esc(s.title) + "</h2>" + s.qs.map(function (q) {
        var a = get(q.no);
        var btn = function (o) { return '<button type="button" class="qz-opt' + (a.c.indexOf(o) >= 0 ? " on" : "") + '" data-o="' + esc(o) + '" aria-pressed="' + (a.c.indexOf(o) >= 0) + '">' + esc(o) + "</button>"; };
        /* more than FIVE options (David, 2026-12-01): a bullet list that unfolds downward on hover and folds back when the mouse leaves (click or focus also opens it, for touch and keyboard) */
        var opts = !q.options.length ? "" : q.options.length > 5
          ? '<div class="qz-fold' + (openQ[q.no] ? " open" : "") + '" tabindex="0"><div class="qz-fold-h" data-fold="1"><span class="qz-fold-t">' + (a.c.length ? esc(a.c.join(" / ")) : 'Choose<small class="zhs">請選擇</small>') + "</span><b>" + q.options.length + ' ▾</b></div><ul class="qz-fold-list" role="group">' + q.options.map(function (o) { return "<li>" + btn(o) + "</li>"; }).join("") + "</ul></div>"
          : '<div class="qz-opts" role="group">' + q.options.map(btn).join("") + "</div>";
        var ex = (q.example || q.note) ? '<details class="qz-ex"><summary>Example &amp; note<small class="zhs">參考範例與說明</small></summary>' + (q.example ? "<p>" + esc(q.example) + '</p><button type="button" data-use="1">Use example<small class="zhs">帶入範例</small></button>' : "") + (q.note ? "<p>" + esc(q.note) + "</p>" : "") + "</details>" : "";
        return '<div class="qz-q' + (isDone(q.no) ? " done" : "") + '" data-q="' + q.no + '"><p class="qz-qh"><i>' + q.no + "</i><span>" + esc(q.q) + (q.priority ? '<span class="qz-star" title="Priority 優先">★</span>' : "") + "</span></p>" + opts + '<textarea rows="2" placeholder="Your answer 您的回答（未確認可填「待確認」）">' + esc(a.t) + "</textarea>" + ex + "</div>";
      }).join("");
    }).join("");
    progress();
  }
  var qOf = function (el) { var box = el.closest("[data-q]"); return box ? all().filter(function (q) { return String(q.no) === box.dataset.q; })[0] : null; };
  document.addEventListener("click", function (e) {
    var q = qOf(e.target); if (!q) return;
    if (e.target.closest("[data-fold]")) { openQ[q.no] = !openQ[q.no]; var box = e.target.closest(".qz-fold"); if (box) box.classList.toggle("open", !!openQ[q.no]); return; }
    var o = e.target.closest(".qz-opt");
    if (o) {
      var a = get(q.no), v = o.dataset.o, i = a.c.indexOf(v);
      if (i >= 0) a.c.splice(i, 1); else { if (!q.multi) a.c = []; a.c.push(v); }
      save(); render(); return;
    }
    if (e.target.closest("[data-use]")) { var a2 = get(q.no); a2.t = (a2.t ? a2.t + "\n" : "") + q.example; save(); render(); }
  });
  document.addEventListener("input", function (e) {
    if (e.target.tagName !== "TEXTAREA") return;
    var q = qOf(e.target); if (!q) return;
    get(q.no).t = e.target.value; save(); progress();
  });
  var text = function (no) { var a = ans[no]; return a ? a.c.concat(a.t.trim() ? [a.t.trim()] : []).join(" / ") : ""; };
  function download(name, mime, body) { var u = URL.createObjectURL(new Blob([body], { type: mime })); var l = document.createElement("a"); l.href = u; l.download = name; document.body.appendChild(l); l.click(); l.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 1000); }
  var csvCell = function (s) { return '"' + String(s).replace(/"/g, '""') + '"'; };
  $("qzCsv").addEventListener("click", function () {
    var rows = [["題號", "訪談問題", "您的回答"], ["", "公司 Company", meta().company || ""], ["", "聯絡人 Contact", meta().contact || ""]].concat(all().map(function (q) { return [q.no, q.q, text(q.no)]; }));
    download("aiso-requirements-questionnaire.csv", "text/csv;charset=utf-8", "﻿" + rows.map(function (r) { return r.map(csvCell).join(","); }).join("\r\n"));
  });
  $("qzJson").addEventListener("click", function () { download("aiso-requirements-questionnaire.json", "application/json", JSON.stringify({ version: "v3.1", answers: ans }, null, 1)); });
  $("qzImport").addEventListener("change", function (e) {
    var f = e.target.files[0]; if (!f) return; var r = new FileReader();
    r.onload = function () { try { var d = JSON.parse(r.result); if (d && d.answers && typeof d.answers === "object") { ans = d.answers; save(); render(); fillMeta(); say("Imported. 已匯入。"); } else say("Not a questionnaire file. 不是問卷檔。"); } catch (x) { say("Could not read the file. 讀不了這個檔。"); } e.target.value = ""; };
    r.readAsText(f);
  });
  $("qzClear").addEventListener("click", function () { if (window.confirm(REMOTE ? "Clear every answer? 清除所有答案？" : "Clear every answer in this browser? 清除這台瀏覽器裡所有答案？")) { ans = {}; save(); render(); fillMeta(); say(""); } });
  function say(html) { var m = $("qzMsg"); m.hidden = !html; m.innerHTML = html; }
  var numberIn = function (s) { var m = String(s).replace(/,/g, "").match(/\d+(\.\d+)?/); return m ? Number(m[0]) : 0; };
  if ($("qzSend")) $("qzSend").addEventListener("click", function () {
    var people = numberIn(text(8)) || numberIn(text(3)), peak = numberIn(text(10));
    if (!(people >= 1)) { say("No head count yet: answer question 8 (or 3). 還沒有人數：請先回答第 8 題（或第 3 題）。"); return; }
    try { localStorage.setItem(PEOPLE, String(Math.round(people))); if (peak > 0 && peak <= 100) localStorage.setItem(PEAK, String(peak)); } catch (e) { say("This browser blocks saving. 這個瀏覽器不允許儲存。"); return; }
    say("Sent " + Math.round(people) + " people. Open <a href=\"build-system.html\">Build Your Own System</a> or <a href=\"sizing.html\">Memory Budget</a>. 已帶入 " + Math.round(people) + " 人。" + (peak ? " 尖峰比例 " + peak + "% 已記下，頁面尚未使用。" : ""));
  });
  ["qzCompany", "qzContact"].forEach(function (id) { var el = document.getElementById(id); if (el) el.addEventListener("input", function () { meta()[id === "qzCompany" ? "company" : "contact"] = el.value; save(); }); });
  if ($("qzSignOut")) $("qzSignOut").addEventListener("click", signOut);
  load(); fillMeta();
  fetch("data/customize-questionnaire.json").then(function (r) { return r.json(); }).then(function (d) {
    data = d;
    if (!REMOTE) { render(); return; }
    document.documentElement.classList.add("qz-locked");
    var t = ""; try { t = sessionStorage.getItem(TOKEN_KEY) || ""; } catch (e) {}
    if (t) { token = t; enter(); } else showLogin();
  }).catch(function () { $("qzBody").textContent = "Could not load the questionnaire. 讀不到問卷。"; });
})();
