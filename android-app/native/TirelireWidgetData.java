package com.valdeze.tirelire;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;

final class TirelireWidgetData {
    static final String PREFS = "tirelire_widgets";

    final String totalSaved;
    final String cashBalance;
    final String monthSaved;
    final String goalsText;
    final String remainText;
    final String projectsSummary;
    final int globalPct;
    final String topProjectId;
    final String topProjectName;
    final String topProjectBal;
    final String topProjectGoal;
    final String topProjectRest;
    final int topProjectPct;
    final String challengeTitle;
    final String challengeSub;
    final String updatedAt;

    private TirelireWidgetData(SharedPreferences p) {
        totalSaved = p.getString("totalSaved", "0 FCFA");
        cashBalance = p.getString("cashBalance", "0 FCFA");
        monthSaved = p.getString("monthSaved", "0 FCFA");
        goalsText = p.getString("goalsText", "0/0");
        remainText = p.getString("remainText", "0 FCFA");
        projectsSummary = p.getString("projectsSummary", "Ouvrez Tirelire pour synchroniser");
        globalPct = clamp(p.getInt("globalPct", 0));
        topProjectId = p.getString("topProjectId", "");
        topProjectName = p.getString("topProjectName", "Aucun projet en cours");
        topProjectBal = p.getString("topProjectBal", "0 FCFA");
        topProjectGoal = p.getString("topProjectGoal", "Objectif libre");
        topProjectRest = p.getString("topProjectRest", "Créez votre premier projet");
        topProjectPct = clamp(p.getInt("topProjectPct", 0));
        challengeTitle = p.getString("challengeTitle", "Défis à jour");
        challengeSub = p.getString("challengeSub", "Touchez pour ouvrir Tirelire");
        updatedAt = p.getString("updatedAt", "Tirelire");
    }

    private static int clamp(int v) {
        return Math.max(0, Math.min(100, v));
    }

    static TirelireWidgetData load(Context ctx) {
        SharedPreferences prefs = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        return new TirelireWidgetData(prefs);
    }

    static PendingIntent openAppIntent(Context ctx, int requestCode, String action, String projectId) {
        Intent intent = new Intent(ctx, MainActivity.class);
        intent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        if (action != null && !action.isEmpty()) {
            String url = "com.valdeze.tirelire://open?action=" + Uri.encode(action);
            if (projectId != null && !projectId.isEmpty()) {
                url += "&id=" + Uri.encode(projectId);
            }
            intent.setAction(Intent.ACTION_VIEW);
            intent.setData(Uri.parse(url));
        }
        return PendingIntent.getActivity(
                ctx,
                requestCode,
                intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
    }

    static void updateAllWidgets(Context ctx) {
        AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);
        Class<?>[] providers = new Class<?>[]{
                TirelireCompactWidget.class,
                TirelireDashboardWidget.class,
                TirelireProjectWidget.class
        };
        for (Class<?> cls : providers) {
            ComponentName cn = new ComponentName(ctx, cls);
            int[] ids = mgr.getAppWidgetIds(cn);
            if (ids != null && ids.length > 0) {
                Intent i = new Intent(ctx, cls);
                i.setAction(AppWidgetManager.ACTION_APPWIDGET_UPDATE);
                i.putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, ids);
                ctx.sendBroadcast(i);
            }
        }
    }
}
