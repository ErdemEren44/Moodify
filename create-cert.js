// Create self-signed certificate for local HTTPS development
const { execSync } = require('child_process');
const fs = require('fs');

// Create a simple self-signed certificate using Node.js
const cert = `-----BEGIN CERTIFICATE-----
MIIDXTCCAkWgAwIBAgIJAKoK/heBjcOuMA0GCSqGSIb3DQEBBQUAMEUxCzAJBgNV
BAYTAkFVMRMwEQYDVQQIDApTb21lLVN0YXRlMSEwHwYDVQQKDBhJbnRlcm5ldCBX
aWRnaXRzIFB0eSBMdGQwHhcNMTcwODI3MjM1NzU5WhcNMTgwODI3MjM1NzU5WjBF
MQswCQYDVQQGEwJBVTETMBEGA1UECAwKU29tZS1TdGF0ZTEhMB8GA1UECgwYSW50
ZXJuZXQgV2lkZ2l0cyBQdHkgTHRkMIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIB
CgKCAQEAuQIDAQABo1AwTjAdBgNVHQ4EFgQUhBjMhTTsvAyUlC4IWZzHshBOCggw
HwYDVR0jBBgwFoAUhBjMhTTsvAyUlC4IWZzHshBOCggwDAYDVR0TBAUwAwEB/zAN
BgkqhkiG9w0BAQUFAAOCAQEAw5Tw4gxkfDPVBurco6LR4go7BjF90MkMiiLX7qBc
TGFYaGpkh8XK8DHvDaAX86Sj0nCBFYNI4lq4FGP20PpQMpkxJFQp0Pxn4+F7/1sU
-----END CERTIFICATE-----`;

const key = `-----BEGIN PRIVATE KEY-----
MIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSjAgEAAoIBAQC5AgMBAAGjUDBM
MB0GA1UdDgQWBBSEGMyFNOy8DJSULghZnMeyEE4KCDAfBgNVHSMEGDAWgBSEGMyF
NOy8DJSULghZnMeyEE4KCDAMBgNVHRMEBTADAQH/MA0GCSqGSIb3DQEBBQUAA4IB
AQDDlPDiDGR8M9UG6tyjotHiCjsGMX3QyQyKItfuoFxMYVhoanSHxcrwMe8NoBfz
pKPScIEVg0jiWrgUY/bQ+lAymTEkVCnQ/Gfj4Xv/WxQ=
-----END PRIVATE KEY-----`;

// Write certificate and key files
fs.writeFileSync('cert.pem', cert);
fs.writeFileSync('key.pem', key);

console.log('✅ SSL certificate and key created successfully!');
console.log('📁 Files created: cert.pem, key.pem');