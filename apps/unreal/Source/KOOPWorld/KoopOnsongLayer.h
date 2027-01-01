#pragma once
#include "CoreMinimal.h"
#include "Components/InstancedStaticMeshComponent.h"
#include "GameFramework/Actor.h"
#include "Dom/JsonObject.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "ProceduralMeshComponent.h"
#include "KoopOnsong.h"

// One instanced set per material and one opaque wire section. Ground
// heights, the loaded window and all collision stay with north-onsong.js.
struct FKoopOnsongLayer
{
    using FGroup=TSharedPtr<FJsonObject>;
    FGroup Group;
    TArray<FVector3f> Profile;
    TArray<uint32> Faces;
    FColor Colour=FColor::Black;
    TArray<TWeakObjectPtr<UInstancedStaticMeshComponent>> Parts;
    TArray<TWeakObjectPtr<UMaterialInstanceDynamic>> Lenses;
    TWeakObjectPtr<UProceduralMeshComponent> Cables;
    TArray<FVector> Heads;
    TArray<uint8> Stamp;
    float Power=0,Strength=0;

    void Register(const FGroup& Asset)
    {
        if (!Asset || Asset->GetStringField(TEXT("id"))!=TEXT("fixtures/onsong")) return;
        const FGroup* Wire=nullptr;
        if (!Asset->TryGetObjectField(TEXT("onsongWire"),Wire) || !Wire || !Wire->IsValid()) return;
        using FList=TArray<TSharedPtr<FJsonValue>>;
        const FList *Points=nullptr,*Triangles=nullptr,*RGB=nullptr;
        if (!(*Wire)->TryGetArrayField(TEXT("points"),Points) || !Points || Points->Num()!=156 ||
            !(*Wire)->TryGetArrayField(TEXT("triangles"),Triangles) || !Triangles || Triangles->Num()!=288 ||
            !(*Wire)->TryGetArrayField(TEXT("linear"),RGB) || !RGB || RGB->Num()!=3) return;
        auto Read=[](const FList& Array,int32 At,double Low,double High,double& Value)
        {
            return Array[At].IsValid() && Array[At]->Type==EJson::Number &&
                Array[At]->TryGetNumber(Value) && Value>=Low && Value<=High;
        };
        double V[3];
        for (int32 K=0;K<3;++K) if (!Read(*RGB,K,0,1,V[K])) return;
        const auto Paint=FLinearColor(float(V[0]),float(V[1]),float(V[2])).ToFColor(false);
        TArray<FVector3f> Path;
        TArray<uint32> Order;
        for (int32 I=0;I<Points->Num();I+=3)
        {
            for (int32 K=0;K<3;++K) if (!Read(*Points,I+K,-2,2,V[K])) return;
            Path.Emplace(float(V[0]),float(V[1]),float(V[2]));
        }
        for (int32 I=0;I<Triangles->Num();I+=3)
        {
            for (int32 K=0;K<3;++K)
                if (!Read(*Triangles,I+K,0,51,V[K]) || double(uint32(V[K]))!=V[K]) return;
            if (V[0]==V[1] || V[0]==V[2] || V[1]==V[2]) return;
            for (const double Index:V) Order.Add(uint32(Index));
        }
        Group=Asset;
        Profile=MoveTemp(Path);
        Faces=MoveTemp(Order);
        Colour=Paint;
    }

    void Clear()
    {
        for (auto& Part:Parts) if (Part.IsValid()) Part->DestroyComponent();
        Parts.Reset();
        Lenses.Reset();
        if (Cables.IsValid()) Cables->DestroyComponent();
        Cables.Reset();
        Heads.Reset();
        Stamp.Reset();
        Power=Strength=0.f;
    }

