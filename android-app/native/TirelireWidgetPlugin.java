package com.valdeze.tirelire;

import android.content.Context;
import android.content.SharedPreferences;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "TirelireWidgets")
public class TirelireWidgetPlugin extends Plugin {

    @PluginMethod
    public void update(PluginCall call) {
        Context ctx = getContext();
        SharedPreferences.Editor ed = ctx.getSharedPreferences(TirelireWidgetData.PREFS, Context.MODE_PRIVATE).edit();

        ed.putString("totalSaved", call.getString("totalSaved", "0 FCFA"));
        ed.putString("cashBalance", call.getString("cashBalance", "0 FCFA"));
        ed.putString("monthSaved", call.getString("monthSaved", "0 FCFA"));
        ed.putString("goalsText", call.getString("goalsText", "0/0"));
        ed.putString("remainText", call.getString("remainText", "0 FCFA"));
        ed.putString("projectsSummary", call.getString("projectsSummary", ""));
        ed.putInt("globalPct", call.getInt("globalPct", 0));

        ed.putString("topProjectId", call.getString("topProjectId", ""));
        ed.putString("topProjectName", call.getString("topProjectName", "Aucun projet en cours"));
        ed.putString("topProjectBal", call.getString("topProjectBal", "0 FCFA"));
        ed.putString("topProjectGoal", call.getString("topProjectGoal", "Objectif libre"));
        ed.putString("topProjectRest", call.getString("topProjectRest", "Créez votre premier projet"));
        ed.putInt("topProjectPct", call.getInt("topProjectPct", 0));

        ed.putString("challengeTitle", call.getString("challengeTitle", "Défis à jour"));
        ed.putString("challengeSub", call.getString("challengeSub", "Touchez pour ouvrir Tirelire"));
        ed.putString("updatedAt", call.getString("updatedAt", "Tirelire"));
        ed.apply();

        TirelireWidgetData.updateAllWidgets(ctx);

        JSObject ret = new JSObject();
        ret.put("ok", true);
        call.resolve(ret);
    }
}
