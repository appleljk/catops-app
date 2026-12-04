// CAT OPS 껍데기 서비스 워커 (업계 표준 "앱 껍데기 + 데이터 통신" 방식, 2026-12-04)
//  · 빠른 화면: 구글 웹앱의 화면 파일(index + css + js-* 합본, 약 1.3MB)을 폰에 보관해 두고, 앱을 열면 그것을 즉시 내보낸다.
//    서버 함수 호출은 gas-run.js 가 구글 웹앱(doPost)으로 보낸다 → 데이터는 늘 최신, 화면만 폰에서.
//  · 새 판 확인: 빠른 화면으로 열 때마다(15초에 한 번까지) 뒤에서 판 번호를 물어 바뀌었으면 받아 둔다 → 화면 위에 「새 버전이 준비됐어요 · 적용」.
//  · 보관본이 없으면(첫 실행·받기 실패) 예비 화면 index.html(구글 화면을 안에 띄우는 예전 방식)로 열고, 앱이 다 뜬 뒤 받아 둔다.
//  · 껍데기 파일(이 폴더)을 고치면 아래 VERSION 숫자를 올린다(폰에 남은 옛 파일 교체). 앱 화면 판은 따로 보관(BUNDLE).
importScripts("config.js");
var VERSION = "catops-shell-v11";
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
//  ① 화면 폭 설정(viewport) 제거 — 앱은 구글 안에서 "980px 화면을 폰에 맞춰 줄여 보이는" 방식으로 만들어져 있다(넣으면 2배 확대)
//  ② 머리에 판 번호·서버 호출 대역(gas-run.js)·설치 정보(manifest·아이콘)  ③ 끝에 껍데기 공통(shell.js — 새 판 알림·설치 카드)
function shape(html, v) {
  html = html.replace(/<meta[^>]*name\s*=\s*["']?viewport["']?[^>]*>/gi, "");
  var head =
    '<script>window.CATOPS_BUNDLE_V=' + JSON.stringify(v) + ';</script>' +
    '<script src="config.js"></script><script src="gas-run.js"></script>' +
    '<link rel="manifest" href="manifest.webmanifest"><meta name="theme-color" content="#ffffff">' +
    '<link rel="icon" type="image/png" href="icons/favicon-48.png"><link rel="apple-touch-icon" href="icons/apple-touch-icon.png">' +
    '<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes">' +
    '<meta name="apple-mobile-web-app-title" content="CAT OPS"><meta name="apple-mobile-web-app-status-bar-style" content="default">';
  var m = /<head[^>]*>/i.exec(html);
  html = m ? html.slice(0, m.index + m[0].length) + head + html.slice(m.index + m[0].length) : head + html;
  var tail = '<script src="shell.js"></script>';
  var i = html.toLowerCase().lastIndexOf("</body>");
  return i >= 0 ? html.slice(0, i) + tail + html.slice(i) : html + tail;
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
    return hit;
  }));
});
