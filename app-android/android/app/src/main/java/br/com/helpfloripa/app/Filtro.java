package br.com.helpfloripa.app;

import android.graphics.Bitmap;
import android.opengl.EGL14;
import android.opengl.EGLConfig;
import android.opengl.EGLContext;
import android.opengl.EGLDisplay;
import android.opengl.EGLSurface;
import android.opengl.GLES11Ext;
import android.opengl.GLES20;
import android.opengl.GLUtils;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.FloatBuffer;

/**
 * Filtros da câmera do app (23/12/2026, pedido do dono): os MESMOS 10 do Flash (filtros-foto.js: mudou um lá, mudar aqui), pela
 * placa de vídeo do celular. `Pintor` é o desenho em si (usado ao vivo por FiltroAoVivo e nas fotos por `aplicar`).
 */
final class Filtro {
    final String nome; float beleza, nitidez, brilho, exp, temp, cont = 1, sat = 1, desbotado, vinheta; boolean mono;
    float[] sombras = { 0, 0, 0, 0 }, luzes = { 0, 0, 0, 0 };
    private Filtro(String nome) { this.nome = nome; }
    private Filtro cor(float exp, float temp, float cont, float sat) { this.exp = exp; this.temp = temp; this.cont = cont; this.sat = sat; return this; }
    private Filtro pele(float beleza, float brilho) { this.beleza = beleza; this.brilho = brilho; return this; }
    private Filtro foto(float nitidez, float desbotado, float vinheta) { this.nitidez = nitidez; this.desbotado = desbotado; this.vinheta = vinheta; return this; }
    private Filtro tons(float[] sombras, float[] luzes) { if (sombras != null) this.sombras = sombras; if (luzes != null) this.luzes = luzes; return this; }
    private static float[] rgba(int r, int g, int b, float a) { return new float[] { r / 255f, g / 255f, b / 255f, a }; }

    static final Filtro[] TODOS = {
        new Filtro("Original"),
        new Filtro("Beleza").pele(.6f, .08f).cor(.04f, .03f, 1, 1.03f),
        new Filtro("Beleza+").pele(.9f, .14f).cor(.07f, .04f, .97f, 1.02f),
        new Filtro("Radiante").pele(.35f, .28f).cor(.08f, .03f, 1.02f, 1.1f),
        new Filtro("HD").foto(.75f, 0, .12f).cor(0, 0, 1.07f, 1.1f),
        new Filtro("Dourado").pele(.25f, 0).cor(0, .13f, 1.05f, 1.12f).foto(0, 0, .18f).tons(null, rgba(255, 196, 120, .1f)),
        new Filtro("Brisa").cor(.06f, -.08f, 1, .94f).foto(0, .06f, 0).tons(null, rgba(200, 230, 255, .06f)),
        new Filtro("Cinema").cor(0, 0, 1.12f, 1.04f).foto(.25f, 0, .3f).tons(rgba(0, 110, 140, .16f), rgba(255, 170, 90, .12f)),
        new Filtro("Retrô").cor(0, .08f, .95f, .8f).foto(0, .14f, .25f).tons(rgba(70, 40, 90, .08f), null),
        pb()
    };
    private static Filtro pb() { Filtro f = new Filtro("P&B").cor(0, 0, 1.16f, 1).foto(.35f, 0, .15f); f.mono = true; return f; }

