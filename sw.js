// CATOPS 껍데기 서비스 워커 (업계 표준 "앱 껍데기 + 데이터 통신" 방식, 2026-12-04)
//  · 빠른 화면: 구글 웹앱의 화면 파일(index + css + js-* 합본, 약 1.3MB)을 폰에 보관해 두고, 앱을 열면 그것을 즉시 내보낸다.
//    서버 함수 호출은 gas-run.js 가 구글 웹앱(doPost)으로 보낸다 → 데이터는 늘 최신, 화면만 폰에서.
//  · 새 판 확인: 빠른 화면으로 열 때마다(15초에 한 번까지) 뒤에서 판 번호를 물어 바뀌었으면 받아 둔다 → 화면 위에 「새 버전이 준비됐어요 · 적용」.
//  · 보관본이 없으면(첫 실행·받기 실패) 예비 화면 index.html(구글 화면을 안에 띄우는 예전 방식)로 열고, 앱이 다 뜬 뒤 받아 둔다.
//  · 껍데기 파일(이 폴더)을 고치면 아래 VERSION 숫자를 올린다(폰에 남은 옛 파일 교체). 앱 화면 판은 따로 보관(BUNDLE).
importScripts("config.js");
var VERSION = "catops-shell-v37";   // v37: 화면밝기 — 폰 위쪽 줄이 늘 흰색이던 것(앱이 화이트 · 다크에 맞춰 바꿈) · 끊김 안내 · 설치 카드도 화면밝기를 따름(2026-12-22 JK) · v36: 바탕화면 아이콘 = 고양이 창문(무채색 · 2026-12-22 JK 「1번」) · 시작 화면 바탕 #10141b → #121212(앱 무채색 바탕과 같게) · v35: 로그인 넘기기를 비번 대신 토큰으로(2026-12-19 감사) · v34: 가로 회전은 폰 「자동 회전」이 켜졌을 때만(manifest orientation any 뺌 — any는 폰 회전 잠금을 무시함, 2026-12-19 JK) · v33: 시작 화면 짙은 바탕 + 창문 그림(폰 시작 화면 · 껍데기 · 앱 한 장처럼, 2026-12-18 JK) · v32: 가로 화면 잘림 — 배율을 실제 창 폭으로 (2026-12-18 JK) · v31: 가로 화면 허용(manifest orientation portrait → any · 폰 가로 = PC처럼 나눈 화면, 2026-12-18 JK) · v30: 아이콘 JK 예시 사진대로 새로 그림(밝은 창틀 · 둥근 창 · 2026-12-17) · v29: 아이콘 처음 창문 테두리 그림으로 다시(2026-12-17 JK) · v28: 아이콘 다시 밝은 창틀 그림(v26)으로 — JK 폰 화면 그대로(2026-12-17) · v27: 아이콘 처음 CATOPS 2.0 그림으로 되돌림(2026-12-17 JK) · v26: 아이콘 바탕 전부 창틀 색 · 글자 위 안 잘리게(2026-12-17) · v25: 아이콘 창을 삼성 폰 보이는 칸(가운데 80%) 안으로(2026-12-17) · v24: 아이콘 3번안(창 크게 · 모든 크기 한 장, 2026-12-17) · v23: 아이콘 한 장으로 통일 · 창 크게(3번안, 2026-12-17) · v22: 새 판 알림 줄 없앰 → 나갔다 들어올 때 조용히 적용(입력 중이면 건너뜀, 2026-12-15) · v21: CATOPS 붙여 쓰기(2026-12-15) · v20: 구글 주소 「앱 설치」 단추로 넘어오면(?install=1) 열리자마자 설치 카드(2026-12-15) · v19: 앱 머리 「앱 설치」 단추로 설치 카드 바로 · 카드에 설치하면 좋은 점(2026-12-14) · v18: 설치 신호 없을 때 안내(이미 설치·삼성 인터넷·카톡 안 → 크롬으로 열기, 2026-12-14) · v17: 설치 안내 카드 — 거절 제한 없이 하루 한 번(2026-12-14) · v16: CATOPS 2.0 이름·아이콘
var BUNDLE = "catops-bundle", BKEY = "./bundle.html";
var FILES = [
  "./",
  "./index.html",
  "./config.js",
  "./gas-run.js",
  "./shell.js",
  "./manifest.webmanifest",
  "./icons/logo.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-splash-192.png",
  "./icons/icon-splash-512.png",
  "./icons/icon-maskable-192.png",
  "./icons/icon-maskable-512.png",
  "./icons/apple-touch-icon.png",
  "./icons/favicon-48.png"
];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== VERSION && k !== BUNDLE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

