// CATOPS 앱 껍데기 공통 — 두 화면 모두에 붙는다:
//  ① 빠른 화면(폰에 보관한 앱 화면, sw.js 가 붙임)  ② 첫 실행·예비 화면(index.html — 구글 화면을 안에 띄움)
// 하는 일: 설치 도우미(서비스 워커) 등록 · 새 판 조용히 적용 · 홈 화면 설치 안내 카드.
(function () {
  if (window.__catopsShell) return;
  window.__catopsShell = true;

  // ── 모양(폰은 980px 폭 화면을 줄여 보이므로 화면 폭 비율 vw + 넓은 PC 화면용 px 상한) ──
  // 색: 표준 256 팔레트 안(#121212=233 · #262626=235 · #4e4e4e=239 · #eeeeee=255 · #ffffff=231 · #00afff=39)
  var css =
    '#catopsInstallCard{position:fixed;left:2.4vw;right:2.4vw;bottom:calc(2.4vw + env(safe-area-inset-bottom,0px));z-index:2147483000;' +
    'background:#ffffff;color:#121212;border-radius:min(4.4vw,43px);box-shadow:0 1.6vw 6vw rgba(0,0,0,.28),0 0 0 1px rgba(0,0,0,.06);' +
    'padding:min(4.4vw,43px);box-sizing:border-box;font-family:-apple-system,"Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif;' +
    'transform:translateY(130%);transition:transform .35s cubic-bezier(.2,.8,.2,1);max-width:940px;margin:0 auto;}' +
    '#catopsInstallCard.show{transform:translateY(0);}' +
    '#catopsInstallCard .ic-top{display:flex;align-items:center;gap:min(3.6vw,35px);}' +
    '#catopsInstallCard .ic-icon{width:min(15vw,147px);height:min(15vw,147px);border-radius:24%;flex:none;box-shadow:0 0 0 1px rgba(0,0,0,.08);}' +
    '#catopsInstallCard .ic-t{font-size:min(4.8vw,47px);font-weight:800;line-height:1.25;}' +
    '#catopsInstallCard .ic-d{font-size:min(3.7vw,36px);color:#4e4e4e;line-height:1.4;margin-top:.25em;}' +
    '#catopsInstallCard .ic-steps{margin-top:min(3.6vw,35px);background:#eeeeee;border-radius:min(2.8vw,27px);padding:min(3.2vw,31px);font-size:min(3.8vw,37px);line-height:1.6;color:#262626;}' +
    '#catopsInstallCard .ic-steps b{color:#121212;}' +
    '#catopsInstallCard .ic-share{display:inline-block;width:1.15em;height:1.15em;vertical-align:-0.2em;}' +
    '#catopsInstallCard .ic-perks{margin-top:min(3.6vw,35px);display:flex;flex-direction:column;gap:min(1.6vw,16px);font-size:min(3.8vw,37px);line-height:1.4;color:#262626;}' +
    '#catopsInstallCard .ic-perks b{color:#121212;}' +
    '#catopsInstallCard .ic-btns{display:flex;gap:min(2.4vw,24px);margin-top:min(4vw,39px);}' +
    '#catopsInstallCard button{flex:1;font:inherit;font-size:min(4.2vw,41px);font-weight:800;padding:.78em 0;border:0;border-radius:999px;cursor:pointer;}' +
    '#catopsInstallCard .ic-later{background:#eeeeee;color:#262626;}' +
    '#catopsInstallCard .ic-go{background:#121212;color:#ffffff;}' +
    // 다크 화면(html[data-theme=dark] — 앱 index 맨 위 · 예비 화면이 붙임)에서는 카드도 어둡게(2026-12-22)
    'html[data-theme="dark"] #catopsInstallCard{background:#262626;color:#f2f2f2;box-shadow:0 1.6vw 6vw rgba(0,0,0,.6);}' +
    'html[data-theme="dark"] #catopsInstallCard .ic-d{color:#a8a8a8;}' +
    'html[data-theme="dark"] #catopsInstallCard .ic-steps{background:#333333;color:#f2f2f2;}' +
    'html[data-theme="dark"] #catopsInstallCard .ic-steps span{color:#a8a8a8 !important;}' +
    'html[data-theme="dark"] #catopsInstallCard :is(.ic-steps b,.ic-perks,.ic-perks b){color:#f2f2f2;}' +
    'html[data-theme="dark"] #catopsInstallCard .ic-later{background:#333333;color:#f2f2f2;}' +
    'html[data-theme="dark"] #catopsInstallCard .ic-go{background:#f2f2f2;color:#121212;}';
  var st = document.createElement("style"); st.textContent = css; (document.head || document.documentElement).appendChild(st);

  // ── 설치 도우미(서비스 워커) ──
  var sw = ("serviceWorker" in navigator) ? navigator.serviceWorker : null;
  function swSay(type) {
    if (!sw) return;
    sw.ready.then(function (r) { if (r.active) r.active.postMessage({ catops: type }); }).catch(function () {});
  }
  if (sw) {
    window.addEventListener("load", function () { sw.register("sw.js").catch(function () {}); });
    // 화면을 다시 켜면 새 판 확인(서비스 워커가 15초에 한 번으로 제한)
    document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") swSay("check"); });
  }
  // 예비 화면(index.html)이 앱 준비 뒤 부른다 → 빠른 화면을 폰에 받아 둔다(다음부터 빠른 화면으로 열림)
  window.catopsPrime = function () { swSay("prime"); };

  // ── 새 판 조용히 적용(2026-12-15 JK 「버전 업데이트 버튼은 안 띄우고 유저 업데이트」) ──
  // 예전: 새 판을 받아 두면 위쪽에 「새 버전이 준비됐어요 · 적용」 줄을 띄웠다.
  // 지금: 줄 없이, 새 판을 받아 둔 뒤 직원이 앱을 나갔다 다시 들어오는 순간 저절로 새로 부른다.
  //  단, 입력한 게 날아가지 않게 아래일 때는 이번엔 건너뛰고 다음에 다시 들어올 때 본다:
  //   ① 글자 칸에 쓴 글이 남아 있음(직원이 직접 친 칸만 — 앱이 미리 채운 칸은 셈하지 않음) · 지금 글자 칸에 커서가 있음
  //   ② 고르기·체크·서명 그림을 10분 안에 건드렸고 그 칸이 아직 화면에 있음
  //   ③ 팝업(공지·서명 등 role=dialog)이 열려 있음 · Cat-i 마이크가 듣는 중
  //   ④ 앱 안에서 누른 직후(3초 안) 화면이 꺼짐 — 사진 찍기·파일 고르기·전화 걸기 등으로 잠깐 나간 것이라 돌아오면 그대로여야 함
  var pendingV = "", touched = [], lastTap = 0, tapLeave = false;
  function isText(el) {
    if (el.isContentEditable) return true;
    var tg = el.tagName;
    if (tg === "TEXTAREA") return true;
    if (tg !== "INPUT") return false;
    return /^(text|search|email|number|tel|url|password|date|time|datetime-local|month|week|)$/i.test(el.type || "");
  }
  function shown(el) { return !!(el && el.isConnected && el.getClientRects().length); }
  function mark(ev) {
    var el = ev.target;
    if (!el || el.nodeType !== 1) return;
    for (var i = 0; i < touched.length; i++) if (touched[i].el === el) { touched[i].t = Date.now(); return; }
    touched.push({ el: el, t: Date.now() });
    if (touched.length > 60) touched.shift();
  }
  document.addEventListener("input", mark, true);
  document.addEventListener("change", mark, true);
  document.addEventListener("pointerdown", function (ev) {
    lastTap = Date.now();
    if (ev.target && ev.target.tagName === "CANVAS") mark(ev);   // 서명 그림
  }, true);
  function busy() {
    var a = document.activeElement;
    if (a && a !== document.body && (isText(a) || a.tagName === "SELECT")) return true;
    var now = Date.now();
    touched = touched.filter(function (x) { return x.el.isConnected; });
    for (var i = 0; i < touched.length; i++) {
      var el = touched[i].el;
      if (!shown(el)) continue;
      if (isText(el)) { if (String(el.isContentEditable ? el.textContent : el.value || "").trim()) return true; }
      else if (now - touched[i].t < 600000) return true;
    }
    var dl = document.querySelectorAll('[role="dialog"],[aria-modal="true"]');
    for (var j = 0; j < dl.length; j++) if (shown(dl[j]) && getComputedStyle(dl[j]).display !== "none") return true;
    try { if (window._catiRec) return true; } catch (e) {}
    if (shown(document.getElementById("catiLive"))) return true;
    return false;
  }
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "hidden") { tapLeave = Date.now() - lastTap < 3000; return; }
    if (!pendingV || pendingV === window.CATOPS_BUNDLE_V) return;
    if (tapLeave) { tapLeave = false; return; }
    if (busy()) return;
    pendingV = "";
    location.reload();
  });
  if (sw) sw.addEventListener("message", function (ev) {
    var d = ev.data;
    if (!d || d.catops !== "update" || !window.CATOPS_BUNDLE_V || d.v === window.CATOPS_BUNDLE_V) return;
    pendingV = d.v;   // 알림 없이 기억만 → 다음에 다시 들어올 때 적용
  });

  // ── 홈 화면 설치 안내 카드 ──
  // 규칙(2026-12-14 JK 「설치 안 한 사람한테 계속 설치 유도 · 깐 사람한테는 안 뜨게」): 첫 방문부터 · 연 지 8초 뒤 ·
  //  「나중에」는 다음 날 다시 · 거절 횟수 제한 없음(설치할 때까지) · 설치한 앱으로 연 사람과 PC 는 안 띄움.
  // 갤럭시(크롬 등): 폰이 "설치 가능" 신호(beforeinstallprompt)를 주면 [설치] = 폰 설치 창.
  //  신호가 안 오면(이미 설치함 · 삼성 인터넷 · 카톡 같은 앱 안 브라우저 — 2026-12-14 JK 「브라우저로 쓰는 사람한테 안 뜨나?」)
  //  그 브라우저에 맞는 안내를 대신 띄운다: 앱 안 브라우저 = 「크롬으로 열기」 단추, 그 밖 = 「이미 설치했다면 홈 화면 아이콘으로 / ⋮ 메뉴 → 앱 설치」.
  // 아이폰: 앱이 직접 설치시킬 수 없어 「공유 → 홈 화면에 추가」 순서를 안내.
  var IC_KEY = "catops_install", IC_VISITS = "catops_install_visits";
  var IC_DELAY = 8000, IC_SNOOZE = 20 * 3600 * 1000, IC_MIN_VISIT = 1;
  // 구글 주소에서 「catops.kr 열기」로 넘어온 사람(?from=google) — 설치하러 온 것이니 첫 방문이어도 3초 뒤 바로 안내
  var fromGoogle = /[?&]from=google(&|$)/.test(location.search);
  // 구글 주소 Cat-i 머리의 「앱 설치」 단추로 넘어온 사람(?install=1, 2026-12-15 JK 「catops.kr 열고 나서 또 찾아가야 되잖아」)
  //  → 「나중에」를 눌렀던 폰이어도 열리자마자 설치 카드를 바로(설치 신호를 1.5초까지만 기다림)
  var wantInstall = /[?&]install=1(&|$)/.test(location.search);
  if (fromGoogle || wantInstall) {
    IC_DELAY = 3000;
    try { history.replaceState(null, "", location.pathname + location.hash); } catch (e) {}   // 주소 정리(이 주소로 바로가기가 만들어지지 않게)
  }
  var ua = navigator.userAgent || "";
  var isIOS = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
  var isMobile = isIOS || /Android/i.test(ua);
  // 어떤 브라우저인가 — 앱 안 브라우저(카톡·네이버·밴드 등)는 설치가 안 되고, 삼성 인터넷은 설치 신호를 안 준다
  var isKakao = /KAKAOTALK/i.test(ua);
  var isInApp = isKakao || /NAVER\(inapp|NAVER\/|\bLine\/|Instagram|FBAN|FBAV|BAND\/|DaumApps|everytimeApp/i.test(ua) || (/Android/i.test(ua) && /; wv\)/.test(ua)) ||
    (isIOS && !/Safari\//i.test(ua) && !/CriOS|FxiOS|EdgiOS/i.test(ua));
  var isSamsung = /SamsungBrowser/i.test(ua);
  var isInstalled = (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true;
  function icGet() { try { return JSON.parse(localStorage.getItem(IC_KEY) || "{}") || {}; } catch (e) { return {}; } }
  function icSet(o) { try { localStorage.setItem(IC_KEY, JSON.stringify(o)); } catch (e) {} }
  var visits = 0;
  try { visits = (parseInt(localStorage.getItem(IC_VISITS), 10) || 0) + 1; localStorage.setItem(IC_VISITS, String(visits)); } catch (e) {}
  function icEligible(fallback, force) {
    if (!isMobile || isInstalled || navigator.onLine === false) return false;
    if (force) return true;   // 앱 머리의 「앱 설치」 단추로 직접 부름 — 「나중에」·이미 눌렀음과 상관없이 바로
    var s = icGet();
    if (s.done && !fallback) return false;   // 설치 창에서 「설치」를 눌렀던 폰 — 그래도 브라우저로 열면 「홈 화면 아이콘으로」 안내는 띄운다
    if (s.next && Date.now() < s.next) return false;
    return fromGoogle || visits >= IC_MIN_VISIT;
  }
  var card = null, deferredPrompt = null, icTimer = null, forcedShown = false;
  // 설치하면 좋은 점(2026-12-14 JK 「홈 화면에 설치하면 다양한 기능을 더 쓸 수 있다는 내용」)
  var PERKS = '<div class="ic-perks"><div>🎙 Cat-i에게 <b>말로 묻고 음성으로 답</b>을 들어요</div>' +
    '<div>⚡ 아이콘 한 번에 <b>빠르게</b> 열려요</div><div>📱 주소창 없이 <b>꽉 찬 화면</b>으로 써요</div></div>';
  var SHARE_SVG = '<svg class="ic-share" viewBox="0 0 24 24" fill="none" stroke="#007aff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="M8 7l4-4 4 4"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/></svg>';
  function icHide() { if (card) card.classList.remove("show"); }
  function icDecline() { var s = icGet(); s.declines = (s.declines || 0) + 1; s.next = Date.now() + IC_SNOOZE; icSet(s); icHide(); }
  // 앱 안 브라우저에서 밖(크롬·사파리)으로 — 카톡은 전용 주소, 안드로이드 그 밖은 크롬 intent
  function openOutside() {
    var url = location.origin + "/";
    if (isKakao) { location.href = "kakaotalk://web/openExternal?url=" + encodeURIComponent(url); return; }
    if (!isIOS) { location.href = "intent://" + location.host + "/#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=" + encodeURIComponent(url) + ";end"; }
  }
  // 설치 신호가 없을 때의 안내 카드
  function icShown() { return !!(card && card.classList.contains("show")); }
  function icShowHelp(force) {
    if (!icEligible(true, force) || !document.body) return;
    if (!force && (icShown() || forcedShown)) return;   // 단추로 이미 띄웠거나 떠 있으면 저절로 또 띄우지 않음(2026-12-14)
    if (!card) { card = document.createElement("div"); card.id = "catopsInstallCard"; card.setAttribute("role", "dialog"); card.setAttribute("aria-label", "앱 설치 안내"); document.body.appendChild(card); }
    var go = "알겠어요", steps;
    if (isInApp) {
      steps = isIOS
        ? '이 화면은 앱 안 브라우저라 설치가 안 돼요.<br>① 오른쪽 아래 <b>⋯</b> 메뉴에서 <b>Safari로 열기</b><br>② Safari에서 ' + SHARE_SVG + ' <b>공유 → 홈 화면에 추가</b>'
        : '이 화면은 ' + (isKakao ? "카톡" : "앱") + ' 안 브라우저라 설치가 안 돼요.<br>아래 <b>크롬으로 열기</b>를 누른 뒤 크롬에서 설치해 주세요.<br><span style="color:#4e4e4e">이미 설치했다면 홈 화면의 <b>CATOPS</b> 아이콘으로 열어 주세요.</span>';
      if (!isIOS || isKakao) go = isIOS ? "Safari로 열기" : "크롬으로 열기";
    } else if (isSamsung) {
      steps = '이미 설치했다면 홈 화면의 <b>CATOPS</b> 아이콘으로 열어 주세요.<br>아직이라면 아래 <b>≡</b> 메뉴 → <b>현재 페이지 추가</b> → <b>홈 화면</b>을 누르세요.';
    } else {
      steps = '이미 설치했다면 홈 화면의 <b>CATOPS</b> 아이콘으로 열어 주세요.<br>아직이라면 오른쪽 위 <b>⋮</b> 메뉴 → <b>앱 설치</b>(또는 <b>홈 화면에 추가</b>)를 누르세요.';
    }
    card.innerHTML =
      '<div class="ic-top"><img class="ic-icon" src="icons/icon-192.png" alt=""><div>' +
      '<div class="ic-t">' + (isInApp ? "CATOPS는 크롬·사파리에서 설치돼요" : "CATOPS를 앱으로 쓰세요") + '</div>' +
      '<div class="ic-d">홈 화면 아이콘으로 열면 주소창 없이 앱처럼 열려요</div></div></div>' + PERKS +
      '<div class="ic-steps">' + steps + '</div>' +
      '<div class="ic-btns"><button type="button" class="ic-later">나중에</button><button type="button" class="ic-go">' + go + '</button></div>';
    card.querySelector(".ic-later").onclick = icDecline;
    card.querySelector(".ic-go").onclick = function () { icDecline(); if (go !== "알겠어요") openOutside(); };
    requestAnimationFrame(function () { requestAnimationFrame(function () { card.classList.add("show"); }); });
  }
  function icShow(force) {
    if (!icEligible(false, force) || !document.body) return;
    if (!force && (icShown() || forcedShown)) return;
    if (!card) { card = document.createElement("div"); card.id = "catopsInstallCard"; card.setAttribute("role", "dialog"); card.setAttribute("aria-label", "앱 설치 안내"); document.body.appendChild(card); }
    card.innerHTML =
      '<div class="ic-top"><img class="ic-icon" src="icons/icon-192.png" alt=""><div>' +
      '<div class="ic-t">CATOPS를 앱으로 설치하세요</div>' +
      '<div class="ic-d">홈 화면에 아이콘이 생기고, 주소창 없이 앱처럼 열려요</div></div></div>' + PERKS +
      (isIOS
        ? '<div class="ic-steps">① 화면 아래 ' + SHARE_SVG + ' <b>공유</b> 버튼을 누르고<br>② <b>홈 화면에 추가</b>를 누르세요</div>' +
          '<div class="ic-btns"><button type="button" class="ic-later">다음에</button><button type="button" class="ic-go">알겠어요</button></div>'
        : '<div class="ic-btns"><button type="button" class="ic-later">나중에</button><button type="button" class="ic-go">설치</button></div>');
    card.querySelector(".ic-later").onclick = icDecline;
    card.querySelector(".ic-go").onclick = function () {
      if (isIOS) { icDecline(); return; }   // 안내만 했을 뿐 설치 여부는 모름 → 다음 날 다시(설치했으면 설치 앱으로 열 테니 안 뜬다)
      if (!deferredPrompt) { icHide(); return; }
      var p = deferredPrompt; deferredPrompt = null; icHide();
      p.prompt();
      if (p.userChoice) p.userChoice.then(function (r) {
        if (r && r.outcome === "accepted") { var s = icGet(); s.done = true; icSet(s); } else icDecline();
      }).catch(function () {});
    };
    requestAnimationFrame(function () { requestAnimationFrame(function () { card.classList.add("show"); }); });
  }
  function icSchedule() { if (icTimer || !icEligible()) return; icTimer = setTimeout(icShow, IC_DELAY); }
  // 안드로이드: 연 지 8초(+여유 4초)가 지나도 설치 신호가 없으면 안내 카드로. 아이폰 앱 안 브라우저도 이쪽(공유 → 홈 화면이 안 됨)
  if ((!isIOS || isInApp) && isMobile) setTimeout(function () { if (!deferredPrompt && !icTimer) icShowHelp(); }, IC_DELAY + 4000);
  window.addEventListener("beforeinstallprompt", function (e) {
    // 신호는 늘 잡아 둔다 — 「나중에」를 눌러 카드를 안 띄우는 날에도 앱 머리의 「앱 설치」 단추를 누르면 바로 설치 창(2026-12-14)
    e.preventDefault(); deferredPrompt = e; if (icEligible()) icSchedule();
  });
  // 앱 머리 「앱 설치」 단추(catops-gas Cat-i 머리) → 지금 바로 그 폰에 맞는 카드. 빠른 화면은 직접 부르고, 예비 화면은 index.html 이 신호(install)를 받아 부른다
  window.catopsInstall = function () {
    if (icTimer) { clearTimeout(icTimer); icTimer = null; }
    forcedShown = true;   // 이번에 연 동안은 8초 뒤 저절로 뜨는 카드를 다시 안 띄움
    if (isIOS && !isInApp) return icShow(true);
    if (deferredPrompt) return icShow(true);
    icShowHelp(true);
  };
  window.addEventListener("appinstalled", function () { var s = icGet(); s.done = true; icSet(s); icHide(); });
  if (isIOS && !isInApp) icSchedule();
  if (wantInstall && isMobile && !isInstalled) {
    var icGo = function () { if (!forcedShown) window.catopsInstall(); };
    if (deferredPrompt) icGo();
    else { window.addEventListener("beforeinstallprompt", function () { setTimeout(icGo, 0); }); setTimeout(icGo, 1500); }
  }
})();
