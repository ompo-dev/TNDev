import ExpoModulesCore
import Foundation
import Security
import LocalAuthentication

private enum VaultKeyError: Error {
  case unavailable(OSStatus)
  case accessControl
  case random
  case invalidKey
}

public class TNDevVaultKeyModule: Module {
  public func definition() -> ModuleDefinition {
    Name("TNDevVaultKey")
    AsyncFunction("getOrCreate") { (create: Bool) -> String in
      let account = "tndev.vault.v2"
      let service = "com.tndev.app.vault"
      let context = LAContext()
      context.localizedCancelTitle = "Cancel"
      let identity: [String: Any] = [
        kSecClass as String: kSecClassGenericPassword,
        kSecAttrService as String: service,
        kSecAttrAccount as String: account
      ]
      var query = identity
      query[kSecReturnData as String] = true
      query[kSecMatchLimit as String] = kSecMatchLimitOne
      query[kSecUseAuthenticationContext as String] = context
      query[kSecUseOperationPrompt as String] = "Unlock TNDev with Face ID or device passcode"
      var result: CFTypeRef?
      let status = SecItemCopyMatching(query as CFDictionary, &result)
      if status == errSecSuccess {
        guard let data = result as? Data, data.count == 32 else { throw VaultKeyError.invalidKey }
        return data.base64EncodedString()
      }
      guard status == errSecItemNotFound && create else { throw VaultKeyError.unavailable(status) }
      // Require device owner authentication even for the first key.
      let authenticated = DispatchSemaphore(value: 0)
      var allowed = false
      context.evaluatePolicy(.deviceOwnerAuthentication, localizedReason: "Create protected TNDev vault") { success, _ in
        allowed = success
        authenticated.signal()
      }
      authenticated.wait()
      guard allowed else { throw VaultKeyError.unavailable(errSecAuthFailed) }
      guard let control = SecAccessControlCreateWithFlags(nil, kSecAttrAccessibleWhenPasscodeSetThisDeviceOnly, .userPresence, nil) else {
        throw VaultKeyError.accessControl
      }
      var bytes = [UInt8](repeating: 0, count: 32)
      let randomStatus = bytes.withUnsafeMutableBytes { ptr in
        SecRandomCopyBytes(kSecRandomDefault, ptr.count, ptr.baseAddress!)
      }
      guard randomStatus == errSecSuccess else { throw VaultKeyError.random }
      let data = Data(bytes)
      var item = identity
      item[kSecAttrAccessControl as String] = control
      item[kSecValueData as String] = data
      let added = SecItemAdd(item as CFDictionary, nil)
      guard added == errSecSuccess else { throw VaultKeyError.unavailable(added) }
      return data.base64EncodedString()
    }
  }
}

