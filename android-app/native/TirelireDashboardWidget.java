package com.valdeze.tirelire;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.widget.RemoteViews;

public class TirelireDashboardWidget extends AppWidgetProvider {

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] appWidgetIds) {
        TirelireWidgetData d = TirelireWidgetData.load(context);
        for (int id : appWidgetIds) {
            RemoteViews rv = new RemoteViews(context.getPackageName(), R.layout.widget_dashboard);
            rv.setTextViewText(R.id.wd_updated, d.updatedAt);
            rv.setTextViewText(R.id.wd_pct, d.globalPct + "%");
            rv.setTextViewText(R.id.wd_total, d.totalSaved);
            rv.setTextViewText(R.id.wd_summary, d.projectsSummary);
            rv.setTextViewText(R.id.wd_cash, d.cashBalance);
            rv.setTextViewText(R.id.wd_month, d.monthSaved);
            rv.setTextViewText(R.id.wd_goals, d.goalsText);
            rv.setProgressBar(R.id.wd_progress, 100, d.globalPct, false);

            rv.setOnClickPendingIntent(R.id.wd_root, TirelireWidgetData.openAppIntent(context, 400 + id, "", ""));
            rv.setOnClickPendingIntent(R.id.wd_btn_add, TirelireWidgetData.openAppIntent(context, 500 + id, "add", ""));
            rv.setOnClickPendingIntent(R.id.wd_btn_cash, TirelireWidgetData.openAppIntent(context, 600 + id, "cash", ""));
            rv.setOnClickPendingIntent(R.id.wd_btn_challenge, TirelireWidgetData.openAppIntent(context, 700 + id, "challenge", ""));
            manager.updateAppWidget(id, rv);
        }
    }
}
