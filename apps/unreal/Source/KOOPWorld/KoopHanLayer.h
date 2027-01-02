#pragma once
#include "CoreMinimal.h"
#include "Dom/JsonObject.h"
#include "KoopLayers.h"
#include "KoopHanEffects.h"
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
        FLinearColor Deep=FLinearColor(.042f,.114f,.122f),Body=FLinearColor(.084f,.188f,.195f);
        float Lamps=0.f;
        float Coverage=.9f,Tint=0.f;
    };
    FLight Lights[3];
    KoopHanShow::FView Shows;
    bool bReady=false;
    KoopLayers::River State{};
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
            const FRow *RGB=nullptr,*Levels=nullptr,*Water=nullptr;
            if (!Phase || !Phase->TryGetArrayField(TEXT("emission"),RGB) || !RGB || !Colour(*RGB,Data[I].Glow) ||
                !Phase->TryGetArrayField(TEXT("water"),Water) || !Water || Water->Num()!=4 ||
                !Phase->TryGetArrayField(TEXT("light"),Levels) || !Levels || Levels->Num()!=2 ||
                !Channel(*Levels,1,Data[I].Lamps)) return false;
            if ((*River)->HasField(TEXT("shows")))
            {
                const FRow* Jet=nullptr;
                if (!Phase->TryGetArrayField(TEXT("jet"),Jet) || !Jet || Jet->Num()!=2 ||
                    !Channel(*Jet,0,Data[I].Coverage) || !Channel(*Jet,1,Data[I].Tint)) return false;
            }
            // The renderer supplies reflected sky and directional light.
            // Keep the two source colour stops for the body of the river.
            for (int32 K=0; K<2; ++K)
            {
                const auto& Row=(*Water)[K];
                if (!Row || !Row->TryGetArray(RGB) || !RGB ||
                    !Colour(*RGB,K==0 ? Data[I].Deep : Data[I].Body)) return false;
            }
        }
        for (int32 I=0; I<3; ++I) Lights[I]=Data[I];
        bReady=true;
        return true;
    }
    void ClearSession()
    {
        Shows.Clear();
        State={};
        for (auto& Handle:Shared) Handle.Reset();
    }
    void Display(uint32 Phase,float Night,bool bOutside)
    {
        if (Shows.Revision.IsEmpty()) return;
        const float T=FMath::Clamp(Night,0.f,1.f);
        const float Gain=Phase<3u ? Lights[Phase].Lamps : FMath::Lerp(Lights[0].Lamps,Lights[2].Lamps,T);
        const float Tint=Phase<3u ? Lights[Phase].Tint : FMath::Lerp(Lights[0].Tint,Lights[2].Tint,T);
        Shows.Update(bOutside ? Gain : 0.f,bOutside && State.Jets!=0,Tint,
                     Phase<3u ? Lights[Phase].Coverage : Lights[0].Coverage);
    }
    void Current(UMaterialInstanceDynamic* Mat) const
    {
        Mat->SetScalarParameterValue(TEXT("HanWave"),State.Wave);
        Mat->SetScalarParameterValue(TEXT("HanRain"),State.Rain);
        Mat->SetScalarParameterValue(TEXT("HanCloud"),State.Cloud);
        Mat->SetScalarParameterValue(TEXT("HanShade"),State.Shade);
    }
    void Conditions(const KoopLayers::River& Next)
    {
        if (!FMemory::Memcmp(&State,&Next,sizeof(State))) return;
        State=Next;
        if (auto* Mat=Shared[int32(Kind::Water)].Get()) Current(Mat);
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
        if (Type==Kind::Water)
        {
            Mat->SetVectorParameterValue(TEXT("HanDeep"),Phase<3u ? Lights[Phase].Deep :
                Day.Deep*(1.f-T)+Dark.Deep*T);
            Mat->SetVectorParameterValue(TEXT("HanBody"),Phase<3u ? Lights[Phase].Body :
                Day.Body*(1.f-T)+Dark.Body*T);
        }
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
        if (Type==Kind::Water) Current(Mat);
        Apply(Mat,Type,Phase,Night,Wet,Snow);
        Slot=Mat;
        return Mat;
    }
};
