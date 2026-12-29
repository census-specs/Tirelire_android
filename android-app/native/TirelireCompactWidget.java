package com.valdeze.tirelire;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.widget.RemoteViews;

public class TirelireCompactWidget extends AppWidgetProvider {

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] appWidgetIds) {
        TirelireWidgetData d = TirelireWidgetData.load(context);
        for (int id : appWidgetIds) {
            RemoteViews rv = new RemoteViews(context.getPackageName(), R.layout.widget_compact);
            rv.setTextViewText(R.id.wc_total, d.totalSaved);
            rv.setTextViewText(R.id.wc_cash, "Caisse : " + d.cashBalance);
            rv.setTextViewText(R.id.wc_pct, d.globalPct + "%");
            rv.setProgressBar(R.id.wc_progress, 100, d.globalPct, false);

            rv.setOnClickPendingIntent(R.id.wc_root, TirelireWidgetData.openAppIntent(context, 100 + id, "", ""));
            rv.setOnClickPendingIntent(R.id.wc_btn_add, TirelireWidgetData.openAppIntent(context, 200 + id, "add", ""));
            rv.setOnClickPendingIntent(R.id.wc_btn_cash, TirelireWidgetData.openAppIntent(context, 300 + id, "cash", ""));
            manager.updateAppWidget(id, rv);
        }
    }
}
