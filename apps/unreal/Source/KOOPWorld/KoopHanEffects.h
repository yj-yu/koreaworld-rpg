#pragma once

#include "KoopHanShow.h"
#include "KoopSkylineLayer.h"
#include "Misc/Base64.h"

namespace KoopHanShow
{
// Read with the baked river. Positions remain relative to an ordinary
// scenery tile. Residency, rebases and the upload budget stay with it.
struct FPatch
{
    FIntPoint Tile;
    bool bJets=false;
    KoopSkyline::FStrip Section;
};

inline FVector Local(Point Source,const FIntPoint& Key)
{
    return FVector((Key.Y*1000.-Source.Z)*100.,(Source.X-Key.X*1000.)*100.,Source.Y*100.);
}

inline KoopSkyline::FStrip Build(const View& Data,const FIntPoint& Key,double Level)
{
    auto Result=MakeShared<FProcMeshSection,ESPMode::ThreadSafe>();
    auto& Verts=Result->ProcVertexBuffer;
    auto& Tri=Result->ProcIndexBuffer;
    Verts.Reserve(Data.Vertices());
    Tri.Reserve(Data.Indices());
    auto Add=[&](const FVector& P)
    {
        auto& Vertex=Verts.AddDefaulted_GetRef();
        Vertex.Position=P;
        Vertex.Normal=FVector::UpVector;
        Vertex.Tangent=FProcMeshTangent(FVector::ForwardVector,false);
        Result->SectionLocalBox+=P;
    };
    for (Index I=0; I<Data.Count; ++I)
    {
        if (Data.Nozzles)
        {
            const auto C=Data.At<Column>(I);
            const FVector P=Local(C.A,Key);
            for (Index J=0; J<=Data.Steps(); ++J)
            {
                Add(P);
                auto& V=Verts.Last();
                V.UV0=FVector2D(I%(Data.Nozzles+1),double(J)/Data.Steps());
                V.UV1=FVector2D(C.DX,C.DZ);
                V.UV2=FVector2D(C.A.Y-Level,0.);
            }
        }
        else
        {
            const auto L=Data.At<Line>(I);
            for (Index J=0; J<4; ++J)
            {
                const bool bTip=J==1 || J==2;
                Add(Local(bTip ? L.B : L.A,Key));
                auto& V=Verts.Last();
                V.Color=FColor(L.R,L.G,L.Blue,255);
                V.UV0=FVector2D(J<2 ? -L.Width : L.Width,bTip ? 1. : 0.);
                V.UV1=FVector2D(L.Axis.X,L.Axis.Y);
                V.UV2=FVector2D(L.Axis.Z,0.);
            }
        }
    }
    Data.Triangles([&](Index A,Index B,Index C){Tri.Add(A);Tri.Add(B);Tri.Add(C);});
    // Swept bounds in cm. The water curtains can run 38 m horizontally,
    // the most distant bank lamps can flare up to 12 m to either side.
    Result->SectionLocalBox=Result->SectionLocalBox.ExpandBy(Data.Nozzles ? 5200. : 1250.);
    Result->bEnableCollision=false;
    return Result;
}

struct FReceiver
{
    TWeakObjectPtr<UProceduralMeshComponent> Mesh;
    int32 Slot;
    bool bJets;
};

struct FView
{
    using FRow=TArray<TSharedPtr<FJsonValue>>;
    FString Revision;
    TWeakObjectPtr<UMaterialInstanceDynamic> Streak,Water;
    TArray<FReceiver> Bound;
    float Gain=0.f,Colour=0.f,Alpha=.9f;
    bool bOn=false;

