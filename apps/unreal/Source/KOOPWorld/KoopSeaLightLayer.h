#pragma once
#include "KoopSeaLights.h"
#include "Dom/JsonObject.h"
#include "Dom/JsonValue.h"
#include "GameFramework/Actor.h"
#include "HAL/PlatformTime.h"
#include "Materials/MaterialInterface.h"
#include "ProceduralMeshComponent.h"

namespace KoopSeaLights
{
using FCatalog=TArray<Ray>;

inline Point World(FIntPoint Key,const FVector& Local)
{
    return {Local.X*.01-Key.Y*1000.,Local.Y*.01+Key.X*1000.,Local.Z*.01};
}

// Parse the optional catalogue with the region on the worker. An old
// layout has no lights. A malformed row cannot create a partial group.
inline bool Read(const FJsonObject& Layout,FIntPoint Key,FCatalog& Out)
{
    Out.Reset();
    if (!Layout.HasField(TEXT("seaLights"))) return true;
    using FList=TArray<TSharedPtr<FJsonValue>>;
    const FList* Data=nullptr;
    if (!Layout.TryGetArrayField(TEXT("seaLights"),Data) || !Data || Data->Num()>Most) return false;
    FCatalog Parsed;
    for (const auto& Value:*Data)
    {
        const TSharedPtr<FJsonObject>* Record=nullptr;
        if (!Value || !Value->TryGetObject(Record) || !Record || !Record->IsValid()) return false;
        const auto& Row=**Record;
        FString ID;
        double Index=0.,Turn=0.;
        bool bResolved=false;
        const FList* Phases=nullptr;
        if (!Row.TryGetStringField(TEXT("id"),ID) || ID.Len()>128 || !ID.EndsWith(TEXT("-lighthouse")) ||
            !Row.TryGetNumberField(TEXT("index"),Index) || !(Index>=0. && Index<4096.) ||
            Index!=std::floor(Index) || !Row.TryGetNumberField(TEXT("turn"),Turn) ||
            !Row.TryGetBoolField(TEXT("resolved"),bResolved) ||
            !Row.TryGetArrayField(TEXT("behind"),Phases) || !Phases || Phases->IsEmpty() ||
            Phases->Num()>Most-Parsed.Num()) return false;
        for (const Ray& Prev:Parsed) if (Prev.Index==int(Index)) return false;
        const auto Position=[&](const TCHAR* Field,FVector& P)
        {
            const FList* V=nullptr;
            if (!Row.TryGetArrayField(Field,V) || !V || V->Num()!=3) return false;
            for (int I=0;I<3;++I)
                if (!(*V)[I] || !(*V)[I]->TryGetNumber(P[I]) || !std::isfinite(P[I])) return false;
            return true;
        };
        FVector P;
        if (!Position(TEXT("location"),P) || P.X>Seen*100. || P.X<-(Seen+1000.)*100. ||
            P.Y<-Seen*100. || P.Y>(Seen+1000.)*100.) return false;
        int Priority=bResolved?1:0;
        if (Row.HasField(TEXT("mounted")))
        {
            FVector Q;
            if (!bResolved || !Position(TEXT("mounted"),Q) ||
                FVector::DistSquared2D(P,Q)>2500.*2500. || std::abs(P.Z-Q.Z)>30000.) return false;
            P=Q;
            Priority=2;
        }
        double Last=-1.;
        for (int32 J=0;J<Phases->Num();++J)
        {
            double Phase=0.;
            if (!(*Phases)[J] || !(*Phases)[J]->TryGetNumber(Phase) || Phase<=Last) return false;
            const Ray R{World(Key,P),Turn,Phase,int(Index),J,Priority};
            if (!R.Valid()) return false;
            Parsed.Add(R);
            Last=Phase;
        }
    }
    Out=MoveTemp(Parsed);
    return true;
}

struct FLayer
{
    TWeakObjectPtr<UProceduralMeshComponent> Mesh;
    TArray<FVector> Points;
    TArray<FVector2D> UV,Shape;
    TArray<FColor> Colours;
    TArray<int32> Triangles;
    Selection Previous;
    double Last=0.;

    void Clear()
    {
        if (Mesh.IsValid()) Mesh->DestroyComponent();
        Mesh.Reset();
        Points.Empty();UV.Empty();Shape.Empty();Colours.Empty();Triangles.Empty();
        Previous.Count=0;
        Last=0.;
    }

