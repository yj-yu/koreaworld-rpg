#pragma once

#include "KoopSkyline.h"
#include "KoopSurfaces.h"
#include "Dom/JsonObject.h"
#include "UObject/SoftObjectPath.h"
#include "GameFramework/Actor.h"
#include "HAL/IConsoleManager.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "Misc/PackageName.h"
#include "Misc/Paths.h"
#include "ProceduralMeshComponent.h"

namespace KoopSkyline
{
static TAutoConsoleVariable<int32> Enabled(TEXT("r.KOOP.Skyline"),1,
    TEXT("Show the original roof and facade lamps in cinematic development play. 0 hides them."));

using FStrip=TSharedPtr<FProcMeshSection,ESPMode::ThreadSafe>;

// Runs with the region reader. The original placement owns the height.
// Reject an incomplete strip before it can displace any other group.
inline FStrip Geometry(const FJsonObject& Row,const FVector& Anchor,int32& Remaining)
{
    const TArray<TSharedPtr<FJsonValue>>* Lines=nullptr;
    if (!Row.TryGetArrayField(TEXT("skyline"),Lines) || !Lines || Lines->IsEmpty() ||
        Lines->Num()>SiteLimit || Lines->Num()>Remaining ||
        Anchor.GetAbsMax()>1000000.) return {};
    auto Section=MakeShared<FProcMeshSection,ESPMode::ThreadSafe>();
    Section->ProcVertexBuffer.Reserve(4*Lines->Num());
    Section->ProcIndexBuffer.Reserve(6*Lines->Num());
    constexpr uint32 Order[]={0,1,2,0,2,3};
    for (const auto& Line:*Lines)
    {
        const TArray<TSharedPtr<FJsonValue>>* Columns=nullptr;
        if (!Line || !Line->TryGetArray(Columns) || !Columns || Columns->Num()!=8) return {};
        double Values[8];
        for (int32 I=0;I<8;++I)
        {
            const auto& Item=(*Columns)[I];
            if (!Item || Item->Type!=EJson::Number || !Item->TryGetNumber(Values[I])) return {};
        }
        Beam Lamp;
        if (!Lamp.Open(Values)) return {};
        const uint32 Start=Section->ProcVertexBuffer.Num();
        const auto C=Lamp.Colour;
        for (int32 J=0;J<4;++J)
        {
            auto& V=Section->ProcVertexBuffer.AddDefaulted_GetRef();
            const bool Tip=J==1 || J==2;
            const Point& P=Tip ? Lamp.B : Lamp.A;
            V.Position=Anchor+FVector(P.North,P.East,P.Up);
            V.Color=FColor(uint8(C>>16),uint8(C>>8),uint8(C),255);
            V.Normal=FVector::UpVector;
            V.Tangent=FProcMeshTangent(FVector::ForwardVector,false);
            V.UV0=FVector2D(J<2 ? -1. : 1.,Tip ? 1. : 0.);
            V.UV1=FVector2D(Lamp.Delta.North,Lamp.Delta.East);
            V.UV2=FVector2D(Lamp.Delta.Up,Lamp.Radius);
            Section->SectionLocalBox+=V.Position;
        }
        for (uint32 Corner:Order) Section->ProcIndexBuffer.Add(Start+Corner);
    }
    // Allow both projected half widths plus the small camera-facing bias.
    Section->SectionLocalBox=Section->SectionLocalBox.ExpandBy(12200.);
    Remaining-=Lines->Num();
    return Section;
}

struct FView
{
    TWeakObjectPtr<UMaterialInstanceDynamic> Material;
    float Gain=0.f;
    float Spread=.004f;

    void Focus(float VerticalFov,int32 Height)
    {
        if (Height<1) return;
        // Reserve four pixels per side at the current camera angle and
        // resolution. Distant strips must still enclose their filter.
        const float Next=FMath::Clamp(8.f*FMath::Tan(FMath::DegreesToRadians(.5f*VerticalFov))/Height,.00002f,.012f);
        if (Next==Spread) return;
        Spread=Next;
        if (Material.IsValid()) Material->SetScalarParameterValue(TEXT("PixelSpread"),Spread);
    }

    static FString Package()
    {
        return TEXT("/Game/KOOP/Generated/V4/M_V4_skyline_Both")+KoopSurfaces::Suffix();
    }

    void Update(float Amount)
    {
        const float Next=Amount>=0.f && Enabled.GetValueOnGameThread()!=0 ? Amount : 0.f;
        if (Next==Gain) return;
        Gain=Next;
        if (Material.IsValid()) Material->SetScalarParameterValue(TEXT("Night"),Gain);
    }

    void Stage(AActor* Owner,UProceduralMeshComponent& Tile,const FProcMeshSection& Section)
    {
        if (!Material.IsValid())
        {
            // PrefetchProps has finished. Older bakes keep their existing
            // night materials. A missing extra pass never blocks the game.
            const FString Path=Package();
            const FSoftObjectPath Asset(Path+TEXT(".")+FPaths::GetCleanFilename(Path));
            auto* Base=Cast<UMaterialInterface>(Asset.ResolveObject());
            if (!Base) return;
            Material=UMaterialInstanceDynamic::Create(Base,Owner);
            if (!Material.IsValid()) return;
            Material->SetScalarParameterValue(TEXT("Night"),Gain);
            Material->SetScalarParameterValue(TEXT("PixelSpread"),Spread);
        }
        const int32 Index=Tile.GetNumSections();
        Tile.SetMaterial(Index,Material.Get());
        Tile.SetProcMeshSection(Index,Section);
    }
};
}
