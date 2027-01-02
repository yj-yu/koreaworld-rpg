#pragma once

#include "KoopMatch.h"
#include "KoopSceneLayer.h"
#include "RHI.h"

namespace KoopMatch
{
// The equipment and the athletes both retain two poses. Upload each
// collection in one contiguous transfer, independent of the number of
// components that sample it.
struct FPalette
{
    TWeakObjectPtr<UTexture2D> Texture;
    TArray<History> Palette;
    bool bDirty=false;
    UTexture2D* CreatePalette()
    {
        auto* Data=UTexture2D::CreateTransient(6,Palette.Num(),PF_A32B32G32R32F);
        if (!Data || !Data->GetPlatformData() || Data->GetPlatformData()->Mips.Num()!=1) return nullptr;
        auto& Bulk=Data->GetPlatformData()->Mips[0].BulkData;
        if (Bulk.GetBulkDataSize()!=int64(Palette.Num()*sizeof(History))) return nullptr;
        void* Dest=Bulk.Lock(LOCK_READ_WRITE);
        if (Dest) FMemory::Memcpy(Dest,Palette.GetData(),Palette.Num()*sizeof(History));
        Bulk.Unlock();
        if (!Dest) return nullptr;
        Data->SRGB=false;
        Data->NeverStream=true;
        Data->AddressX=TA_Clamp;
        Data->AddressY=TA_Clamp;
        Data->Filter=TF_Nearest;
        Data->UpdateResource();
        Texture=Data;
        bDirty=false;
        return Data;
    }

    void Upload()
    {
        auto* Target=Texture.Get();
        if (!Target || !Target->GetResource()) return;
        // The render thread owns this snapshot until it has consumed
        // both the update region and the pixels, even after leaving a park.
        struct FTransfer
        {
            TArray<History> Rows;
            FUpdateTextureRegion2D Region;
            explicit FTransfer(const TArray<History>& Source)
                : Rows(Source),Region(0,0,0,0,6,Source.Num()) {}
        };
        auto Copy=MakeShared<FTransfer,ESPMode::ThreadSafe>(Palette);
        Target->UpdateTextureRegions(0,1,&Copy->Region,sizeof(History),16,
            reinterpret_cast<uint8*>(Copy->Rows.GetData()),
            [Copy](uint8*,const FUpdateTextureRegion2D*) { (void)Copy; });
        bDirty=false;
    }
};

// A single rigid mesh is shared by the ball and sporting equipment
// on the active field. Only joint rows and the root change as play moves.
struct FView : FPalette
{
    TWeakObjectPtr<UProceduralMeshComponent> Mesh;
    TWeakObjectPtr<UMaterialInterface> Base,Club;
    KoopScene::FResource Page;
    U32 Print=0;
    TWeakObjectPtr<UMaterialInstanceDynamic> Kit;
    TFuture<KoopScene::FReady> Pending;
    Header Info{};
    bool bStarted=false,bFresh=false,bSettle=false;
    float Light=-1.f,Rough=-1.f;

    UMaterialInterface* Material(bool bClub=false)
    {
        auto& Graph=bClub ? Club : Base;
        if (!Graph.IsValid())
        {
            const FString Name=TEXT("M_V4_match_Both")+(bClub ? KoopSurfaces::ClubKey() : KoopSurfaces::Suffix());
            const FString Path=TEXT("/Game/KOOP/Generated/V4/")+Name+TEXT(".")+Name;
            Graph=LoadObject<UMaterialInterface>(nullptr,*Path,nullptr,LOAD_NoWarn);
        }
        return Graph.Get();
    }

    void Clear()
    {
        if (auto* Part=Mesh.Get()) Part->DestroyComponent();
        Mesh.Reset();
        Kit.Reset();
        Texture.Reset();
        Palette.Reset();
        Page=KoopScene::FResource{};
        Print=0;
        Pending=TFuture<KoopScene::FReady>();
        Info={};
        bStarted=bDirty=bFresh=bSettle=false;
        Light=Rough=-1.f;
    }

    FVector Centre() const
    {
        return FVector(Info.Centre[0],Info.Centre[1],Info.Centre[2]);
    }

