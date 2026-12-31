#!/usr/bin/env bash
# Packs dist/linux-unpacked (from `electron-builder --linux dir`) into the portable
# CampaignCompanion-Linux-x86_64.tar.gz, with a no-sudo install script and the icon.
set -euo pipefail
cd "$(dirname "$0")/../.."
SRC=dist/linux-unpacked
NAME=CampaignCompanion-Linux-x86_64
[ -x "$SRC/campaign-companion" ] || { echo "missing $SRC; run electron-builder --linux dir first" >&2; exit 1; }
STAGE="$(mktemp -d)"
trap 'rm -rf "$STAGE"' EXIT
cp -a "$SRC" "$STAGE/$NAME"
cp build/linux/install.sh "$STAGE/$NAME/install.sh"
cp build/icon.png "$STAGE/$NAME/campaign-companion.png"
cat > "$STAGE/$NAME/README.txt" <<'TXT'
Campaign Companion for Linux (64-bit x86), portable build. No sudo and no internet needed.

  Install for your user, with an app-menu entry:   ./install.sh
  Or just run it from this folder:                  ./campaign-companion
    (if it closes straight away on Ubuntu 24.04 or newer, run ./campaign-companion --no-sandbox)
  Remove it again:                                  ~/.local/share/campaign-companion/install.sh --uninstall

Your progress is saved in ~/.config/Campaign Companion/ and is kept when you remove the app.
Third-party licences: THIRD-PARTY-LICENSES.txt, LICENSE.electron.txt and LICENSES.chromium.html.
TXT
# chrome-sandbox only works when owned by root with the setuid bit, which a user can't set.
rm -f "$STAGE/$NAME/chrome-sandbox"
tar -C "$STAGE" --owner=0 --group=0 -czf "dist/$NAME.tar.gz" "$NAME"
echo "built dist/$NAME.tar.gz"
