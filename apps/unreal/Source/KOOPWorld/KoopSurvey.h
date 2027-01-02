#pragma once

#include "CoreMinimal.h"
#include "DynamicRHI.h"
#include "HAL/FileManager.h"
#include "HAL/PlatformMisc.h"
#include "HAL/PlatformTime.h"
#include "Misc/CommandLine.h"
#include "Misc/Paths.h"
#include "UnrealClient.h"

// A finite atlas review shares one engine process and the live tile loader.
// The launcher stages validated KWF files in order, without a controller,
// a save, or a connection to a running game. No input supplies output paths.
struct FKoopSurvey
{
    int32 Count=0, Index=0, Frames=0;
    double Start=0., Ready=0., Previous=0., Total=0., GpuTotal=0.;
    int32 GpuSamples=0;
    TArray<double> Milliseconds;
    FString Folder, Pending;

    bool Setup(bool bInspection)
    {
        FString Key;
        const TCHAR* Cmd=FCommandLine::Get();
        if (!FParse::Value(Cmd,TEXT("KoopSurvey="),Key)) return true;
        FGuid Id;
        if (!bInspection || !FGuid::ParseExact(Key,EGuidFormats::Digits,Id) ||
            !FParse::Value(Cmd,TEXT("KoopSurveyCount="),Count) || Count<1 || Count>64) return false;
        Folder=FPaths::ConvertRelativePathToFull(
            FPaths::Combine(FPaths::ProjectSavedDir(),TEXT("KOOP-Atlas"),Key));
        Start=FPlatformTime::Seconds();
        return !FPaths::DirectoryExists(Folder) && IFileManager::Get().MakeDirectory(*Folder,true);
    }

    FString Input() const
    {
        return Count ? FString::Printf(TEXT("View%02d.kwf"),Index) : FString(TEXT("Latest.kwf"));
    }

    bool Expired(double Now) const { return Count && Now-Start>120.; }

    // Return true only after the previous render has reached disk. A new
    // region must reach the active map before lighting can converge there.
    bool Advance(double Now, FIntPoint Tile, int32 Batches,int32 Signs)
    {
        if (!Count || Batches<0 || Index>=Count) return false;
        if (!Pending.IsEmpty())
        {
            if (FScreenshotRequest::IsScreenshotRequested() ||
                IFileManager::Get().FileSize(*Pending)<=0) return false;
            Milliseconds.Sort();
            const int32 N=Milliseconds.Num();
            const double P95=Milliseconds[FMath::CeilToInt(.95*N)-1];
            // A delayed Metal timestamp can wrap during scene replacement.
            // Allow a few in-flight frames. Drop the metric if aggregate GPU
            // time is inconsistent with the measured wall-time interval.
            if (GpuSamples && GpuTotal>1.5*Total)
            {
                UE_LOG(LogTemp,Warning,TEXT("KOOP_ATLAS invalid GPU interval for site %d"),Index);
                GpuSamples=0;
            }
            UE_LOG(LogTemp,Display,TEXT("KOOP_ATLAS_FRAME %d tile=%d,%d batches=%d frames=%d samples=%d meanMs=%.4f p95Ms=%.4f gpuMs=%.4f gpuSamples=%d signs=%d"),
                Index,Tile.X,Tile.Y,Batches,Frames,N,Total/N,P95,
                GpuSamples ? GpuTotal/GpuSamples : 0.,GpuSamples,Signs);
            Pending.Empty();
            Milliseconds.Reset();
            Total=GpuTotal=0.;
            GpuSamples=0;
            Start=Now;
            Frames=0;
            if (++Index<Count) return true;
            UE_LOG(LogTemp,Display,TEXT("KOOP_ATLAS_OK sites=%d"),Count);
            FPlatformMisc::RequestExitWithStatus(false,0);
            return false;
        }
        if (!Frames++) Ready=Now;
        // Discard the first 16 post-upload ticks and the screenshot tick.
        // This samples the fixed view only. The traversal benchmark remains
        // separate. Unsupported hardware returns zero GPU cycles.
        if (Frames>16)
        {
            Total+=Milliseconds.Add_GetRef((Now-Previous)*1000.);
            const auto Cycles=RHIGetGPUFrameCycles();
            if (Cycles)
            {
                GpuTotal+=FPlatformTime::ToMilliseconds(Cycles);
                ++GpuSamples;
            }
        }
        Previous=Now;
        if (Frames<50 || Now-Ready<(Index==0 ? 4. : 2.)) return false;
        Pending=FPaths::Combine(Folder,FString::Printf(TEXT("View%02d.png"),Index));
        FScreenshotRequest::RequestScreenshot(Pending,false,false,false);
        return false;
    }
};
