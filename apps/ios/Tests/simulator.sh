#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
work="$(mktemp -d "${TMPDIR:-/tmp}/koop-iphone.XXXXXX")"
echo "Output $work"
xcodebuild -version
plutil -lint Phone/Info.plist Phone/*lproj/*.strings
xcrun swiftc Phone/GameSite.swift Tests/main.swift -o "$work/check"
"$work/check"
# The simulator uses its own identity. This check does not sign for a real iPhone.
device="$(xcrun simctl list devices available -j | python3 -c '
import json,re,sys
matches=[]
for key, devices in json.load(sys.stdin)["devices"].items():
    version=re.search(r"[.]iOS-([0-9-]+)$",key)
    if not version: continue
    os=tuple(int(n) for n in version.group(1).split("-"))
    if os<(17,):continue
    for i,d in enumerate(devices):
        if d.get("isAvailable") and d["name"].startswith("iPhone"):
            matches.append((os,-i,d["udid"]))
if not matches: sys.exit("Install the iOS Simulator runtime in Xcode Settings")
print(max(matches)[2])')"
xcrun simctl bootstatus "$device" -b
project=( -project KOOP.xcodeproj -scheme KOOP -configuration Debug -derivedDataPath "$work/build" )
xcodebuild "${project[@]}" -destination "platform=iOS Simulator,id=$device" build
app="$work/build/Build/Products/Debug-iphonesimulator/KOOP.app"
bid="$(/usr/libexec/PlistBuddy -c 'Print CFBundleIdentifier' "$app/Info.plist")"
xcrun simctl install "$device" "$app"
xcrun simctl launch --terminate-running-process "$device" "$bid" -AppleLanguages '(ko)' -AppleLocale ko_KR
# Save only the emulator's frame. Never record a personal phone or its device ID.
if [[ "${GITHUB_ACTIONS:-}" == true ]]; then
  mkdir -p "$RUNNER_TEMP/koop-screen"
  for step in 1 2 3; do
    sleep 18
    xcrun simctl io "$device" screenshot "$RUNNER_TEMP/koop-screen/start-$step.png"
  done
  xcrun simctl spawn "$device" launchctl list | grep -F "$bid"
  xcodebuild "${project[@]}" -destination 'generic/platform=iOS' CODE_SIGNING_ALLOWED=NO build
fi
