/* Tirelire — Pont natif Android (Capacitor 6)
 * Chargé uniquement dans l'APK Android (injecté dans www/index.html lors du build CI).
 * Active : empreinte digitale native (BiometricPrompt), widgets d'écran d'accueil,
 * notifications natives planifiées, barre de statut synchronisée, splash screen,
 * retour haptique, partage/sauvegarde de fichiers natif, bouton Retour matériel,
 * raccourcis d'icône Android, accueil en une seule vue et masquage de "Installer".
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
  var TirelireBiometric = P.TirelireBiometric;
  var TirelireWidgets = P.TirelireWidgets;
  var TirelirePdf = P.TirelirePdf;

  var CHANNEL_ID = 'tirelire-rappels';
  var MONTH_NOTIF_ID = 2001;
  var TEST_NOTIF_ID = 2999;
  var BIO_FLAG = 'android-biometric-v1';
  var nativeNotifState = 'prompt';
  var scheduleTimer = null;
  var widgetTimer = null;
  var lastBioAutoPrompt = 0;

  /* ── Marqueur Android + masquage "Installer l'application" + style accueil 1 vue ── */
  document.documentElement.classList.add('is-android-apk');
  function applyAndroidClassesAndUI() {
    if (document.body) document.body.classList.add('is-android-apk');
    var instBtn = document.getElementById('installBtn');
    if (instBtn) {
      var row = instBtn.closest('.setting-item');
      if (row) row.style.display = 'none';
    }
  }
  window.updateInstallUI = function () {
    applyAndroidClassesAndUI();
  };

  /* CSS dédié : accueil 100% en une seule vue sans scroll + masquage du bouton Installer */
  try {
    var st = document.createElement('style');
    st.id = 'tirelire-android-style';
    st.textContent = [
      'body.is-android-apk #installBtn{display:none!important;}',
      'body.is-android-apk.view-home{height:100dvh;max-height:100dvh;overflow:hidden;display:flex;flex-direction:column;}',
      'body.is-android-apk.view-home.wg-kb{height:var(--home-h,100lvh)!important;min-height:var(--home-h,100lvh)!important;max-height:none!important;overflow:hidden!important;}',
      'body.is-android-apk.view-home .app-header{flex:none;position:relative;z-index:1;padding-top:calc(env(safe-area-inset-top) + 12px)!important;padding-bottom:32px!important;border-radius:0 0 24px 24px!important;}',
      'body.is-android-apk.view-home .hub{flex:1 1 auto;min-height:0!important;height:auto!important;width:100%;max-width:560px;margin:0 auto;padding:0 14px calc(10px + env(safe-area-inset-bottom))!important;display:flex!important;flex-direction:column!important;overflow:visible!important;}',
      'body.is-android-apk.view-home .sr-pill{flex:none!important;position:relative!important;z-index:5!important;height:42px!important;margin:-21px 0 8px!important;padding:0 14px!important;border-radius:14px!important;font-size:13.5px!important;}',
      'body.is-android-apk.view-home .wg{flex:0 0 auto!important;height:auto!important;min-height:0!important;max-height:none!important;margin:0 -14px 4px!important;display:flex!important;flex-direction:column!important;overflow:visible!important;}',
      'body.is-android-apk.view-home .wg-track{flex:none!important;padding:2px 14px 8px!important;align-items:stretch!important;}',
      'body.is-android-apk.view-home .wg-card{height:198px!important;min-height:0!important;padding:12px 14px!important;border-radius:20px!important;flex-basis:86%!important;justify-content:space-between!important;}',
      'body.is-android-apk.view-home .wg-lbl{font-size:10.5px!important;}',
      'body.is-android-apk.view-home .wg-dots{flex:none!important;margin:-2px 0 3px!important;padding:0!important;}',
      'body.is-android-apk.view-home .wg-ring,body.is-android-apk.view-home .wg-ring svg{width:50px!important;height:50px!important;}',
      'body.is-android-apk.view-home .wg-ring b{font-size:12.5px!important;}',
      'body.is-android-apk.view-home .wg-big{font-size:19px!important;line-height:1.1!important;}',
      'body.is-android-apk.view-home .wg-big small{font-size:11px!important;}',
      'body.is-android-apk.view-home .wg-sub{font-size:11px!important;margin-top:2px!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important;}',
      'body.is-android-apk.view-home .wg-top{margin-top:4px!important;gap:10px!important;}',
      'body.is-android-apk.view-home .wg-top>div:last-child{min-width:0!important;flex:1!important;}',
      'body.is-android-apk.view-home .wg-cells{display:grid!important;grid-template-columns:1fr 1fr!important;margin-top:6px!important;gap:6px!important;}',
      'body.is-android-apk.view-home .wg-cash .wg-big{margin-top:4px!important;}',
      'body.is-android-apk.view-home .wg-cash .wg-cells{margin-bottom:4px!important;}',
      'body.is-android-apk.view-home .wg-evo .wg-big{margin-top:4px!important;font-size:19px!important;}',
      'body.is-android-apk.view-home .wg-cell{padding:5px 9px!important;border-radius:11px!important;min-width:0!important;}',
      'body.is-android-apk.view-home .wg-cell small{font-size:9px!important;}',
      'body.is-android-apk.view-home .wg-cell b{font-size:12px!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important;display:block!important;}',
      'body.is-android-apk.view-home .wg-bars{height:60px!important;margin:16px 0 18px!important;}',
      'body.is-android-apk.view-home .wg-bars i{max-height:100%!important;}',
      'body.is-android-apk.view-home .wg-bars i u,body.is-android-apk.view-home .wg-bars i em{font-size:9px!important;}',
      'body.is-android-apk.view-home .wg-cashbtn{margin-top:6px!important;gap:7px!important;}',
      'body.is-android-apk.view-home .wg-cashbtn button{padding:7px 10px!important;font-size:11.5px!important;border-radius:11px!important;}',
      'body.is-android-apk.view-home .wg-sel{padding:7px 10px!important;margin-top:6px!important;font-size:12.5px!important;border-radius:11px!important;}',
      'body.is-android-apk.view-home .wg-addrow{margin-top:6px!important;gap:7px!important;}',
      'body.is-android-apk.view-home .wg-in{padding:7px 10px!important;font-size:16px!important;margin-top:0!important;border-radius:11px!important;}',
      'body.is-android-apk.view-home .wg-go{height:36px!important;margin-top:0!important;padding:0 13px!important;font-size:13px!important;border-radius:11px!important;}',
      'body.is-android-apk.view-home .wg-chips{margin-top:6px!important;gap:5px!important;}',
      'body.is-android-apk.view-home .wg-chips button{padding:6px 0!important;font-size:11.5px!important;border-radius:9px!important;}',
      'body.is-android-apk.view-home .wg-hint{font-size:10.5px!important;margin-top:4px!important;min-height:13px!important;}',
      'body.is-android-apk.view-home .wg-list{gap:6px!important;margin-top:6px!important;}',
      'body.is-android-apk.view-home .wg-item{padding:7px 10px!important;border-radius:12px!important;}',
      'body.is-android-apk.view-home .wg-item .wgt b{font-size:12.5px!important;}',
      'body.is-android-apk.view-home .wg-item .wgt small{font-size:10.5px!important;}',
      'body.is-android-apk.view-home .wg-chk{width:32px!important;height:32px!important;border-radius:10px!important;}',
      'body.is-android-apk.view-home .wg-qmark{height:16px!important;font-size:38px!important;}',
      'body.is-android-apk.view-home .wg-q{font-size:15px!important;line-height:1.28!important;margin-top:4px!important;}',
      'body.is-android-apk.view-home .wg-qcat{font-size:10px!important;margin-top:6px!important;}',
      'body.is-android-apk.view-home .wg-prog{margin-top:8px!important;}',
      'body.is-android-apk.view-home .hub-month{flex:none!important;margin:0 0 6px!important;padding:7px 11px!important;}',
      'body.is-android-apk.view-home .hub-grid{flex:1 1 auto!important;min-height:0!important;max-height:none!important;margin-top:4px!important;gap:8px!important;grid-template-rows:repeat(3,minmax(0,1fr))!important;}',
      'body.is-android-apk.view-home .hub-btn{min-height:0!important;height:100%!important;padding:8px 9px!important;gap:4px!important;border-radius:17px!important;justify-content:center!important;}',
      'body.is-android-apk.view-home .hub-ic{width:34px!important;height:34px!important;border-radius:11px!important;}',
      'body.is-android-apk.view-home .hub-ic svg{width:19px!important;height:19px!important;}',
      'body.is-android-apk.view-home .hub-lbl{font-size:12.5px!important;line-height:1.15!important;}',
      'body.is-android-apk.view-home .hub-sub{font-size:10px!important;margin-top:1px!important;}',
      'body.is-android-apk.view-home .hub-wide{flex:none!important;margin-top:7px!important;padding:8px 12px!important;border-radius:16px!important;}',
      'body.is-android-apk.view-home .hub-foot{flex:none!important;margin:4px auto 0!important;padding:2px 8px!important;font-size:11px!important;}',
      '@media (max-height:700px){body.is-android-apk.view-home .app-header{padding-top:calc(env(safe-area-inset-top) + 8px)!important;padding-bottom:28px!important;}body.is-android-apk.view-home .sr-pill{height:38px!important;margin:-19px 0 6px!important;}body.is-android-apk.view-home .wg-card{height:184px!important;padding:10px 12px!important;}body.is-android-apk.view-home .wg-cell{padding:4px 7px!important;}body.is-android-apk.view-home .wg-cell b{font-size:11px!important;}body.is-android-apk.view-home .wg-bars{height:50px!important;margin:14px 0 16px!important;}body.is-android-apk.view-home .hub-grid{gap:6px!important;}body.is-android-apk.view-home .hub-btn{padding:6px 8px!important;gap:3px!important;}body.is-android-apk.view-home .hub-ic{width:30px!important;height:30px!important;}body.is-android-apk.view-home .hub-ic svg{width:17px!important;height:17px!important;}}'
    ].join('\n');
    (document.head || document.documentElement).appendChild(st);
  } catch (e) {}

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', applyAndroidClassesAndUI);
  } else {
    applyAndroidClassesAndUI();
  }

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
    if (d.getTime() <= Date.now() + 10000) d.setDate(d.getDate() + 1);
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

  function getState() {
    return (typeof state !== 'undefined') ? state : null;
  }

  /* ── Empreinte digitale native Android (AndroidX BiometricPrompt) ── */
  if (TirelireBiometric) {
    window.bioAvailable = async function () {
      try {
        var res = await TirelireBiometric.isAvailable();
        return !!(res && res.available);
      } catch (e) {
        return false;
      }
    };

    window.registerBiometric = async function () {
      var stObj = getState();
      if (!stObj || !stObj.settings || !stObj.settings.pinEnabled) {
        throw new Error("Activez d'abord le code PIN.");
      }
      var avail = await TirelireBiometric.isAvailable();
      if (!avail || !avail.available) {
        throw new Error((avail && avail.reason) || 'Aucun capteur biométrique disponible.');
      }
      if (typeof window.tirelireSuppressLock === 'function') window.tirelireSuppressLock(60000);
      var auth;
      try {
        auth = await TirelireBiometric.authenticate({
          title: "Activer l'empreinte",
          subtitle: 'Tirelire',
          description: 'Confirmez votre empreinte digitale pour activer le déverrouillage rapide.',
          negativeButtonText: 'Annuler'
        });
      } finally {
        if (typeof window.tirelireSuppressLock === 'function') window.tirelireSuppressLock(1200);
      }
      if (!auth || !auth.success) throw new Error('Annulé');
      stObj.settings.biometricCredId = BIO_FLAG;
      if (typeof window.save === 'function') window.save();
    };

    window.authenticateBiometric = async function () {
      var stObj = getState();
      if (!stObj || !stObj.settings || !stObj.settings.biometricCredId) {
        throw new Error('Aucune empreinte activée');
      }
      if (typeof window.tirelireSuppressLock === 'function') window.tirelireSuppressLock(60000);
      var auth;
      try {
        auth = await TirelireBiometric.authenticate({
          title: 'Déverrouiller Tirelire',
          subtitle: 'Authentification biométrique',
          description: 'Touchez le capteur pour accéder à vos projets.',
          negativeButtonText: 'Utiliser le code PIN'
        });
      } finally {
        if (typeof window.tirelireSuppressLock === 'function') window.tirelireSuppressLock(1200);
      }
      return !!(auth && auth.success);
    };

    window.handleBiometricUnlock = async function () {
      var btn = document.getElementById('biometricBtn');
      if (btn) btn.disabled = true;
      try {
        var ok = await window.authenticateBiometric();
        if (ok) {
          if (typeof window.hideLock === 'function') window.hideLock();
          if (typeof window.showApp === 'function') setTimeout(window.showApp, 260);
        }
      } catch (e) {
        // Annulation ou repli vers le code PIN
      } finally {
        if (btn) btn.disabled = false;
      }
    };

    // Déclenchement automatique de l'empreinte à l'ouverture de l'écran verrouillé
    if (typeof window.showLock === 'function') {
      var origShowLock = window.showLock;
      window.showLock = function () {
        var r = origShowLock.apply(this, arguments);
        var stObj = getState();
        if (stObj && stObj.settings && stObj.settings.biometricCredId) {
          var bioBtn = document.getElementById('biometricBtn');
          if (bioBtn) bioBtn.style.display = 'flex';
          var now = Date.now();
          if (now - lastBioAutoPrompt > 1800) {
            lastBioAutoPrompt = now;
            setTimeout(function () {
              var lock = document.getElementById('lock');
              if (lock && lock.classList.contains('show')) {
                window.handleBiometricUnlock();
              }
            }, 350);
          }
        }
        return r;
      };
    }
  }

  /* ── Synchronisation en temps réel des widgets natifs Android ── */
  function syncAndroidWidgets() {
    if (!TirelireWidgets) return;
    var stObj = getState();
    if (!stObj || !Array.isArray(stObj.projects)) return;

    try {
      var act = (typeof window.activeProjects === 'function')
        ? window.activeProjects()
        : stObj.projects.filter(function (p) { return p && !p.realized; });
      var done = (typeof window.doneProjects === 'function')
        ? window.doneProjects()
        : stObj.projects.filter(function (p) { return p && p.realized; });

      var hasExp = (typeof window.hasExpenseProjects === 'function')
        ? window.hasExpenseProjects()
        : stObj.projects.some(function (p) { return p && p.kind === 'expense'; });
      var total = hasExp && typeof window.headerMainAmount === 'function'
        ? window.headerMainAmount()
        : ((typeof window.totalSaved === 'function') ? window.totalSaved() : 0);
      var cash = (typeof window.cashBalance === 'function') ? window.cashBalance() : 0;
      var ms = (typeof window.monthlySavings === 'function') ? window.monthlySavings() : { cur: 0, prev: 0 };
      var stats = (typeof window.tagStats === 'function')
        ? window.tagStats(act)
        : { pct: 0, reached: 0, withGoal: 0, remain: 0 };

      var savCount = act.filter(function (p) { return !p.kind || p.kind !== 'expense'; }).length;
      var expCount = act.filter(function (p) { return p.kind === 'expense'; }).length;
      var projectsSummary = act.length + ' projet' + (act.length > 1 ? 's' : '') + ' en cours' +
        (expCount ? ' (' + savCount + ' ép. · ' + expCount + ' dép.)' : '') +
        (done.length ? ' · ' + done.length + (expCount && !savCount ? ' soldé' : ' terminé') + (done.length > 1 ? 's' : '') : '');

      // Meilleur projet en cours (le plus proche d'être complété ou avec le plus gros solde)
      var top = null;
      act.forEach(function (p) {
        if (!top) { top = p; return; }
        var pBal = safeBalance(p), tBal = safeBalance(top);
        var pGoal = Number(p.goal) || 0, tGoal = Number(top.goal) || 0;
        var pPct = pGoal > 0 ? pBal / pGoal : 0;
        var tPct = tGoal > 0 ? tBal / tGoal : 0;
        if (pPct > tPct || (pPct === tPct && pBal > tBal)) top = p;
      });

      var topId = '', topName = 'Aucun projet en cours', topBal = '0 FCFA',
          topGoal = 'Objectif libre', topRest = 'Créez votre premier projet', topPct = 0;

      if (top) {
        var b = safeBalance(top);
        var g = Number(top.goal) || 0;
        var isExp = top.kind === 'expense';
        topId = String(top.id || '');
        topName = String(top.name || 'Projet');
        topBal = safeMoney(b);
        topPct = g > 0 ? Math.min(100, Math.max(0, Math.round(b / g * 100))) : 0;
        if (g > 0) {
          topGoal = (isExp ? 'Budget ' : 'Objectif ') + safeMoney(g);
          var rem = Math.max(0, g - b);
          topRest = rem > 0 ? 'Reste ' + safeMoney(rem) : (isExp ? 'Budget atteint !' : 'Objectif atteint !');
        } else {
          topGoal = isExp ? 'Budget libre' : 'Objectif libre';
          topRest = isExp ? 'Provisionnement libre' : 'Épargne libre';
        }
      }

      // Défi du moment
      var challengeTitle = 'Défis à jour';
      var challengeSub = 'Tout est payé';
      if (typeof window.challengeInfo === 'function') {
        var found = null;
        act.forEach(function (p) {
          if (found) return;
          var ch = window.challengeInfo(p);
          if (!ch) return;
          var cur = Math.min(ch.totalUnit, ch.doneUnit) - 1;
          for (var k = 0; k <= cur; k++) {
            if (!ch.paid[k]) {
              var u = (typeof window.singularUnit === 'function') ? window.singularUnit(ch.unit) : ch.unit;
              found = {
                title: p.name + ' (' + u + ' ' + (k + 1) + ')',
                sub: safeMoney(ch.amounts[k]) + (k < cur ? ' · retard' : '')
              };
              break;
            }
          }
        });
        if (found) {
          challengeTitle = found.title;
          challengeSub = found.sub;
        }
      }

      var now = new Date();
      var hh = String(now.getHours()).padStart(2, '0');
      var mm = String(now.getMinutes()).padStart(2, '0');

      TirelireWidgets.update({
        totalSaved: safeMoney(total),
        cashBalance: safeMoney(cash),
        monthSaved: safeMoney(ms.cur || 0),
        goalsText: (stats.reached || 0) + '/' + (stats.withGoal || 0),
        remainText: safeMoney(stats.remain || 0),
        projectsSummary: projectsSummary,
        globalPct: Math.min(100, Math.max(0, Math.round(stats.pct || 0))),
        topProjectId: topId,
        topProjectName: topName,
        topProjectBal: topBal,
        topProjectGoal: topGoal,
        topProjectRest: topRest,
        topProjectPct: topPct,
        challengeTitle: challengeTitle,
        challengeSub: challengeSub,
        updatedAt: 'Mis à jour à ' + hh + ':' + mm
      }).catch(function () {});
    } catch (e) {}
  }

  function debouncedWidgetSync() {
    if (!TirelireWidgets) return;
    if (widgetTimer) clearTimeout(widgetTimer);
    widgetTimer = setTimeout(syncAndroidWidgets, 400);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      setTimeout(syncAndroidWidgets, 800);
    });
  } else {
    setTimeout(syncAndroidWidgets, 800);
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
    var stObj = getState();
    if (!stObj || !Array.isArray(stObj.projects)) return;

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

    stObj.projects.forEach(function (p) {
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
        at = nextWeeklyAt(1, 9, 0);
        every = 'week';
      } else if (p.reminder === 'monthly') {
        at = nextMonthlyAt(1, 9, 0);
        every = 'month';
      }
      if (!at) return;

      var isExp = p.kind === 'expense';
      list.push({
        id: id,
        title: 'Tirelire — ' + (p.name || 'Projet'),
        body: (isExp ? 'Provision actuelle : ' : 'Solde actuel : ') + safeMoney(safeBalance(p)) + (isExp ? '. Pensez à provisionner cette dépense !' : '. Pensez à épargner !'),
        channelId: CHANNEL_ID,
        smallIcon: 'ic_stat_tirelire',
        iconColor: '#2E7D52',
        schedule: { at: at, every: every, allowWhileIdle: true },
        extra: { type: 'project', projectId: p.id }
      });
    });

    var settings = stObj.settings || {};
    if (settings.monthRemind !== false) {
      var day = Math.min(28, Math.max(1, Number(settings.remindDay) || 1));
      list.push({
        id: MONTH_NOTIF_ID,
        title: 'Tirelire — Paie et charges du mois',
        body: 'Pensez à répartir votre paie et vérifier vos charges à échéance.',
        channelId: CHANNEL_ID,
        smallIcon: 'ic_stat_tirelire',
        iconColor: '#2E7D52',
        schedule: { at: nextMonthlyAt(day, 9, 0), every: 'month', allowWhileIdle: true },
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
    scheduleTimer = setTimeout(scheduleAllReminders, 600);
  }

  // Hook global save() pour synchroniser automatiquement notifications + widgets natifs
  if (typeof window.save === 'function') {
    var origSave = window.save;
    window.save = function () {
      var r = origSave.apply(this, arguments);
      if (nativeNotifState === 'granted') debouncedSchedule();
      debouncedWidgetSync();
      return r;
    };
  }

  if (LocalNotifications) {
    ensureChannel();
    refreshNotifPermissionState().then(function (stPerm) {
      if (stPerm === 'granted') debouncedSchedule();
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
      if (nativeNotifState === 'granted') debouncedSchedule();
    };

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

  /* ── Relevé PDF natif Android (PrintManager → Enregistrer au format PDF) ── */
  if (TirelirePdf) {
    window.statPdf = async function () {
      try {
        if (typeof window.statHTML !== 'function') return;
        var html = window.statHTML();
        var period = (typeof statPeriod !== 'undefined') ? statPeriod : 'releve';
        var jobName = 'Releve_Tirelire_' + period + '_' + new Date().toISOString().slice(0, 10);
        await TirelirePdf.printHtml({ html: html, jobName: jobName });
      } catch (e) {
        if (typeof window.download === 'function' && typeof window.statHTML === 'function') {
          window.download('releve-tirelire-' + new Date().toISOString().slice(0, 10) + '.html', window.statHTML(), 'text/html;charset=utf-8');
        }
        if (typeof window.showToast === 'function') {
          window.showToast('Impression indisponible : relevé HTML partagé');
        }
      }
    };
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

  /* ── Bouton Retour matériel Android + Raccourcis + Widgets + Reprise ── */
  function handleShortcutAction(action, idParam) {
    if (!action) return;
    setTimeout(function () {
      try {
        if (action === 'project' && idParam && typeof window.openDetail === 'function') {
          window.openDetail(idParam);
          return;
        }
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
      App.addListener('appStateChange', function (stState) {
        if (stState && stState.isActive) {
          if (typeof window.tirelireCheckRelock === 'function') window.tirelireCheckRelock();
          refreshNotifPermissionState().then(function (perm) {
            if (perm === 'granted') debouncedSchedule();
          });
          debouncedWidgetSync();
        } else {
          if (typeof window.tirelireMarkBg === 'function') window.tirelireMarkBg();
          syncAndroidWidgets();
        }
      });
    } catch (e) {}

    try {
      App.addListener('appUrlOpen', function (data) {
        try {
          var urlStr = (data && data.url) || '';
          var m = urlStr.match(/[?&]action=([a-z]+)/i);
          var idMatch = urlStr.match(/[?&]id=([^&#]+)/i);
          if (m && m[1]) {
            handleShortcutAction(
              m[1].toLowerCase(),
              idMatch ? decodeURIComponent(idMatch[1]) : ''
            );
          }
        } catch (e) {}
      });
    } catch (e) {}

    try {
      App.addListener('backButton', function () {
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
        var openScreens = Array.prototype.slice.call(document.querySelectorAll('.screen.open'));
        if (openScreens.length) {
          openScreens[openScreens.length - 1].classList.remove('open');
          return;
        }
        App.minimizeApp().catch(function () {});
      });
    } catch (e) {}
  }
})();
