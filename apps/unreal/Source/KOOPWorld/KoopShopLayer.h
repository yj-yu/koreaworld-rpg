#pragma once
#include "CoreMinimal.h"
#include "Components/InstancedStaticMeshComponent.h"
#include "Engine/AssetManager.h"
#include "Engine/StreamableManager.h"
#include "KoopShops.h"
#include "KoopWindbreaks.h"
#include <type_traits>
#include "KoopSurfaces.h"

// Untrusted frames carry only numeric rows. Package choices, including
// any artist replacements, come from the locally verified atlas.
template<class Layout>
struct TKoopFixtureLayer
{
    using FRow=typename Layout::Element;
    static constexpr bool bTree=std::is_same_v<Layout,KoopWindbreaks::Batch>;
    static constexpr uint32 Kinds=bTree ? KoopWindbreaks::Kinds : KoopShops::Kinds;
    struct FType
    {
        TSharedPtr<FJsonObject> Group;
        TSharedPtr<FStreamableHandle> Pending;
        TArray<TWeakObjectPtr<UInstancedStaticMeshComponent>> Parts;
        TArray<FRow> Last;
        bool bRequested=false,bFinished=false;

        void Request()
        {
            bRequested=true;
            TArray<FSoftObjectPath> Paths;
            auto Add=[&](const FString& Name)
            {
                if (Name.IsEmpty()) return;
                FSoftObjectPath Path(Name+TEXT(".")+FPaths::GetCleanFilename(Name));
                if (!Path.ResolveObject()) Paths.Add(MoveTemp(Path));
            };
            // Use the same preference order as LiveBatches. That loader
            // still checks the bounds and can fall back as a complete tier.
            for (const auto& V:Group->GetArrayField(TEXT("variants")))
            {
                const auto Tier=V->AsObject();
                FString Name;
                if (Tier->TryGetStringField(TEXT("package"),Name))
                {
                    if (!Name.StartsWith(TEXT("/Game/KOOP/Art/"))) continue;
                    Add(Name);
                }
                else for (const auto& Part:Tier->GetArrayField(TEXT("parts")))
                    Add(KoopSurfaces::PartPackage(*Part->AsObject()));
                break;
            }
            if (!Paths.IsEmpty()) Pending=UAssetManager::GetStreamableManager().RequestAsyncLoad(Paths);
        }

