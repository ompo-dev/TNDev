Pod::Spec.new do |s|
  s.name = 'TNDevVaultKey'
  s.version = '1.0.0'
  s.summary = 'Device-owner authenticated vault key'
  s.description = 'Keychain userPresence gate for TNDev vault encryption.'
  s.author = ''
  s.homepage = 'https://docs.expo.dev/modules/'
  s.platforms = { :ios => '16.4' }
  s.source = { git: '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.frameworks = 'Security', 'LocalAuthentication', 'AVFoundation', 'UIKit', 'ImageIO', 'CoreGraphics'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES' }
  s.source_files = '**/*.swift'
end

