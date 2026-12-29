package com.valdeze.tirelire;

import android.content.Context;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintManager;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import androidx.appcompat.app.AppCompatActivity;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "TirelirePdf")
public class TirelirePdfPlugin extends Plugin {

    private WebView printWebView;

    @PluginMethod
    public void printHtml(PluginCall call) {
        String html = call.getString("html", "");
        String jobName = call.getString("jobName", "Releve_Tirelire");
        if (html == null || html.isEmpty()) {
            call.reject("Contenu du relevé vide.");
            return;
        }

        AppCompatActivity activity = getActivity();
        if (activity == null) {
            call.reject("Activité Android introuvable.");
            return;
        }

        activity.runOnUiThread(() -> {
            try {
                if (printWebView != null) {
                    printWebView.destroy();
                    printWebView = null;
                }

                WebView wv = new WebView(activity);
                wv.getSettings().setJavaScriptEnabled(false);
                wv.getSettings().setAllowFileAccess(false);
                wv.setWebViewClient(new WebViewClient() {
                    @Override
                    public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                        return true;
                    }

                    @Override
                    public void onPageFinished(WebView view, String url) {
                        try {
                            PrintManager pm = (PrintManager) activity.getSystemService(Context.PRINT_SERVICE);
                            if (pm == null) {
                                call.reject("Service d'impression Android indisponible.");
                                return;
                            }
                            PrintDocumentAdapter adapter = view.createPrintDocumentAdapter(jobName);
                            PrintAttributes attrs = new PrintAttributes.Builder()
                                    .setMediaSize(PrintAttributes.MediaSize.ISO_A4)
                                    .setColorMode(PrintAttributes.COLOR_MODE_COLOR)
                                    .setMinMargins(PrintAttributes.Margins.NO_MARGINS)
                                    .build();
                            pm.print(jobName, adapter, attrs);
                            JSObject ret = new JSObject();
                            ret.put("ok", true);
                            call.resolve(ret);
                        } catch (Exception ex) {
                            call.reject("Erreur lors de la création du PDF : " + ex.getMessage());
                        }
                    }
                });

                printWebView = wv;
                wv.loadDataWithBaseURL(null, html, "text/html", "UTF-8", null);
            } catch (Exception ex) {
                call.reject("Impossible de préparer le relevé PDF : " + ex.getMessage());
            }
        });
    }
}
