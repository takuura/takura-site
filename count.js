/* Counts taps on links marked data-ev, and one view per page load.
   Sends only the page, the button and the app (Instagram, TikTok, Facebook or
   a normal browser) to /t on this site. No cookies, nothing about the person.
   It never touches where a link goes: if it fails, the link still works. */
(function () {
  try {
    if (navigator.globalPrivacyControl) return;
    var ua = navigator.userAgent || '';
    var app = /Instagram/i.test(ua) ? 'ig' : /TikTok|musical_ly|BytedanceWebview/i.test(ua) ? 'tt' : /FBAN|FBAV|FB_IAB|FBIOS/i.test(ua) ? 'fb' : 'web';
    var page = location.pathname.replace(/^\/|\.html$|\/$/g, '') || 'home';
    var send = function (button) {
      try {
        var body = page + '|' + button + '|' + app;
        if (!(navigator.sendBeacon && navigator.sendBeacon('/t', body))) fetch('/t', { method: 'POST', body: body, keepalive: true }).catch(function () {});
      } catch (e) {}
    };
    send('view');
    document.addEventListener('click', function (e) {
      var a = e.target && e.target.closest && e.target.closest('[data-ev]');
      if (a) send(a.getAttribute('data-ev'));
    }, true);
  } catch (e) {}
})();
