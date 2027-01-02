#pragma once
#include "KoopWalkSight.h"
#include "ProceduralMeshComponent.h"

namespace KoopWalkSight
{
inline Point Position(const FVector& P) { return {P.X,P.Y,P.Z}; }
inline Point Vertex(const FProcMeshSection& Data,int32 Index)
{
    return Position(Data.ProcVertexBuffer[Data.ProcIndexBuffer[Index]].Position);
}

// One index per solid section. Compute bounds off-thread while the source
// buffers are warm. During upload transfer only the offsets and bounds.
// Component lifetimes stay with the owner of the corresponding region.
struct FSection
{
    TWeakObjectPtr<UProceduralMeshComponent> Component;
    int32 Section=0,Count=0;
    TArray<Span> Bounds;

    void Build(const FProcMeshSection& Data)
    {
        Count=Data.ProcIndexBuffer.Num();
        Bounds.SetNumUninitialized(FMath::DivideAndRoundUp(Count,Span::Indices));
        for (int32 I=0;I<Count;I+=Span::Indices)
            Bounds[I/Span::Indices].Measure(I,FMath::Min(I+Span::Indices,Count),
                [&Data](int32 N){return Vertex(Data,N);});
    }
    void Test(Segment& Ray) const
    {
        auto* Mesh=Component.Get();
        if (!Mesh || !Mesh->IsRegistered() || !Mesh->IsVisible()) return;
        const auto* Data=Mesh->GetProcMeshSection(Section);
        if (!Data || !Data->bSectionVisible || Data->ProcIndexBuffer.Num()!=Count) return;
        const auto& Box=Data->SectionLocalBox;
        for (int32 I=0;I<3;++I)
            if (Box.Min[I]>Ray.Box.Hi[I] || Box.Max[I]<Ray.Box.Lo[I]) return;
        Ray.Scan(Bounds.GetData(),Count,[Data](int32 N){return Vertex(*Data,N);});
    }
};
}
