package expo.modules.tndevvaultkey

import android.content.Context
import android.os.Build
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.security.KeyStore
import java.security.SecureRandom
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec

class TNDevVaultKeyModule : Module() {
  private val alias = "tndev.vault.wrap.v2"
  override fun definition() = ModuleDefinition {
    Name("TNDevVaultKey")
    AsyncFunction("getOrCreate") { create: Boolean ->
      val context = appContext.reactContext ?: error("Application unavailable")
      val preferences = context.getSharedPreferences("tndev.vault.key", Context.MODE_PRIVATE)
      val stored = preferences.getString("wrapped", null)
      val keystore = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
      val key = if (keystore.containsAlias(alias)) {
        keystore.getKey(alias, null) as? SecretKey ?: error("Vault key unavailable")
      } else {
        if (!create || stored != null) error("Vault key unavailable")
        val builder = KeyGenParameterSpec.Builder(alias, KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT)
          .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
          .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
          .setKeySize(256)
          .setUserAuthenticationRequired(true)
        if (Build.VERSION.SDK_INT >= 30) {
          builder.setUserAuthenticationParameters(30, KeyProperties.AUTH_DEVICE_CREDENTIAL or KeyProperties.AUTH_BIOMETRIC_STRONG)
        } else {
          @Suppress("DEPRECATION")
          builder.setUserAuthenticationValidityDurationSeconds(30)
        }
        KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore").apply { init(builder.build()) }.generateKey()
      }
      val cipher = Cipher.getInstance("AES/GCM/NoPadding")
      val plaintext = if (stored != null) {
        val parts = stored.split(":")
        require(parts.size == 2)
        cipher.init(Cipher.DECRYPT_MODE, key, GCMParameterSpec(128, Base64.decode(parts[0], Base64.NO_WRAP)))
        cipher.doFinal(Base64.decode(parts[1], Base64.NO_WRAP))
      } else {
        if (!create) error("Vault key unavailable")
        val bytes = ByteArray(32).also { SecureRandom().nextBytes(it) }
        cipher.init(Cipher.ENCRYPT_MODE, key)
        val encrypted = cipher.doFinal(bytes)
        val wrapped = Base64.encodeToString(cipher.iv, Base64.NO_WRAP) + ":" + Base64.encodeToString(encrypted, Base64.NO_WRAP)
        check(preferences.edit().putString("wrapped", wrapped).commit()) { "Unable to save vault key" }
        bytes
      }
      require(plaintext.size == 32)
      Base64.encodeToString(plaintext, Base64.NO_WRAP)
    }
  }
}