// ── 앱 화면 판 ──
// 구글 화면 파일을 catops.kr 에서 바로 열 수 있게 다듬는다:
//  ① 앱 원래 폭 설정(width=device-width) 제거 — 앱은 구글 안에서 "980px 화면을 폰에 맞춰 줄여 보이는" 방식으로 만들어져 있다(넣으면 2배 확대).
//     대신 내보낼 때 vpFix 가 폭 980 고정을 붙인다
//  ② 머리에 판 번호·서버 호출 대역(gas-run.js)·설치 정보(manifest·아이콘)  ③ 끝에 껍데기 공통(shell.js — 새 판 조용히 적용·설치 카드)
function shape(html, v) {
  html = html.replace(/<meta[^>]*name\s*=\s*["']?viewport["']?[^>]*>/gi, "");
  var head =
    '<script>window.CATOPS_BUNDLE_V=' + JSON.stringify(v) + ';</script>' +
    '<script src="config.js"></script><script src="gas-run.js"></script>' +
    '<link rel="manifest" href="manifest.webmanifest"><meta name="theme-color" content="#121212">' +
    '<link rel="icon" type="image/png" href="icons/favicon-48.png"><link rel="apple-touch-icon" href="icons/apple-touch-icon.png">' +
    '<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes">' +
    '<meta name="apple-mobile-web-app-title" content="CATOPS"><meta name="apple-mobile-web-app-status-bar-style" content="default">';
  var m = /<head[^>]*>/i.exec(html);
  html = m ? html.slice(0, m.index + m[0].length) + head + html.slice(m.index + m[0].length) : head + html;
  var tail = '<script src="shell.js"></script>';
  var i = html.toLowerCase().lastIndexOf("</body>");
  return i >= 0 ? html.slice(0, i) + tail + html.slice(i) : html + tail;
}
// 2026-12-18 JK 「가로 모드에서 화면이 꽉 안 차고 잘림」: 배율 기준을 폰 화면 전체(screen.width)가 아니라 실제 앱 창 폭(보이는 칸 폭 × 배율 = 기기 폭, 확대해도 그대로)으로.
//  가로로 눕히면 카메라 구멍 띠 · 오른쪽 버튼 줄만큼 창이 좁아 오른쪽 11% 가 잘렸다. 카메라 구멍 띠는 시스템이 비워 두는 기본(레터박스) 그대로 — 고정 칸이 많아 그 밑으로 내용이 들어가지 않게.
// 화면 폭 고정(2026-12-04): 폭 설정이 아예 없으면 폰 브라우저가 "옆으로 삐져나간 내용"(탭 넘김 애니메이션 등)까지 다 보이게
//  화면을 980보다 넓게 잡고 축소해 버린다(앱이 화면 왼쪽 2/3 크기로 쪼그라드는 현상). 구글 안에서는 그 칸이 980으로 잘려 있어 없던 일.
//  → 폭 980 고정 + 그보다 작게 축소 금지(확대는 그대로 가능). 폰을 돌리거나 접고 펴면 다시 계산. 내보낼 때마다 붙인다(보관본이 옛 판이어도 적용).
var VP =
  '<meta name="viewport" data-catops-vp content="width=980">' +
  '<script>(function(){var m=document.querySelector("meta[data-catops-vp]"),w=0;function f(){var v=window.visualViewport,sw=screen.width||980,r=v&&v.width&&v.scale?v.width*v.scale:sw;sw=Math.round(Math.min(sw,r||sw));if(Math.abs(sw-w)<2)return;w=sw;var s=sw/980;' +
  'm.setAttribute("content","width=980, initial-scale="+s+", minimum-scale="+s+"");}f();addEventListener("orientationchange",function(){setTimeout(f,300);});addEventListener("resize",f);if(window.visualViewport)visualViewport.addEventListener("resize",f);})();<\/script>';
function vpFix(html) {
  if (html.indexOf("data-catops-vp") >= 0) return html;
  var m = /<head[^>]*>/i.exec(html);
  return m ? html.slice(0, m.index + m[0].length) + VP + html.slice(m.index + m[0].length) : VP + html;
}
function bundleGet() { return caches.open(BUNDLE).then(function (c) { return c.match(BKEY); }); }
function notify(v) {
  return self.clients.matchAll({ type: "window" }).then(function (cs) { cs.forEach(function (c) { c.postMessage({ catops: "update", v: v }); }); });
}
var lastCheck = 0, checking = null;
function check(force) {
  if (checking) return checking;
  if (!force && Date.now() - lastCheck < 15000) return Promise.resolve(false);
  lastCheck = Date.now();
  checking = bundleGet().then(function (hit) {
    var cur = hit ? (hit.headers.get("x-catops-v") || "") : "";
    return fetch(self.CATOPS_APP_URL + "?bundle=1&v=" + encodeURIComponent(cur), { cache: "no-store", credentials: "omit" })
      .then(function (r) { if (!r.ok) throw new Error("bundle " + r.status); return r.json(); })
      .then(function (o) {
        // 진짜 앱 화면인지 확인한 뒤에만 보관(구글 오류 화면을 보관하지 않게)
        if (!o || !o.v || o.same || typeof o.html !== "string" || o.html.indexOf("_hideSplash") < 0) return false;
        var res = new Response(shape(o.html, o.v), { headers: { "Content-Type": "text/html; charset=utf-8", "x-catops-v": o.v } });
        return caches.open(BUNDLE).then(function (c) { return c.put(BKEY, res); }).then(function () { return notify(o.v); }).then(function () { return true; });
      });
  }).catch(function () { return false; }).then(function (r) { checking = null; return r; });
  return checking;
}

self.addEventListener("message", function (e) {
  var d = e.data;
  if (!d || (d.catops !== "prime" && d.catops !== "check")) return;
  e.waitUntil(check(d.catops === "prime"));
});

// ── 껍데기 파일: 보관본 먼저 + 뒤에서 새로 받기 ──
function shellFile(e, req, key) {
  return caches.open(VERSION).then(function (c) {
    return c.match(key, { ignoreSearch: true }).then(function (hit) {
      var net = fetch(req).then(function (res) {
        if (res && res.ok) c.put(key, res.clone());
        return res;
      });
      if (hit) { e.waitUntil(net.catch(function () {})); return hit; }
      return net.catch(function () { return caches.match("./index.html"); });
    });
  });
}

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;   // 구글 쪽 요청은 건드리지 않는다
  if (req.mode !== "navigate") { e.respondWith(shellFile(e, req, req)); return; }
  // ── 첫 화면 열기 ──
  var q = url.searchParams;
  if (q.has("reset")) {   // 탈출구: 보관한 빠른 화면을 지우고 예비 화면으로
    e.respondWith(caches.delete(BUNDLE).then(function () { return shellFile(e, req, "./index.html"); }));
    return;
  }
  if (q.get("shell") === "frame") { e.respondWith(shellFile(e, req, "./index.html")); return; }   // 탈출구: 이번만 예비 화면으로
  e.respondWith(bundleGet().then(function (hit) {
    if (!hit) return shellFile(e, req, "./index.html");   // 보관본 없음 → 예비 화면(앱이 다 뜬 뒤 index.html 이 받기를 부탁)
    e.waitUntil(check(false));                              // 뒤에서 새 판 확인
    return hit.text().then(function (t) { return new Response(vpFix(t), { headers: { "Content-Type": "text/html; charset=utf-8" } }); });
  }));
});