    void SpanSection(AActor* Owner,UMaterialInterface* Finish,const KoopOnsong::Batch& Row)
    {
        if (!Row.Layout.Spans || !Finish)
        {
            if (Cables.IsValid()) Cables->ClearAllMeshSections();
            return;
        }
        FProcMeshSection Section;
        Section.bEnableCollision=false;
        Section.ProcVertexBuffer.Reserve(Profile.Num()*Row.Layout.Spans);
        Section.ProcIndexBuffer.Reserve(Faces.Num()*Row.Layout.Spans);
        for (uint32 I=0;I<Row.Layout.Spans;++I)
        {
            const auto Wire=Row.Wire(I);
            const uint32 Start=Section.ProcVertexBuffer.Num();
            for (const auto& Sample:Profile)
            {
                const auto P=Wire.Apply(Sample.X,Sample.Y,Sample.Z);
                auto& Vertex=Section.ProcVertexBuffer.AddDefaulted_GetRef();
                Vertex.Position=FVector(P.North,P.East,P.Up);
                Section.SectionLocalBox+=Vertex.Position;
                Vertex.Color=Colour;
                Vertex.Normal=FVector::ZeroVector;
            }
            // Winding is preserved by the east/up/south to north/east/up
            // conversion. Accumulate in world centimetres after the shear.
            for (int32 K=0;K<Faces.Num();K+=3)
            {
                const uint32 A=Start+Faces[K],B=Start+Faces[K+1],C=Start+Faces[K+2];
                auto& V=Section.ProcVertexBuffer;
                const auto N=FVector::CrossProduct(V[C].Position-V[A].Position,V[B].Position-V[A].Position).GetSafeNormal();
                for (const uint32 J:{A,B,C})
                {
                    V[J].Normal+=N;
                    Section.ProcIndexBuffer.Add(J);
                }
            }
        }
        for (auto& V:Section.ProcVertexBuffer)
        {
            if (!V.Normal.Normalize()) V.Normal=FVector::UpVector;
            FVector X,Y;
            V.Normal.FindBestAxisVectors(X,Y);
            V.Tangent=FProcMeshTangent(X,false);
        }
        auto* Mesh=Cables.Get();
        if (!Mesh)
        {
            Mesh=NewObject<UProceduralMeshComponent>(Owner);
            Owner->AddInstanceComponent(Mesh);
            Mesh->SetMobility(EComponentMobility::Movable);
            Mesh->SetCollisionEnabled(ECollisionEnabled::NoCollision);
            Mesh->SetCanEverAffectNavigation(false);
            Mesh->SetCastShadow(false);
            Cables=Mesh;
        }
        Mesh->SetMaterial(0,Finish);
        Mesh->SetProcMeshSection(0,Section);
        if (!Mesh->IsRegistered()) Mesh->RegisterComponent();
    }

    template<typename LoadPosts,typename GetPaint>
    bool Apply(AActor* Owner,const KoopOnsong::Batch& Row,LoadPosts Load,GetPaint Paint)
    {
        if (!Group || !Row.Rows)
        {
            if (Stamp.IsEmpty()) return false;
            Clear();
            return true;
        }
        const int32 Size=int32(Row.Bytes());
        const bool Changed=Stamp.Num()!=Size || Heads.Num()!=int32(Row.Layout.Count) ||
            FMemory::Memcmp(Stamp.GetData(),Row.Rows,Size)!=0;
        if (Changed)
        {
            Stamp.Reset();
            Stamp.Append(Row.Rows,Size);
            if (Parts.IsEmpty()) Parts=Load(Group);
            Heads.Reset();
            TArray<FTransform> Poses;
            Poses.Reserve(Row.Layout.Count);
            for (uint32 I=0;I<Row.Layout.Count;++I)
            {
                const auto P=Row.At(I);
                const FVector Centre(P.Bulb.North,P.Bulb.East,P.Bulb.Up);
                Heads.Add(Centre);
                const double Yaw=-FMath::RadiansToDegrees(FMath::Atan2(P.S,P.C));
                Poses.Emplace(FRotator(0,Yaw,0),Centre,FVector::OneVector);
            }
            for (auto& Part:Parts)
            {
                if (!Part.IsValid()) continue;
                Part->ClearInstances();
                Part->AddInstances(Poses,false,false,false);
            }
            if (!Parts.IsEmpty()) SpanSection(Owner,Paint(),Row);
        }
        if (Changed || Power!=Row.Layout.Power)
        {
            Power=Row.Layout.Power;
            for (auto& Lens:Lenses) if (Lens.IsValid()) Lens->SetScalarParameterValue(TEXT("Night"),Power);
        }
        Strength=Parts.IsEmpty() ? 0.f : Row.Layout.Strength;
        return Changed;
    }
};
