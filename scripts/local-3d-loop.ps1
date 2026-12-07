<#
.SYNOPSIS
    Seoul World RPG — 로컬 Herdr(Claude Code + Codex) 3D 에셋 자율 반복 루프

.DESCRIPTION
    전용 브랜치(기본: feat/auto-3d-assets)에서 docs/ralph/ASSETS-QUEUE.md의 [ ] 항목을
    1회차당 1건씩 Claude Code가 구현 -> Codex가 레드팀 리뷰/수정 ->
    npm run build + audit-conflicts + npm run perf 게이트 전부 통과 시에만 커밋·푸시합니다.

.EXAMPLE
    # 1회만 테스트 실행 (권장 첫 실행)
    .\scripts\local-3d-loop.ps1 -MaxRounds 1

.EXAMPLE
    # Herdr 안에서 무한 자동 루프 (회차 간 10분 휴식, 구독 한도 보호)
    .\scripts\local-3d-loop.ps1 -SleepSeconds 600
#>

param(
    [string]$Branch = "feat/auto-3d-assets",
    [string]$QueueFile = "docs/ralph/ASSETS-QUEUE.md",
    [string]$TaskPrefix = "A",
    [int]$SleepSeconds = 600,
    [int]$MaxTurns = 45,
    [int]$MaxRounds = 0,
    [switch]$SkipPerf
)

$ErrorActionPreference = "Continue"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$OutputEncoding = [System.Text.Encoding]::UTF8

$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
Set-Location $RepoRoot

$safeBranch = ($Branch -replace '[^a-zA-Z0-9_-]', '_')
$LogFile = Join-Path $env:TEMP "seoulworld-loop-$safeBranch.log"
function Write-Log {
    param([string]$Message, [string]$Color = "Gray")
    $ts = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
    $line = "[$ts] $Message"
    Write-Host $line -ForegroundColor $Color
    Add-Content -Path $LogFile -Value $line -Encoding UTF8
}

# 0. 필수 CLI 및 git 작성자 점검
foreach ($cmd in @("git", "npm", "node", "claude", "codex")) {
    if (-not (Get-Command $cmd -ErrorAction SilentlyContinue)) {
        Write-Log "필수 명령어 '$cmd'를 찾을 수 없습니다. PATH를 확인하세요." "Red"
        exit 1
    }
}
$gitName = (git config user.name)
$gitEmail = (git config user.email)
if (-not $gitName -or -not $gitEmail) {
    Write-Log "git user.name / user.email이 설정되지 않았습니다. 먼저 아래를 실행하세요:" "Red"
    Write-Log '  git config --global user.name "Your Name"' "Yellow"
    Write-Log '  git config --global user.email "you@example.com"' "Yellow"
    exit 1
}

Write-Log "=== Seoul World RPG Auto-Loop 시작 (branch=$Branch, queue=$QueueFile, sleep=${SleepSeconds}s, maxTurns=$MaxTurns, maxRounds=$MaxRounds) ===" "Cyan"
Write-Log "로그 파일: $LogFile" "DarkGray"

# 전용 브랜치 초기화 (기존 로컬 커밋 보존)
git fetch origin
if ($LASTEXITCODE -ne 0) { exit 1 }
git show-ref --verify --quiet "refs/remotes/origin/$Branch"
$remoteExists = $LASTEXITCODE -eq 0
git show-ref --verify --quiet "refs/heads/$Branch"
if ($LASTEXITCODE -eq 0) {
    git switch $Branch
} elseif ($remoteExists) {
    git switch --track -c $Branch "origin/$Branch"
} else {
    git switch -c $Branch origin/main
}
if ($LASTEXITCODE -ne 0) { exit 1 }
if ($remoteExists) {
    git merge --ff-only "origin/$Branch"
    if ($LASTEXITCODE -ne 0) {
        Write-Log "원격 작업 브랜치와 동기화 실패. 로컬 브랜치는 보존됨." "Red"
        exit 1
    }
}

