# Asset manifests (`contributions/assets/`)

One JSON file per contributed 3D model or texture: `contributions/assets/<id>.json`, with the files themselves under `public/` (`models/<id>.glb` for props, `models/heroes/<id>.glb` for landmarks, `zones/<id>/` for zones, `textures/<id>.webp` for textures).

Full guide with specs, budgets, license rules and a manifest example: [docs/CONTRIBUTING-ASSETS.md](../../docs/CONTRIBUTING-ASSETS.md).

```bash
npm run assets:check                                          # check every manifest here
npm run assets:check -- --file path/to/draft.glb --kind prop  # check one draft file
```

에셋 기여 안내(한국어): [docs/CONTRIBUTING-ASSETS.md#한국어](../../docs/CONTRIBUTING-ASSETS.md#한국어)