        void Set(const Layout& Rows,uint32 First,int32 Count)
        {
            const auto Bytes=Count*sizeof(FRow);
            if (Last.Num()==Count && (!Count || !FMemory::Memcmp(Last.GetData(),Rows.Bytes+First*sizeof(FRow),Bytes)))
                return;
            for (auto& Part:Parts)
            {
                auto* Batch=Part.Get();
                if (!Batch) continue;
                if (!Count)
                {
                    Batch->ClearInstances();
                    continue;
                }
                const bool bPaint=Batch->ComponentHasTag(bTree ? TEXT("Windbreak") : TEXT("ShopFinish"));
                int32 Old=Batch->GetInstanceCount();
                while (Old>Count) Batch->RemoveInstance(--Old);
                bool bDirty=false;
                for (int32 I=0;I<Count;++I)
                {
                    const auto Row=Rows.At(First+I);
                    const auto* Prior=I<Old && Last.IsValidIndex(I) ? &Last[I] : nullptr;
                    if (!Prior || !KoopFixtures::SameTransform(*Prior,Row))
                    {
                        const double Yaw=-FMath::RadiansToDegrees(FMath::Atan2(Row.S,Row.C));
                        const FTransform Pose(FRotator(0,Yaw,0),FVector(Row.North,Row.East,Row.Up),
                                              FVector(Row.Depth,Row.Width,Row.Height));
                        if (I<Old) Batch->UpdateInstanceTransform(I,Pose,false,false,true);
                        else Batch->AddInstance(Pose);
                        bDirty=true;
                    }
                    if (!bPaint) continue;
                    if constexpr (bTree)
                    {
                        if (Prior && !FMemory::Memcmp(Prior,&Row,sizeof(FRow))) continue;
                        for (int32 J=0;J<3;++J) Batch->SetCustomDataValue(I,J,Row.Tint[J],false);
                        Batch->SetCustomDataValue(I,3,Row.LocalNorth,false);
                        Batch->SetCustomDataValue(I,4,Row.LocalEast,false);
                        Batch->SetCustomDataValue(I,5,Row.Season,false);
                        Batch->SetCustomDataValue(I,6,Row.GradeNorth(),false);
                        Batch->SetCustomDataValue(I,7,Row.GradeEast(),false);
                        bDirty=true;
                    }
                    else
                    {
                        if (!Prior || Prior->Depth!=Row.Depth || Prior->Width!=Row.Width || Prior->Height!=Row.Height)
                        {
                            Batch->SetCustomDataValue(I,6,Row.Depth,false);
                            Batch->SetCustomDataValue(I,7,Row.Width,false);
                            Batch->SetCustomDataValue(I,8,Row.Height,false);
                            bDirty=true;
                        }
                        if (!Prior || !KoopShops::SameLight(*Prior,Row))
                        {
                            for (int32 J=0;J<3;++J)
                            {
                                Batch->SetCustomDataValue(I,J,Row.Tint[J],false);
                                Batch->SetCustomDataValue(I,J+3,Row.Spill[J],false);
                            }
                            bDirty=true;
                        }
                    }
                }
                if (bDirty) Batch->MarkRenderStateDirty();
            }
            Last.SetNumUninitialized(Count);
            if (Count) FMemory::Memcpy(Last.GetData(),Rows.Bytes+First*sizeof(FRow),Bytes);
        }
    };

    FType Types[Kinds];
    uint32 Registered=0;
    bool bInvalid=false;

    void Register(const TSharedPtr<FJsonObject>& Group)
    {
        double Number=0.;
        if (!Group->TryGetNumberField(bTree ? TEXT("windbreakSlot") : TEXT("shopSlot"),Number)) return;
        if (!(Number>=0. && Number<Kinds && uint32(Number)==Number) ||
            !Group->GetStringField(TEXT("id")).StartsWith(bTree ? TEXT("fixtures/windbreak-") : TEXT("fixtures/shop-")) || Types[uint32(Number)].Group)
        {
            bInvalid=true;
            return;
        }
        Types[uint32(Number)].Group=Group;
        ++Registered;
    }

    bool Ready() const { return !bInvalid && Registered==Kinds; }

    template<class Build>
    void Apply(const Layout& Rows,Build CreateParts)
    {
        if (!Ready()) return;
        uint32 First=0;
        for (uint32 K=0;K<Kinds;++K)
        {
            auto& Type=Types[K];
            uint32 End=First;
            while (End<Rows.Count && Rows.At(End).Kind==K) ++End;
            if (End!=First && !Type.bFinished)
            {
                if (!Type.bRequested) Type.Request();
                if (!Type.Pending || Type.Pending->HasLoadCompleted())
                {
                    Type.Parts=CreateParts(Type.Group);
                    Type.bFinished=true;
                    Type.Pending.Reset();
                }
            }
            if (!Type.Parts.IsEmpty()) Type.Set(Rows,First,int32(End-First));
            First=End;
        }
    }

    void Clear()
    {
        for (auto& Type:Types)
        {
            for (auto& Part:Type.Parts) if (Part.IsValid()) Part->DestroyComponent();
            Type.Pending.Reset();
            Type.Parts.Reset();
            Type.Last.Reset();
            Type.bRequested=false;
            Type.bFinished=false;
        }
    }
};

using FKoopShopLayer=TKoopFixtureLayer<KoopShops::Batch>;
using FKoopWindbreakLayer=TKoopFixtureLayer<KoopWindbreaks::Batch>;
