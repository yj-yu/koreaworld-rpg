# Prepares and opens the Unreal version of KO-OP on Windows 10 or 11.
# start-unreal.cmd runs this. Nothing is installed or downloaded before you agree.
param([switch]$Check,[string]$Folder=(Join-Path $HOME 'KO-OP'),[string]$Engine=$env:UE_ROOT,[switch]$Cinematic,
  [ValidatePattern('^[0-9a-f]{40}$')][string]$FirstRevision,
  [ValidatePattern('^[A-Za-z0-9][A-Za-z0-9_-]*$')][string]$Place,
  [ValidateSet('clear','rain','snow','ice')][string]$Weather,
  [ValidatePattern('^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?(Z|[-+]\d{2}:\d{2})$')][string]$At,
  [ValidatePattern('^[a-z0-9가-힣][a-z0-9가-힣_-]{0,39}$')][string]$Slot,[switch]$Base,[switch]$Direct)
$ErrorActionPreference='Stop'
$source='https://github.com/yj-yu/koreaworld-rpg.git'

function Say($korean,$english,$colour='Gray') {
  Write-Host $korean -ForegroundColor $colour
  Write-Host ('  '+$english) -ForegroundColor DarkGray
}
function Agree($korean,$english) {
  Say $korean $english 'Yellow'
  return (Read-Host '  [Y/N]') -match '^\s*[yY]'
}
function Run($exe,[string[]]$list) {
  & $exe @list
  if ($LASTEXITCODE -ne 0) { throw "$exe $($list[0]) ($LASTEXITCODE)" }
}
# A new installation is on the PATH of new windows only.
function Update-Path {
  $env:Path=(@([Environment]::GetEnvironmentVariable('Path','Machine'),[Environment]::GetEnvironmentVariable('Path','User'),$env:Path) |
    Where-Object { $_ }) -join ';'
}
function Read-Version($exe,[string[]]$list) {
  if (-not (Get-Command $exe -ErrorAction SilentlyContinue)) { return $null }
  try { $text=(& $exe @list 2>$null | Out-String) } catch { return $null }
  if ($text -match '(\d+)\.(\d+)(?:\.(\d+))?') { return [version]('{0}.{1}.{2}' -f $Matches[1],$Matches[2],[int]$Matches[3]) }
}
# python.exe of a bare Windows only opens the Store, so ask for a version.
function Find-Python {
  foreach ($try in @(@('python'),@('py','-3'))) {
    $rest=@($try | Select-Object -Skip 1)
    $found=Read-Version $try[0] ($rest+'--version')
    if ($found -ge [version]'3.10') { return (& $try[0] @($rest+@('-c','import sys;print(sys.executable)')) | Out-String).Trim() }
  }
}
function Find-Compiler {
  $where=Join-Path ${env:ProgramFiles(x86)} 'Microsoft Visual Studio\Installer\vswhere.exe'
  if (-not (Test-Path $where)) { return $null }
  $path=& $where -latest -products * -version '[17.8,)' -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath
  return ($path | Select-Object -First 1)
}
function Read-Engine($root) {
  $file=Join-Path $root 'Engine/Build/Build.version'
  if (-not (Test-Path $file) -or -not (Test-Path (Join-Path $root 'Engine/Binaries/Win64/UnrealEditor.exe'))) { return $null }
  $v=Get-Content $file -Raw -Encoding UTF8 | ConvertFrom-Json
  return [version]('{0}.{1}.{2}' -f $v.MajorVersion,$v.MinorVersion,$v.PatchVersion)
}
# The launcher lists engines on any drive.
function Find-Engine($chosen) {
  $roots=@()
  if ($chosen) { $roots+=$chosen } else {
    $list=Join-Path $env:ProgramData 'Epic/UnrealEngineLauncher/LauncherInstalled.dat'
    if (Test-Path $list) {
      $roots+=(Get-Content $list -Raw -Encoding UTF8 | ConvertFrom-Json).InstallationList |
        Where-Object { $_.AppName -match '^UE_5' } | ForEach-Object { $_.InstallLocation }
    }
    $usual=Join-Path $env:ProgramFiles 'Epic Games'
    if (Test-Path $usual) { $roots+=Get-ChildItem $usual -Directory -Filter 'UE_5*' | ForEach-Object { $_.FullName } }
  }
  $best=$null
  foreach ($root in $roots) {
    $v=Read-Engine $root
    if ($v -and $v.Major -eq 5 -and $v.Minor -ge 6 -and (-not $best -or $v -gt $best.version)) { $best=@{root=$root;version=$v} }
  }
  return $best
}
function Get-State {
  $node=Read-Version 'node' @('--version')
  @{
    git=Read-Version 'git' @('--version')
    node=$(if ($node -ge [version]'22.18') { $node })
    python=Find-Python
    compiler=Find-Compiler
    engine=Find-Engine $Engine
  }
}
function Show-State($s) {
  $names=[ordered]@{git='Git';node='Node.js 22.18+';python='Python 3.10+';compiler='Visual Studio 2022 C++';engine='Unreal Engine 5.6+'}
  foreach ($key in $names.Keys) {
    $value=$s[$key]
    if ($value -is [hashtable]) { $value="$($value.version)  $($value.root)" }
    if ($value) { Write-Host ('  [O] {0,-24} {1}' -f $names[$key],$value) -ForegroundColor Green }
    else { Write-Host ('  [ ] {0,-24} 없음 / missing' -f $names[$key]) -ForegroundColor Yellow }
  }
}
function Install-Missing($s) {
  $packs=[ordered]@{git='Git.Git';node='OpenJS.NodeJS.22';python='Python.Python.3.12';compiler='Microsoft.VisualStudio.2022.BuildTools'}
  $need=@($packs.Keys | Where-Object { -not $s[$_] })
  if (-not $need.Count) { return }
  if (-not (Get-Command winget -ErrorAction SilentlyContinue)) {
    throw '위의 빠진 프로그램을 직접 설치한 뒤 다시 실행하세요. / Install the missing programs above, then run this again.'
  }
  if (-not (Agree "빠진 프로그램을 설치할까요? $($need -join ', ') (Visual Studio 도구는 수 GB이고 관리자 확인 창이 뜹니다)" `
    'Install the missing programs? The Visual Studio tools take several GB and ask for administrator approval.')) { throw '설치하지 않았습니다. / Nothing installed.' }
  foreach ($key in $need) {
    $list=@('install','--id',$packs[$key],'--exact','--source','winget')
    if ($key -eq 'compiler') {
      $list+=@('--override','--passive --wait --norestart --add Microsoft.VisualStudio.Workload.VCTools --add Microsoft.VisualStudio.Workload.ManagedDesktopBuildTools --add Microsoft.VisualStudio.Component.VC.14.44.17.14.x86.x64 --add Microsoft.VisualStudio.Component.Windows11SDK.26100 --add Microsoft.Net.Component.4.6.2.TargetingPack --includeRecommended')
    }
    # winget also reports a needed restart with a code, so look at the result instead.
    & winget @list
  }
  Update-Path
}
function Get-Game {
  $game=Join-Path $Folder 'koreaworld-rpg'
  if (Test-Path (Join-Path $game '.git')) {
    # Never touch files or commits somebody has made here.
    $mine=(& git -C $game status --porcelain --untracked-files=no) -or
      ((& git -C $game rev-parse HEAD) -ne (& git -C $game rev-parse refs/remotes/origin/main))
    if ($mine) {
      Say '이 폴더에 고친 내용이 있어 새 버전을 받지 않고 그대로 엽니다.' 'This folder has your own changes, so it opens as it is without an update.' 'Yellow'
    } else {
      & git -C $game fetch --depth 1 origin '+refs/heads/main:refs/remotes/origin/main'
      if ($LASTEXITCODE -eq 0) { Run 'git' @('-C',$game,'reset','--hard','refs/remotes/origin/main') }
      else { Say '새 버전을 받지 못해 지금 있는 버전으로 엽니다.' 'No update received. Opening the version you have.' 'Yellow' }
    }
  } elseif (Test-Path $game) { throw "$game 폴더가 이미 있습니다. 옮긴 뒤 다시 실행하세요. / This folder already exists. Move it and run this again." }
  else {
    New-Item -ItemType Directory -Force $Folder | Out-Null
    Run 'git' @('-c','core.longpaths=true','clone','--depth','1','--config','core.autocrlf=false','--config','core.longpaths=true',$source,$game)
  }
  return $game
}

function Confirm-Checkout($game) {
  foreach ($item in @('package-lock.json','tools/pc/develop.mjs','apps/unreal/BuildTools/cinematic.json')) {
    if (-not (Test-Path -LiteralPath (Join-Path $game $item) -PathType Leaf)) {
      throw "이 폴더에 실사판 원본이 없습니다. 기존 파일은 그대로 둡니다. / No cinematic checkout at $game. Existing files were left alone."
    }
  }
}

# Only a separately downloaded starter specifies a pinned first revision.
# Do not fetch, switch branches or update an existing checkout in this path.
function New-CinematicCheckout($game) {
  if (Test-Path -LiteralPath $game) { throw "이미 있는 폴더입니다. / Folder already exists. $game" }
  Say "$game 에 원본을 처음 받습니다." "First download from $source at $FirstRevision" 'Cyan'
  if (-not (Agree '약 4 GB의 원본을 Git으로 받을까요? 엔진과 빌드 공간은 별도입니다.' 'Download about 4 GB with Git? The engine and build require additional space.')) { return }
  New-Item -ItemType Directory -Path $game -ErrorAction Stop | Out-Null
  Run 'git' @('-C',$game,'init','--quiet')
  Run 'git' @('-C',$game,'config','core.longpaths','true')
  Run 'git' @('-C',$game,'config','core.autocrlf','false')
  Run 'git' @('-C',$game,'remote','add','origin',$source)
  Run 'git' @('-C',$game,'fetch','--no-tags','--depth','1','origin',$FirstRevision)
  Run 'git' @('-C',$game,'checkout','-b','pc-cinematic',$FirstRevision)
  if ((& git -C $game rev-parse HEAD) -ne $FirstRevision) { throw '원본 버전이 다릅니다. / Unexpected checkout revision.' }
  Confirm-Checkout $game
  return $true
}

try {
  Say 'KO-OP 언리얼 PC판을 준비합니다.' 'Preparing the Unreal version of KO-OP.' 'Cyan'
  if (($Direct -or $Place -or $Slot -or $Base -or $FirstRevision -or $Weather -or $At) -and -not $Cinematic) { throw 'Use start-cinematic.cmd for direct play.' }
  if (($Place -or $At) -and $Slot) { throw '저장 기록에 장소와 시각이 있습니다. / The saved trip supplies both place and time.' }
  if ($At) { [void][DateTimeOffset]::Parse($At,[Globalization.CultureInfo]::InvariantCulture) }
  # Normal cinematic play always uses this checkout and its optional packs.
  $first=$false
  if ($Cinematic) {
    $game=[System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\..\..'))
    if ($FirstRevision -and -not (Test-Path -LiteralPath (Join-Path $game 'apps/unreal/KOOPWorld.uproject'))) {
      $game=$ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($Folder)
      if (-not (Test-Path -LiteralPath (Join-Path $game 'package-lock.json')) -and -not (Test-Path -LiteralPath (Join-Path $game '.git'))) {
        $game=Join-Path $game 'koreaworld-rpg'
      }
      $first=-not (Test-Path -LiteralPath $game)
    }
    if (-not $first) {
      Confirm-Checkout $game
      Say "현재 게임 원본을 사용합니다. $game" 'Using this checkout for the game and PC models.' 'Cyan'
    }
  }
  $state=Get-State
  Show-State $state
  if ($Check) { return }
  Install-Missing $state
  $state=Get-State
  $left=@('git','node','python','compiler' | Where-Object { -not $state[$_] })
  if ($left.Count) {
    Show-State $state
    throw "아직 없습니다: $($left -join ', '). 컴퓨터를 다시 시작한 뒤 이 파일을 다시 실행하세요. / Still missing. Restart the computer and run this again."
  }
  if (-not $state.engine) {
    Say '언리얼 엔진만 직접 설치하면 됩니다. Epic Games 계정이 필요합니다.' 'Only Unreal Engine is left. It needs your Epic Games account.' 'Yellow'
    Say '1. 열리는 페이지에서 Epic Games Launcher를 설치하고 로그인합니다.' 'Install the Epic Games Launcher from the page that opens and sign in.'
    Say '2. Unreal Engine > 라이브러리에서 5.8을 설치합니다. 수십 GB입니다.' 'Under Unreal Engine > Library install 5.8. It takes tens of GB.'
    Say '3. 이 파일을 다시 실행합니다.' 'Run this file again.'
    Start-Process 'https://www.unrealengine.com/download'
    return
  }
  if ($Cinematic) {
    if ($first -and -not (New-CinematicCheckout $game)) { return }
    $Direct=$Direct -or $Place -or $Weather -or $At
    if ($Direct) {
      if (-not $Slot -and -not $Place) { $Place='songdo-campustown-rise-a' }
      Say '자유 이동은 도보, 운전과 비행을 지원합니다.' 'Free travel supports walking, driving and flight.' 'Cyan'
    } else {
      Say '게임에서 시작을 누르면 언리얼 화면이 열립니다. F8로 원래 게임과 오갑니다.' `
        'Start in the game, then switch between Unreal and the original game with F8.' 'Cyan'
    }
    if (-not (Agree '현재 폴더에서 필요한 도구와 모델을 준비하고 실사 설정으로 열까요?' `
      'Prepare dependencies and models in this checkout and launch cinematic graphics?')) { return }
  } else {
    $free=[math]::Round((Get-Item $HOME).PSDrive.Free/1GB)
    if (-not (Agree "게임 원본(약 4 GB)을 $Folder 에 받고 언리얼로 빌드할까요? 남은 공간 $free GB, 40 GB 이상을 권합니다. 처음에는 오래 걸립니다." `
      'Download the game source (about 4 GB) and build it? 40 GB free is advised. The first time takes long.')) { return }
    $game=@(Get-Game)[-1]
  }
  $env:PYTHON=$state.python
  $env:UE_ROOT=$state.engine.root
  Push-Location -LiteralPath $game
  try {
    if (-not $Cinematic -or -not (Test-Path -LiteralPath 'node_modules')) {
      Run 'npm.cmd' @('ci','--no-audit','--no-fund')
    }
    if (-not $Cinematic -or -not $env:CHROME_PATH) {
      Run 'npx.cmd' @('--no-install','playwright','install','chromium')
    }
    $launch=@('run','pc:dev')
    if ($Cinematic) {
      $mode=if ($Direct) { '--direct' } else { '--paired' }
      $launch+=@('--',$mode,'--graphics','cinematic')
      if ($Base) { $launch+='--base' }
      if ($Weather) { $launch+=@('--weather',$Weather.ToLowerInvariant()) }
      if ($At) { $launch+=@('--at',$At) }
      if ($Slot) {
        $launch+=@('--slot',$Slot)
        Say "로컬 기록 이어하기  $Slot" "Resume local trip  $Slot" 'Cyan'
      } elseif ($Direct) {
        $launch+=@('--place',$Place)
        Say "저장하지 않는 자유 이동  $Place" "Temporary free play  $Place" 'Cyan'
      }
      Say 'WASD 이동 / 마우스 시점 / F 승하차 / G 비행 슈트 / 비행 중 Space 상승, Ctrl 하강' `
        'WASD to move, mouse to look, F to drive or exit, G for flight. Space to rise, Ctrl to descend.' 'Cyan'
    } else {
      Say '게임 창과 언리얼 창이 함께 열립니다. 게임 창에서 시작을 누르고, 언리얼 창에서 WASD와 마우스로 움직입니다. G는 비행 슈트, F는 차입니다.' `
        'The game window and the Unreal window open together. Press Start in the first, then move in the second with WASD and the mouse. G is the flight suit, F a car.' 'Cyan'
    }
    Run 'npm.cmd' $launch
  } finally { Pop-Location }
} catch {
  Write-Host ''
  Write-Host ('멈췄습니다 / Stopped: '+$_.Exception.Message) -ForegroundColor Red
  Say '이 창의 글을 복사해 스레드에 붙여 주시면 고치겠습니다.' 'Copy the text of this window into the thread and we will fix it.'
  exit 1
}
