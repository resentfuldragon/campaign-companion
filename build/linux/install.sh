#!/usr/bin/env bash
# Campaign Companion: per-user install for Linux, no sudo and no internet needed.
#
#   ./install.sh               install (or update) for your user and add an app-menu entry
#   ./install.sh --uninstall   remove it again (your saved progress is kept)
#
# It copies this folder to ~/.local/share/campaign-companion, adds a launcher at
# ~/.local/bin/campaign-companion, a menu entry and an icon. Nothing is downloaded.
set -euo pipefail

SRC="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DATA_HOME="${XDG_DATA_HOME:-$HOME/.local/share}"
APP_DIR="$DATA_HOME/campaign-companion"
BIN_DIR="$HOME/.local/bin"
LAUNCHER="$BIN_DIR/campaign-companion"
DESKTOP_FILE="$DATA_HOME/applications/campaign-companion.desktop"
ICON_FILE="$DATA_HOME/icons/hicolor/512x512/apps/campaign-companion.png"
DATA_DIR="${XDG_CONFIG_HOME:-$HOME/.config}/Campaign Companion"
MARKER="# installed by Campaign Companion install.sh"

say()  { printf '==> %s\n' "$*"; }
die()  { printf 'error: %s\n' "$*" >&2; exit 1; }

refresh_menu() {
  if command -v update-desktop-database >/dev/null 2>&1; then update-desktop-database "$DATA_HOME/applications" >/dev/null 2>&1 || true; fi
  if command -v gtk-update-icon-cache >/dev/null 2>&1; then gtk-update-icon-cache -q -t "$DATA_HOME/icons/hicolor" >/dev/null 2>&1 || true; fi
}

uninstall() {
  [ -d "$APP_DIR" ] && rm -rf "$APP_DIR"
  if [ -f "$LAUNCHER" ] && grep -qF "$MARKER" "$LAUNCHER"; then rm -f "$LAUNCHER"; fi
  if [ -f "$DESKTOP_FILE" ] && grep -qF "$MARKER" "$DESKTOP_FILE"; then rm -f "$DESKTOP_FILE"; fi
  rm -f "$ICON_FILE"
  refresh_menu
  say "Campaign Companion is removed. Your progress is kept in: $DATA_DIR"
}

install() {
  [ "$(uname -m)" = x86_64 ] || die "this build is for 64-bit x86 (x86_64); this machine is $(uname -m)"
  [ -x "$SRC/campaign-companion" ] || die "run this script from the unpacked Campaign Companion folder"
  mkdir -p "$DATA_HOME" "$BIN_DIR" "$(dirname "$DESKTOP_FILE")" "$(dirname "$ICON_FILE")"

  if [ "$SRC" != "$APP_DIR" ]; then
    say "Copying the app to $APP_DIR"
    rm -rf "$APP_DIR.new"
    cp -a "$SRC" "$APP_DIR.new"
    rm -rf "$APP_DIR"
    mv "$APP_DIR.new" "$APP_DIR"
  fi

  # Chromium's sandbox needs unprivileged user namespaces. Some systems (Ubuntu 24.04+) only allow
  # them for apps with an AppArmor profile, which a per-user install can't add; run unsandboxed there.
  # The app only ever loads its own local files and blocks all network access.
  local flags=""
  if [ "$(id -u)" = 0 ] \
     || [ "$(cat /proc/sys/kernel/apparmor_restrict_unprivileged_userns 2>/dev/null || echo 0)" = 1 ] \
     || ! { command -v unshare >/dev/null 2>&1 && unshare --user true >/dev/null 2>&1; }; then
    flags="--no-sandbox"
  fi

  cat > "$LAUNCHER" <<LAUNCH
#!/bin/sh
$MARKER
exec "$APP_DIR/campaign-companion" $flags "\$@"
LAUNCH
  chmod +x "$LAUNCHER"
  cp -f "$APP_DIR/campaign-companion.png" "$ICON_FILE"

  cat > "$DESKTOP_FILE" <<DESK
[Desktop Entry]
$MARKER
Type=Application
Name=Campaign Companion
Comment=Offline achievement, mission and playthrough tracker
Exec="$LAUNCHER" %U
Icon=campaign-companion
Terminal=false
Categories=Utility;Game;
StartupWMClass=campaign-companion
DESK
  refresh_menu

  say "Campaign Companion is installed. Open it from your app menu, or run: $LAUNCHER"
  case ":$PATH:" in *":$BIN_DIR:"*) ;; *) echo "    ($BIN_DIR is not on your PATH, so use the menu or the full path.)" ;; esac
  echo "    Your progress is saved in: $DATA_DIR"
  echo "    To remove it later: $APP_DIR/install.sh --uninstall"
}

case "${1:-}" in
  --uninstall|--remove) uninstall ;;
  ""|--install) install ;;
  -h|--help) sed -n '2,9p' "$0" | sed 's/^# \{0,1\}//' ;;
  *) die "unknown option: $1 (try --help)" ;;
esac
