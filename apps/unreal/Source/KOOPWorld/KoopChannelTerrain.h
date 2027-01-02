#pragma once

#include "KoopChannel.h"
#include "Dom/JsonObject.h"
#include "ProceduralMeshComponent.h"

namespace KoopChannelTerrain
{
// The reader owns only the numerical frame and identifiers. Do not
// retain any JSON or access a UObject from the streaming worker.
struct FPlan
{
    FString Asset,Revision;
    FIntPoint Cell;
    KoopChannel::Frame Box;
    FVector Pin;
    double Yaw=0.;
};

struct FPatch
{
    FString Asset,Revision;
    FProcMeshSection Open,Closed;
    bool bShowChannel=false;

    int64 Bytes() const
    {
        return Open.ProcIndexBuffer.GetAllocatedSize()+Open.ProcVertexBuffer.GetAllocatedSize()+
            Closed.ProcIndexBuffer.GetAllocatedSize()+Closed.ProcVertexBuffer.GetAllocatedSize();
    }
};

inline const FJsonObject* Grounds(const FJsonObject& Variant)
{
    const TSharedPtr<FJsonObject> *Survey=nullptr,*Area=nullptr;
    if (Variant.TryGetObjectField(TEXT("palaceSurvey"),Survey) && Survey && Survey->IsValid() &&
        (*Survey)->TryGetObjectField(TEXT("grounds"),Area) && Area) return Area->Get();
    return nullptr;
}

inline bool Ready(const FJsonObject& Variant,const FPatch* Patch)
{
    const auto* Area=Grounds(Variant);
    if (!Area || !Area->HasField(TEXT("cut"))) return true;
    FString Revision;
    return Patch && Variant.TryGetStringField(TEXT("sourceHash"),Revision) && Revision==Patch->Revision;
}

inline void Register(TArray<FPlan>& Plans,const FString& Asset,const FJsonObject& Variant)
{
    const auto* Area=Grounds(Variant);
    if (!Area || !Area->HasField(TEXT("cut")) || Plans.Num()>=32) return;
    auto Numbers=[Area](const TCHAR* Key,double* Values,int32 Count)
    {
        const TArray<TSharedPtr<FJsonValue>>* List=nullptr;
        if (!Area->TryGetArrayField(Key,List) || !List || List->Num()!=Count) return false;
        for (int32 I=0;I<Count;++I)
        {
            const auto& X=(*List)[I];
            if (!X.IsValid() || X->Type!=EJson::Number ||
                !X->TryGetNumber(Values[I]) || !FMath::IsFinite(Values[I])) return false;
        }
        return true;
    };
    double Cut[10],Axis[2];
    FPlan Plan;
    if (!Numbers(TEXT("cut"),Cut,10) || !Numbers(TEXT("axis"),Axis,2) ||
        !Variant.TryGetStringField(TEXT("sourceHash"),Plan.Revision) || Plan.Revision.Len()!=64 ||
        FMath::Abs(Cut[0])>10000. || FMath::Abs(Cut[1])>10000. ||
        int32(Cut[0])!=Cut[0] || int32(Cut[1])!=Cut[1]) return;
    Plan.Box={Cut[2],Cut[3],Axis[0],Axis[1],Cut[4],Cut[5]};
    if (!Plan.Box.Valid()) return;
    Plan.Cell=FIntPoint(int32(Cut[0]),int32(Cut[1]));
    Plan.Pin=FVector(Cut[6],Cut[7],Cut[8]);
    Plan.Yaw=Cut[9];
    if (FMath::Abs(Plan.Yaw)>360. || FMath::Abs(Cut[8])>400000.) return;
    Plan.Asset=Asset;
    Plans.Add(MoveTemp(Plan));
}

inline FProcMeshVertex Blend(const FProcMeshVertex& A,const FProcMeshVertex& B,const FProcMeshVertex& C,
                             const KoopChannel::Point& Point)
{
    const double V=Point.B,W=Point.C,U=1.-V-W;
    auto Interpolate=[&](const auto& X,const auto& Y,const auto& Z)
    {
        return X*U+Y*V+Z*W;
    };
    FProcMeshVertex Result;
    Result.Position=Interpolate(A.Position,B.Position,C.Position);
    Result.Normal=Interpolate(A.Normal,B.Normal,C.Normal).GetSafeNormal();
    if (Result.Normal.IsNearlyZero()) Result.Normal=A.Normal;
    FVector Tangent,Bitangent;
    Result.Normal.FindBestAxisVectors(Tangent,Bitangent);
    Result.Tangent=FProcMeshTangent(Tangent,false);
    Result.UV0=Interpolate(A.UV0,B.UV0,C.UV0);
    Result.UV1=Interpolate(A.UV1,B.UV1,C.UV1);
    auto Byte=[&](uint8 X,uint8 Y,uint8 Z)
    {
        return uint8(FMath::Clamp(FMath::RoundToInt(Interpolate(X,Y,Z)),0,255));
    };
    Result.Color=FColor(Byte(A.Color.R,B.Color.R,C.Color.R),Byte(A.Color.G,B.Color.G,C.Color.G),
                        Byte(A.Color.B,B.Color.B,C.Color.B),Byte(A.Color.A,B.Color.A,C.Color.A));
    return Result;
}

inline void Append(FProcMeshSection& Part,const FProcMeshVertex& Vertex)
{
    Part.SectionLocalBox+=Vertex.Position;
    Part.ProcIndexBuffer.Add(uint32(Part.ProcVertexBuffer.Add(Vertex)));
}

// Split out just the intersecting faces. Both alternatives use the
// original material. Commit the edit only after checking full coverage.
inline bool Cut(const FPlan& Plan,FProcMeshSection& Ground,FPatch& Patch)
{
    const auto& Frame=Plan.Box;
    auto& Indices=Ground.ProcIndexBuffer;
    const auto& Vertices=Ground.ProcVertexBuffer;
    if (!Frame.Valid() || Indices.IsEmpty() || Indices.Num()%3) return false;
    TArray<int32> Faces;
    double Area=0.;
    KoopChannel::Partition Partition;
    auto Project=[&Frame](const FProcMeshVertex& V)
    {
        return Frame.Project(V.Position.X,V.Position.Y);
    };
    for (int32 I=0;I<Indices.Num();I+=3)
    {
        const auto& A=Vertices[Indices[I]];
        const auto& B=Vertices[Indices[I+1]];
        const auto& C=Vertices[Indices[I+2]];
        const auto Action=Partition.Subtract(Frame,Project(A),Project(B),Project(C));
        if (Action==KoopChannel::Result::Outside) continue;
        if (Action!=KoopChannel::Result::Cut || Faces.Num()>=2048) return false;
        Faces.Add(I);
        Area+=Partition.Removed;
        Append(Patch.Closed,A);
        Append(Patch.Closed,B);
        Append(Patch.Closed,C);
        for (const auto& Strip:Partition.Strips)
        {
            for (int J=2;J<Strip.Count;++J)
            {
                const auto& U=Strip.Vertices[0];
                const auto& V=Strip.Vertices[J-1];
                const auto& W=Strip.Vertices[J];
                if (FMath::Abs(KoopChannel::TwiceArea(U,V,W))<1.e-6) continue;
                Append(Patch.Open,Blend(A,B,C,U));
                Append(Patch.Open,Blend(A,B,C,V));
                Append(Patch.Open,Blend(A,B,C,W));
            }
        }
    }
    if (!Frame.Covers(Area) || Faces.Num()*3==Indices.Num()) return false;
    for (int32 I=Faces.Num()-1;I>=0;--I)
        Indices.RemoveAtSwap(Faces[I],3,EAllowShrinking::No);
    Patch.Asset=Plan.Asset;
    Patch.Revision=Plan.Revision;
    Patch.Closed.bEnableCollision=Patch.Open.bEnableCollision=false;
    Patch.Closed.bSectionVisible=Patch.Open.bSectionVisible=true;
    return true;
}
}