    void Submit(const View& Frame)
    {
        if (!Frame.Rows)
        {
            if (Info.Mesh) Clear();
            return;
        }
        if (Info.Mesh!=Frame.Info.Mesh || Info.Kind!=Frame.Info.Kind || Info.Joints!=Frame.Info.Joints ||
            Print!=Frame.Print)
        {
            Clear();
            Palette.SetNum(Frame.Info.Joints);
        }
        const FVector Before=Centre();
        const bool bFirst=Info.Mesh==0;
        Info=Frame.Info;
        Print=Frame.Print;
        const bool bCut=bFirst || FVector::DistSquared(Before,Centre())>2500.*2500.;
        for (U32 I=0; I<Info.Joints; ++I) bDirty|=Palette[I].Advance(Frame.At(I),bCut);
        bFresh=true;
        bSettle=bDirty;
    }

    void Pump(AActor* Owner,const FString& Folder,KoopScene::FFill Fill)
    {
        if (!Info.Mesh) return;
        if (!bFresh && bSettle)
        {
            for (auto& Pair:Palette) bDirty|=Pair.Advance(Pair.Current,true);
            bSettle=false;
        }
        bFresh=false;
        if (!bStarted)
        {
            bStarted=true;
            const FString Path=FPaths::Combine(Folder,FString::Printf(TEXT("Scene_%u.ksb"),Info.Mesh));
            const uint32 Joints=Info.Joints;
            Pending=Async(EAsyncExecution::ThreadPool,
                [Path,Fill,Joints]() { return KoopScene::Read(Path,false,Fill,Joints); });
            if (Print)
            {
                const FString Image=FPaths::Combine(Folder,FString::Printf(TEXT("Scene_%u.ksb"),Print));
                Page.Pending=Async(EAsyncExecution::ThreadPool,[Image]()
                {
                    if (IFileManager::Get().FileSize(*Image)!=16+256*192*4) return KoopScene::FReady{};
                    auto Data=KoopScene::Read(Image,true,nullptr);
                    return Data && Data->Width==256 && Data->Height==192 ? Data : KoopScene::FReady{};
                });
            }
        }
        if (Pending.IsValid() && Pending.IsReady())
        {
            auto Ready=Pending.Get();
            Pending=TFuture<KoopScene::FReady>();
            auto* Parent=Material(Print!=0);
            if (!Ready || !Parent) return;
            auto* Map=CreatePalette();
            auto* Paint=UMaterialInstanceDynamic::Create(Parent,Owner);
            if (!Map || !Paint) return;
            Paint->SetTextureParameterValue(TEXT("SportsJoints"),Map);
            auto* Part=NewObject<UProceduralMeshComponent>(Owner);
            Owner->AddInstanceComponent(Part);
            Part->SetMobility(EComponentMobility::Movable);
            Part->SetCollisionEnabled(ECollisionEnabled::NoCollision);
            Part->SetCanEverAffectNavigation(false);
            Part->SetCastShadow(false);
            // WPO includes a live fly ball, the stands and the officials.
            const double Reach=Info.Kind==Football ? 11000. : 24000.;
            Ready->Section.SectionLocalBox=FBox(FVector(-Reach),FVector(Reach));
            Part->SetMaterial(0,Paint);
            Part->SetProcMeshSection(0,Ready->Section);
            Part->SetWorldLocation(Centre());
            Kit=Paint;
            Mesh=Part;
        }
        auto* Part=Mesh.Get();
        auto* Paint=Kit.Get();
        if (!Part || !Paint) return;
        if (Page.Pending.IsValid() && Page.Pending.IsReady())
        {
            Page.Ready=Page.Pending.Get();
            Page.Pending=TFuture<KoopScene::FReady>();
            if (auto* Logo=Page.Texture())
            {
                Paint->SetTextureParameterValue(TEXT("ClubMarks"),Logo);
                Paint->SetScalarParameterValue(TEXT("ClubVisible"),1.f);
            }
            Page.Ready.Reset();
        }
        if (!Part->GetComponentLocation().Equals(Centre(),.001))
            Part->SetWorldLocation(Centre(),false,nullptr,ETeleportType::TeleportPhysics);
        if (Light!=Info.Night)
        {
            Light=Info.Night;
            Paint->SetScalarParameterValue(TEXT("StandLight"),Light);
        }
        if (Rough!=Info.Roughness)
        {
            Rough=Info.Roughness;
            Paint->SetScalarParameterValue(TEXT("KitRoughness"),Rough);
        }
        if (bDirty) Upload();
        if (!Part->IsRegistered()) Part->RegisterComponent();
    }
};
}
