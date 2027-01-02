#pragma once
#include "KoopSurfaces.h"
#include "GameFramework/Actor.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "ProceduralMeshComponent.h"

// Share the same unlit sky component setup. Sort the distant layers
// behind ordinary glass and keep normal depth testing against buildings.
class FKoopSkySheet
{
protected:
    TWeakObjectPtr<UProceduralMeshComponent> Mesh;
    TWeakObjectPtr<UMaterialInstanceDynamic> Dye;
public:
    bool Ready() const {return Mesh.IsValid() && Dye.IsValid();}

    void Open(AActor* Owner,const FString& Name,int32 Priority)
    {
        const FString Path=TEXT("/Game/KOOP/Generated/V4/")+Name;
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
        Component->SetTranslucentSortPriority(Priority);
        Component->SetMaterial(0,Instance);
        Component->RegisterComponent();
        Mesh=Component;
        Dye=Instance;
    }

    void Hide()
    {
        if (auto* Component=Mesh.Get(); Component && Component->IsVisible()) Component->SetVisibility(false);
    }
};
