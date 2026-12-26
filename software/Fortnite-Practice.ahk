#Requires AutoHotkey v2.0
#SingleInstance Force
#MaxThreadsPerHotkey 1
; Century | EDIT SUPER FAST (converted to AHK v2)
; Use only where input automation is expressly permitted.
; Bind Edit to G. F8 = one sequence, F10 = exit.
SetKeyDelay(-1, -1)
SetMouseDelay(-1)
heldG := false
heldL := false
OnExit(ReleaseInputs)

ReleaseInputs(*) {
    global heldG, heldL
    if heldG {
        SendEvent("{g up}")
        heldG := false
    }
    if heldL {
        SendEvent("{LButton up}")
        heldL := false
    }
}

#HotIf WinActive("ahk_exe FortniteClient-Win64-Shipping.exe")
F8::{
    global heldG, heldL
    try {
        heldG := true
        SendEvent("{g down}")
        Sleep(5)
        SendEvent("{g up}")
        heldG := false
        Sleep(5)
        if !WinActive("ahk_exe FortniteClient-Win64-Shipping.exe")
            return
        heldL := true
        SendEvent("{LButton down}")
        Sleep(10)
        SendEvent("{LButton up}")
        heldL := false
        Sleep(10)
        if !WinActive("ahk_exe FortniteClient-Win64-Shipping.exe")
            return
        heldG := true
        SendEvent("{g down}")
        Sleep(5)
        SendEvent("{g up}")
        heldG := false
        Sleep(5)
    } finally {
        ReleaseInputs()
        KeyWait("F8")
    }
}
#HotIf
F10::ExitApp()
