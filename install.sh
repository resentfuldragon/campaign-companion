#!/usr/bin/env bash
# Campaign Companion installer for Linux (64-bit x86).
#
#   curl -fsSL https://raw.githubusercontent.com/resentfuldragon/campaign-companion/main/install.sh | bash
#
# Run it again at any time to update to the latest release.
#
# Options (when piping from curl, put them after `bash -s --`):
#   --user            install for your user only, no sudo (default on non-Debian/Ubuntu systems)
#   --file PATH       install a .deb or .AppImage you have already downloaded
#   --version X.Y.Z   install a specific release instead of the latest
#   --uninstall       remove the app (your saved progress is kept)
#   -h, --help        show this help
#
# On Debian, Ubuntu, Mint, Pop!_OS and other apt-based systems it installs the .deb with apt
# (asks for your password once). Everywhere else it unpacks the AppImage into
# ~/.local/share/campaign-companion and adds a menu entry, so it needs neither sudo nor FUSE.
set -euo pipefail

REPO="${CC_REPO:-resentfuldragon/campaign-companion}"
DEB_NAME="Campaign-Companion-linux-amd64.deb"
APPIMAGE_NAME="Campaign-Companion-linux-x86_64.AppImage"
PKG="campaign-companion"
DATA_HOME="${XDG_DATA_HOME:-$HOME/.local/share}"
APP_DIR="$DATA_HOME/campaign-companion"
BIN_DIR="$HOME/.local/bin"
LAUNCHER="$BIN_DIR/campaign-companion"
DESKTOP_FILE="$DATA_HOME/applications/campaign-companion.desktop"
ICON_FILE="$DATA_HOME/icons/hicolor/512x512/apps/campaign-companion.png"
DATA_DIR="${XDG_CONFIG_HOME:-$HOME/.config}/Campaign Companion"
MARKER="# installed by Campaign Companion install.sh"

if [ -t 1 ]; then B=$'\e[1m'; G=$'\e[32m'; Y=$'\e[33m'; R=$'\e[31m'; N=$'\e[0m'; else B=; G=; Y=; R=; N=; fi
say()  { printf '%s==>%s %s\n' "$B$G" "$N" "$*"; }
warn() { printf '%swarning:%s %s\n' "$B$Y" "$N" "$*" >&2; }
die()  { printf '%serror:%s %s\n' "$B$R" "$N" "$*" >&2; exit 1; }

usage() {
  cat <<'USAGE'
Campaign Companion installer for Linux (64-bit x86). Run it again any time to update.

Usage: install.sh [option]
  --user            install for your user only, no sudo (default on non-Debian/Ubuntu systems)
  --file PATH       install a .deb or .AppImage you have already downloaded
  --version X.Y.Z   install a specific release instead of the latest
  --uninstall       remove the app (your saved progress is kept)
  -h, --help        show this help

When piping from curl, pass options after `bash -s --`, for example:
  curl -fsSL https://raw.githubusercontent.com/resentfuldragon/campaign-companion/main/install.sh | bash -s -- --user
USAGE
}

TMP=""
cleanup() { if [ -n "$TMP" ]; then rm -rf "$TMP"; fi; }
trap cleanup EXIT

sudo_cmd() {
  if [ "$(id -u)" = 0 ]; then "$@"
  elif command -v sudo >/dev/null 2>&1; then sudo "$@"
  else die "this step needs root: install sudo, run the script as root, or use --user"; fi
}

download() { # url dest
  say "Downloading $(basename "$2")"
  if command -v curl >/dev/null 2>&1; then
    curl -fL --retry 3 --progress-bar -o "$2" "$1" || return 1
  elif command -v wget >/dev/null 2>&1; then
    wget -q --show-progress -O "$2" "$1" || return 1
  else
    die "curl or wget is needed to download the app"
  fi
}

