#pragma once

#include "CoreMinimal.h"
#include "KoopLayers.h"
#include "Engine/Texture2D.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "RHITypes.h"

// The live road material is shared across loaded tiles. Keep just one
// linear texture. The material owns it, including during async uploads.
struct FKoopPavement
{
    void Hide()
    {
        if (bShown && Road.IsValid()) Road->SetScalarParameterValue(TEXT("LocalPavement"),0.f);
        bShown=false;
    }

    void Apply(UMaterialInstanceDynamic* Mat,const KoopLayers::Pavement* Ground)
    {
        if (!Ground || !Mat)
        {
            Hide();
            return;
        }
        const bool bRebind=Road.Get()!=Mat || !Texture.IsValid();
        if (bRebind)
        {
            Hide();
            auto* Image=UTexture2D::CreateTransient(8,8,PF_R8G8B8A8);
            if (!Image || !Image->GetPlatformData() || Image->GetPlatformData()->Mips.Num()!=1) return;
            auto& Bulk=Image->GetPlatformData()->Mips[0].BulkData;
            if (Bulk.GetBulkDataSize()!=256) return;
            auto* Start=static_cast<uint8*>(Bulk.Lock(LOCK_READ_WRITE));
            if (Start) Ground->Pixels(Start);
            Bulk.Unlock();
            if (!Start) return;
            Image->SRGB=false;
            Image->NeverStream=true;
            Image->AddressX=TA_Clamp;
            Image->AddressY=TA_Clamp;
            Image->Filter=TF_Bilinear;
            Image->UpdateResource();
            Mat->SetTextureParameterValue(TEXT("PavementMap"),Image);
            Texture=Image;
            Road=Mat;
        }
        else if (FMemory::Memcmp(Last.Cells,Ground->Cells,sizeof(Last.Cells)))
        {
            // Both inputs must outlive the game frame, even on departure.
            auto* Region=new FUpdateTextureRegion2D(0,0,0,0,8,8);
            auto* Bytes=new uint8[256];
            Ground->Pixels(Bytes);
            Texture->UpdateTextureRegions(0,1,Region,32,4,Bytes,
                [](uint8* Data,const FUpdateTextureRegion2D* Area){ delete[] Data; delete Area; });
        }
        const auto& P=Ground->Origin;
        if (!bShown || Last.Origin.X!=P.X || Last.Origin.Y!=P.Y || Last.Origin.Z!=P.Z)
            Mat->SetVectorParameterValue(TEXT("PavementOrigin"),FLinearColor(P.X,P.Y,P.Z));
        if (!bShown) Mat->SetScalarParameterValue(TEXT("LocalPavement"),1.f);
        bShown=true;
        Last=*Ground;
    }

private:
    TWeakObjectPtr<UMaterialInstanceDynamic> Road;
    TWeakObjectPtr<UTexture2D> Texture;
    KoopLayers::Pavement Last{};
    bool bShown=false;
};
