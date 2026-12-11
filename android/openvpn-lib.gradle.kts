/*
 * Tünel VPN — OpenVPN motoru.
 *
 * ics-openvpn'in (OpenVPN for Android, Arne Schwabe, GPLv2) "main" modülünü
 * arayüzü olmadan ("skeleton") ve sadece OpenVPN 2 motoruyla bir Android
 * kütüphanesi olarak derler. scripts/setup-openvpn.sh bu dosyayı
 * ics-openvpn/main/build.gradle.kts olarak kopyalar; orada düzenleme.
 */
import org.jetbrains.kotlin.gradle.dsl.JvmTarget

plugins {
    alias(libs.plugins.android.library)
    alias(libs.plugins.kotlin.android)
}

android {
    namespace = "de.blinkt.openvpn"
    // SDK 37 "android-37.0" adıyla kurulur; Android eklentisi 8.x bu adı ancak böyle bulur.
    compileSdkVersion("android-37.0")
    ndkVersion = "30.0.14904198"

    buildFeatures {
        aidl = true
        buildConfig = true
    }

    defaultConfig {
        minSdk = 23
        buildConfigField("boolean", "openvpn3", "false")
        ndk {
            abiFilters += listOf("arm64-v8a", "armeabi-v7a")
        }
        externalNativeBuild {
            cmake {
                arguments += listOf("-DICS_SKELETON=ON")
            }
        }
    }

    externalNativeBuild {
        cmake {
            path = file("src/main/cpp/CMakeLists.txt")
        }
    }

    sourceSets {
        getByName("main") {
            assets.srcDir("build/ovpnassets")
        }
    }

    flavorDimensions += "implementation"
    productFlavors {
        create("skeleton") {
            dimension = "implementation"
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    lint {
        abortOnError = false
        disable += setOf("MissingTranslation", "UnsafeNativeCodeLocation")
    }
}

kotlin {
    compilerOptions {
        jvmTarget.set(JvmTarget.JVM_17)
    }
}

dependencies {
    implementation(libs.androidx.annotation)
    implementation(libs.androidx.core.ktx)
}
