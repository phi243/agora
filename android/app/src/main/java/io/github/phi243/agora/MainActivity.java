package io.github.phi243.agora;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(AgoraNativePlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        // Tant que la page se charge, le fond est déjà celui d'Agora (clair ou sombre).
        getBridge().getWebView().setBackgroundColor(getColor(R.color.agora_fond));
    }
}
