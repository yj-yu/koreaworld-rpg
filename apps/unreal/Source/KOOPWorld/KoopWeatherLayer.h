#pragma once

#include "KoopWeather.h"
#include "KoopSurfaces.h"
#include "GameFramework/Actor.h"
#include "HAL/IConsoleManager.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "ProceduralMeshComponent.h"

namespace KoopWeather
{
static TAutoConsoleVariable<int32> ParticleCount(TEXT("r.KOOP.Precipitation"),6144,
    TEXT("Weather cards in two world volumes. 0 disables them. Independent of game physics."));

// One static component. The vertex shader moves all cards. A change of
// quality or session is the only reason to upload another index buffer.
struct FShower
{
    TWeakObjectPtr<UProceduralMeshComponent> Mesh;
    TWeakObjectPtr<UMaterialInstanceDynamic> Material;
    bool bMissing=false;
    int32 Capacity=0;
    double Prev=0;
    Field Flow;
    KoopLayers::Frame Input;
    float Day=0;

    void Clear()
    {
        if (Mesh.IsValid()) Mesh->DestroyComponent();
        *this=FShower{};
    }

    void Set(const KoopLayers::Frame& Packet,float Daylight)
    {
        // No pointers into the temporary packet may outlive TickLocalGame.
        Input.Base.State=Packet.Base.State;
        Input.HasAir=Packet.HasAir;
        Input.Atmosphere=Packet.Atmosphere;
        Day=Daylight;
    }

    bool Create(AActor* Owner,int32 Count)
    {
        if (bMissing) return false;
        const FString Name=TEXT("M_V4_weather_Both")+KoopSurfaces::Suffix();
        const FString Path=TEXT("/Game/KOOP/Generated/V4/")+Name+TEXT(".")+Name;
        auto* Base=LoadObject<UMaterialInterface>(nullptr,*Path,nullptr,LOAD_NoWarn);
        if (!Base)
        {
            bMissing=true;
            UE_LOG(LogTemp,Display,TEXT("KOOP_LINK previous weather bake, using surface effects only"));
            return false;
        }
        auto* Instance=UMaterialInstanceDynamic::Create(Base,Owner);
        if (!Instance) return false;
        FProcMeshSection Geometry;
        Geometry.ProcVertexBuffer.SetNum(Count*4);
        Geometry.ProcIndexBuffer.Reserve(Count*6);
        constexpr uint32 Order[]={0,1,2,2,1,3};
        for (int32 I=0;I<Count;++I)
        {
            for (int32 J=0;J<4;++J)
            {
                auto& V=Geometry.ProcVertexBuffer[I*4+J];
                V.UV0=FVector2D(J&1,J>>1);
                V.UV1=FVector2D(I&255,I>>8);
                V.Normal=FVector::ForwardVector;
                V.Tangent=FProcMeshTangent(FVector::RightVector,false);
                V.Position=FVector(I%3==0 ? 8192. : -8192.,J&1 ? 8192. : -8192.,J&2 ? 8192. : -8192.);
                Geometry.SectionLocalBox+=V.Position;
            }
            for (const auto Corner:Order) Geometry.ProcIndexBuffer.Add(uint32(4*I)+Corner);
        }
        if (Mesh.IsValid()) Mesh->DestroyComponent();
        auto* Component=NewObject<UProceduralMeshComponent>(Owner);
        Owner->AddInstanceComponent(Component);
        Component->SetMobility(EComponentMobility::Movable);
        Component->SetCollisionEnabled(ECollisionEnabled::NoCollision);
        Component->SetCanEverAffectNavigation(false);
        Component->SetCastShadow(false);
        Component->SetVisibility(false);
        Component->SetMaterial(0,Instance);
        Component->SetProcMeshSection(0,Geometry);
        Component->RegisterComponent();
        Mesh=Component;
        Material=Instance;
        Capacity=Count;
        return true;
    }

    void Draw(AActor* Owner,double Now,bool bCurrent,int32 Pixels)
    {
        const auto& V=Input.Base.State.View;
        const int32 Count=FMath::Clamp(ParticleCount.GetValueOnGameThread(),0,65536);
        const float Pixel=Pixels>0 ? 2.f*FMath::Tan(FMath::DegreesToRadians(.5f*V.VerticalFov))/Pixels : .001f;
        const double Elapsed=Prev>0 ? Now-Prev : 0;
        Prev=Now;
        if (!bCurrent || !Count || !Flow.Advance(Input,Elapsed,FMath::Clamp(Pixel,.00001f,.01f)))
        {
            if (Mesh.IsValid() && Mesh->IsVisible()) Mesh->SetVisibility(false);
            return;
        }
        if ((!Mesh.IsValid() || !Material.IsValid() || Count!=Capacity) && !Create(Owner,Count)) return;
        auto SetVector=[this](const TCHAR* Key,Position Value)
        {
            Material->SetVectorParameterValue(Key,FLinearColor(Value.X,Value.Y,Value.Z));
        };
        Mesh->SetWorldLocation(FVector(V.Eye.X,V.Eye.Y,V.Eye.Z));
        SetVector(TEXT("ViewRay"),V.Ahead);
        SetVector(TEXT("ViewRise"),V.Up);
        SetVector(TEXT("Breeze"),Flow.Breeze);
        SetVector(TEXT("NearPhase"),Flow.NearPhase);
        SetVector(TEXT("FarPhase"),Flow.FarPhase);
        SetVector(TEXT("Fall"),Flow.Fall);
        const auto& Air=Input.Atmosphere;
        const bool Flakes=Input.Base.State.Weather==3;
        const float Brightness=FMath::Lerp(.28f,1.08f,Day)*(1.f+3.f*Air.Flash);
        const FLinearColor Colour=Flakes ? FLinearColor(.93f,.97f,1.f) : FLinearColor(.54f,.73f,.95f);
        Material->SetVectorParameterValue(TEXT("Scatter"),Colour*Brightness);
        // Added samples smooth the distribution without whitening the scene.
        const float Weight=FMath::Min(1.f,FMath::Sqrt(6144.f/Count));
        Material->SetScalarParameterValue(TEXT("Visibility"),Air.Opacity*Weight);
        if (!Mesh->IsVisible()) Mesh->SetVisibility(true);
    }
};
}
