#pragma once

#include "KoopCanopyOcclusion.h"
#include "Async/Async.h"
#include "Engine/Texture2D.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "UObject/StrongObjectPtr.h"

// Quantize the sampling origin, not the scene. Only a finished 128 m window
// enters a material. The worker never reads a component, world or controller.
namespace KoopCanopy
{
using FData=TSharedPtr<Field,ESPMode::ThreadSafe>;
struct FWindow
{
    FIntPoint Centre;
    FIntVector Anchor;
    uint32 Generation=0;
    TArray<uint8> Pixels;
    FUpdateTextureRegion2D Region{0,0,0,0,Side,Side};
};
using FResult=TSharedPtr<FWindow,ESPMode::ThreadSafe>;
struct FSourceTile
{
    FData Data;
    int32 X,Z;
};

struct FLayer
{
    static_assert(Side==128 && PixelBytes==Side*Side*4);
    TStrongObjectPtr<UTexture2D> Texture;
    TFuture<FResult> Pending;
    FIntPoint RequestedTile=FIntPoint::ZeroValue;
    FIntVector Requested=FIntVector::ZeroValue;
    uint32 Generation=1,RequestedGeneration=0;
    FLinearColor Origin=FLinearColor::Black;
    float Applied=0.f;
    bool bHasPixels=false;
    double Next=0.;

    void Bind(UMaterialInstanceDynamic* Material) const
    {
        if (!Material) return;
        if (Texture.IsValid()) Material->SetTextureParameterValue(TEXT("CanopyData"),Texture.Get());
        Material->SetVectorParameterValue(TEXT("CanopyAnchor"),Origin);
        Material->SetScalarParameterValue(TEXT("CanopyAmount"),Applied);
    }

    bool Upload(const FResult& Result)
    {
        if (!Result || Result->Pixels.Num()!=PixelBytes) return false;
        if (!Texture.IsValid())
        {
            auto* Image=UTexture2D::CreateTransient(Side,Side,PF_B8G8R8A8,NAME_None,
                TConstArrayView64<uint8>(Result->Pixels.GetData(),PixelBytes));
            if (!Image) return false;
            Image->SRGB=false;
            Image->NeverStream=true;
            Image->Filter=TF_Bilinear;
            Image->AddressX=TA_Clamp;
            Image->AddressY=TA_Clamp;
            Image->UpdateResource();
            Texture.Reset(Image);
        }
        else
        {
            // The render command owns its pixels and region until the copy.
            Texture->UpdateTextureRegions(0,1,&Result->Region,Side*4,4,Result->Pixels.GetData(),
                [Data=Result](uint8*,const FUpdateTextureRegion2D*){ (void)Data; });
        }
        Origin=FLinearColor(float(Result->Anchor.X),float(Result->Anchor.Y),Result->Anchor.Z*.01f,1.f);
        return true;
    }

    void Reset()
    {
        ++Generation;
        RequestedGeneration=0;
        Pending=TFuture<FResult>();
        bHasPixels=false;
        Applied=0.f;
        Next=0.;
    }

    template<class Regions>
    void Update(const Regions& Loaded,FIntPoint Centre,FVector Eye,double Now,float Strength,
                UMaterialInstanceDynamic* Terrain,UMaterialInstanceDynamic* Road)
    {
        if (Strength<=0.f || (!Terrain && !Road))
        {
            if (Applied>0.f || Pending.IsValid() || RequestedGeneration)
            {
                Reset();
                Bind(Terrain);
                Bind(Road);
            }
            return;
        }

        bool bChanged=false;
        if (Centre!=RequestedTile)
        {
            // One kilometre change in material coordinates. Fade back to the
            // standard sky until the window from this origin is ready.
            Reset();
            RequestedTile=Centre;
            bChanged=true;
        }
        if (Pending.IsValid() && Pending.IsReady())
        {
            const FResult Result=Pending.Get();
            Pending=TFuture<FResult>();
            if (Result && Result->Centre==Centre && Result->Generation==Generation)
            {
                bHasPixels=Upload(Result);
                bChanged=true;
            }
        }
        const float Value=bHasPixels ? FMath::Clamp(Strength,0.f,1.f) : 0.f;
        if (bChanged || Applied!=Value)
        {
            Applied=Value;
            Bind(Terrain);
            Bind(Road);
        }
        if (Pending.IsValid() || Now<Next) return;
        const FIntVector Anchor(FMath::RoundToInt(Eye.Y/800.)*8,
            FMath::RoundToInt(-Eye.X/800.)*8,FMath::RoundToInt(Eye.Z/200.)*200);
        if (Requested==Anchor && RequestedGeneration==Generation) return;
        Requested=Anchor;
        RequestedGeneration=Generation;
        Next=Now+.07;

        TArray<FSourceTile,TInlineAllocator<9>> Tiles;
        for (int32 X=-1;X<=1;++X)
            for (int32 Z=-1;Z<=1;++Z)
            {
                if (const auto* Cell=Loaded.Find(Centre+FIntPoint(X,Z)))
                    if (Cell->Shelter) Tiles.Add(FSourceTile{Cell->Shelter,X,Z});
            }
        if (Tiles.IsEmpty())
        {
            if (bHasPixels)
            {
                bHasPixels=false;
                Applied=0.f;
                Bind(Terrain);
                Bind(Road);
            }
            return;
        }
        Pending=Async(EAsyncExecution::ThreadPool,
            [Cells=MoveTemp(Tiles),Centre,Anchor,Version=Generation]() -> FResult
        {
            Source Sources[9]{};
            int32 Count=0;
            for (const auto& Cell:Cells) Sources[Count++]={Cell.Data.Get(),Cell.X,Cell.Z};
            auto Result=MakeShared<FWindow,ESPMode::ThreadSafe>();
            Result->Centre=Centre;
            Result->Anchor=Anchor;
            Result->Generation=Version;
            Result->Pixels.SetNumZeroed(PixelBytes);
            if (!Build(Sources,Count,Anchor.X,Anchor.Y,Anchor.Z,Result->Pixels.GetData()))
                Result->Pixels.Reset();
            return Result;
        });
    }
};
}
