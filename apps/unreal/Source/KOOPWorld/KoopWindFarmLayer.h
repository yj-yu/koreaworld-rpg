#pragma once

#include "KoopWindFarms.h"
#include "Components/InstancedStaticMeshComponent.h"
#include "Dom/JsonObject.h"
#include "Dom/JsonValue.h"
#include "Engine/StaticMesh.h"
#include "GameFramework/Actor.h"
#include "HAL/PlatformTime.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "ProceduralMeshComponent.h"

namespace KoopWindFarms
{
struct FCatalog
{
    Sizes Models{};
    TArray<Site> Rows;
};

// Older region layouts have no windFarms. Never accept a partial table
// or use data from a region file to identify a package or local path.
inline bool Read(const FJsonObject& Layout,FIntPoint Key,FCatalog& Out)
{
    Out=FCatalog{};
    if (!Layout.HasField(TEXT("windFarms"))) return true;
    using FList=TArray<TSharedPtr<FJsonValue>>;
    const TSharedPtr<FJsonObject>* Record=nullptr;
    const FList* Models=nullptr;
    const FList* Rows=nullptr;
    if (!Layout.TryGetObjectField(TEXT("windFarms"),Record) || !Record || !Record->IsValid() ||
        !(*Record)->TryGetArrayField(TEXT("sizes"),Models) || !Models || Models->Num()!=Classes ||
        !(*Record)->TryGetArrayField(TEXT("rows"),Rows) || !Rows || Rows->IsEmpty() || Rows->Num()>512) return false;
    FCatalog Parsed;
    for (int I=0;I<Classes;++I)
    {
        const FList* Pair=nullptr;
        double H=0.,R=0.;
        if (!(*Models)[I] || !(*Models)[I]->TryGetArray(Pair) || !Pair || Pair->Num()!=2 ||
            !(*Pair)[0] || !(*Pair)[1] || !(*Pair)[0]->TryGetNumber(H) || !(*Pair)[1]->TryGetNumber(R) ||
            !(H>=30. && H<=120. && R>=15. && R<=80.)) return false;
        Parsed.Models[I]={float(H),float(R)};
    }
    Parsed.Rows.Reserve(Rows->Num());
    for (const auto& Row:*Rows)
    {
        const FList* Fields=nullptr;
        double Values[9]{};
        if (!Row || !Row->TryGetArray(Fields) || !Fields || Fields->Num()>9) return false;
        for (int I=0;I<Fields->Num();++I)
            if (!(*Fields)[I] || !(*Fields)[I]->TryGetNumber(Values[I])) return false;
        Site S;
        if (!Decode(Values,Fields->Num(),Key.X,Key.Y,S) ||
            (!Parsed.Rows.IsEmpty() && S.Index<=Parsed.Rows.Last().Index)) return false;
        Parsed.Rows.Add(S);
    }
    Out=MoveTemp(Parsed);
    return true;
}

struct FLayer
{
    TWeakObjectPtr<UInstancedStaticMeshComponent> Mesh[2];
    TWeakObjectPtr<UMaterialInstanceDynamic> Shared;
    TWeakObjectPtr<UMaterialInterface> Parent;
    Selection Previous;
    Sizes Models{};
    Motor Drive;
    FIntPoint Origin=FIntPoint::ZeroValue;
    double North=0.,East=0.,Checked=-1.,Stamp=-1.,Receipt=0.;
    int LoadedCount=-1;
    bool Lit=false;

    void Clear()
    {
        for (auto& Batch:Mesh)
        {
            if (Batch.IsValid()) Batch->DestroyComponent();
            Batch.Reset();
        }
        Shared.Reset();
        Parent.Reset();
        Previous.Count=Previous.NearCount=0;
        Checked=Stamp=-1.;
        LoadedCount=-1;
        Lit=false;
        Drive=Motor{};
    }

    template<class TRegions>
    Selection Gather(const TRegions& Loaded,FIntPoint Home,double N,double E)
    {
        Selection Plan;
        // One catalogue covers an entire kilometre and its 11 km sight
        // radius. While entering, prefer the closest available neighbour.
        const FCatalog* Data=nullptr;
        int Nearest=3;
        for (int X=-1;X<=1;++X) for (int Z=-1;Z<=1;++Z)
        {
            if (X*X+Z*Z>=Nearest) continue;
            const auto* Part=Loaded.Find(Home+FIntPoint(X,Z));
            if (!Part || Part->WindFarms.Rows.IsEmpty()) continue;
            Data=&Part->WindFarms;
            Nearest=X*X+Z*Z;
        }
        if (!Data) return Plan;
        Models=Data->Models;
        for (const auto& S:Data->Rows) Plan.Add(S,N,E);
        for (int I=0;I<Plan.Count;++I)
        {
            auto& S=Plan.Items[I];
            if (S.Priority==2) continue;
            const FIntPoint Key(FMath::FloorToInt(S.E*.001),FMath::FloorToInt(-S.N*.001));
            const auto* Local=Loaded.Find(Key);
            if (!Local) continue;
            for (const auto& R:Local->WindFarms.Rows)
                if (R.Index==S.Index && R.N==S.N && R.E==S.E && R.Priority==2)
                {
                    S=R;
                    break;
                }
            if (S.Priority==2 || S.Sea || !Local->Ground.IsValid() || !Local->Mesh.IsValid()) continue;
            const auto* Land=Local->Mesh->GetProcMeshSection(0);
            if (Land) Surface(Land->ProcVertexBuffer,Land->ProcIndexBuffer,
                (S.N+Key.Y*1000.)*100.,(S.E-Key.X*1000.)*100.,S.Up);
        }
        return Plan;
    }

