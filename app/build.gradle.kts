plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

// Cloud builds number themselves (build-1, build-2, ...) so the app can tell when a newer one exists.
val buildNumber = (System.getenv("GITHUB_RUN_NUMBER") ?: "1").toInt()
val updateRepo = System.getenv("GITHUB_REPOSITORY") ?: "alonshpo/spovi"
val keystoreFile = System.getenv("KEYSTORE_FILE")?.let { file(it) }?.takeIf { it.exists() }

android {
    namespace = "app.groove"
    compileSdk = 35

    defaultConfig {
        applicationId = "app.groove"
        minSdk = 26
        targetSdk = 35
        versionCode = buildNumber
        versionName = "1.0.$buildNumber"
        buildConfigField("String", "UPDATE_REPO", "\"$updateRepo\"")
    }

    buildFeatures {
        buildConfig = true
    }

    signingConfigs {
        if (keystoreFile != null) {
            create("stable") {
                storeFile = keystoreFile
                storeType = "pkcs12"
                storePassword = System.getenv("KEYSTORE_PASS")
                keyAlias = System.getenv("KEY_ALIAS") ?: "groove"
                keyPassword = System.getenv("KEYSTORE_PASS")
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            // With a saved signing key every build is signed the same way, so updates install over the
            // old version. Without one, the build falls back to a throwaway debug key.
            signingConfig = if (keystoreFile != null) signingConfigs.getByName("stable") else signingConfigs.getByName("debug")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("androidx.activity:activity-ktx:1.9.3")
    implementation("androidx.webkit:webkit:1.12.1")
    implementation("androidx.media:media:1.7.0")
}
