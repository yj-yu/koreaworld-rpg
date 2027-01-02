#pragma once

#include "KoopHandset.h"
#include "GameFramework/Actor.h"
#include "HAL/FileManager.h"
#include "Materials/MaterialInterface.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"
#include "ProceduralMeshComponent.h"

#include "KoopHandsets.h"
#include "KoopWalks.h"
#include "KoopDress.h"
#include "Dom/JsonObject.h"
#include "HAL/IConsoleManager.h"

namespace KoopCrowd
{
// A handoff can change the wearer each frame. Keep one component for
// each visible prop and update only the transform while it is in use.
struct FHandsets
{
    FProcMeshSection Shape;
    TArray<TWeakObjectPtr<UProceduralMeshComponent>> Live;
    TArray<FColor> Colours;
    int32 Used=0;
    bool bCanopy=false;
    bool Ready() const { return Shape.ProcVertexBuffer.Num()>0; }
    void Begin() { Used=0; }
    void End()
    {
        while (Live.Num()>Used)
        {
            if (bCanopy) Colours.Pop(EAllowShrinking::No);
            auto Mesh=Live.Pop(EAllowShrinking::No);
            if (Mesh.IsValid()) Mesh->DestroyComponent();
        }
    }
    void Clear() { Begin(); End(); bCanopy=false; Shape=FProcMeshSection{}; }
    void Attach(const FString& Folder,uint32 Session,KoopSocial::PropKind Kind=KoopSocial::PropKind::Phone)
    {
        Clear();
        bCanopy=Kind==KoopSocial::PropKind::Umbrella;
        const FString File=FPaths::Combine(Folder,bCanopy ? TEXT("Umbrella.khp") :
            Kind==KoopSocial::PropKind::Briefcase ? TEXT("Case.khp") :
            Kind==KoopSocial::PropKind::Handbag ? TEXT("Handbag.khp") :
            Kind==KoopSocial::PropKind::Tote ? TEXT("Tote.khp") :
            Kind==KoopSocial::PropKind::Plum ? TEXT("Plum.khp") :
            Kind==KoopSocial::PropKind::Iced ? TEXT("Iced.khp") :
            Kind==KoopSocial::PropKind::Cup ? TEXT("Cup.khp") :
            Kind==KoopSocial::PropKind::Skewer ? TEXT("Skewer.khp") :
            Kind==KoopSocial::PropKind::Flyer ? TEXT("Flyer.khp") : TEXT("Handset.khp"));
        const int64 Size=IFileManager::Get().FileSize(*File);
        TArray<uint8> Bytes;
        KoopSocial::Handset Source;
        if (Size<16 || Size>KoopSocial::Handset::Budget || !FFileHelper::LoadFileToArray(Bytes,*File) ||
            !Source.Open(Bytes.GetData(),Bytes.Num(),Session,Kind)) return;
        Shape.bEnableCollision=false;
        Shape.bSectionVisible=true;
        Shape.ProcVertexBuffer.Reserve(int32(Source.Points.size()));
        Shape.ProcIndexBuffer.Reserve(int32(Source.Indices.size()));
        for (const auto& V:Source.Points)
        {
            auto& Out=Shape.ProcVertexBuffer.AddDefaulted_GetRef();
            Out.Position=FVector(V.Point.X,V.Point.Y,V.Point.Z);
            Out.Normal=FVector(V.Normal.X,V.Normal.Y,V.Normal.Z).GetSafeNormal();
            if (Out.Normal.IsNearlyZero()) Out.Normal=FVector::UpVector;
            FVector X,Y;
            Out.Normal.FindBestAxisVectors(X,Y);
            Out.Tangent=FProcMeshTangent(X,false);
            Out.Color=FColor(V.R,V.G,V.B,V.Roughness);
            Shape.SectionLocalBox+=Out.Position;
        }
        for (const auto Index:Source.Indices) Shape.ProcIndexBuffer.Add(Index);
    }
    void Draw(AActor* Owner,const KoopSocial::HandsetPose& P,const FTransform& Root,
        const KoopSocial::CanopyStyle& Style)
    {
        if (!Ready() || !P.Valid()) return;
        const FColor Colour(Style.R,Style.G,Style.B);
        // Walkers can exchange places in the list. Reuse the component
        // with the right cloth before uploading a different colour.
        if (bCanopy) for (int32 I=Used;I<Colours.Num();++I)
        {
            if (Colours[I]!=Colour) continue;
            if (I!=Used) { Colours.Swap(I,Used); Live.Swap(I,Used); }
            break;
        }
        if (Used==Live.Num())
        {
            Live.AddDefaulted();
            if (bCanopy) Colours.Add(FColor(0,0,0,0));
        }
        auto& Mesh=Live[Used];
        const bool bNew=!Mesh.IsValid();
        if (bNew)
        {
            auto* Mat=LoadObject<UMaterialInterface>(nullptr,
                TEXT("/Game/KOOP/Generated/V4/M_V4_portrait1_Both.M_V4_portrait1_Both"));
            if (!Mat) return;
            Mesh=NewObject<UProceduralMeshComponent>(Owner);
            Owner->AddInstanceComponent(Mesh.Get());
            Mesh->SetMobility(EComponentMobility::Movable);
            Mesh->SetCollisionEnabled(ECollisionEnabled::NoCollision);
            Mesh->SetGenerateOverlapEvents(false);
            Mesh->SetCanEverAffectNavigation(false);
            Mesh->SetMaterial(0,Mat);
            if (!bCanopy) Mesh->SetProcMeshSection(0,Shape);
        }
        if (bCanopy && (bNew || Colours[Used]!=Colour))
        {
            auto Tinted=Shape;
            for (auto& V:Tinted.ProcVertexBuffer) Style.Tint(V.Color.R,V.Color.G,V.Color.B);
            Mesh->SetProcMeshSection(0,Tinted);
            Colours[Used]=Colour;
        }
        if (bNew) Mesh->RegisterComponent();
        const FQuat Q=FQuat(P.X,P.Y,P.Z,P.W).GetNormalized();
        const float Span=bCanopy ? Style.Span : 1.f;
        const FVector Scale(Span,Span,1);
        Mesh->SetWorldTransform(FTransform(Q,FVector(P.Centre.X,P.Centre.Y,P.Centre.Z),Scale)*Root);
        ++Used;
    }
};
}

