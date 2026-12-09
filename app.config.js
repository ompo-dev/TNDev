const fs = require('node:fs');
const path = require('node:path');
const base = require('./app.json').expo;
const certificate = './certs/ota-certificate.pem';
const signed = fs.existsSync(path.resolve(__dirname, certificate));
module.exports = {expo:{
  ...base,
  runtimeVersion:base.version,
  ios:{...base.ios,buildNumber:process.env.IOS_BUILD_NUMBER||'1'},
  android:{...base.android,versionCode:Number(process.env.ANDROID_VERSION_CODE||1)},
  updates:signed?{
    enabled:true,
    // Private release pointers are imported by the owner; this URL is never
    // used to fetch a private GitHub asset without authentication.
    url:'https://github.com/ompo-dev/TNDev/releases/download/ota-window/tndev-ota-pointer.json',
    checkAutomatically:'NEVER',fallbackToCacheTimeout:0,useEmbeddedUpdate:true,
    disableAntiBrickingMeasures:true,
    codeSigningCertificate:certificate,
    codeSigningMetadata:{keyid:'main',alg:'rsa-v1_5-sha256'}
  }:{enabled:false,checkAutomatically:'NEVER'}
}};
