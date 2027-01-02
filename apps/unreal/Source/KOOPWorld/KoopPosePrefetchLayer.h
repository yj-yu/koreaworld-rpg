#pragma once

#include "KoopPosePrefetch.h"
#include "KoopCrowdLayer.h"
#include "KoopSurfaces.h"
#include "Engine/AssetManager.h"
#include "Engine/StaticMesh.h"
#include "Engine/StreamableManager.h"
#include "HAL/IConsoleManager.h"
#include "HAL/PlatformTime.h"
#include "Misc/PackageName.h"
#include "ProfilingDebugging/CsvProfiler.h"

CSV_DECLARE_CATEGORY_EXTERN(KoopWorld);

namespace KoopPosePrefetch
{
static TAutoConsoleVariable<int32> Mode(TEXT("r.KOOP.PosePrefetch"),0,
    TEXT("Anticipate up to 1 or 2 original citizen motion meshes per frame. 0 uses direct loading."));

struct FWindow
{
    struct FRequest
    {
        FString Id;
        FSoftObjectPath Path;
        TSharedPtr<FStreamableHandle> Handle;
        double Until;
    };
    TArray<FRequest> Loading;
    Plan Forecast;

    void Clear()
    {
        for (auto& R:Loading) R.Handle->CancelHandle();
        Loading.Reset();
        Forecast={};
        Active=false;
    }
    // Sample before LiveBatches can finish an outstanding request. Never
    // substitute the forecast mesh for the normal identity and tier checks.
    void Observe(const FString& Id) const
    {
        for (const auto& R:Loading) if (R.Id==Id)
        {
            auto* Mesh=R.Handle->HasLoadCompleted() ? Cast<UStaticMesh>(R.Path.ResolveObject()) : nullptr;
            bool bReady=Mesh && !Mesh->HasAnyFlags(RF_NeedLoad|RF_NeedPostLoad|RF_NeedPostLoadSubobjects);
#if WITH_EDITOR
            if (bReady && Mesh->IsCompiling()) bReady=false;
#endif
            if (bReady)
            {
                CSV_CUSTOM_STAT(KoopWorld,PoseReady,1,ECsvCustomStatOp::Accumulate);
            }
            else
            {
                CSV_CUSTOM_STAT(KoopWorld,PoseLate,1,ECsvCustomStatOp::Accumulate);
            }
            break;
        }
    }
    template<class CatalogType,class BatchType>
    void Pump(const KoopLayers::Frame& Layers,const KoopCrowd::FView& Crowd,
              const CatalogType& Catalog,const BatchType& Actors,bool Skip)
    {
        const int32 Limit=FMath::Clamp(Mode.GetValueOnGameThread(),0,2);
        if (!Limit || Skip || !Crowd.Ready || Layers.Base.State.Session!=Crowd.Data.Session)
        {
            if (Active) Clear();
            return;
        }
        CSV_SCOPED_TIMING_STAT(KoopWorld,PosePrefetch);
        Active=true;
        const double Now=FPlatformTime::Seconds();
        for (int32 I=Loading.Num()-1;I>=0;--I)
        {
            auto& R=Loading[I];
            if (!Actors.Contains(R.Id))
            {
                if (Now<R.Until) continue;
                R.Handle->CancelHandle();
                CSV_CUSTOM_STAT(KoopWorld,PoseExpired,1,ECsvCustomStatOp::Accumulate);
            }
            Loading.RemoveAtSwap(I,1,EAllowShrinking::No);
        }
        if (Loading.Num()>=Plan::Capacity || !Layers.Count) return;
        Forecast.Begin();
        for (uint32 I=0;I<Layers.Count;++I)
        {
            const auto G=Layers.At(I);
            if (Crowd.Shown.Contains(G.Index)) continue;
            const auto A=Layers.Base.At(G.Index);
            uint32 Row;
            const auto* Rig=Crowd.Data.Find(A.Model,Row);
            if (A.Type==1 && Rig) Forecast.Consider(uint32(Rig-Crowd.Data.Rigs.data()),Row,G.Phase);
        }
        Plan::Candidate C;
        for (int32 I=0;I<Limit && Loading.Num()<Plan::Capacity && Forecast.Take(C);++I)
        {
            const FString Id=FString::Printf(TEXT("crowd/%s_%u"),UTF8_TO_TCHAR(Crowd.Data.Rigs[C.Body].Name),C.Row);
            if (Actors.Contains(Id)) continue;
            const auto Group=Catalog.FindRef(Id);
            if (!Group) continue;
            // The ordinary single-part fallback is the only predictable
            // path. Leave all authored overrides to LiveBatches.
            const auto& Variants=Group->GetArrayField(TEXT("variants"));
            if (Variants.Num()!=1) continue;
            const auto Body=Variants[0]->AsObject();
            if (!Body || Body->HasField(TEXT("package")) || Body->GetStringField(TEXT("tier"))!=TEXT("base")) continue;
            const auto& Parts=Body->GetArrayField(TEXT("parts"));
            if (Parts.Num()!=1) continue;
            const FString Package=KoopSurfaces::PartPackage(*Parts[0]->AsObject());
            const FSoftObjectPath Path(Package+TEXT(".")+FPackageName::GetShortName(Package));
            if (Path.ResolveObject() || Loading.ContainsByPredicate([&](const FRequest& R){return R.Path==Path;}) ||
                !FPackageName::DoesPackageExist(Package)) continue;
            auto Handle=UAssetManager::GetStreamableManager().RequestAsyncLoad(Path);
            if (!Handle) continue;
            Loading.Add(FRequest{Id,Path,MoveTemp(Handle),Now+Plan::Lifetime});
            CSV_CUSTOM_STAT(KoopWorld,PoseRequests,1,ECsvCustomStatOp::Accumulate);
        }
    }
    bool Active=false;
};
}
