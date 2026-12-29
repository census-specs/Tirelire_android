package com.valdeze.tirelire;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.widget.RemoteViews;

public class TirelireProjectWidget extends AppWidgetProvider {

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] appWidgetIds) {
        TirelireWidgetData d = TirelireWidgetData.load(context);
        for (int id : appWidgetIds) {
            RemoteViews rv = new RemoteViews(context.getPackageName(), R.layout.widget_project);
            rv.setTextViewText(R.id.wp_name, d.topProjectName);
            rv.setTextViewText(R.id.wp_bal, d.topProjectBal);
            rv.setTextViewText(R.id.wp_pct, d.topProjectPct + "%");
            rv.setTextViewText(R.id.wp_sub, d.topProjectRest);
            rv.setTextViewText(R.id.wp_challenge, d.challengeTitle + " · " + d.challengeSub);
            rv.setProgressBar(R.id.wp_progress, 100, d.topProjectPct, false);

            String openAction = (d.topProjectId != null && !d.topProjectId.isEmpty()) ? "project" : "";
            rv.setOnClickPendingIntent(R.id.wp_root, TirelireWidgetData.openAppIntent(context, 800 + id, openAction, d.topProjectId));
            rv.setOnClickPendingIntent(R.id.wp_btn_add, TirelireWidgetData.openAppIntent(context, 900 + id, "add", ""));
            manager.updateAppWidget(id, rv);
        }
    }
}
