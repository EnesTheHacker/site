import org.jetbrains.kotlin.gradle.dsl.JvmTarget

// Uçtan uca deneme: ayrı bir uygulama olarak kurulur, Tünel'e dışarıdan kullanıcı gibi
// dokunur. Emülatörde çalışır: android/scripts/emulator-test.sh
plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.kotlin.android)
}

android {
    namespace = "io.github.enesthehacker.tunel.e2e"
    compileSdkVersion("android-37.0")

    defaultConfig {
        applicationId = "io.github.enesthehacker.tunel.e2e"
        minSdk = 24
        // 37'de yerel ağa erişim izin istiyor; sahte sunucu emülatörün yerel ağında.
        targetSdk = 36
        versionCode = 1
        versionName = "1"
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    lint {
        checkReleaseBuilds = false
    }
}

kotlin {
    compilerOptions {
        jvmTarget.set(JvmTarget.JVM_17)
    }
}

dependencies {
    implementation(libs.junit)
    implementation(libs.androidx.test.ext.junit)
    implementation(libs.androidx.test.runner)
    implementation(libs.uiautomator)
}
