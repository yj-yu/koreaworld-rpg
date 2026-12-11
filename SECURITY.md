# Security

The game is a static web app. No private keys are in the repository or the bundle. Keys for the offline data scripts stay in a local `.env`, which git ignores. Text from players, contributions and map links is escaped before it reaches the page, and `npm run contrib:check` rejects scripts, links and contact details in contribution files.

To report a vulnerability (XSS, multiplayer message handling, an exposed key), please use the "Report a vulnerability" button under the repository's Security tab instead of a public issue.

취약점은 공개 이슈 대신 저장소 Security 탭의 "Report a vulnerability"로 알려 주세요.
