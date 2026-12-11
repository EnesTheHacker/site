pluginManagement {
    repositories {
        gradlePluginPortal()
        google()
        mavenCentral()
    }
}
dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}

rootProject.name = "TunelVPN"

// OpenVPN motoru (ics-openvpn). Önce android/scripts/setup-openvpn.sh çalıştırılmalı.
val engine = file("ics-openvpn/main/build.gradle.kts")
require(engine.exists() && engine.readText().contains("Tünel VPN")) {
    "OpenVPN motoru hazır değil. Önce şunu çalıştır: android/scripts/setup-openvpn.sh"
}

include(":app")
include(":openvpn")
project(":openvpn").projectDir = file("ics-openvpn/main")
