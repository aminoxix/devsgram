Pod::Spec.new do |s|
  s.name           = 'VideoClip'
  s.version        = '1.0.0'
  s.summary        = 'Cuts and shrinks a video on the phone before it is uploaded.'
  s.author         = 'devsgram'
  s.homepage       = 'https://github.com/aminoxix/devsgram'
  s.license        = 'MIT'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  s.source_files = '**/*.{h,m,swift}'
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES'
  }
end
