// CAT OPS 껍데기 서비스 워커 — 껍데기 파일(첫 화면·아이콘)만 보관한다.
// 실제 앱(구글 웹앱)과 데이터는 보관하지 않는다 → 앱 내용은 항상 최신.
// 껍데기 파일을 고치면 아래 VERSION 숫자를 올린다(폰에 남은 옛 파일 교체).
var VERSION = "catops-shell-v10";
var FILES = [
  "./",
  "./index.html",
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
      return Promise.all(keys.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

// 같은 주소(껍데기) 파일만 처리 — 구글 쪽 요청은 건드리지 않는다.
// 2026-12-04: "인터넷 먼저" → "보관본 먼저 + 뒤에서 새로 받기"(업계 표준 앱 껍데기 방식).
//  예전엔 앱을 열 때마다 GitHub 응답을 기다린 뒤에야 화면이 시작돼 그만큼 느렸다. 이제 폰에 있는 껍데기로 즉시 시작하고,
//  새 껍데기는 뒤에서 받아 두었다가 다음 열 때 쓴다(앱 내용·데이터는 원래 구글에서 매번 새로 받으므로 영향 없음).
self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  var key = req.mode === "navigate" ? "./index.html" : req;   // 첫 화면은 ?go= 등이 붙어도 같은 보관본
  e.respondWith(
    caches.open(VERSION).then(function (c) {
      return c.match(key, { ignoreSearch: true }).then(function (hit) {
        var net = fetch(req).then(function (res) {
          if (res && res.ok) c.put(key, res.clone());
          return res;
        });
        if (hit) { e.waitUntil(net.catch(function () {})); return hit; }   // 보관본 즉시 + 뒤에서 갱신
        return net.catch(function () { return caches.match("./index.html"); });
      });
    })
  );
});