namespace KoopHandsets
{
static TAutoConsoleVariable<int32> Enabled(TEXT("r.KOOP.CrowdPhones"),1,
    TEXT("Attach the original phone to a nearby screen or call gesture."));

struct FLayer
{
    struct FHands
    {
        Basis Left,Right;
        const KoopCrowd::Rig* Checked=nullptr;
        bool bFits=false;
    };
    TMap<FString,FHands> Hands;
    TArray<FTransform> Instances;

    void Bind(const TSharedPtr<FJsonObject>& Group)
    {
        Hands.Empty();
        Instances.Empty();
        const TSharedPtr<FJsonObject>* Records=nullptr;
        if (!Group || !Group->TryGetObjectField(TEXT("grips"),Records) || !Records || !*Records ||
            (*Records)->Values.Num()>32) return;
        for (const auto& Pair:(*Records)->Values)
        {
            const TArray<TSharedPtr<FJsonValue>>* V=nullptr;
            if (!Pair.Value || !Pair.Value->TryGetArray(V) || !V || V->Num()!=24) continue;
            float P[24];
            bool Read=true;
            for (int32 I=0;I<24;++I)
            {
                double X=0.;
                if (!(*V)[I] || !(*V)[I]->TryGetNumber(X) || !(std::abs(X)<=500.)) { Read=false; break; }
                P[I]=float(X);
            }
            if (!Read) continue;
            FHands H;
            std::memcpy(&H.Left,P,sizeof(Basis));
            std::memcpy(&H.Right,P+12,sizeof(Basis));
            if (Valid(H.Left) && Valid(H.Right)) Hands.Add(FString(Pair.Key.Len(),*Pair.Key),H);
        }
    }

    // A rigid item cannot shear as two consecutive wrist samples blend.
    // Keep the interpolated centre and remove only shear from the axes.
    void Place(const Basis& B,const FTransform& Root)
    {
        if (!Valid(B)) return;
        const FVector X=KoopFitting::Vec(B.X),Y=KoopFitting::Vec(B.Y);
        const FVector Forward=X.GetSafeNormal(),Up=FVector::CrossProduct(Forward,Y).GetSafeNormal();
        const FVector Right=FVector::CrossProduct(Up,Forward);
        const FMatrix M(FPlane(Forward,0.),FPlane(Right,0.),FPlane(Up,0.),FPlane(0.,0.,0.,1.));
        const double Size=(X.Size()+Y.Size()+KoopFitting::Vec(B.Z).Size())/3.;
        const FTransform Local(FQuat(M),KoopFitting::Vec(B.Origin),FVector(Size));
        Instances.Add(Local*Root);
    }

    const Basis* Grip(U32 Joint,const KoopCrowd::Rig& R)
    {
        auto* H=Hands.Find(UTF8_TO_TCHAR(R.Name));
        if (!H) return nullptr;
        if (H->Checked!=&R)
        {
            H->Checked=&R;
            H->bFits=Matches(H->Left,9,R) && Matches(H->Right,13,R);
        }
        if (!H->bFits) return nullptr;
        return Joint==9 ? &H->Left : &H->Right;
    }

    void Fitted(const KoopFitting::FDisplay& Display,const KoopCrowd::Closeup& Fit,
        const KoopLayers::Walk& W,U32 Revision)
    {
        Basis B{};
        if (Display.Worn && Display.Body.IsValid() && Display.Worn->View.Revision()==Revision &&
            Display.Worn->Handset.Sample(Fit,W,B))
            Place(B,Display.Body->GetComponentTransform());
    }

    void Append(TMap<FString,TArray<FTransform>>& Poses) const
    {
        if (!Instances.IsEmpty()) Poses.Add(TEXT("handheld/phone"),Instances);
    }
};
}
