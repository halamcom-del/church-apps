/* 새가족 돌봄 2.0 — 아이콘 (24px 격자, 1.75 선) */
(function (root) {
  'use strict';
  var P = {
    home: '<path d="M3.5 10.5 12 3.5l8.5 7V20a1 1 0 0 1-1 1H15v-6H9v6H4.5a1 1 0 0 1-1-1z"/>',
    calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5M16 4.6a3.5 3.5 0 0 1 0 6.8M18.2 14.8c1.9.7 3 2.4 3.4 5.2"/>',
    pray: '<path d="M12 20.5V10M12 10 9.6 4.7a1.5 1.5 0 0 0-2.8 1.1L7.6 10l-2.4 4.2a3 3 0 0 0 .5 3.6l2.7 2.7M12 10l2.4-5.3a1.5 1.5 0 0 1 2.8 1.1L16.4 10l2.4 4.2a3 3 0 0 1-.5 3.6l-2.7 2.7"/>',
    more: '<circle cx="5.5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="18.5" cy="12" r="1.3"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    phone: '<path d="M6.5 3.5h2.7l1.6 4.4-2.1 1.4a11 11 0 0 0 6 6l1.4-2.1 4.4 1.6v2.7a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.5 5.7a2 2 0 0 1 2-2.2z"/>',
    message: '<path d="M4.5 4.5h15a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H9.5l-5 4v-15a1 1 0 0 1 1-1z"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    right: '<path d="m9.5 5.5 6.5 6.5-6.5 6.5"/>',
    left: '<path d="M14.5 5.5 8 12l6.5 6.5"/>',
    down: '<path d="m6 9.5 6 6 6-6"/>',
    x: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
    trash: '<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10 11v5M14 11v5"/>',
    share: '<path d="M12 15V3.5M7.5 8 12 3.5 16.5 8M5 12.5V19a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6.5"/>',
    copy: '<rect x="8.5" y="8.5" width="12" height="12" rx="2"/><path d="M15.5 8.5V5a1 1 0 0 0-1-1h-10a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h4"/>',
    download: '<path d="M12 3.5V15M7.5 10.5 12 15l4.5-4.5M5 20.5h14"/>',
    print: '<path d="M7 9V3.5h10V9M7 17.5H4.5v-7.5h15v7.5H17M7 14h10v7H7z"/>',
    heart: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.2 4.2 0 0 1 12 7.3a4.2 4.2 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20z"/>',
    gift: '<rect x="4" y="9" width="16" height="11.5" rx="1.5"/><path d="M3 9h18M12 9v11.5M12 9c-3.2 0-4.6-1.3-4.6-2.7A1.8 1.8 0 0 1 10.8 5L12 9l1.2-4a1.8 1.8 0 0 1 3.4 1.3C16.6 7.7 15.2 9 12 9z"/>',
    lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3"/>',
    sliders: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
    database: '<ellipse cx="12" cy="6" rx="7" ry="2.8"/><path d="M5 6v6c0 1.6 3.1 2.8 7 2.8s7-1.2 7-2.8V6M5 12v6c0 1.6 3.1 2.8 7 2.8s7-1.2 7-2.8v-6"/>',
    file: '<path d="M6.5 3h8.5l4 4v14h-12.5z"/><path d="M14.5 3v4.5H19M9.5 12.5h6M9.5 16.5h4.5"/>',
    layers: '<path d="M12 3.5 3 8.3l9 4.8 9-4.8zM3 12.5l9 4.8 9-4.8M3 16.7l9 4.8 9-4.8"/>',
    help: '<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.4a2.5 2.5 0 0 1 4.8 1c0 1.7-2.4 2-2.4 3.6M12 17.2v.1"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.3-4.3"/>',
    edit: '<path d="M4.5 19.5h4l10.3-10.3a2 2 0 0 0 0-2.8l-1.2-1.2a2 2 0 0 0-2.8 0L4.5 15.5z"/><path d="m13.5 6.5 4 4"/>',
    userplus: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5 1.8 0 3.4.6 4.6 1.8M18.5 11v6M15.5 14h6"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    spark: '<path d="M12 3.5 13.8 9l5.7 1.8-5.7 1.8L12 18.2l-1.8-5.6L4.5 10.8 10.2 9z"/>',
    flag: '<path d="M5 21V4M5 4.5h11l-2 4 2 4H5"/>',
    install: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M12 7v7M9.5 11.5 12 14l2.5-2.5M10.5 18.5h3"/>',
    alert: '<path d="M12 4 2.8 19.5h18.4z"/><path d="M12 10v4.5M12 17v.1"/>',
    note: '<path d="M5 3.5h14v17H5z"/><path d="M8.5 8h7M8.5 12h7M8.5 16h4"/>',
    camera: '<path d="M3.5 8.5A2 2 0 0 1 5.5 6.5h2l1.5-2h6l1.5 2h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/><circle cx="12" cy="13" r="3.5"/>',
    church: '<path d="M12 2.5v4M10 4.5h4"/><path d="M5 21v-8l7-5 7 5v8"/><path d="M10 21v-4a2 2 0 0 1 4 0v4"/>',
        eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
    hospital: '<rect x="3.5" y="3.5" width="17" height="17" rx="3"/><path d="M12 8v8M8 12h8"/>',
    house: '<path d="M3.5 11 12 4l8.5 7M6 9.5V20h12V9.5"/><path d="M10 20v-5h4v5"/>',
    sprout: '<path d="M12 21v-9M12 12c0-4-3-6.5-7.5-6.5 0 4.5 3 6.5 7.5 6.5zM12 14c0-3.6 2.6-6 7-6 0 4-2.7 6-7 6z"/>',
    book: '<path d="M4 5.5A2 2 0 0 1 6 3.5h13.5v15H6a2 2 0 0 0-2 2z"/><path d="M4 20.5a2 2 0 0 1 2-2h13.5v2.5"/>',
    chart: '<path d="M4 20.5h16M7 17v-5M12 17V7M17 17v-8"/>',
    send: '<path d="M21 3.5 10.5 14M21 3.5 14.5 21l-4-7-7-4z"/>',
    tablet: '<rect x="4" y="2.5" width="16" height="19" rx="2.5"/><path d="M10.5 18.5h3"/>',
    pause: '<circle cx="12" cy="12" r="8.5"/><path d="M10 9v6M14 9v6"/>',
    walk: '<circle cx="13" cy="4.5" r="1.8"/><path d="M9.5 21l2-6 3 3v3M11.5 15l1-5.5 3.5 2.5 2.5-1M12.5 9.5 9 11l-1.5 3"/>'
  };
  root.NC = root.NC || {};
  root.NC.icon = function (name, cls) {
    return '<svg class="i' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (P[name] || '') + '</svg>';
  };
})(typeof window !== 'undefined' ? window : globalThis);
