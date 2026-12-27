@echo off
chcp 65001 >nul
title KO-OP Unreal Cinematic
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0start-unreal.ps1" -Cinematic %*
pause
