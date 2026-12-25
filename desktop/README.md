# UL’s Blog Desktop Shell

This Electron wrapper loads the hosted HTTPS portal. It does not embed Supabase Secret keys or copy private user data into the installer.

## Development

```bash
npm install
npm start
```

## Build

```bash
npm run dist -- --win nsis
npm run dist -- --mac dmg
npm run dist -- --linux AppImage deb
```

Build artifacts are created by GitHub Actions in Windows, macOS and Linux runners.

## Limitations

- The shell requires an internet connection to load the portal and use Supabase.
- The website's password sign-in works inside the embedded browser; email links opened by a separate mail client may return to the regular browser unless a desktop deep-link callback is configured.
- This workflow does not sign the installer. Windows SmartScreen and macOS Gatekeeper may warn. Signing/notarization requires owner-held certificates and account secrets, which must never be committed to GitHub.
- This is not an Android/iOS native package or an ISO image. Use the PWA manifest for mobile installation.