    static bool Number(const FRow& Parts,int32 I,int32& Value)
    {
        double N;
        if (!Parts[I] || Parts[I]->Type!=EJson::Number || !Parts[I]->TryGetNumber(N) ||
            !(N>=-int(MaxOwner) && N<=int(MaxOwner))) return false;
        Value=int32(N);
        return N==double(Value);
    }
    bool Read(const FJsonObject& River,TArray<TSharedPtr<FPatch>>& Out)
    {
        const TSharedPtr<FJsonObject>* Shows=nullptr;
        const FRow* Rows=nullptr;
        double Level;
        if (!River.TryGetNumberField(TEXT("level"),Level) || !(Level>=0. && Level<=100.) ||
            !River.TryGetObjectField(TEXT("shows"),Shows) || !Shows || !*Shows ||
            !(*Shows)->TryGetStringField(TEXT("revision"),Revision) || Revision.Len()!=16 ||
            !(*Shows)->TryGetArrayField(TEXT("lamps"),Rows) || !Rows || Rows->Num()>int32(BatchLimit)) return false;
        for (const TCHAR C:Revision)
            if (!((C>='0' && C<='9') || (C>='a' && C<='f'))) return false;
        Index Remaining=LineLimit;
        TSet<FIntPoint> Seen;
        auto Load=[&](const FRow& Row,bool bFountain)
        {
            int32 X,Z,N=0,M=0;
            if (Row.Num()!=(bFountain ? 5 : 3) || !Number(Row,0,X) || !Number(Row,1,Z) ||
                (bFountain && (!Number(Row,2,N) || !Number(Row,3,M) || N<1 || M<2))) return false;
            const FIntPoint Key(X,Z);
            if (!bFountain && Seen.Contains(Key)) return false;
            FString Code;
            TArray<uint8> Bytes;
            View Data;
            if (!Row.Last() || Row.Last()->Type!=EJson::String || !Row.Last()->TryGetString(Code) ||
                Code.Len()>120152 || !FBase64::Decode(Code,Bytes) ||
                !Data.Open(Bytes.GetData(),Bytes.Num(),X,Z,N,M)) return false;
            if (!bFountain)
            {
                if (Data.Count>Remaining) return false;
                Remaining-=Data.Count;
                Seen.Add(Key);
            }
            auto Patch=MakeShared<FPatch>();
            Patch->Tile=Key;
            Patch->bJets=bFountain;
            Patch->Section=Build(Data,Key,Level);
            Out.Add(MoveTemp(Patch));
            return true;
        };
        for (const auto& Item:*Rows)
        {
            const FRow* Row=nullptr;
            if (!Item || !Item->TryGetArray(Row) || !Row || !Load(*Row,false)) return false;
        }
        if ((*Shows)->HasField(TEXT("jets")))
        {
            const FRow* Row=nullptr;
            if (!(*Shows)->TryGetArrayField(TEXT("jets"),Row) || !Row || !Load(*Row,true)) return false;
        }
        return true;
    }
    FString Package(bool bJets) const
    {
        return FString(TEXT("/Game/KOOP/Generated/V4/M_V4_"))+(bJets ? TEXT("banpo") : TEXT("beams"))+
            TEXT("_Both_H")+Revision+KoopSurfaces::Suffix();
    }
    void Clear()
    {
        Bound.Reset();
        Streak.Reset();
        Water.Reset();
        Gain=Colour=0.f;
        bOn=false;
    }
    void Set(UMaterialInstanceDynamic& Mat,bool bJets) const
    {
        Mat.SetScalarParameterValue(TEXT("Night"),bJets ? Colour : Gain);
        if (bJets) Mat.SetScalarParameterValue(TEXT("JetAlpha"),Alpha);
    }
    void Update(float Lamps,bool bFlow,float Tint,float Coverage)
    {
        if (Gain==Lamps && Colour==Tint && bOn==bFlow && Alpha==Coverage) return;
        const bool bVisibility=(Gain>0.f)!=(Lamps>0.f) || bFlow!=bOn;
        Gain=Lamps;
        Colour=Tint;
        Alpha=Coverage;
        bOn=bFlow;
        if (auto* Mat=Streak.Get()) Set(*Mat,false);
        if (auto* Mat=Water.Get()) Set(*Mat,true);
        if (!bVisibility) return;
        for (const auto& Receiver:Bound) if (auto* Tile=Receiver.Mesh.Get())
            Tile->SetMeshSectionVisible(Receiver.Slot,Receiver.bJets ? bOn : Gain>0.f);
    }
    void Stage(AActor* Owner,UProceduralMeshComponent& Tile,const FPatch& Patch)
    {
        auto& Slot=Patch.bJets ? Water : Streak;
        if (!Slot.IsValid())
        {
            const FString Path=Package(Patch.bJets);
            const FSoftObjectPath Asset(Path+TEXT(".")+FPaths::GetCleanFilename(Path));
            auto* Base=Cast<UMaterialInterface>(Asset.ResolveObject());
            if (!Base) return;
            auto* Mat=UMaterialInstanceDynamic::Create(Base,Owner);
            if (!Mat) return;
            Set(*Mat,Patch.bJets);
            Slot=Mat;
        }
        const int32 I=Tile.GetNumSections();
        Tile.SetMaterial(I,Slot.Get());
        Tile.SetProcMeshSection(I,*Patch.Section);
        Tile.SetMeshSectionVisible(I,Patch.bJets ? bOn : Gain>0.f);
        Bound.RemoveAllSwap([](const FReceiver& R){return !R.Mesh.IsValid();});
        Bound.Add(FReceiver{&Tile,I,Patch.bJets});
    }
};
}
