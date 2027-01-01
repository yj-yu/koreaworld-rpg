#pragma once
#include "KoopRainbow.h"
#include "KoopSurfaces.h"
#include "GameFramework/Actor.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "Math/RotationMatrix.h"
#include "ProceduralMeshComponent.h"

namespace KoopRainbow
{
class Layer
{
    TWeakObjectPtr<UProceduralMeshComponent> Mesh;
    TWeakObjectPtr<UMaterialInstanceDynamic> Dye;
    Pair Previous;

    static void Upload(UProceduralMeshComponent* Component,const Pair& Arcs)
    {
        FProcMeshSection Sheet;
        Sheet.ProcVertexBuffer.Reserve(4*Pair::Sides);
        Sheet.ProcIndexBuffer.Reserve(12*Pair::Sides);
        Arcs.Rings([&](double X,double Y)
        {
            auto& V=Sheet.ProcVertexBuffer.AddDefaulted_GetRef();
            V.Position=FVector(100.*X,100.*Y,0.);
            V.Normal=FVector::UpVector;
            V.Tangent=FProcMeshTangent(FVector::ForwardVector,false);
            V.UV0=FVector2D(X,Y);
            Sheet.SectionLocalBox+=V.Position;
        },[&](int A,int B,int C)
        {
            Sheet.ProcIndexBuffer.Add(A);
            Sheet.ProcIndexBuffer.Add(B);
            Sheet.ProcIndexBuffer.Add(C);
        });
        Component->SetProcMeshSection(0,Sheet);
    }

public:
    bool Ready() const {return Mesh.IsValid() && Dye.IsValid();}

    void Open(AActor* Owner)
    {
        const FString Name=KoopSurfaces::RainbowName(),Path=TEXT("/Game/KOOP/Generated/V4/")+Name;
        auto* Parent=LoadObject<UMaterialInterface>(nullptr,*(Path+TEXT(".")+Name),nullptr,LOAD_NoWarn);
        if (!Parent) return;
        auto* Component=NewObject<UProceduralMeshComponent>(Owner);
        auto* Instance=UMaterialInstanceDynamic::Create(Parent,Component);
        if (!Instance) return;
        Owner->AddInstanceComponent(Component);
        Component->SetMobility(EComponentMobility::Movable);
        Component->SetCollisionEnabled(ECollisionEnabled::NoCollision);
        Component->SetCanEverAffectNavigation(false);
        Component->SetCastShadow(false);
        Component->SetVisibility(false);
        Component->SetMaterial(0,Instance);
        Component->RegisterComponent();
        Mesh=Component;
        Dye=Instance;
    }

    void Hide()
    {
        if (auto* Component=Mesh.Get(); Component && Component->IsVisible()) Component->SetVisibility(false);
    }

    void Apply(const Pair& Arcs,const FVector& Eye,bool Outside)
    {
        if (!Ready()) return;
        if (!Outside || Arcs.Amount<=0.f)
        {
            Hide();
            return;
        }
        auto* Component=Mesh.Get();
        auto* Material=Dye.Get();
        const bool Changed=!Previous.SameSheet(Arcs);
        if (Changed) Upload(Component,Arcs);
        if (Changed || Previous.Amount!=Arcs.Amount)
            Material->SetVectorParameterValue(TEXT("PrimaryArc"),FLinearColor(Arcs.Radius[0],Arcs.Radius[1],Arcs.Amount));
        if (Changed || Previous.Secondary!=Arcs.Secondary)
            Material->SetVectorParameterValue(TEXT("SecondaryArc"),FLinearColor(Arcs.Radius[2],Arcs.Radius[3],Arcs.Secondary));

        const FVector Offset(Arcs.Centre[0],Arcs.Centre[1],Arcs.Centre[2]);
        const FVector Axis(Arcs.Axis[0],Arcs.Axis[1],Arcs.Axis[2]);
        const auto Basis=FRotationMatrix::MakeFromZ(Axis);
        Component->SetWorldLocationAndRotation(Eye+Offset*100.,Basis.ToQuat());
        // Dot the two local metres against the world up axis to recover
        // the original height mask. No per-pixel absolute coordinates.
        if (Changed || Previous.Height!=Arcs.Height || FMemory::Memcmp(Previous.Axis,Arcs.Axis,sizeof(Arcs.Axis)))
            Material->SetVectorParameterValue(TEXT("ArcHorizon"),FLinearColor(
                float(Basis.GetUnitAxis(EAxis::X).Z),float(Basis.GetUnitAxis(EAxis::Y).Z),Arcs.Height));
        if (!Component->IsVisible()) Component->SetVisibility(true);
        Previous=Arcs;
    }
};
}
