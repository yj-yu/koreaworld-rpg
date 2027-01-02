#pragma once

#include "HAL/IConsoleManager.h"
#include "ProceduralMeshComponent.h"
#include "ProfilingDebugging/CsvProfiler.h"

CSV_DECLARE_CATEGORY_EXTERN(KoopWorld);

namespace KoopMeshLifetime
{
static TAutoConsoleVariable<int32> ReleaseBuffers(TEXT("r.KOOP.ReleaseProcMeshBuffers"),1,
    TEXT("Return retired, render-only procedural mesh arrays before the next garbage collection."));

// Only the final owner calls this, after removing any readers of the
// component's sections. Never use it to hide, move or reuse a mesh.
inline SIZE_T Retire(TWeakObjectPtr<UProceduralMeshComponent>& Handle,SIZE_T* Retired=nullptr)
{
    check(IsInGameThread());
    if (Retired) *Retired=0;
    auto* Component=Handle.Get();
    Handle.Reset();
    if (!Component) return 0;
    SIZE_T Released=0;
    const bool RenderOnly=Component->GetClass()==UProceduralMeshComponent::StaticClass() &&
        !Component->bUseAsyncCooking && Component->GetCollisionEnabled()==ECollisionEnabled::NoCollision;
    // Sample the same eligible buffers with early release on and off.
    if (RenderOnly && Retired)
        for (int32 I=0;I<Component->GetNumSections();++I)
            if (const auto* Section=Component->GetProcMeshSection(I); Section && !Section->bEnableCollision)
                *Retired+=Section->ProcVertexBuffer.GetAllocatedSize()+Section->ProcIndexBuffer.GetAllocatedSize();
    if (RenderOnly && ReleaseBuffers.GetValueOnGameThread())
    {
        // UE 5.9's scene proxy and pending update commands own their own
        // copies. Unregister before returning the game-thread arrays.
        if (Component->IsRegistered()) Component->UnregisterComponent();
        if (!IsValid(Component)) return 0;
        if (!Component->IsRegistered() && !Component->IsRenderStateCreated() && !Component->IsPhysicsStateCreated())
        {
            const int32 Count=Component->GetNumSections();
            for (int32 I=0;I<Count;++I)
            {
                auto* Section=Component->GetProcMeshSection(I);
                if (!Section || Section->bEnableCollision) continue;
                const SIZE_T Before=Section->ProcVertexBuffer.GetAllocatedSize()+Section->ProcIndexBuffer.GetAllocatedSize();
                // FProcMeshSection::Reset calls Empty on both arrays.
                // ClearAllMeshSections would also request a collision cook.
                Section->Reset();
                const SIZE_T After=Section->ProcVertexBuffer.GetAllocatedSize()+Section->ProcIndexBuffer.GetAllocatedSize();
                checkSlow(After==0);
                if (Before>After) Released+=Before-After;
            }
        }
    }
    Component->DestroyComponent();
    CSV_CUSTOM_STAT(KoopWorld,ReleasedProcMeshKiB,float(Released)/1024.f,ECsvCustomStatOp::Accumulate);
    return Released;
}
}