    // One additive section for every visible group. No local lights,
    // shadows, depth writing, collisions or independent weather clock.
    template<class TRegions>
    void Draw(AActor* Owner,const TRegions& Loaded,FIntPoint Centre,const FVector& Observer,
        const FVector& Eye,double UtcMs,double Glow,double Mist,UMaterialInterface* Material)
    {
        const double Gain=On(Glow);
        if (!Owner || !Material || !Gain || !std::isfinite(UtcMs) || !std::isfinite(Mist) ||
            Eye.ContainsNaN() || Observer.ContainsNaN())
        {
            if (Mesh.IsValid() || Previous.Count) Clear();
            return;
        }
        const Point At=World(Centre,Observer),View=World(Centre,Eye);
        Selection Plan;
        const FIntPoint Home(FMath::FloorToInt(At.E*.001),FMath::FloorToInt(-At.N*.001));
        const auto Gather=[&](FIntPoint Key)
        {
            if (const auto* Region=Loaded.Find(Key))
                for (const Ray& R:Region->SeaLights) Plan.Add(R,At);
        };
        for (int X=-1;X<=1;++X) for (int Z=-1;Z<=1;++Z)
            Gather(Home+FIntPoint(X,Z));
        // A wider loaded tier may already know the exact lens position.
        for (int I=0;I<Plan.Count;++I) if (Plan.Rays[I].Priority<2 && !Plan.Rays[I].Slot)
        {
            const Point P=Plan.Rays[I].Lamp;
            Gather(FIntPoint(FMath::FloorToInt(P.E*.001),FMath::FloorToInt(-P.N*.001)));
        }
        if (!Plan.Count)
        {
            if (Mesh.IsValid() || Previous.Count) Clear();
            return;
        }
        const double Now=FPlatformTime::Seconds();
        Plan.Settle(Previous,Now-Last);
        Last=Now;Previous=Plan;
        const bool bNew=!Mesh.IsValid();
        const bool bCreate=bNew || Points.Num()!=Plan.Count*VertexCount;
        if (bNew)
        {
            auto* Part=NewObject<UProceduralMeshComponent>(Owner);
            Owner->AddInstanceComponent(Part);
            Part->SetMobility(EComponentMobility::Movable);
            Part->SetCastShadow(false);
            Part->SetCollisionEnabled(ECollisionEnabled::NoCollision);
            Part->SetGenerateOverlapEvents(false);
            Part->SetCanEverAffectNavigation(false);
            Mesh=Part;
        }
        if (bCreate)
        {
            const int32 N=Plan.Count*VertexCount;
            Points.SetNum(N);UV.SetNum(N);Shape.SetNum(N);Colours.SetNum(N);
            Triangles.Reset(Plan.Count*IndexCount);
            for (int I=0;I<Plan.Count;++I)
                for (const int J:Indices) Triangles.Add(I*VertexCount+J);
        }
        const FColor Colour=FLinearColor(float(Gain),float(std::clamp(Mist,0.,1.)),0.f,1.f).ToFColor(false);
        for (int I=0;I<Plan.Count;++I)
        {
            Vertex V[VertexCount];
            Project(Plan.Rays[I],View,UtcMs,V);
            for (int J=0;J<VertexCount;++J)
            {
                const Point P=V[J].P-At;
                const int K=I*VertexCount+J;
                Points[K]=FVector(P.N*100.,P.E*100.,P.U*100.);
                UV[K]=FVector2D(V[J].X,V[J].Y);
                Shape[K]=FVector2D(V[J].Wide,V[J].Hit);
                Colours[K]=Colour;
            }
        }
        Mesh->SetWorldLocation(Observer);
        if (Mesh->GetMaterial(0)!=Material) Mesh->SetMaterial(0,Material);
        const TArray<FVector> Normals;
        const TArray<FVector2D> Empty;
        const TArray<FProcMeshTangent> Tangents;
        if (bCreate) Mesh->CreateMeshSection(0,Points,Triangles,Normals,UV,Shape,Empty,Empty,Colours,Tangents,false);
        else Mesh->UpdateMeshSection(0,Points,Normals,UV,Shape,Empty,Empty,Colours,Tangents);
        if (bNew) Mesh->RegisterComponent();
    }
};
}
