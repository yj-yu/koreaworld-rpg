#pragma once

#include "KoopPassers.h"
#include "KoopCrowdLayer.h"
#include "KoopFacewearLayer.h"
#include "Dom/JsonObject.h"
#include "Engine/Texture2D.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "Math/Float16Color.h"
#include "UObject/StrongObjectPtr.h"

namespace KoopPassers
{
static TAutoConsoleVariable<int32> PasserMode(TEXT("r.KOOP.CrowdPassers"),2,
    TEXT("Ordinary street instances. 0 baked, 1 original colours and gaze, 2 recorded walks through 75 m."));

struct FLayer
{
    TStrongObjectPtr<UMaterialInstanceDynamic> Material;
    TStrongObjectPtr<UTexture2D> Poses;
    Library Layout;
    TArray<Instance> Rows;
    KoopFacewear::FLayer Facewear;

    bool Matches(const FJsonObject& Variant,const FJsonObject& Part,const FString& Id,const KoopCrowd::FView& Crowd)
    {
        double Index,Digest,Vertices,Indices;
        FString Source;
        if (Layout.Session!=Crowd.Data.Session || !Id.StartsWith(TEXT("crowd/"),ESearchCase::CaseSensitive) ||
            !Variant.TryGetNumberField(TEXT("crowdRig"),Index) || !Variant.TryGetNumberField(TEXT("crowdBind"),Digest) ||
            !Part.TryGetNumberField(TEXT("vertices"),Vertices) || !Part.TryGetNumberField(TEXT("indices"),Indices) ||
            !Part.TryGetStringField(TEXT("sourceNode"),Source) || !Source.Equals(Id,ESearchCase::CaseSensitive)) return false;
        U32 Row;
        if (!Paired(Crowd.Data,TCHAR_TO_UTF8(*Id+6),Index,Digest,Vertices,Indices,&Row)) return false;
        Facewear.Paired[U32(Index)]|=uint64(1)<<Row;
        return true;
    }

    void Reset()
    {
        Facewear.Reset();
        Rows.Empty();
        Layout=Library{};
        Material.Reset();
        Poses.Reset();
    }

    void Attach(UMaterialInterface* Parent,const KoopCrowd::FView& Crowd)
    {
        Reset();
        if (!Parent || !Crowd.Ready || !Crowd.HasFaces) return;
        const auto* Clips=Crowd.HasWalks ? &Crowd.Clips : nullptr;
        if (!Layout.Build(Crowd.Data,Crowd.WithFaces,Clips)) return;
        for (U32 I=0;I<Layout.Count;++I)
            Facewear.Shapes[I].Read(Crowd.Data.Rigs[I],Crowd.WithFaces.Rigs[I]);
        Material.Reset(UMaterialInstanceDynamic::Create(Parent,GetTransientPackage()));
        if (!Material.IsValid()) return;
        // Upload once. A missing texture still permits the FAC1 wardrobe.
        auto* Texture=UTexture2D::CreateTransient(Width,Layout.Height,PF_FloatRGBA);
        if (!Texture || !Texture->GetPlatformData() || Texture->GetPlatformData()->Mips.Num()!=1) return;
        auto& Bulk=Texture->GetPlatformData()->Mips[0].BulkData;
        const int64 Bytes=int64(Width)*Layout.Height*sizeof(FFloat16Color);
        if (Bulk.GetBulkDataSize()!=Bytes) return;
        auto* Dest=static_cast<FFloat16Color*>(Bulk.Lock(LOCK_READ_WRITE));
        if (Dest)
        {
            FMemory::Memzero(Dest,Bytes);
            Layout.Write(Crowd.Data,Crowd.WithFaces,Clips,[Dest](U32 I,float X,float Y,float Z,float W)
            {
                Dest[I]=FFloat16Color(FLinearColor(X,Y,Z,W));
            });
        }
        Bulk.Unlock();
        if (!Dest) return;
        Texture->SRGB=false;
        Texture->NeverStream=true;
        Texture->CompressionSettings=TC_HDR;
        Texture->AddressX=TA_Clamp;
        Texture->AddressY=TA_Clamp;
        Texture->Filter=TF_Bilinear;
        Texture->UpdateResource();
        Poses.Reset(Texture);
        Material->SetTextureParameterValue(TEXT("WalkLibrary"),Texture);
    }

    void Begin(const KoopLayers::Frame& Layers,const KoopCrowd::FView& Crowd)
    {
        Rows.Reset();
        Facewear.Begin();
        const int32 Mode=PasserMode.GetValueOnGameThread();
        const auto& State=Layers.Base.State;
        if (!Material.IsValid() || Mode<=0 || !Layers.Faces || !Layers.Count ||
            State.Session!=Layout.Session || State.Session!=Crowd.Data.Session || State.Inside) return;
        const bool Animate=Mode>=2 && Crowd.HasWalks && KoopCrowd::CrowdWalks.GetValueOnGameThread()!=0;
        const KoopCrowd::ViewPriority Priority(State.View,true);
        Rows.SetNumZeroed(int32(State.Count));
        U32 Cursor=0;
        for (U32 I=0;I<Layers.Count;++I)
        {
            const auto G=Layers.At(I);
            if (Crowd.Shown.Contains(G.Index)) continue;
            const auto A=Layers.Base.At(G.Index);
            const auto F=Layers.AtFace(I);
            U32 Row;
            const auto* Rig=Crowd.Data.Find(A.Model,Row);
            if (!Rig || !F.Skin || A.Type!=1) continue;
            const U32 BodyIndex=U32(Rig-Crowd.Data.Rigs.data());
            if (BodyIndex>=Layout.Count) continue;
            KoopLayers::Walk W{};
            if (Animate)
            {
                while (Cursor<Layers.WalkCount && Layers.AtWalk(Cursor).Index<G.Index) ++Cursor;
                if (Cursor<Layers.WalkCount && Layers.AtWalk(Cursor).Index==G.Index) W=Layers.AtWalk(Cursor++);
            }
            Rows[int32(G.Index)].Set(Layout.Bodies[BodyIndex],BodyIndex,Row,A,G,F,W,State.View.Eye,
                Animate,Poses.IsValid());
            if (F.Flags&(KoopCrowd::Glasses|KoopCrowd::FaceMask))
                Facewear.Consider(Crowd,Priority,State.View.Eye,BodyIndex,Row,A,G,W,F.Flags,Rows[int32(G.Index)]);
        }
    }

    void Finish(AActor* Owner,const KoopCrowd::FView& Crowd)
    {
        Facewear.Finish(Owner,Crowd);
    }

    void Append(TArray<float>& Values,U32 Index,const KoopLive::Actor& A) const
    {
        if (A.Type==1 && Index<U32(Rows.Num())) Values.Append(Rows[int32(Index)].V,Stride);
        else Values.AddZeroed(Stride);
    }
};
}
