#include "KoopGameMode.h"
#include "HAL/FileManager.h"
#include "HAL/PlatformTime.h"
#include "HAL/PlatformMisc.h"
#include "Misc/Paths.h"
#include "UnrealClient.h"

// A renderer check must read frames from the actual game. Use a fresh directory
// for each invocation. Waiting also allows temporal lighting to settle.
void AKoopController::RunReview()
{
    static const TCHAR* const Names[] = {
        TEXT("city"), TEXT("river"), TEXT("lamp"), TEXT("entrance"), TEXT("night"), TEXT("lab")
    };
    if (!GetPawn()) return;
    const double Now = FPlatformTime::Seconds();
    if (!ReviewPath.IsEmpty())
    {
        if (!FScreenshotRequest::IsScreenshotRequested() &&
            IFileManager::Get().FileSize(*ReviewPath) > 0)
        {
            UE_LOG(LogTemp, Display, TEXT("KOOP_FRAME_OK %s"), Names[LastView]);
            ReviewPath.Empty();
            CheckedFrames = 0;
        }
        else if (Now - ReviewStart > 60.) Fail(TEXT("No rendered PNG"));
        return;
    }

    if (CheckedFrames++ == 0)
    {
        if (++LastView == int32(UE_ARRAY_COUNT(Names)))
        {
            UE_LOG(LogTemp, Display, TEXT("KOOP_CAPTURE_OK"));
            ReviewDirectory.Empty();
            FPlatformMisc::RequestExitWithStatus(false, 0);
            return;
        }
        bShore = LastView == 1;
        bStudio = LastView == 2 || LastView == 3;
        bEntrance = LastView == 3;
        bLab = LastView == 5;
        Slot = LastView == 4 ? 39 : 25;
        Day = 0;
        if (bShore && !PrepareShore()) { Fail(TEXT("Invalid shore view")); return; }
        if (bShore) FOV(76.f);
        ResetView();
        UpdateView();
        ReviewStart = Now;
        return;
    }

    if (CheckedFrames < 30 || Now - ReviewStart < (LastView == 0 ? 5. : 2.)) return;
    ReviewPath = FPaths::Combine(ReviewDirectory, FString(Names[LastView]) + TEXT(".png"));
    ReviewStart = Now;
    FScreenshotRequest::RequestScreenshot(ReviewPath, true, false, false);
}
