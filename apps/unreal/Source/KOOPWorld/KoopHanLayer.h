#pragma once
#include "CoreMinimal.h"
#include "Dom/JsonObject.h"
#include "KoopSurfaces.h"
#include "Materials/MaterialInstanceDynamic.h"

// Tile batches own their materials. Keep one weak handle for each shader
// so all spans share the same time of day and weather, even while staging.
struct FKoopHanLayer
{
    using Kind=KoopSurfaces::EHan;
    using FRow=TArray<TSharedPtr<FJsonValue>>;
    struct FLight
    {
        FLinearColor Glow=FLinearColor::Black;
        float Lamps=0.f;
    };
    FLight Lights[3];
    TWeakObjectPtr<UMaterialInstanceDynamic> Shared[int32(Kind::Count)];

    static bool Channel(const FRow& Values,int32 I,float& Output)
    {
        double Value=0.;
        if (!Values.IsValidIndex(I) || !Values[I] || Values[I]->Type!=EJson::Number ||
            !Values[I]->TryGetNumber(Value) || !(Value>=0. && Value<=1.)) return false;
        Output=float(Value);
        return true;
    }
    static bool Colour(const FRow& RGB,FLinearColor& Result)
    {
        return RGB.Num()==3 && Channel(RGB,0,Result.R) && Channel(RGB,1,Result.G) && Channel(RGB,2,Result.B);
    }
    bool Read(const TSharedPtr<FJsonObject>& World)
    {
        const TSharedPtr<FJsonObject>* River=nullptr;
        const FRow* Rows=nullptr;
        if (!World || !World->TryGetObjectField(TEXT("river"),River) || !River || !*River ||
            !(*River)->TryGetArrayField(TEXT("palette"),Rows) || !Rows || Rows->Num()!=3) return false;
        FLight Data[3];
        for (int32 I=0; I<3; ++I)
        {
            const auto& Value=(*Rows)[I];
            if (!Value || Value->Type!=EJson::Object) return false;
            const auto& Phase=Value->AsObject();
            const FRow *RGB=nullptr,*Levels=nullptr;
            if (!Phase || !Phase->TryGetArrayField(TEXT("emission"),RGB) || !RGB || !Colour(*RGB,Data[I].Glow) ||
                !Phase->TryGetArrayField(TEXT("light"),Levels) || !Levels || Levels->Num()!=2 ||
                !Channel(*Levels,1,Data[I].Lamps)) return false;
        }
        for (int32 I=0; I<3; ++I) Lights[I]=Data[I];
        return true;
    }
    void ClearSession()
    {
        for (auto& Handle:Shared) Handle.Reset();
    }
    void Apply(UMaterialInstanceDynamic* Mat,Kind Type,uint32 Phase,float Night,float Wet,float Snow) const
    {
        const auto& Day=Lights[0];
        const auto& Dark=Lights[2];
        const float T=FMath::Clamp(Night,0.f,1.f);
        const float Lamps=Phase<3u ? Lights[Phase].Lamps : FMath::Lerp(Day.Lamps,Dark.Lamps,T);
        Mat->SetScalarParameterValue(TEXT("Night"),Lamps);
        Mat->SetScalarParameterValue(TEXT("Wetness"),Wet);
        Mat->SetScalarParameterValue(TEXT("SnowCover"),Snow);
        if (Type==Kind::Steel)
            Mat->SetVectorParameterValue(TEXT("HanGlow"),Phase<3u ? Lights[Phase].Glow :
                Day.Glow*(1.f-T)+Dark.Glow*T);
    }
    void Update(uint32 Phase,float Night,float Wet,float Snow) const
    {
        for (int32 I=1; I<int32(Kind::Count); ++I)
            if (auto* Mat=Shared[I].Get()) Apply(Mat,Kind(I),Phase,Night,Wet,Snow);
    }
    UMaterialInstanceDynamic* Bind(Kind Type,UMaterialInterface* Parent,UObject* Owner,bool bDetail,
                                   uint32 Phase,float Night,float Wet,float Snow)
    {
        auto& Slot=Shared[int32(Type)];
        if (auto* Current=Slot.Get()) return Current;
        auto* Mat=UMaterialInstanceDynamic::Create(Parent,Owner);
        Mat->SetScalarParameterValue(TEXT("HanDetail"),bDetail ? 1.f : 0.f);
        Apply(Mat,Type,Phase,Night,Wet,Snow);
        Slot=Mat;
        return Mat;
    }
};
