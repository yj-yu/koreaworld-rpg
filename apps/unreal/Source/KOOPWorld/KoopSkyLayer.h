#pragma once
#include "KoopSky.h"
#include "KoopSurfaces.h"
#include "GameFramework/Actor.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "ProceduralMeshComponent.h"

namespace KoopSky
{
// One draw for the entire visible catalogue. Keep its angular footprint
// independent of resolution. Positions need updating only at a new epoch.
struct FCatalogue
{
    TWeakObjectPtr<UProceduralMeshComponent> Mesh;
    TWeakObjectPtr<UMaterialInstanceDynamic> Material;
    uint32 Epoch=0;
    bool bMissing=false;

    void Clear()
    {
        if (Mesh.IsValid()) Mesh->DestroyComponent();
        *this=FCatalogue{};
    }
    void Draw(AActor* Owner,const View& Map,FVector Eye,float Cloud,float Dust,bool bOutside)
    {
        const float Light=1.f-FMath::SmoothStep(.12f,.91f,Cloud+.6f*Dust);
        if (!bOutside || !Map.Stars || !Map.Sky.Count || Light<.005f)
        {
            if (Mesh.IsValid()) Mesh->SetVisibility(false);
            return;
        }
        if (bMissing) return;
        const bool bFirst=!Mesh.IsValid() || !Material.IsValid();
        if (bFirst)
        {
            const FString Name=TEXT("M_V4_star_Both")+KoopSurfaces::Suffix();
            const FString Path=TEXT("/Game/KOOP/Generated/V4/")+Name+TEXT(".")+Name;
            auto* Base=LoadObject<UMaterialInterface>(nullptr,*Path,nullptr,LOAD_NoWarn);
            if (!Base)
            {
                bMissing=true;
                UE_LOG(LogTemp,Warning,TEXT("KOOP_SKY missing star material"));
                return;
            }
            auto* Points=NewObject<UProceduralMeshComponent>(Owner);
            Owner->AddInstanceComponent(Points);
            Points->SetCastShadow(false);
            Points->SetCollisionEnabled(ECollisionEnabled::NoCollision);
            Points->SetCanEverAffectNavigation(false);
            Points->SetMobility(EComponentMobility::Movable);
            Points->SetVisibleInRayTracing(false);
            Material=UMaterialInstanceDynamic::Create(Base,Owner);
            Points->SetMaterial(0,Material.Get());
            Mesh=Points;
        }
        if (bFirst || Epoch!=Map.Sky.Epoch)
        {
            Epoch=Map.Sky.Epoch;
            FProcMeshSection Part;
            Part.bSectionVisible=true;
            Part.bEnableCollision=false;
            Part.ProcVertexBuffer.SetNum(Map.Sky.Count*4);
            Part.ProcIndexBuffer.Reserve(Map.Sky.Count*6);
            for (uint32 I=0;I<Map.Sky.Count;++I)
            {
                const Star Source=Map.At(I);
                const FVector Direction=FVector(Source.North,Source.East,Source.Up).GetSafeNormal();
                FVector Right,Up;
                Direction.FindBestAxisVectors(Right,Up);
                for (int32 J=0;J<4;++J)
                {
                    FProcMeshVertex& V=Part.ProcVertexBuffer[I*4+J];
                    const double X=(J==0 || J==3) ? -1. : 1.,Y=J<2 ? -1. : 1.;
                    V.Position=(Direction+(Right*X+Up*Y)*(Source.Radius*1.e-6))*1400000.;
                    V.Normal=-Direction;
                    V.Tangent=FProcMeshTangent(Right,false);
                    V.Color=FColor(Source.R,Source.G,Source.B,255);
                    V.UV0=FVector2D(X,Y);
                    V.UV1=FVector2D(Source.Power/255.,((I*23u)%127u)/127.);
                    Part.SectionLocalBox+=V.Position;
                }
                for (uint32 K:{0u,1u,2u,0u,2u,3u}) Part.ProcIndexBuffer.Add(I*4+K);
            }
            Mesh->SetProcMeshSection(0,Part);
            if (bFirst)
                UE_LOG(LogTemp,Display,TEXT("KOOP_SKY stars=%u limit=%.2f glow=%.3f"),Map.Sky.Count,Map.Sky.Limit,Map.Sky.Glow);
        }
        Material->SetScalarParameterValue(TEXT("Visibility"),Light*(.48f-.22f*Map.Sky.Glow));
        Mesh->SetVisibility(true);
        Mesh->SetWorldLocation(Eye);
        if (bFirst) Mesh->RegisterComponent();
    }
};
}
