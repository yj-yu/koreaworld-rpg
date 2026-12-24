@echo off
chcp 65001 >nul
title KO-OP Unreal
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0start-unreal.ps1" %*
pause