fetch_release() { # asset-name dest
  if ! download "$BASE/$1" "$2"; then
    local how="bash install.sh --file ~/Downloads/$1"
    case "$1" in *.deb) how="sudo apt install ~/Downloads/$1" ;; esac
    die "could not download $1 from $BASE
       Check your internet connection. If no release is published yet, or the repository is private,
       download $1 from https://github.com/$REPO/releases (signed in), then run:
       $how"
  fi
}

has_deb_install() { command -v dpkg-query >/dev/null 2>&1 && dpkg-query -W -f='${Status}' "$PKG" 2>/dev/null | grep -q 'install ok installed'; }

remove_user_install() {
  local removed=0
  if [ -d "$APP_DIR" ]; then rm -rf "$APP_DIR"; removed=1; fi
  if [ -f "$LAUNCHER" ] && grep -qF "$MARKER" "$LAUNCHER"; then rm -f "$LAUNCHER"; removed=1; fi
  if [ -f "$DESKTOP_FILE" ] && grep -qF "$MARKER" "$DESKTOP_FILE"; then rm -f "$DESKTOP_FILE"; removed=1; fi
  rm -f "$ICON_FILE"
  if command -v update-desktop-database >/dev/null 2>&1; then update-desktop-database "$DATA_HOME/applications" >/dev/null 2>&1 || true; fi
  return $((1 - removed))
}

install_deb() { # path-to-deb
  local deb="$1"
  command -v apt-get >/dev/null 2>&1 || die "apt-get not found; use --user instead"
  # apt reads the file as an unprivileged user, so keep it somewhere world-readable.
  chmod 755 "$(dirname "$deb")"; chmod 644 "$deb"
  say "Installing with apt (it may ask for your password)"
  # Refresh the package lists first so apt can find the libraries the app needs.
  sudo_cmd apt-get update -qq || warn "apt-get update reported problems; trying the install anyway"
  sudo_cmd apt-get install -y "$deb"
  if remove_user_install; then say "Removed the older per-user copy"; fi
}

install_user() { # path-to-appimage
  local img="$1" work
  chmod +x "$img"
  work="$(dirname "$img")"
  say "Unpacking the AppImage"
  (cd "$work" && "$img" --appimage-extract >/dev/null) || die "could not unpack the AppImage"
  [ -x "$work/squashfs-root/campaign-companion" ] || die "unexpected AppImage contents"

  mkdir -p "$DATA_HOME" "$BIN_DIR" "$(dirname "$DESKTOP_FILE")" "$(dirname "$ICON_FILE")"
  rm -rf "$APP_DIR.new"; mv "$work/squashfs-root" "$APP_DIR.new"
  rm -rf "$APP_DIR"; mv "$APP_DIR.new" "$APP_DIR"

  # Chromium's sandbox needs unprivileged user namespaces. Ubuntu 24.04+ only allows them for
  # apps with an AppArmor profile (the .deb installs one); without it, run unsandboxed. The app
  # only ever loads its own local files and blocks all network access.
  local flags=""
  if [ "$(id -u)" = 0 ] \
     || [ "$(cat /proc/sys/kernel/apparmor_restrict_unprivileged_userns 2>/dev/null || echo 0)" = 1 ] \
     || ! { command -v unshare >/dev/null 2>&1 && unshare --user true >/dev/null 2>&1; }; then
    flags="--no-sandbox"
  fi

  cat > "$LAUNCHER" <<EOF
#!/bin/sh
$MARKER
exec "$APP_DIR/campaign-companion" $flags "\$@"
EOF
  chmod +x "$LAUNCHER"

  local icon_src
  for icon_src in "$APP_DIR/campaign-companion.png" "$APP_DIR/usr/share/icons/hicolor/512x512/apps/campaign-companion.png" "$APP_DIR/.DirIcon"; do
    if [ -f "$icon_src" ]; then cp -f "$icon_src" "$ICON_FILE"; break; fi
  done

  cat > "$DESKTOP_FILE" <<EOF
[Desktop Entry]
$MARKER
Type=Application
Name=Campaign Companion
Comment=Offline achievement, mission and playthrough tracker
Exec="$LAUNCHER" %U
Icon=$ICON_FILE
Terminal=false
Categories=Utility;Game;
StartupWMClass=campaign-companion
EOF
  if command -v update-desktop-database >/dev/null 2>&1; then update-desktop-database "$DATA_HOME/applications" >/dev/null 2>&1 || true; fi

  case ":$PATH:" in *":$BIN_DIR:"*) ;; *) warn "$BIN_DIR is not on your PATH; start the app from your app menu, or run $LAUNCHER" ;; esac
}

