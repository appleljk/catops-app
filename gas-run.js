// google.script.run 대역 — catops.kr 에서 폰에 보관한 화면으로 앱을 열 때 서버 함수 호출을 구글 웹앱(doPost)으로 보낸다.
// 앱 코드는 고치지 않는다: google.script.run.withSuccessHandler(…).withFailureHandler(…).withUserObject(…).함수(인자) 그대로 동작.
// 서버 쪽 창구 = code.gs doPost(허용 범위 _rpcAllowed_). 결과 규칙도 google.script.run 과 같게 맞춰 두었다(날짜가 섞인 결과 → null).
// 구글 주소로 직접 연 화면에는 진짜 google.script.run 이 있으므로 아무것도 하지 않는다.
(function () {
  if (window.google && window.google.script && window.google.script.run) return;
  var APP_URL = self.CATOPS_APP_URL;

  function later(fn) { setTimeout(fn, 0); }
  function fail(o, err) {
    if (o.f) { try { o.f(err, o.u); } catch (e) { later(function () { throw e; }); } }
    else console.error("[서버 호출 실패]", err);
  }
  function call(fn, args, o) {
    for (var i = 0; i < args.length; i++) {
      if (typeof HTMLFormElement !== "undefined" && args[i] instanceof HTMLFormElement) { fail(o, new Error("form 인자는 지원하지 않습니다: " + fn)); return; }
    }
    var body;
    try { body = JSON.stringify({ f: fn, a: args }); } catch (e) { fail(o, e); return; }
    // 저장·전송은 임의로 중단하거나 다시 보내지 않는다.
    var read = fn === "rpc" && /^get[A-Z]/.test(args[1]);
    var controller = read && typeof AbortController !== "undefined" ? new AbortController() : null;
    var timeout = controller ? setTimeout(function () { controller.abort(); }, 60000) : null;
    fetch(APP_URL, { signal: controller ? controller.signal : undefined, method: "POST", body: body, headers: { "Content-Type": "text/plain;charset=utf-8" }, credentials: "omit", redirect: "follow" })
      .then(function (r) { if (!r.ok) throw new Error("서버 응답 " + r.status); return r.json(); })
      .then(function (d) {
        if (controller) clearTimeout(timeout);
        if (d && d.ok) {
          if (o.s) { try { o.s(d.r, o.u); } catch (e) { later(function () { throw e; }); } }   // 처리 함수 안 오류는 실패 처리로 넘기지 않는다(google.script.run 과 같음)
        } else {
          fail(o, new Error((d && d.e) || "서버 오류"));
        }
      }, function (err) {
        if (controller) clearTimeout(timeout);
        fail(o, controller && controller.signal.aborted ?
          new Error("조회 응답이 늦습니다. 다시 조회해 주세요.") :
          (err instanceof Error ? err : new Error(String(err))));
      });
  }
  function next(o, k, v) { var n = { s: o.s, f: o.f, u: o.u }; n[k] = v; return runner(n); }
  function runner(o) {
    return new Proxy({}, {
      get: function (_, k) {
        if (typeof k !== "string" || k === "then") return undefined;
        if (k === "withSuccessHandler") return function (f) { return next(o, "s", f); };
        if (k === "withFailureHandler") return function (f) { return next(o, "f", f); };
        if (k === "withUserObject")     return function (u) { return next(o, "u", u); };
        return function () { call(k, Array.prototype.slice.call(arguments), o); };
      }
    });
  }
  window.google = window.google || {};
  window.google.script = window.google.script || {};
  window.google.script.run = runner({});
})();
