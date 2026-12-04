// CAT OPS 껍데기 서비스 워커 — 껍데기 파일(첫 화면·아이콘)만 보관한다.
// 실제 앱(구글 웹앱)과 데이터는 보관하지 않는다 → 앱 내용은 항상 최신.
// 껍데기 파일을 고치면 아래 VERSION 숫자를 올린다(폰에 남은 옛 파일 교체).
var VERSION = "catops-shell-v3";
var FILES = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icons/logo.png",
  "./icons/splash.png",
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

// 같은 주소(껍데기) 파일만: 인터넷 먼저, 안 되면 보관본. 구글 쪽 요청은 건드리지 않는다.
self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  e.respondWith(
    fetch(req).then(function (res) {
      if (res && res.ok) {
        var copy = res.clone();
        caches.open(VERSION).then(function (c) { c.put(req, copy); });
      }
      return res;
    }).catch(function () {
      return caches.match(req, { ignoreSearch: true }).then(function (hit) {
        return hit || (req.mode === "navigate" ? caches.match("./index.html") : undefined);
      });
    })
  );
});