    void Place(AActor* Owner,UStaticMesh* Model,int Slot,const Selection& Plan,int Start,int End,FIntPoint Centre)
    {
        auto* Batch=Mesh[Slot].Get();
        if (Start==End)
        {
            if (Batch) Batch->DestroyComponent();
            Mesh[Slot].Reset();
            return;
        }
        const bool bNew=!Batch;
        if (bNew)
        {
            Batch=NewObject<UInstancedStaticMeshComponent>(Owner);
            Owner->AddInstanceComponent(Batch);
            Batch->SetMobility(EComponentMobility::Movable);
            Batch->SetCollisionEnabled(ECollisionEnabled::NoCollision);
            Batch->SetGenerateOverlapEvents(false);
            Batch->SetCanEverAffectNavigation(false);
            Batch->SetCastShadow(false);
            Batch->SetVisibleInRayTracing(false);
            Batch->SetStaticMesh(Model);
            Batch->SetMaterial(0,Shared.Get());
            Batch->SetNumCustomDataFloats(5);
            Batch->SetEvaluateWorldPositionOffset(true);
            Mesh[Slot]=Batch;
        }
        else Batch->ClearInstances();
        TArray<FTransform> Locations;
        TArray<float> Attributes;
        Locations.Reserve(End-Start);
        Attributes.Reserve((End-Start)*5);
        for (int I=Start;I<End;++I)
        {
            const Site& S=Plan.Items[I];
            Locations.Emplace(FVector((S.N+Centre.Y*1000.)*100.,(S.E-Centre.X*1000.)*100.,S.Up*100.));
            Attributes.Add(Models[S.Class].Hub);
            Attributes.Add(Models[S.Class].Radius);
            Attributes.Add(S.Phase);
            Attributes.Add(float(S.Class));
            Attributes.Add(float(S.Sea));
        }
        Batch->AddInstances(Locations,false,false,false);
        Batch->SetCustomData(0,Locations.Num()-1,MakeConstArrayView(Attributes),true);
        if (bNew) Batch->RegisterComponent();
    }

    // One shared material, two possible batches. Only the uniform vectors
    // move per render. Positions and part selections do not tick per blade.
    template<class TRegions,class TResolve>
    void Draw(AActor* Owner,const TRegions& Loaded,FIntPoint Centre,const FVector& Observer,
        const Weather& Wind,float Glow,bool bInspect,UMaterialInterface* Material,TResolve&& Resolve)
    {
        if (!Owner || !Material || !Wind.Valid() || Observer.ContainsNaN())
        {
            if (Previous.Count || Shared.IsValid()) Clear();
            return;
        }
        if (Parent.IsValid() && Parent.Get()!=Material) Clear();
        const double N=Observer.X*.01-Centre.Y*1000.,E=Observer.Y*.01+Centre.X*1000.;
        const double Now=FPlatformTime::Seconds(),Dt=Now-Checked;
        const bool bMoved=(N-North)*(N-North)+(E-East)*(E-East)>=3600.;
        const bool bNew=!Shared.IsValid();
        if (bNew || Centre!=Origin || Dt>=3. || (Dt>=.5 && (bMoved || LoadedCount!=Loaded.Num())))
        {
            const FIntPoint Home(FMath::FloorToInt(E*.001),FMath::FloorToInt(-N*.001));
            Selection Plan=Gather(Loaded,Home,N,E);
            if (!Plan.Count)
            {
                if (!bNew) Clear();
                return;
            }
            bool bChanged=bNew || Centre!=Origin || Plan.Count!=Previous.Count || Plan.NearCount!=Previous.NearCount;
            for (int I=0;!bChanged && I<Plan.Count;++I) bChanged=!Plan.Items[I].Same(Previous.Items[I]);
            if (bChanged)
            {
                auto* Detail=Plan.NearCount?Resolve(TEXT("nature/wind-turbine-fine")):nullptr;
                if (!Detail) Plan.NearCount=0;
                auto* Base=Plan.Count>Plan.NearCount?Resolve(TEXT("nature/wind-turbine")):nullptr;
                if (!Base && Plan.Count>Plan.NearCount) { Clear(); return; }
                if (bNew)
                {
                    Parent=Material;
                    Shared=UMaterialInstanceDynamic::Create(Material,Owner);
                    if (!Shared.IsValid()) { Clear(); return; }
                }
                Place(Owner,Base,0,Plan,Plan.NearCount,Plan.Count,Centre);
                Place(Owner,Detail,1,Plan,0,Plan.NearCount,Centre);
                Previous=Plan;
            }
            Origin=Centre;North=N;East=E;
            LoadedCount=Loaded.Num();Checked=Now;
        }
        // Only interpolate between received frames. Never keep a second
        // wind simulation running on an idle, paused or recorded view.
        Weather Sample=Wind;
        if (Wind.Ms!=Stamp) { Stamp=Wind.Ms;Receipt=Now; }
        if (!bInspect) Sample.Ms+=std::clamp((Now-Receipt)*1000.,0.,100.);
        if (Drive.Advance(Sample,Models) || bNew)
        {
            const auto* A=Drive.Spin;
            Shared->SetVectorParameterValue(TEXT("RotorA"),FLinearColor(A[0],A[1],A[2]));
            Shared->SetVectorParameterValue(TEXT("RotorB"),FLinearColor(A[3],A[4],A[5]));
            Shared->SetVectorParameterValue(TEXT("RotorC"),FLinearColor(A[6],A[7],float(Drive.Yaw)));
        }
        const bool bFlash=Motor::Flash(Sample.Ms,Glow);
        if (Lit!=bFlash || bNew)
        {
            Lit=bFlash;
            Shared->SetScalarParameterValue(TEXT("RotorLight"),Lit?1.f:0.f);
        }
    }
};
}
