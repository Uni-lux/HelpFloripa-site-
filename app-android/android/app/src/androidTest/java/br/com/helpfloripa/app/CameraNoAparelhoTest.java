package br.com.helpfloripa.app;

import static org.junit.Assert.*;

import android.app.Activity;
import android.app.Application;
import android.content.Intent;
import android.os.Bundle;
import android.view.View;
import android.view.ViewGroup;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import org.junit.Test;
import org.junit.runner.RunWith;

/** A câmera do Flash já aparece com os botões no lugar: no vídeo do dono (27/12/2026) o 1º desenho saía por cima do relógio e dos botões do Android. */
@RunWith(AndroidJUnit4.class)
public class CameraNoAparelhoTest {
    private static View achar(View v, String nome) {
        if (nome.contentEquals(v.getContentDescription() == null ? "" : v.getContentDescription())) return v;
        if (v instanceof ViewGroup) for (int i = 0; i < ((ViewGroup) v).getChildCount(); i++) { View x = achar(((ViewGroup) v).getChildAt(i), nome); if (x != null) return x; }
        return null;
    }
    @Test public void nasceNoLugar() throws Exception {
        android.app.Instrumentation in = InstrumentationRegistry.getInstrumentation(); Application app = (Application) in.getTargetContext().getApplicationContext();
        in.getUiAutomation().grantRuntimePermission(app.getPackageName(), "android.permission.CAMERA");
        List<int[]> onde = Collections.synchronizedList(new ArrayList<>()); int[] barra = new int[2]; Activity[] tela = new Activity[1];
        Application.ActivityLifecycleCallbacks l = new Application.ActivityLifecycleCallbacks() {
            @Override public void onActivityStarted(Activity a) {
                if (!(a instanceof CameraActivity)) return; tela[0] = a; View d = a.getWindow().getDecorView();
                d.getViewTreeObserver().addOnDrawListener(() -> {
                    View x = achar(d, "Fechar a câmera"), g = achar(d, "Virar a câmera"); int[] p = new int[2], q = new int[2]; x.getLocationInWindow(p); g.getLocationInWindow(q); onde.add(new int[] { p[1], q[1], d.getHeight() });
                    android.view.WindowInsets i = d.getRootWindowInsets(); if (i != null) { barra[0] = i.getSystemWindowInsetTop(); barra[1] = i.getSystemWindowInsetBottom(); }
                });
            }
            @Override public void onActivityCreated(Activity a, Bundle b) {} @Override public void onActivityResumed(Activity a) {} @Override public void onActivityPaused(Activity a) {} @Override public void onActivityStopped(Activity a) {} @Override public void onActivitySaveInstanceState(Activity a, Bundle b) {} @Override public void onActivityDestroyed(Activity a) {}
        };
        app.registerActivityLifecycleCallbacks(l);
        app.startActivity(new Intent(app, CameraActivity.class).putExtra("tipo", EscolhaMidia.FOTOS_E_VIDEOS).putExtra(Criar.MODO, Criar.FLASH).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        for (int i = 0; i < 200 && onde.size() < 6; i++) Thread.sleep(100); Thread.sleep(2500);
        StringBuilder s = new StringBuilder("barras " + barra[0] + "/" + barra[1] + ":"); List<int[]> v; synchronized (onde) { v = new ArrayList<>(onde); } for (int[] o : v) s.append(' ').append(o[0]).append(',').append(o[1]);
        android.util.Log.i("CameraNoAparelho", s.toString());
        app.unregisterActivityLifecycleCallbacks(l); in.runOnMainSync(() -> { if (tela[0] != null) tela[0].finish(); });
        assertTrue(s.toString(), v.size() > 0);
        for (int[] o : v) { assertTrue("em cima do relógio: " + s, o[0] >= barra[0]); assertEquals("pulou: " + s, v.get(0)[0], o[0]); assertEquals("pulou embaixo: " + s, v.get(0)[1], o[1]); }
    }
}
