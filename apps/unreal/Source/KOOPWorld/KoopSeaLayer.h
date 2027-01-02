#pragma once

#include "KoopSea.h"
#include "Dom/JsonObject.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "Misc/Base64.h"
#include "ProceduralMeshComponent.h"

namespace KoopSea
{
struct FProfile
{
    FLinearColor Deep=FLinearColor::Black,Fade=FLinearColor::Black,Bed=FLinearColor::Black;

    bool Read(const TSharedPtr<FJsonObject>& Layout,Field& Water,TArray<uint8>& Pixels)
    {
        const TSharedPtr<FJsonObject>* Source=nullptr;
        if (!Layout || !Layout->TryGetObjectField(TEXT("ocean"),Source) || !Source || !*Source) return false;
        auto Vector=[Source](const TCHAR* Name,FLinearColor& Result)
        {
            const TArray<TSharedPtr<FJsonValue>>* List=nullptr;
            if (!(*Source)->TryGetArrayField(Name,List) || !List || List->Num()!=3) return false;
            double V[3];
            for (int32 I=0;I<3;++I)
                if (!(*List)[I]->TryGetNumber(V[I]) || !(V[I]>=0. && V[I]<=1.)) return false;
            Result=FLinearColor(float(V[0]),float(V[1]),float(V[2]));
            return true;
        };
        double Grid=0;
        FString Encoded;
        FProfile Temp;
        if (!(*Source)->TryGetNumberField(TEXT("side"),Grid) || !(Grid==101. || Grid==301.) ||
            !Vector(TEXT("deep"),Temp.Deep) || !Vector(TEXT("fade"),Temp.Fade) ||
            !Vector(TEXT("bed"),Temp.Bed) || Temp.Bed.R<=0.f || Temp.Bed.R>.1f ||
            !(*Source)->TryGetStringField(TEXT("pixels"),Encoded) ||
            Encoded.Len()!=int32(4*((Bytes(int(Grid))+2)/3)) || !FBase64::Decode(Encoded,Pixels) ||
            !Water.Open(int(Grid),Pixels.GetData(),Pixels.Num())) return false;
        *this=Temp;
        return true;
    }
    void Apply(UMaterialInstanceDynamic* Mat) const
    {
        Mat->SetVectorParameterValue(TEXT("SeaDeep"),Deep);
        Mat->SetVectorParameterValue(TEXT("SeaFade"),Fade);
        Mat->SetVectorParameterValue(TEXT("SeaBed"),Bed);
    }
};
}
