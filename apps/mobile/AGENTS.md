# Expo HAS CHANGED

Read the exact versioned docs at https://docs.expo.dev/versions/v54.0.0/ before writing any code.

This app is pinned to **SDK 54** because it has to match the Expo Go build
installed on the test device. Don't upgrade it without checking that first, and
see `docs/adr/0005-monorepo-react-version-pinning.md` for the React version
constraint that any SDK change drags along.

That pin is on its way out: once Crashlytics lands (phase 2 of
`docs/deployment.md`), native code makes Expo Go unusable and dev moves to our
own development build — at which point upgrading the SDK becomes our call, at
the cost of reinstalling the dev client on every test device.

Native configuration lives entirely in `app.json` — there is no `android/` or
`ios/` directory, and there shouldn't be one. `android.package`
(`com.compagnonmeca.mobile`) is frozen; see
`docs/adr/0015-livraison-continue-mobile.md`.

`runtimeVersion` uses the `fingerprint` policy: adding or upgrading a native
dependency, a config plugin or the native part of `app.json` changes the
runtime, so the change ships as a new APK rather than an OTA update. That is
intended — don't switch the policy back to work around it.
