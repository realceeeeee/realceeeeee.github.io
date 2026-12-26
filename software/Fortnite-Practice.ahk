#Requires AutoHotkey v2.0
#SingleInstance Force
; Century | one-to-one edit key remap for permitted practice.
; G must be bound to Edit in your game settings.
; No timed actions, loops, automated edits or anti-cheat bypass.
#HotIf WinActive("ahk_exe FortniteClient-Win64-Shipping.exe")
F8::g
#HotIf
F10::ExitApp()
