#Requires AutoHotkey v2.0
#SingleInstance Force
; Century | own Roblox Studio play-tests only
; Tune flick and delay to the wall mechanics of your own experience.
flick := 95
delay := 35
#HotIf WinActive("ahk_exe RobloxStudioBeta.exe")
F7::{
    global flick, delay
    Send("{Space}")
    MouseMove(flick, 0, 0, "R")
    Sleep(delay)
    MouseMove(-flick, 0, 0, "R")
    KeyWait("F7")
}
#HotIf
F10::ExitApp()