uninstall() {
  local any=0
  if has_deb_install; then
    say "Removing the $PKG package"
    sudo_cmd apt-get purge -y "$PKG" || sudo_cmd dpkg --purge "$PKG"
    any=1
  fi
  if remove_user_install; then say "Removed the per-user install"; any=1; fi
  [ "$any" = 1 ] || say "Campaign Companion is not installed"
  say "Your progress is kept in: $DATA_DIR"
  echo "    Delete that folder too if you want to remove it."
}

main() {
  local mode="" file="" version="" action="install"
  while [ $# -gt 0 ]; do
    case "$1" in
      --user|--appimage) mode="user" ;;
      --deb) mode="deb" ;;
      --file) [ $# -ge 2 ] || die "--file needs a path"; file="$2"; shift ;;
      --version) [ $# -ge 2 ] || die "--version needs a number"; version="${2#v}"; shift ;;
      --uninstall|--remove) action="uninstall" ;;
      -h|--help) usage; exit 0 ;;
      *) die "unknown option: $1 (try --help)" ;;
    esac
    shift
  done

  [ "$(uname -s)" = Linux ] || die "this installer is for Linux. Windows builds are on https://github.com/$REPO/releases"
  if [ "$action" = uninstall ]; then uninstall; exit 0; fi

  case "$(uname -m)" in x86_64|amd64) ;; *) die "only 64-bit x86 (x86_64) builds are published so far; this machine is $(uname -m)" ;; esac

  if [ -n "$version" ]; then BASE="${CC_DOWNLOAD_BASE:-https://github.com/$REPO/releases/download/v$version}"
  else BASE="${CC_DOWNLOAD_BASE:-https://github.com/$REPO/releases/latest/download}"; fi

  TMP="$(mktemp -d)"
  if [ -n "$file" ]; then
    [ -f "$file" ] || die "file not found: $file"
    case "$file" in
      *.deb) mode="deb"; cp "$file" "$TMP/$DEB_NAME" ;;
      *.AppImage|*.appimage) mode="user"; cp "$file" "$TMP/$APPIMAGE_NAME" ;;
      *) die "--file expects a .deb or .AppImage" ;;
    esac
  fi
  if [ -z "$mode" ]; then
    if command -v apt-get >/dev/null 2>&1 && command -v dpkg >/dev/null 2>&1; then mode="deb"; else mode="user"; fi
  fi

  if [ "$mode" = deb ]; then
    [ -f "$TMP/$DEB_NAME" ] || fetch_release "$DEB_NAME" "$TMP/$DEB_NAME"
    install_deb "$TMP/$DEB_NAME"
    say "${B}Campaign Companion is installed.${N} Open it from your app menu or run: campaign-companion"
  else
    if has_deb_install; then warn "the $PKG .deb package is also installed; your app menu may show two entries (remove one with --uninstall)"; fi
    [ -f "$TMP/$APPIMAGE_NAME" ] || fetch_release "$APPIMAGE_NAME" "$TMP/$APPIMAGE_NAME"
    install_user "$TMP/$APPIMAGE_NAME"
    say "${B}Campaign Companion is installed for $(id -un).${N} Open it from your app menu or run: campaign-companion"
  fi
  echo "    Your progress is saved in: $DATA_DIR"
  echo "    Run this installer again any time to update."
}

main "$@"
