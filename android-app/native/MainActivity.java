package com.valdeze.tirelire;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(TirelireBiometricPlugin.class);
        registerPlugin(TirelireWidgetPlugin.class);
        registerPlugin(TirelirePdfPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
