#pragma once

#include "Dom/JsonObject.h"
#include "KoopLayers.h"
#include "Materials/MaterialInstanceDynamic.h"

// Tile batches own their materials. There is no water actor, second
// polygon, per-frame scene search or local copy of the opening calendar.
struct FKoopPoolLayer
{
    struct FSlot
    {
        TWeakObjectPtr<UMaterialInstanceDynamic> Finish;
        uint32 Plan=0, Index=0;

        void Update(const KoopLayers::PoolState& State) const
        {
            if (auto* Mat=Finish.Get())
                Mat->SetScalarParameterValue(TEXT("PoolFilled"),State.Wet(Plan,Index) ? 1.f : 0.f);
        }
    };
    bool bAvailable=false;
    KoopLayers::PoolState Shown{};
    TArray<FSlot> Bound;

    void ClearSession()
    {
        Bound.Reset();
        Shown={};
    }
    void Apply(const KoopLayers::PoolState& State)
    {
        if (State.Revision==Shown.Revision && State.Filled==Shown.Filled) return;
        Shown=State;
        for (const auto& Slot:Bound) Slot.Update(State);
    }
    void Bind(const FJsonObject& Group,UMaterialInstanceDynamic* Mat)
    {
        const TArray<TSharedPtr<FJsonValue>>* Row=nullptr;
        if (!Mat || !Group.TryGetArrayField(TEXT("pool"),Row) || Row->Num()!=10) return;
        double V[10]{};
        for (int32 I=0;I<10;++I)
        {
            const auto& Field=(*Row)[I];
            if (!Field.IsValid() || Field->Type!=EJson::Number || !Field->TryGetNumber(V[I]) ||
                !(V[I]>=0 && V[I]<=(I==0 ? 4294967295.0 : I==1 ? 31.0 : 1.0))) return;
        }
        const uint32 Plan=uint32(V[0]), Index=uint32(V[1]);
        if (!(Plan&0x7ffffffu) || V[0]!=Plan || V[1]!=Index || Index>(Plan>>27)) return;
        Mat->SetVectorParameterValue(TEXT("PoolDye"),FLinearColor(float(V[2]),float(V[3]),float(V[4])));
        Mat->SetScalarParameterValue(TEXT("PoolRoughness"),float(V[5]));
        Mat->SetVectorParameterValue(TEXT("PoolGlow"),FLinearColor(float(V[6]),float(V[7]),float(V[8])));
        Mat->SetScalarParameterValue(TEXT("PoolMetal"),float(V[9]));
        Bound.RemoveAllSwap([](const FSlot& S){return !S.Finish.IsValid();});
        FSlot& Slot=Bound.AddDefaulted_GetRef();
        Slot.Finish=Mat;
        Slot.Plan=Plan;
        Slot.Index=Index;
        Slot.Update(Shown);
    }
};