$Round = 0
while ($true) {
    $Round++
    if ($MaxRounds -gt 0 -and $Round -gt $MaxRounds) {
        Write-Log "지정된 MaxRounds($MaxRounds) 완료. 루프 종료." "Green"
        break
    }

    Write-Log "----- [Round $Round] 시작 -----" "Cyan"

    # 최신 main 반영 (기존 브랜치와 병합 이력 보존)
    git fetch origin main
    if ($LASTEXITCODE -ne 0) { exit 1 }
    git merge --no-edit origin/main
    if ($LASTEXITCODE -ne 0) {
        git rev-parse --verify --quiet MERGE_HEAD | Out-Null
        if ($LASTEXITCODE -ne 0) {
            Write-Log "origin/main 병합 실패. 작업 트리를 확인하세요." "Red"
            exit 1
        }
        # 루프 정지 금지: 충돌 병합은 중단하고 이번 회차는 현재 브랜치 기준으로 진행 (main 통합은 오케스트레이터가 sw-integrate에서 처리)
        git merge --abort
        if ($LASTEXITCODE -ne 0) {
            Write-Log "origin/main 병합 중단 실패. 병합 상태를 확인하세요." "Red"
            exit 1
        }
        Write-Log "origin/main 병합 충돌을 정리했습니다. 현재 브랜치로 계속 진행합니다." "Yellow"
    }

    # 남은 [ ] 작업 확인 (비어 있으면 종료하지 않고 클라우드 보충을 기다리며 대기)
    $queuePath = Join-Path $RepoRoot $QueueFile
    if (-not (Test-Path $queuePath)) {
        Write-Log "$QueueFile 파일이 없습니다." "Red"
        break
    }
    $taskPattern = "^\- \[ \] \*\*$TaskPrefix\d+\*\*"
    $pending = Select-String -Path $queuePath -Pattern $taskPattern
    if (-not $pending) {
        Write-Log "현재 대기 중인 [ ] 작업이 없습니다($QueueFile). origin/main 보충 대기 (${SleepSeconds}초)..." "Yellow"
        Start-Sleep -Seconds $SleepSeconds
        continue
    }
    $nextTaskLine = ($pending | Select-Object -First 1).Line.Trim()
    $taskId = [regex]::Match($nextTaskLine, "\*\*($TaskPrefix\d+)\*\*").Groups[1].Value
    Write-Log "다음 대상 작업: $nextTaskLine" "Yellow"

    $BeforeSha = (git rev-parse HEAD).Trim()

    # 1) Claude Code: 3D 에셋/극사실화 구현
    $ClaudePrompt = @"
CLAUDE.md, docs/ASSETS.md, $QueueFile 를 읽고 최상위 대기 항목 1건만 극사실 품질로 완결하라:
대상: $nextTaskLine

필수 규칙:
1. $QueueFile 의 담당 범위와 중복 방지 규칙을 엄수하라. 다른 병렬 브랜치 담당 파일은 건드리지 마라.
2. 새 히어로 랜드마크 추가 시 src/districts.js의 SEOUL_HERO_LANDMARKS에도 등록하고, 기존 청크 건물과 겹치면 node scripts/audit-conflicts.mjs --fix로 겹침 0건을 맞춰라.
3. 기존 7-PBR-버킷 공유 패턴 또는 InstancedMesh를 재사용해 Draw Calls < 220 (모바일 < 120), 초기 청크 < 8MB를 유지하라.
4. 외부 텍스처/GLB를 추가할 경우 검증된 CC0 소스만 사용하고 docs/ASSETS.md에 URL, 라이선스, 용량, SHA-256을 반드시 기록하라.
5. 지반 밀착(heightAt / DEM 기준), Cutaway/TOD 야간 연동, dispose() 메모리 해제 누수 0을 지켜라.
6. 구현 후 npm run build 및 node scripts/audit-conflicts.mjs가 통과하는지 확인하고, $QueueFile 에서 해당 항목을 [x]로 갱신하고 진행 로그 1줄을 추가하라.
7. git commit 및 git push는 바깥 스크립트가 처리하므로 실행하지 말고 작업 트리에 변경만 남겨라.
"@

    Write-Log "[1/3] Claude Code 구현 시작..." "Cyan"
    claude -p $ClaudePrompt --permission-mode auto --max-turns $MaxTurns
    $claudeExit = $LASTEXITCODE
    Write-Log "[1/3] Claude Code 종료 (exit=$claudeExit)" "DarkCyan"

    $AfterSha = (git rev-parse HEAD).Trim()
    $dirty = git status --porcelain

    if (-not $dirty -and ($AfterSha -eq $BeforeSha)) {
        Write-Log "[Round $Round] 변경 사항 없음 -> 다음 회차까지 대기" "Yellow"
    } else {
        # 2) Codex: 독립 레드팀 리뷰 및 결함 직접 수정
        $CodexPrompt = @"
현재 저장소의 변경 사항(git diff 및 $BeforeSha..HEAD)을 3D 에셋·중복·성능·라이선스 관점으로 레드팀 리뷰하라.
점검 항목:
1. 기구축 랜드마크(SEOUL_HERO_LANDMARKS)·캠퍼스(src/zones.js)·타임머신 성문·기존 청크 건물과의 중복/겹침 여부
2. Draw Calls 증가(7-PBR-버킷 공유 위반, 불필요한 개별 Mesh/Material 생성)
3. geometry/material/texture.dispose() 누락으로 인한 메모리 누수
4. 좌표/높이 오류, 지면 부양/파묻힘
5. 외부 에셋 추가 시 docs/ASSETS.md의 CC0 라이선스 및 SHA-256 누락
결함이 있으면 직접 수정하라. git commit/push는 실행하지 마라.
"@
        Write-Log "[2/3] Codex 레드팀 리뷰 시작..." "Cyan"
        codex exec --sandbox workspace-write $CodexPrompt
        $codexExit = $LASTEXITCODE
        Write-Log "[2/3] Codex 종료 (exit=$codexExit)" "DarkCyan"
        if ($codexExit -ne 0) {
            Write-Log "[Round $Round / $taskId] 레드팀 리뷰 실패. 작업 트리를 보존하고 중단합니다." "Red"
            exit 1
        }
        if (-not (Select-String -Path $queuePath -Pattern "^- \[x\] \*\*$taskId\*\*" -Quiet)) {
            Write-Log "[Round $Round / $taskId] 큐에 완료 표시가 없습니다. 작업 트리를 보존하고 중단합니다." "Red"
            exit 1
        }

        # 3) 하드 검증 게이트 (모두 통과해야만 커밋·푸시)
        Write-Log "[3/3] 검증 게이트 실행 (build + audit-conflicts + perf)..." "Cyan"

        npm run build
        $okBuild = ($LASTEXITCODE -eq 0)

        node scripts/audit-conflicts.mjs
        $okAudit = ($LASTEXITCODE -eq 0)

        $okPerf = $true
        if (-not $SkipPerf) {
            npm run perf
            $okPerf = ($LASTEXITCODE -eq 0)
            if (-not $okPerf) {
                # 타이밍 단언은 머신 부하(동시 헤드리스 실행)로 간헐 실패 → 1회 재측정 후 판정
                Write-Log "perf 실패 -> 부하성 간헐 실패 여부 확인 위해 1회 재측정" "Yellow"
                npm run perf
                $okPerf = ($LASTEXITCODE -eq 0)
            }
        }

        Write-Log "게이트 결과: build=$okBuild, audit=$okAudit, perf=$okPerf" "Yellow"

        if ($okBuild -and $okAudit -and $okPerf) {
            $commitOk = $true
            if (git status --porcelain) {
                git add -A
                git commit -m "feat(3d-assets): [$taskId] 로컬 Claude+Codex 자동 루프 검증 통과"
                $commitOk = ($LASTEXITCODE -eq 0)
            }
            if (-not $commitOk) {
                Write-Log "[Round $Round / $taskId] git commit 실패 -> 중단 (작업 트리는 보존됨)" "Red"
                break
            }
            git push -u origin $Branch
            if ($LASTEXITCODE -ne 0) {
                Write-Log "일반 push 실패 -> --force-with-lease 시도" "Yellow"
                git push -u origin $Branch --force-with-lease
            }
            if ($LASTEXITCODE -eq 0) {
                Write-Log "[Round $Round / $taskId] PASS & PUSHED to $Branch" "Green"
            } else {
                Write-Log "[Round $Round / $taskId] git push 실패 (exit=$LASTEXITCODE)" "Red"
            }
        } else {
            # 작업 폐기 금지: 커밋분은 백업 브랜치, 미커밋분(추적+미추적)은 stash로 보존한 뒤 롤백
            $stamp = Get-Date -Format "yyyyMMdd-HHmmss"
            $tag = if ($nextTaskLine -match "\*\*($TaskPrefix\d+)\*\*") { $Matches[1] } else { "R$Round" }
            $headNow = (git rev-parse HEAD).Trim()
            if ($headNow -ne $BeforeSha) { git branch "loop-rollback/$tag-$stamp" $headNow | Out-Null }
            if (git status --porcelain) { git stash push -u -m "loop-rollback $tag $stamp (build=$okBuild audit=$okAudit perf=$okPerf)" | Out-Null }
            Write-Log "[Round $Round] 게이트 실패 -> 작업 보존(stash/branch loop-rollback $tag-$stamp) 후 $BeforeSha 로 롤백" "Red"
            git reset --hard $BeforeSha
        }
    }

    if ($MaxRounds -gt 0 -and $Round -ge $MaxRounds) {
        Write-Log "지정된 MaxRounds($MaxRounds) 완료. 루프 종료." "Green"
        break
    }

    Write-Log "구독 한도 보호를 위해 ${SleepSeconds}초 대기 중... (중단: Ctrl+C)" "DarkGray"
    Start-Sleep -Seconds $SleepSeconds
}
