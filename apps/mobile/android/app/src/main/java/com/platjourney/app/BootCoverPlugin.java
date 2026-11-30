package com.platjourney.app;

import android.content.Context;
import android.content.SharedPreferences;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** What the page tells the app about the loading screen: that its own copy is on screen (`hide`),
 * and which buddy the player picked (`remember`), so the next launch shows it. */
@CapacitorPlugin(name = "BootCover")
public class BootCoverPlugin extends Plugin {

    private static final String PREFS = "platjourney";
    private static final String KEY = "buddy";
    private static final String COLOR = "bootColor.";
    private static final String[] COLORS = { "background", "accent", "border", "subtle", "foreground" };

    static String rememberedBuddy(Context context) {
        return context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY, "nexo");
    }

    /** One of the player's colors the page last told (their skin and accent), else `fallback`. */
    static int rememberedColor(Context context, String name, int fallback) {
        Integer color = parseHex(context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(COLOR + name, null));
        return color != null ? color : fallback;
    }

    /** A #rrggbb color as an opaque ARGB int; null for anything else. */
    static Integer parseHex(String hex) {
        if (hex == null || hex.length() != 7 || hex.charAt(0) != '#') return null;
        try {
            return 0xff000000 | Integer.parseInt(hex.substring(1), 16);
        } catch (NumberFormatException e) {
            return null;
        }
    }

    @PluginMethod
    public void hide(PluginCall call) {
        getActivity()
            .runOnUiThread(() -> {
                if (getActivity() instanceof MainActivity) ((MainActivity) getActivity()).hideBootCover();
                call.resolve();
            });
    }

    @PluginMethod
    public void remember(PluginCall call) {
        String buddy = call.getString("buddy", "nexo");
        // Only a name the app bundles a picture for: anything else shows Nexo.
        SharedPreferences.Editor prefs = getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit();
        if (BootCoverView.buddyPicture(getContext(), buddy) != 0) prefs.putString(KEY, buddy);
        // The player's skin and accent, as the page paints them: only well-formed #rrggbb kept.
        JSObject colors = call.getObject("colors");
        if (colors != null)
            for (String name : COLORS) {
                String hex = colors.getString(name);
                if (parseHex(hex) != null) prefs.putString(COLOR + name, hex);
            }
        prefs.apply();
        call.resolve();
    }
}
