# contributions/

One pull request adds one JSON file, so many people can contribute at once without merge conflicts.

- `places/<id>.json`: a local spot (shows in search, the big map and as a sign)
- `buildings/<id>.json`: a real building's wall, roof and accent colors and finish
- `zones/<id>.json`: a campus or a custom GLB area under `public/zones/<id>/`
- `assets/<id>.json`: a 3D model or texture, see [the asset guide](../docs/CONTRIBUTING-ASSETS.md)

```bash
npm run contrib:new -- --type place --id my-spot --name "가게 이름" \
  --url "https://map.kakao.com/link/map/이름,37.5665,126.9780" --contributor your-github-id
npm run contrib:build   # updates public/data/community.json
npm run contrib:check
```

You can also press `O` in the game to make the file from where you stand, or send it as an issue without git.
