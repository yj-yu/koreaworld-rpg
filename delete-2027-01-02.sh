#!/bin/bash
# Deletes 0 branches, all fully merged into main with no open PR. claude/project-thread-dbuotv (paper) is kept, as the maintainer asked. Each ref only if it still stands at the checked commit.
R=https://github.com/yj-yu/koreaworld-rpg.git
D=$(mktemp -d); cd "$D" && git init -q || exit 1
git push "$R" \
echo "part done: $?"
