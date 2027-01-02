/* Counts taps on links marked data-ev, and one view per page load.
   Sends only the page, the button, the app (Instagram, TikTok, Facebook or a
   normal browser) and a random number for that one tap to /t on this site, so a
   repeat of the same tap is not counted twice. Each button counts once per page
   load. No cookies, nothing kept on the phone, nothing about the person.
   It never touches where a link goes: if it fails, the link still works. */
(function () {
  try {
    if (navigator.globalPrivacyControl) return;
    var ua = navigator.userAgent || '';
    var app = /Instagram/i.test(ua) ? 'ig' : /TikTok|musical_ly|BytedanceWebview/i.test(ua) ? 'tt' : /FBAN|FBAV|FB_IAB|FBIOS/i.test(ua) ? 'fb' : 'web';
    var page = location.pathname.replace(/^\/|\.html$|\/$/g, '') || 'home';
    var seen = {};
    var send = function (button) {
      try {
        if (!button || seen[button]) return;
        seen[button] = 1;
        var tap = (Math.random().toString(36) + '0000000000').slice(2, 12);
        var body = page + '|' + button + '|' + app + '|' + tap;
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
