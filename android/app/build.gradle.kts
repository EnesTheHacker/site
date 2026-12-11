import java.util.Properties
import org.jetbrains.kotlin.gradle.dsl.JvmTarget

plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.kotlin.android)
    alias(libs.plugins.kotlin.compose)
}

// İmza anahtarı (isteğe bağlı): android/keystore.properties ya da ortam değişkenleri.
// Yoksa sürüm APK'sı hata ayıklama anahtarıyla imzalanır (kurulur ama güncellemede
// imza değişirse önce eskisini silmek gerekir). Ayrıntı: android/README.md
val signing = Properties().apply {
    val f = rootProject.file("keystore.properties")
    if (f.exists()) f.inputStream().use { load(it) }
    System.getenv("TUNEL_KEYSTORE")?.let { setProperty("storeFile", it) }
    System.getenv("TUNEL_KEYSTORE_PASSWORD")?.let { setProperty("storePassword", it) }
    System.getenv("TUNEL_KEY_ALIAS")?.let { setProperty("keyAlias", it) }
    System.getenv("TUNEL_KEY_PASSWORD")?.let { setProperty("keyPassword", it) }
}
val hasReleaseKey = listOf("storeFile", "storePassword", "keyAlias", "keyPassword")
    .all { !signing.getProperty(it).isNullOrBlank() }

android {
    namespace = "io.github.enesthehacker.tunel"
    // SDK 37 "android-37.0" adıyla kurulur; Android eklentisi 8.x bu adı ancak böyle bulur.
    compileSdkVersion("android-37.0")
    // Yerel kütüphanelerin hata ayıklama bilgisini silmek için motorla aynı NDK.
    ndkVersion = "30.0.14904198"

    defaultConfig {
        applicationId = "io.github.enesthehacker.tunel"
        minSdk = 23
        targetSdk = 37
        versionCode = 3
        versionName = "1.2"
        ndk {
            abiFilters += listOf("arm64-v8a", "armeabi-v7a")
        }
        // ics-openvpn'in arayüzsüz (skeleton) hâlini kullan.
        missingDimensionStrategy("implementation", "skeleton")
    }

    signingConfigs {
        if (hasReleaseKey) {
            create("release") {
                storeFile = rootProject.file(signing.getProperty("storeFile"))
                storePassword = signing.getProperty("storePassword")
                keyAlias = signing.getProperty("keyAlias")
                keyPassword = signing.getProperty("keyPassword")
            }
        }
    }

    buildTypes {
        getByName("release") {
            isMinifyEnabled = false
            signingConfig = if (hasReleaseKey) signingConfigs.getByName("release") else signingConfigs.getByName("debug")
        }
    }

    buildFeatures {
        compose = true
        buildConfig = true
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    packaging {
        // OpenVPN motoru libovpnexec.so'yu ayrı bir program olarak çalıştırır;
        // bunun için yerel kütüphanelerin APK'dan çıkarılması gerekir.
        jniLibs {
            useLegacyPackaging = true
        }
    }

    lint {
        abortOnError = false
    }

    testOptions {
        // Robolectric uygulamanın kaynaklarını (tema, simgeler) görsün.
        unitTests.isIncludeAndroidResources = true
    }
}

kotlin {
    compilerOptions {
        jvmTarget.set(JvmTarget.JVM_17)
    }
}

dependencies {
    implementation(project(":openvpn"))
    implementation(libs.androidx.core.ktx)
    implementation(libs.androidx.activity.compose)
    implementation(libs.androidx.lifecycle.runtime.compose)
    implementation(libs.androidx.lifecycle.viewmodel.compose)
    implementation(platform(libs.compose.bom))
    implementation(libs.compose.ui)
    implementation(libs.compose.material3)
    implementation(libs.compose.material.icons)
    implementation(libs.kotlinx.coroutines.android)
    testImplementation(libs.junit)
    // Android'in org.json'u birim testlerinde yok; gerçeğini kullan.
    testImplementation(libs.jsonorg)
    // Açılış testi (AppLaunchTest): uygulama ekranı JVM'de Robolectric ile açılır.
    testImplementation(libs.robolectric)
    testImplementation(libs.androidx.test.ext.junit)
    testImplementation(platform(libs.compose.bom))
    testImplementation(libs.compose.ui.test.junit4)
    debugImplementation(libs.compose.ui.test.manifest)
}