    private static final String VS = "attribute vec2 p; varying highp vec2 v; void main(){ v = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }";
    // `v` é a posição na imagem pronta; `m` leva dela para o quadro da câmera (que chega deitado e às vezes espelhado).
    private static final String FS = "precision mediump float; varying highp vec2 v; uniform AMOSTRA t; uniform highp mat4 m; uniform highp vec2 texel, raio;\n"
        + "uniform float beleza, nit, brilho, expo, temp, cont, sat, desb, vin, mono; uniform vec4 somb, luz;\n"
        + "vec3 px(highp vec2 o){ return texture2D(t, (m * vec4(clamp(v + o, 0.0, 1.0), 0.0, 1.0)).xy).rgb; }\n"
        + "void main(){ vec3 c = px(vec2(0.0));\n"
        + " vec3 media = vec3(0.0), soma = vec3(0.0); float pesos = 0.0;\n"
        + " if (beleza > 0.0 || brilho > 0.0) { for (int i = 0; i < VOLTA; i++) { float a = float(i) * 6.2831853 / float(VOLTA); vec2 d = vec2(cos(a), sin(a));\n"
        + "   for (int r = 1; r <= 2; r++) { vec3 s = px(d * raio * float(r) * 0.5); media += s; vec3 dd = s - c; float w = exp(-dot(dd, dd) * 45.0); soma += s * w; pesos += w; } } media /= float(VOLTA) * 2.0; }\n"
        + " if (beleza > 0.0) { vec3 bil = (soma + c) / (pesos + 1.0); float cb = (0.5 - 0.168736 * c.r - 0.331264 * c.g + 0.5 * c.b) * 255.0; float cr = (0.5 + 0.5 * c.r - 0.418688 * c.g - 0.081312 * c.b) * 255.0;\n"
        + "   float pele = clamp(1.0 - max(0.0, abs(cb - 108.0) - 14.0) / 14.0, 0.0, 1.0) * clamp(1.0 - max(0.0, abs(cr - 152.0) - 16.0) / 14.0, 0.0, 1.0); c = mix(c, bil, beleza * pele) * (1.0 + 0.05 * beleza * pele); }\n"
        + " if (nit > 0.0) { vec3 b4 = (px(vec2(texel.x, 0.0)) + px(vec2(-texel.x, 0.0)) + px(vec2(0.0, texel.y)) + px(vec2(0.0, -texel.y))) * 0.25; c += dot(c - b4, vec3(0.299, 0.587, 0.114)) * nit * 1.6; }\n"
        + " if (brilho > 0.0) c = 1.0 - (1.0 - c) * (1.0 - media * brilho);\n"
        + " c *= expo * vec3(1.0 + temp, 1.0 + temp * 0.15, 1.0 - temp); c = (c - 0.5) * cont + 0.5; float l = dot(c, vec3(0.299, 0.587, 0.114));\n"
        + " c = mono > 0.5 ? vec3(l) : mix(vec3(l), c, sat); c = desb + c * (1.0 - desb); float tt = clamp(l, 0.0, 1.0);\n"
        + " c += (somb.rgb - c) * somb.a * (1.0 - tt) * (1.0 - tt) + (luz.rgb - c) * luz.a * tt * tt; vec2 q = v - 0.5; c *= 1.0 - vin * dot(q, q) * 2.0;\n"
        + " gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0); }";

