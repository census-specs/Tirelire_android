/* Tirelire — Pont natif Android (Capacitor 6)
 * Chargé uniquement dans l'APK Android (injecté dans www/index.html lors du build CI).
 * Active : notifications natives planifiées, icône/couleur de barre de statut,
 * écran de démarrage, retour haptique, partage/sauvegarde de fichiers natif,
 * bouton Retour matériel et raccourcis d'icône Android.
 */
(function () {
  'use strict';

  var cap = window.Capacitor;
  if (!cap || typeof cap.isNativePlatform !== 'function' || !cap.isNativePlatform()) {
    return;
  }

  var P = cap.Plugins || {};
  var LocalNotifications = P.LocalNotifications;
  var StatusBar = P.StatusBar;
  var SplashScreen = P.SplashScreen;
  var Haptics = P.Haptics;
  var Share = P.Share;
  var Filesystem = P.Filesystem;
  var App = P.App;

  var CHANNEL_ID = 'tirelire-rappels';
  var MONTH_NOTIF_ID = 2001;
  var TEST_NOTIF_ID = 2999;
  var nativeNotifState = 'prompt'; // 'granted' | 'denied' | 'prompt'
  var scheduleTimer = null;

  /* ── Helpers ── */
  function hashId(str) {
    var h = 0;
    var s = String(str || '');
    for (var i = 0; i < s.length; i++) {
      h = ((h << 5) - h + s.charCodeAt(i)) | 0;
    }
    return 1000 + (Math.abs(h) % 900);
  }

  function nextDailyAt(hour, minute) {
    var d = new Date();
    d.setHours(hour, minute, 0, 0);
    if (d.getTime() <= Date.now() + 10000) {
      d.setDate(d.getDate() + 1);
    }
    return d;
  }

  function nextWeeklyAt(weekdayJs, hour, minute) {
    var d = new Date();
    d.setHours(hour, minute, 0, 0);
    var diff = (weekdayJs - d.getDay() + 7) % 7;
    if (diff === 0 && d.getTime() <= Date.now() + 10000) diff = 7;
    d.setDate(d.getDate() + diff);
    return d;
  }

  function nextMonthlyAt(dayOfMonth, hour, minute) {
    var safeDay = Math.min(28, Math.max(1, Number(dayOfMonth) || 1));
    var d = new Date();
    d.setDate(safeDay);
    d.setHours(hour, minute, 0, 0);
    if (d.getTime() <= Date.now() + 10000) {
      d.setMonth(d.getMonth() + 1);
      d.setDate(safeDay);
    }
    return d;
  }

  function safeMoney(n) {
    try {
      if (typeof window.money === 'function') return window.money(n);
    } catch (e) {}
    return Math.round(Number(n) || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' FCFA';
  }

  function safeBalance(p) {
    try {
      if (typeof window.balance === 'function') return window.balance(p);
    } catch (e) {}
    return 0;
  }

  /* ── Barre de statut synchronisée avec le thème clair/sombre ── */
  function syncStatusBar() {
    if (!StatusBar) return;
    var isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    var bg = isDark ? '#0A1610' : '#123B27';
    try {
      StatusBar.setBackgroundColor({ color: bg }).catch(function () {});
      StatusBar.setStyle({ style: 'DARK' }).catch(function () {});
      StatusBar.setOverlaysWebView({ overlay: false }).catch(function () {});
    } catch (e) {}
  }

  syncStatusBar();
  try {
    var themeObserver = new MutationObserver(syncStatusBar);
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme']
    });
  } catch (e) {}

  /* ── Écran de démarrage natif ── */
  function hideSplashSoon() {
    if (!SplashScreen) return;
    setTimeout(function () {
      try {
        SplashScreen.hide({ fadeOutDuration: 300 }).catch(function () {});
      } catch (e) {}
    }, 350);
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', hideSplashSoon);
  } else {
    hideSplashSoon();
  }

  /* ── Nettoyage du cache Service Worker lors d'une mise à jour APK ── */
  try {
    var appVer = (typeof APP_VERSION !== 'undefined') ? APP_VERSION : '';
    if (window.caches && appVer) {
      var targetCache = 'tirelire-v' + appVer;
      caches.keys().then(function (keys) {
        keys.forEach(function (k) {
          if (k.indexOf('tirelire-') === 0 && k !== targetCache) {
            caches.delete(k).catch(function () {});
          }
        });
      }).catch(function () {});
    }
  } catch (e) {}

  /* ── Retour haptique natif ── */
  if (Haptics) {
    window.buzz = function (p) {
      try {
        if (Array.isArray(p)) {
          Haptics.vibrate({ duration: 40 }).catch(function () {});
        } else if (Number(p) >= 20) {
          Haptics.impact({ style: 'MEDIUM' }).catch(function () {});
        } else {
          Haptics.impact({ style: 'LIGHT' }).catch(function () {});
        }
      } catch (e) {}
    };
  }

  /* ── Notifications natives Android (LocalNotifications) ── */
  async function ensureChannel() {
    if (!LocalNotifications || !LocalNotifications.createChannel) return;
    try {
      await LocalNotifications.createChannel({
        id: CHANNEL_ID,
        name: "Rappels d'épargne Tirelire",
        description: 'Rappels quotidiens, hebdomadaires et mensuels de vos projets et charges',
        importance: 4,
        visibility: 1,
        vibration: true,
        sound: 'default'
      });
    } catch (e) {}
  }

  async function refreshNotifPermissionState() {
    if (!LocalNotifications) return 'unsupported';
    try {
      var res = await LocalNotifications.checkPermissions();
      nativeNotifState = (res && res.display) || 'prompt';
    } catch (e) {
      nativeNotifState = 'prompt';
    }
    paintNotifButton();
    return nativeNotifState;
  }

  function paintNotifButton() {
    var btn = document.getElementById('notifBtn');
    var desc = document.getElementById('notifDesc');
    if (!btn || !desc) return;
    if (!LocalNotifications) {
      btn.textContent = 'Non supporté';
      btn.disabled = true;
      desc.textContent = 'Plugin notifications absent';
      return;
    }
    btn.disabled = false;
    if (nativeNotifState === 'granted') {
      btn.textContent = 'Activé';
      btn.style.background = 'var(--forest-500)';
      btn.style.color = '#fff';
      desc.textContent = 'Rappels natifs Android actifs';
    } else if (nativeNotifState === 'denied') {
      btn.textContent = 'Bloqué';
      btn.style.background = '';
      btn.style.color = '';
      desc.textContent = 'Autorisez Tirelire dans les réglages Android';
    } else {
      btn.textContent = 'Activer';
      btn.style.background = '';
      btn.style.color = '';
      desc.textContent = "Recevoir les rappels d'épargne";
    }
  }

  async function scheduleAllReminders() {
    if (!LocalNotifications || nativeNotifState !== 'granted') return;
    var st = (typeof state !== 'undefined') ? state : null;
    if (!st || !Array.isArray(st.projects)) return;

    await ensureChannel();

    try {
      var pending = await LocalNotifications.getPending();
      if (pending && Array.isArray(pending.notifications) && pending.notifications.length) {
        var toCancel = pending.notifications
          .filter(function (n) { return n.id >= 1000 && n.id < 2900; })
          .map(function (n) { return { id: n.id }; });
        if (toCancel.length) {
          await LocalNotifications.cancel({ notifications: toCancel });
        }
      }
    } catch (e) {}

    var list = [];
    var usedIds = {};

    st.projects.forEach(function (p) {
      if (!p || p.realized || !p.reminder || p.reminder === 'off') return;
      var id = hashId(p.id);
      while (usedIds[id] && id < 2000) id++;
      usedIds[id] = true;

      var at = null;
      var every = null;
      if (p.reminder === 'daily') {
        at = nextDailyAt(9, 0);
        every = 'day';
      } else if (p.reminder === 'weekly') {
        at = nextWeeklyAt(1, 9, 0); // lundi 09:00
        every = 'week';
      } else if (p.reminder === 'monthly') {
        at = nextMonthlyAt(1, 9, 0);
        every = 'month';
      }
      if (!at) return;

      list.push({
        id: id,
        title: 'Tirelire — ' + (p.name || 'Projet'),
        body: 'Solde actuel : ' + safeMoney(safeBalance(p)) + '. Pensez à épargner !',
        channelId: CHANNEL_ID,
        smallIcon: 'ic_stat_tirelire',
        iconColor: '#2E7D52',
        schedule: {
          at: at,
          every: every,
          allowWhileIdle: true
        },
        extra: { type: 'project', projectId: p.id }
      });
    });

    // Rappel mensuel de paie et charges
    var settings = st.settings || {};
    if (settings.monthRemind !== false) {
      var day = Math.min(28, Math.max(1, Number(settings.remindDay) || 1));
      list.push({
        id: MONTH_NOTIF_ID,
        title: 'Tirelire — Paie et charges du mois',
        body: 'Pensez à répartir votre paie et vérifier vos charges à échéance.',
        channelId: CHANNEL_ID,
        smallIcon: 'ic_stat_tirelire',
        iconColor: '#2E7D52',
        schedule: {
          at: nextMonthlyAt(day, 9, 0),
          every: 'month',
          allowWhileIdle: true
        },
        extra: { type: 'payroll' }
      });
    }

    if (list.length) {
      try {
        await LocalNotifications.schedule({ notifications: list });
      } catch (e) {}
    }
  }

  function debouncedSchedule() {
    if (scheduleTimer) clearTimeout(scheduleTimer);
    scheduleTimer = setTimeout(function () {
      scheduleAllReminders();
    }, 600);
  }

  if (LocalNotifications) {
    ensureChannel();
    refreshNotifPermissionState().then(function (st) {
      if (st === 'granted') debouncedSchedule();
    });

    window.requestNotifPermission = async function () {
      try {
        await ensureChannel();
        var perm = await LocalNotifications.checkPermissions();
        var display = (perm && perm.display) || 'prompt';
        if (display !== 'granted') {
          var req = await LocalNotifications.requestPermissions();
          display = (req && req.display) || 'denied';
        }
        nativeNotifState = display;
        paintNotifButton();

        if (display === 'granted') {
          await scheduleAllReminders();
          try {
            await LocalNotifications.schedule({
              notifications: [{
                id: TEST_NOTIF_ID,
                title: 'Tirelire — Notifications activées',
                body: "Vos rappels d'épargne et de charges sont prêts !",
                channelId: CHANNEL_ID,
                smallIcon: 'ic_stat_tirelire',
                iconColor: '#2E7D52',
                schedule: { at: new Date(Date.now() + 1200) },
                extra: { type: 'welcome' }
              }]
            });
          } catch (e) {}
          return true;
        }
        if (typeof window.infoModal === 'function') {
          await window.infoModal(
            'Notifications',
            'Les notifications sont désactivées. Ouvrez les paramètres Android → Applications → Tirelire → Notifications pour les activer.'
          );
        }
        return false;
      } catch (e) {
        return false;
      }
    };

    window.updateNotifUI = function () {
      paintNotifButton();
      refreshNotifPermissionState();
    };

    window.checkReminders = function () {
      if (nativeNotifState === 'granted') {
        debouncedSchedule();
      }
    };

    // Replanifier automatiquement après chaque sauvegarde locale
    if (typeof window.save === 'function') {
      var origSave = window.save;
      window.save = function () {
        var r = origSave.apply(this, arguments);
        if (nativeNotifState === 'granted') debouncedSchedule();
        return r;
      };
    }

    // Ouvrir directement le bon écran au clic sur une notification
    try {
      LocalNotifications.addListener('localNotificationActionPerformed', function (ev) {
        var extra = (ev && ev.notification && ev.notification.extra) || {};
        setTimeout(function () {
          try {
            if (extra.type === 'project' && extra.projectId && typeof window.openDetail === 'function') {
              window.openDetail(extra.projectId);
            } else if (extra.type === 'payroll' && typeof window.openPayrollSheet === 'function') {
              window.openPayrollSheet();
            }
          } catch (e) {}
        }, 450);
      });
    } catch (e) {}
  }

  /* ── Export & Partage de fichiers natif (JSON / CSV) ── */
  if (Filesystem && Share) {
    var origDownload = window.download;
    window.download = async function (filename, content, type) {
      var safeName = String(filename || 'tirelire-export.txt').replace(/[^a-zA-Z0-9._-]/g, '_');
      var text = typeof content === 'string' ? content : String(content || '');
      try {
        var saved = await Filesystem.writeFile({
          path: safeName,
          data: text,
          directory: 'CACHE',
          encoding: 'utf8'
        });
        if (saved && saved.uri) {
          await Share.share({
            title: safeName,
            url: saved.uri,
            dialogTitle: 'Enregistrer ou partager ' + safeName
          });
          return;
        }
      } catch (e) {
        // Annulation utilisateur du menu de partage : ne pas déclencher d'erreur
        if (e && (e.name === 'AbortError' || /cancel/i.test(String(e.message || '')))) {
          return;
        }
        try {
          await Filesystem.writeFile({
            path: 'Tirelire/' + safeName,
            data: text,
            directory: 'DOCUMENTS',
            encoding: 'utf8',
            recursive: true
          });
          if (typeof window.showToast === 'function') {
            window.showToast('Enregistré dans Documents/Tirelire/' + safeName);
          }
          return;
        } catch (err2) {
          if (typeof origDownload === 'function') {
            origDownload(filename, content, type);
          }
        }
      }
    };
  }

  /* ── Bouton Retour matériel Android + Raccourcis + Reprise ── */
  function handleShortcutAction(action) {
    if (!action) return;
    setTimeout(function () {
      try {
        if (typeof currentView !== 'undefined' && currentView !== 'home' && typeof window.setView === 'function') {
          window.setView('home');
        }
        if (action === 'cash' && typeof window.openCashScreen === 'function') {
          window.openCashScreen();
        } else if (action === 'add') {
          var wg = document.getElementById('wg');
          if (wg && wg.scrollIntoView) wg.scrollIntoView({ behavior: 'smooth', block: 'center' });
          if (typeof window.wgGoTo === 'function' && window.wgGoTo('wgAdd')) {
            var amt = document.getElementById('wgAmt');
            if (amt) setTimeout(function () { amt.focus(); }, 450);
          }
        } else if (action === 'challenge') {
          var wg2 = document.getElementById('wg');
          if (wg2 && wg2.scrollIntoView) wg2.scrollIntoView({ behavior: 'smooth', block: 'center' });
          if (typeof window.wgGoTo === 'function' && !window.wgGoTo('wgDefi') && typeof window.showToast === 'function') {
            window.showToast('Aucun défi à payer pour le moment');
          }
        }
      } catch (e) {}
    }, 550);
  }

  if (App) {
    try {
      App.addListener('appStateChange', function (st) {
        if (st && st.isActive) {
          refreshNotifPermissionState().then(function (perm) {
            if (perm === 'granted') debouncedSchedule();
          });
        }
      });
    } catch (e) {}

    try {
      App.addListener('appUrlOpen', function (data) {
        try {
          var urlStr = (data && data.url) || '';
          var m = urlStr.match(/[?&]action=([a-z]+)/i);
          if (m && m[1]) handleShortcutAction(m[1].toLowerCase());
        } catch (e) {}
      });
    } catch (e) {}

    try {
      App.addListener('backButton', function () {
        // 1. Modales ouvertes
        var modalWrap = document.getElementById('modalWrap');
        if (modalWrap && modalWrap.classList.contains('open')) {
          if (typeof window.closeModal === 'function') window.closeModal(null);
          else modalWrap.classList.remove('open');
          return;
        }
        var choiceWrap = document.getElementById('choiceWrap');
        if (choiceWrap && choiceWrap.classList.contains('open')) {
          choiceWrap.classList.remove('open');
          return;
        }

        // 2. Mini-sheets & sheets ouvertes (on ferme la plus haute)
        var openSheets = Array.prototype.slice.call(
          document.querySelectorAll('.mini-sheet.open, .sheet.open')
        );
        if (openSheets.length) {
          openSheets.sort(function (a, b) {
            var za = parseInt(getComputedStyle(a).zIndex, 10) || 0;
            var zb = parseInt(getComputedStyle(b).zIndex, 10) || 0;
            return zb - za;
          });
          var top = openSheets[0];
          if (typeof window.closeSheet === 'function' && top.id) {
            window.closeSheet(top.id);
          } else {
            top.classList.remove('open');
          }
          return;
        }

        // 3. Écrans empilés ouverts
        var openScreens = Array.prototype.slice.call(document.querySelectorAll('.screen.open'));
        if (openScreens.length) {
          var last = openScreens[openScreens.length - 1];
          last.classList.remove('open');
          return;
        }

        // 4. Sinon réduire l'application proprement
        App.minimizeApp().catch(function () {});
      });
    } catch (e) {}
  }
})();
