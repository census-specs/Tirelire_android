package com.valdeze.tirelire;

import android.content.Context;
import androidx.annotation.NonNull;
import androidx.appcompat.app.AppCompatActivity;
import androidx.biometric.BiometricManager;
import androidx.biometric.BiometricPrompt;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.concurrent.Executor;

@CapacitorPlugin(name = "TirelireBiometric")
public class TirelireBiometricPlugin extends Plugin {

    private static final int AUTHENTICATORS =
            BiometricManager.Authenticators.BIOMETRIC_STRONG
                    | BiometricManager.Authenticators.BIOMETRIC_WEAK;

    @PluginMethod
    public void isAvailable(PluginCall call) {
        Context ctx = getContext();
        BiometricManager bm = BiometricManager.from(ctx);
        int status = bm.canAuthenticate(AUTHENTICATORS);
        JSObject ret = new JSObject();
        ret.put("available", status == BiometricManager.BIOMETRIC_SUCCESS);
        ret.put("code", status);
        switch (status) {
            case BiometricManager.BIOMETRIC_SUCCESS:
                ret.put("reason", "ok");
                break;
            case BiometricManager.BIOMETRIC_ERROR_NONE_ENROLLED:
                ret.put("reason", "Aucune empreinte enregistrée dans les paramètres du téléphone.");
                break;
            case BiometricManager.BIOMETRIC_ERROR_NO_HARDWARE:
                ret.put("reason", "Ce téléphone ne dispose pas de capteur biométrique.");
                break;
            case BiometricManager.BIOMETRIC_ERROR_HW_UNAVAILABLE:
                ret.put("reason", "Le capteur biométrique est temporairement indisponible.");
                break;
            default:
                ret.put("reason", "Authentification biométrique non disponible.");
                break;
        }
        call.resolve(ret);
    }

    @PluginMethod
    public void authenticate(PluginCall call) {
        AppCompatActivity activity = getActivity();
        if (activity == null) {
            call.reject("Activité Android introuvable.");
            return;
        }

        BiometricManager bm = BiometricManager.from(getContext());
        if (bm.canAuthenticate(AUTHENTICATORS) != BiometricManager.BIOMETRIC_SUCCESS) {
            call.reject("Biométrie indisponible ou aucune empreinte enregistrée.");
            return;
        }

        String title = call.getString("title", "Déverrouiller Tirelire");
        String subtitle = call.getString("subtitle", "Vérification biométrique");
        String description = call.getString("description", "Placez votre doigt sur le capteur pour continuer.");
        String cancelText = call.getString("negativeButtonText", "Utiliser le code PIN");

        activity.runOnUiThread(() -> {
            Executor executor = ContextCompat.getMainExecutor(getContext());
            BiometricPrompt prompt = new BiometricPrompt(
                    activity,
                    executor,
                    new BiometricPrompt.AuthenticationCallback() {
                        @Override
                        public void onAuthenticationSucceeded(@NonNull BiometricPrompt.AuthenticationResult result) {
                            super.onAuthenticationSucceeded(result);
                            JSObject ret = new JSObject();
                            ret.put("success", true);
                            call.resolve(ret);
                        }

                        @Override
                        public void onAuthenticationError(int errorCode, @NonNull CharSequence errString) {
                            super.onAuthenticationError(errorCode, errString);
                            call.reject(errString.toString(), String.valueOf(errorCode));
                        }

                        @Override
                        public void onAuthenticationFailed() {
                            super.onAuthenticationFailed();
                            // L'utilisateur peut réessayer sans rejeter immédiatement la promesse
                        }
                    }
            );

            BiometricPrompt.PromptInfo info = new BiometricPrompt.PromptInfo.Builder()
                    .setTitle(title)
                    .setSubtitle(subtitle)
                    .setDescription(description)
                    .setNegativeButtonText(cancelText)
                    .setAllowedAuthenticators(AUTHENTICATORS)
                    .build();

            prompt.authenticate(info);
        });
    }
}
