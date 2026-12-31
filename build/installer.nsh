; Campaign Companion: extra pages and steps for the Windows setup (NSIS, via electron-builder).
; - A "Create a desktop shortcut" checkbox (ticked by default). The Start menu shortcut is always made.
; - Silent installs (/S) create the desktop shortcut unless --no-desktop-shortcut is passed.
; electron-builder's own desktop shortcut is turned off (createDesktopShortcut: false) so this one is used.

!include nsDialogs.nsh
!include LogicLib.nsh

!ifndef BUILD_UNINSTALLER
  Var ccDesktopShortcut
  Var ccDesktopCheckbox

  !macro customInit
    StrCpy $ccDesktopShortcut "1"
    ${GetParameters} $R0
    ClearErrors
    ${GetOptions} $R0 "--no-desktop-shortcut" $R1
    ${IfNot} ${Errors}
      StrCpy $ccDesktopShortcut "0"
    ${EndIf}
  !macroend

  ; Inserted where electron-builder declares its pages, after the Modern UI is loaded.
  !macro customPageAfterChangeDir
    Page custom ccShortcutPageCreate ccShortcutPageLeave

    Function ccShortcutPageCreate
      !insertmacro MUI_HEADER_TEXT "Shortcuts" "Choose where Campaign Companion can be started from."
      nsDialogs::Create 1018
      Pop $0
      ${If} $0 == error
        Abort
      ${EndIf}
      ${NSD_CreateLabel} 0 0 100% 24u "A shortcut is always added to the Start menu."
      Pop $0
      ${NSD_CreateCheckbox} 0 30u 100% 12u "Create a &desktop shortcut"
      Pop $ccDesktopCheckbox
      ${If} $ccDesktopShortcut == "1"
        ${NSD_Check} $ccDesktopCheckbox
      ${EndIf}
      nsDialogs::Show
    FunctionEnd

    Function ccShortcutPageLeave
      ${NSD_GetState} $ccDesktopCheckbox $0
      ${If} $0 == ${BST_CHECKED}
        StrCpy $ccDesktopShortcut "1"
      ${Else}
        StrCpy $ccDesktopShortcut "0"
      ${EndIf}
    FunctionEnd
  !macroend

  !macro customInstall
    ${If} $ccDesktopShortcut == "1"
      CreateShortCut "$DESKTOP\${SHORTCUT_NAME}.lnk" "$INSTDIR\${APP_EXECUTABLE_FILENAME}" "" "$INSTDIR\${APP_EXECUTABLE_FILENAME}" 0 "" "" "${APP_DESCRIPTION}"
      ClearErrors
      WinShell::SetLnkAUMI "$DESKTOP\${SHORTCUT_NAME}.lnk" "${APP_ID}"
    ${Else}
      Delete "$DESKTOP\${SHORTCUT_NAME}.lnk"
    ${EndIf}
    System::Call 'Shell32::SHChangeNotify(i 0x8000000, i 0, i 0, i 0)'
  !macroend
!endif

!macro customUnInstall
  ; Keep the shortcut when the uninstaller runs as part of an update.
  ${ifNot} ${isUpdated}
    WinShell::UninstShortcut "$DESKTOP\${SHORTCUT_NAME}.lnk"
    Delete "$DESKTOP\${SHORTCUT_NAME}.lnk"
  ${endIf}
!macroend