    /** Programa da placa de vídeo. Criar e usar na mesma linha de execução, com o contexto dela ativo. */
    static final class Pintor {
        private final int programa, alvo; private final FloatBuffer cantos;
        Pintor(boolean camera) {
            alvo = camera ? GLES11Ext.GL_TEXTURE_EXTERNAL_OES : GLES20.GL_TEXTURE_2D;
            // Ao vivo, metade das amostras da pele: 30 quadros por segundo também nos celulares simples.
            String f = (camera ? "#extension GL_OES_EGL_image_external : require\n" : "") + "#define AMOSTRA " + (camera ? "samplerExternalOES" : "sampler2D") + "\n#define VOLTA " + (camera ? 6 : 12) + "\n" + FS;
            programa = GLES20.glCreateProgram(); GLES20.glAttachShader(programa, parte(GLES20.GL_VERTEX_SHADER, VS)); GLES20.glAttachShader(programa, parte(GLES20.GL_FRAGMENT_SHADER, f)); GLES20.glLinkProgram(programa);
            int[] ok = new int[1]; GLES20.glGetProgramiv(programa, GLES20.GL_LINK_STATUS, ok, 0); if (ok[0] == 0) throw new IllegalStateException("filtro: " + GLES20.glGetProgramInfoLog(programa));
            cantos = ByteBuffer.allocateDirect(32).order(ByteOrder.nativeOrder()).asFloatBuffer(); cantos.put(new float[] { -1, -1, 1, -1, -1, 1, 1, 1 }).position(0);
        }
        private static int parte(int tipo, String fonte) {
            int s = GLES20.glCreateShader(tipo); GLES20.glShaderSource(s, fonte); GLES20.glCompileShader(s); int[] ok = new int[1]; GLES20.glGetShaderiv(s, GLES20.GL_COMPILE_STATUS, ok, 0);
            if (ok[0] == 0) throw new IllegalStateException("filtro: " + GLES20.glGetShaderInfoLog(s)); return s;
        }
        int textura() {
            int[] t = new int[1]; GLES20.glGenTextures(1, t, 0); GLES20.glBindTexture(alvo, t[0]);
            GLES20.glTexParameteri(alvo, GLES20.GL_TEXTURE_MIN_FILTER, GLES20.GL_LINEAR); GLES20.glTexParameteri(alvo, GLES20.GL_TEXTURE_MAG_FILTER, GLES20.GL_LINEAR);
            GLES20.glTexParameteri(alvo, GLES20.GL_TEXTURE_WRAP_S, GLES20.GL_CLAMP_TO_EDGE); GLES20.glTexParameteri(alvo, GLES20.GL_TEXTURE_WRAP_T, GLES20.GL_CLAMP_TO_EDGE); return t[0];
        }
        private int u(String n) { return GLES20.glGetUniformLocation(programa, n); }
        void pintar(Filtro f, int textura, float[] matriz, int w, int h) {
            GLES20.glViewport(0, 0, w, h); GLES20.glUseProgram(programa); GLES20.glActiveTexture(GLES20.GL_TEXTURE0); GLES20.glBindTexture(alvo, textura); GLES20.glUniform1i(u("t"), 0);
            GLES20.glUniformMatrix4fv(u("m"), 1, false, matriz, 0);
            // Nitidez: vizinho a ~1 ponto de uma foto de 1280; pele e brilho: raio proporcional ao tamanho (como no site).
            float lado = Math.max(w, h), n = 1.4f * Math.max(1, lado / 1280f), r = lado / 90f; GLES20.glUniform2f(u("texel"), n / w, n / h); GLES20.glUniform2f(u("raio"), r / w, r / h);
            GLES20.glUniform1f(u("beleza"), f.beleza); GLES20.glUniform1f(u("nit"), f.nitidez); GLES20.glUniform1f(u("brilho"), f.brilho); GLES20.glUniform1f(u("expo"), 1 + f.exp); GLES20.glUniform1f(u("temp"), f.temp);
            GLES20.glUniform1f(u("cont"), f.cont); GLES20.glUniform1f(u("sat"), f.sat); GLES20.glUniform1f(u("desb"), f.desbotado); GLES20.glUniform1f(u("vin"), f.vinheta); GLES20.glUniform1f(u("mono"), f.mono ? 1 : 0);
            GLES20.glUniform4fv(u("somb"), 1, f.sombras, 0); GLES20.glUniform4fv(u("luz"), 1, f.luzes, 0);
            int p = GLES20.glGetAttribLocation(programa, "p"); GLES20.glEnableVertexAttribArray(p); GLES20.glVertexAttribPointer(p, 2, GLES20.GL_FLOAT, false, 0, cantos);
            GLES20.glDrawArrays(GLES20.GL_TRIANGLE_STRIP, 0, 4);
        }
    }

