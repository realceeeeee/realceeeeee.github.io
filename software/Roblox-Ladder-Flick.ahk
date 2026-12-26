#Requires AutoHotkey v2.0
#SingleInstance Force
; Century | own Roblox Studio play-tests only
; Tune the relative mouse movement for your Studio camera sensitivity.
flick := 140
#HotIf WinActive("ahk_exe RobloxStudioBeta.exe")
F6::{
    global flick
    MouseMove(flick, 0, 0, "R")
    Send("{Space}")
    Sleep(60)
    MouseMove(-flick, 0, 0, "R")
    KeyWait("F6")
}
#HotIf
F10::ExitApp()
