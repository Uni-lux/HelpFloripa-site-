package br.com.helpfloripa.app;

import static org.junit.Assert.assertEquals;
import org.junit.Test;

/** Quando abre o seletor de fotos e quantas deixa marcar (./gradlew testDebugUnitTest). */
public class EscolhaMidiaTest {
    private static int t(String... a) { return EscolhaMidia.tipo(a); }

    @Test public void soFotoOuVideoAbreOSeletor() {
        assertEquals(EscolhaMidia.FOTOS, t("image/*"));
        assertEquals(EscolhaMidia.FOTOS, t("image/jpeg", "image/png"));
        assertEquals(EscolhaMidia.VIDEOS, t("video/*"));
        assertEquals(EscolhaMidia.FOTOS_E_VIDEOS, t("image/*", "video/*"));
        assertEquals(EscolhaMidia.FOTOS_E_VIDEOS, t("image/*, VIDEO/*"));
    }

    @Test public void documentoContinuaNosArquivos() {
        assertEquals(EscolhaMidia.NENHUM, t("image/*", "application/pdf"));
        assertEquals(EscolhaMidia.NENHUM, t("image/*", ".doc"));
        assertEquals(EscolhaMidia.NENHUM, t("*/*"));
        assertEquals(EscolhaMidia.NENHUM, t(""));
        assertEquals(EscolhaMidia.NENHUM, t());
        assertEquals(EscolhaMidia.NENHUM, EscolhaMidia.tipo(null));
        assertEquals(EscolhaMidia.NENHUM, t((String) null));
    }

    @Test public void fotoHeicViraJpeg() {
        assertEquals(true, EscolhaMidia.ehHeic("image/heic"));
        assertEquals(true, EscolhaMidia.ehHeic("image/HEIF-sequence"));
        assertEquals(false, EscolhaMidia.ehHeic("image/jpeg"));
        assertEquals(false, EscolhaMidia.ehHeic(null));
    }

    /** Sem a declaração, o Android esconde a câmera e "Câmera" abria o gerenciador de arquivos. */
    @Test public void manifestoDeclaraACamera() throws Exception {
        String m = new String(java.nio.file.Files.readAllBytes(java.nio.file.Paths.get("src/main/AndroidManifest.xml")), "UTF-8");
        String q = m.substring(m.indexOf("<queries>"), m.indexOf("</queries>"));
        assertEquals(true, q.contains("android.media.action.IMAGE_CAPTURE") && q.contains("android.media.action.VIDEO_CAPTURE"));
    }

    @Test public void quantasCabem() {
        assertEquals(1, EscolhaMidia.quantas(false, 10, 100)); // campo de uma só
        assertEquals(1, EscolhaMidia.quantas(true, 1, 100));   // falta só uma vaga
        assertEquals(3, EscolhaMidia.quantas(true, 3, 100));
        assertEquals(0, EscolhaMidia.quantas(true, 0, 100));   // o site não avisou: sem limite
        assertEquals(0, EscolhaMidia.quantas(true, -5, 100));
        assertEquals(100, EscolhaMidia.quantas(true, 5000, 100));
    }
}
