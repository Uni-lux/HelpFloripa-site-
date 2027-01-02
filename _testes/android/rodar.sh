#!/bin/bash
# Roda EsperaServicoTest (LocalVivoServico de verdade, sem celular) numa cópia do app, sem mexer no projeto.
# Antes: emulador do Firebase no ar e seed.mjs. Precisa de ANDROID_HOME (platforms;android-37.0) e Node 24. Uso: ./android/rodar.sh [pasta da cópia]
set -e
AQUI="$(cd "$(dirname "$0")" && pwd)"; RAIZ="$AQUI/../.."; D="${1:-$(mktemp -d)}/app"; M=https://maven-central.storage-download.googleapis.com/maven2
rm -rf "$D"; mkdir -p "$D"; (cd "$RAIZ/app-android" && tar --exclude=node_modules --exclude=build -cf - .) | tar -xf - -C "$D"
cd "$D"; npm ci --silent; npx cap sync android; cd android; chmod +x gradlew
cp "$AQUI/EsperaServicoTest.java" app/src/test/java/br/com/helpfloripa/app/
sed -i "s#mavenCentral()#maven { url = '$M/' }\n        mavenCentral()#" build.gradle # o Maven Central às vezes recusa (429): espelho do Google
sed -i 's#^\( *\)testImplementation "junit:junit.*#&\n\1testImplementation "org.robolectric:robolectric:4.16"\n\1testImplementation "androidx.test:core:1.6.1"#' app/build.gradle
echo "android { testOptions { unitTests { includeAndroidResources = true; all { testLogging { showStandardStreams = true; exceptionFormat \"full\" }; systemProperty \"robolectric.dependency.repo.url\", \"$M\"; systemProperty \"http.nonProxyHosts\", \"127.0.0.1|localhost\"; maxHeapSize = \"2g\" } } } }" >> app/build.gradle
./gradlew --no-daemon :app:testDebugUnitTest --tests '*EsperaServicoTest'
