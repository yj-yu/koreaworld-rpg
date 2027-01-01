#pragma once
#include "KoopMoon.h"
#include "KoopSkySheet.h"
#include "Async/Async.h"
#include "Components/DirectionalLightComponent.h"
#include "Engine/Texture2D.h"
#include "HAL/FileManager.h"
#include "Misc/Paths.h"
#include "RHITypes.h"
#include "Serialization/Archive.h"

namespace KoopMoon
{
class Layer : public FKoopSkySheet
{
    TWeakObjectPtr<UDirectionalLightComponent> Replaced;
    FLinearColor Saved=FLinearColor::White;
    TWeakObjectPtr<UTexture2D> Plate;
    TFuture<TArray<uint8>> Reading;
    U32 Session=0,Loaded=0;
    double Retry=0.;
    Disc Previous;
    bool bPainted=false;

    static void Quad(UProceduralMeshComponent* Component)
    {
        FProcMeshSection Sheet;
        // Extend beyond the limb for the shader's subpixel filter.
        for (double Z : {1.25,-1.25}) for (double Y : {-1.25,1.25})
        {
            auto& V=Sheet.ProcVertexBuffer.AddDefaulted_GetRef();
            V.Position=FVector(0.,Y,Z);
            V.Normal=-FVector::ForwardVector;
            V.Tangent=FProcMeshTangent(FVector::RightVector,false);
            V.UV0=FVector2D(.5+.5*Y,.5-.5*Z);
            Sheet.SectionLocalBox+=V.Position;
        }
        Sheet.ProcIndexBuffer={0,1,2,2,1,3};
        Component->SetProcMeshSection(0,Sheet);
    }

    bool Upload(const uint8* Pixels)
    {
        if (auto* Image=Plate.Get())
        {
            auto* Area=new FUpdateTextureRegion2D(0,0,0,0,Width,Height);
            auto* Copy=new uint8[Bytes-Header];
            FMemory::Memcpy(Copy,Pixels,Bytes-Header);
            Image->UpdateTextureRegions(0,1,Area,4*Width,4,Copy,
                [](uint8* Data,const FUpdateTextureRegion2D* Region){delete[] Data; delete Region;});
            return true;
        }
        auto* Image=UTexture2D::CreateTransient(Width,Height,PF_R8G8B8A8);
        if (!Image || !Image->GetPlatformData() || Image->GetPlatformData()->Mips.Num()!=1) return false;
        auto& Bulk=Image->GetPlatformData()->Mips[0].BulkData;
        if (Bulk.GetBulkDataSize()!=Bytes-Header) return false;
        auto* Start=Bulk.Lock(LOCK_READ_WRITE);
        if (Start) FMemory::Memcpy(Start,Pixels,Bytes-Header);
        Bulk.Unlock();
        if (!Start) return false;
        Image->SRGB=true;
        Image->NeverStream=true;
        Image->AddressX=TA_Clamp;
        Image->AddressY=TA_Clamp;
        Image->Filter=TF_Bilinear;
        Image->UpdateResource();
        Dye->SetTextureParameterValue(TEXT("MoonPlate"),Image);
        Plate=Image;
        return true;
    }

    bool Resolve(const FString& Folder,U32 Active,U32 Revision,double Now)
    {
        if (!Revision) return false;
        if (Session==Active && Loaded==Revision && Plate.IsValid()) return true;
        if (Reading.IsValid())
        {
            if (!Reading.IsReady()) return false;
            auto Data=Reading.Get();
            Reading=TFuture<TArray<uint8>>();
            if (Matches(Data.GetData(),Data.Num(),Active,Revision) && Upload(Data.GetData()+Header))
            {
                Session=Active;
                Loaded=Revision;
                return true;
            }
        }
        if (Now>=Retry)
        {
            Retry=Now+.15;
            // No actor or material references on the file thread.
            Reading=Async(EAsyncExecution::ThreadPool,[Path=FPaths::Combine(Folder,TEXT("Moon.kml"))]()
            {
                TArray<uint8> Data;
                TUniquePtr<FArchive> File(IFileManager::Get().CreateFileReader(*Path));
                if (File && File->TotalSize()==Bytes)
                {
                    Data.SetNumUninitialized(Bytes);
                    File->Serialize(Data.GetData(),Bytes);
                    if (File->IsError()) Data.Reset();
                }
                return Data;
            });
        }
        return false;
    }

public:
    void Reset()
    {
        Hide();
        if (auto* Light=Replaced.Get()) Light->SetAtmosphereSunDiskColorScale(Saved);
        Replaced.Reset();
    }

    void Apply(UDirectionalLightComponent* Light,const FString& Folder,const KoopLive::Frame& F,
        const Disc& D,bool Outside,double Now)
    {
        if (!Ready() || !Light || !Outside || D.Distance<=0)
        {
            Reset();
            return;
        }
        // Suppress just the built-in round disk. Preserve illumination
        // and the existing shadow stabilisation independently of this quad.
        if (Replaced.Get()!=Light)
        {
            Reset();
            Saved=Light->GetAtmosphereSunDiskColorScale();
            Light->SetAtmosphereSunDiskColorScale(FLinearColor::Black);
            Replaced=Light;
        }
        if (!D.Opacity)
        {
            Hide();
            return;
        }
        auto* Component=Mesh.Get();
        auto* Material=Dye.Get();
        const bool bFirst=!Previous.Distance;
        if (bFirst) Quad(Component);
        if (bFirst || D.Radius!=Previous.Radius) Component->SetWorldScale3D(FVector(100.*D.Radius));
        if (bFirst || D.X!=Previous.X || D.Y!=Previous.Y || D.Z!=Previous.Z)
            Material->SetVectorParameterValue(TEXT("MoonLight"),FLinearColor(D.X,D.Y,D.Z));
        if (bFirst || D.Cos!=Previous.Cos || D.Sin!=Previous.Sin || D.Opacity!=Previous.Opacity)
            Material->SetVectorParameterValue(TEXT("MoonRoll"),FLinearColor(D.Cos,D.Sin,D.Opacity));
        const bool bCurrent=Resolve(Folder,F.Session,D.Revision,Now);
        if (bFirst || bPainted!=bCurrent) Material->SetScalarParameterValue(TEXT("MoonReady"),bCurrent ? 1.f : 0.f);
        bPainted=bCurrent;
        const FVector Eye(F.View.Eye.X,F.View.Eye.Y,F.View.Eye.Z);
        const FRotator Aim(F.MoonAltitude,F.MoonAzimuth,0.);
        Component->SetWorldLocationAndRotation(Eye+Aim.Vector()*(D.Distance*100.),Aim);
        if (!Component->IsVisible()) Component->SetVisibility(true);
        Previous=D;
    }
};
}
