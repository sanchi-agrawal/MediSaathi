# Anatomy models

These are the website's models from `frontend/public/models`, with the Draco
compression removed. The geometry is the same. They're decoded because the app's
JavaScript engine (Hermes) can't run Draco's WebAssembly decoder.

Credits and licence (CC BY-SA 2.1 Japan): see `ATTRIBUTION.txt` and
`LICENSE-BodyParts3D.txt`. `npm run sync-web` copies both from the website.

To rebuild the models after the website's models change, run this from the
repository root in PowerShell:

```powershell
foreach ($f in 'organs','skin','cerebrum') {
  npx @gltf-transform/cli@4 copy "frontend/public/models/anatomy-$f.glb" "mobile/assets/models/anatomy-$f.glb"
}
```