    /** Contexto da placa de vídeo, para desenhar em telas (Surface) ou fora delas. */
    static final class Placa {
        final EGLDisplay d = EGL14.eglGetDisplay(EGL14.EGL_DEFAULT_DISPLAY); final EGLConfig cfg; final EGLContext ctx; final EGLSurface nada;
        Placa(int w, int h) {
            int[] v = new int[2]; if (!EGL14.eglInitialize(d, v, 0, v, 1)) throw new IllegalStateException("egl");
            // 0x3142 = EGL_RECORDABLE_ANDROID: a mesma imagem serve para o gravador de vídeo.
            int[] quer = { EGL14.EGL_RED_SIZE, 8, EGL14.EGL_GREEN_SIZE, 8, EGL14.EGL_BLUE_SIZE, 8, EGL14.EGL_ALPHA_SIZE, 8, EGL14.EGL_RENDERABLE_TYPE, EGL14.EGL_OPENGL_ES2_BIT, EGL14.EGL_SURFACE_TYPE, EGL14.EGL_WINDOW_BIT | EGL14.EGL_PBUFFER_BIT, 0x3142, 1, EGL14.EGL_NONE };
            EGLConfig[] c = new EGLConfig[1]; int[] n = new int[1]; if (!EGL14.eglChooseConfig(d, quer, 0, c, 0, 1, n, 0) || n[0] == 0) throw new IllegalStateException("egl config"); cfg = c[0];
            ctx = EGL14.eglCreateContext(d, cfg, EGL14.EGL_NO_CONTEXT, new int[] { EGL14.EGL_CONTEXT_CLIENT_VERSION, 2, EGL14.EGL_NONE }, 0);
            nada = EGL14.eglCreatePbufferSurface(d, cfg, new int[] { EGL14.EGL_WIDTH, w, EGL14.EGL_HEIGHT, h, EGL14.EGL_NONE }, 0);
            if (ctx == EGL14.EGL_NO_CONTEXT || nada == EGL14.EGL_NO_SURFACE || !usar(nada)) { soltar(); throw new IllegalStateException("egl contexto"); }
        }
        boolean usar(EGLSurface s) { return EGL14.eglMakeCurrent(d, s, s, ctx); }
        void soltar() { EGL14.eglMakeCurrent(d, EGL14.EGL_NO_SURFACE, EGL14.EGL_NO_SURFACE, EGL14.EGL_NO_CONTEXT); if (nada != EGL14.EGL_NO_SURFACE) EGL14.eglDestroySurface(d, nada); if (ctx != EGL14.EGL_NO_CONTEXT) EGL14.eglDestroyContext(d, ctx); EGL14.eglReleaseThread(); }
    }

    /** A foto com o filtro (imagem nova; a original não muda). null = este celular não conseguiu. Fora da linha principal. */
    static Bitmap aplicar(Bitmap b, Filtro f) {
        int w = b.getWidth(), h = b.getHeight(); Placa g = null;
        try {
            g = new Placa(w, h); int[] max = new int[1]; GLES20.glGetIntegerv(GLES20.GL_MAX_TEXTURE_SIZE, max, 0); if (Math.max(w, h) > max[0]) return null;
            Pintor p = new Pintor(false); int t = p.textura(); Bitmap c = b.getConfig() == Bitmap.Config.ARGB_8888 ? b : b.copy(Bitmap.Config.ARGB_8888, false);
            GLUtils.texImage2D(GLES20.GL_TEXTURE_2D, 0, c, 0);
            // A 1ª linha da foto fica embaixo na placa e a leitura também começa de baixo: sai na posição certa sem virar.
            float[] igual = new float[16]; android.opengl.Matrix.setIdentityM(igual, 0); p.pintar(f, t, igual, w, h);
            ByteBuffer o = ByteBuffer.allocateDirect(w * h * 4).order(ByteOrder.nativeOrder()); GLES20.glReadPixels(0, 0, w, h, GLES20.GL_RGBA, GLES20.GL_UNSIGNED_BYTE, o);
            if (GLES20.glGetError() != GLES20.GL_NO_ERROR) return null;
            if (c != b) c.recycle(); Bitmap r = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888); r.copyPixelsFromBuffer(o); return r;
        } catch (RuntimeException | OutOfMemoryError e) { android.util.Log.w("HFCamera", "filtro na foto", e); return null; }
        finally { if (g != null) g.soltar(); }
    }
}
