#pragma once

#include "KoopOutfit.h"
#include "KoopExpression.h"
#include "KoopCloseup.h"
#include "KoopPalette.h"
#include "KoopSurfaces.h"
#include "Async/Async.h"
#include "HAL/FileManager.h"
#include "Materials/MaterialInterface.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"
#include "ProceduralMeshComponent.h"
#include "GameFramework/Actor.h"

namespace KoopFitting
{
inline FVector Vec(KoopLive::Position P) { return FVector(P.X,P.Y,P.Z); }
inline FTransform Local(const KoopOutfit::Basis& B)
{
    const FMatrix M(FPlane(Vec(B.X),0.), FPlane(Vec(B.Y),0.), FPlane(Vec(B.Z),0.), FPlane(Vec(B.Origin),1.));
    return FTransform(M);
}

struct FPrepared
{
    TArray<uint8> Bytes;
    TArray<uint8> Movement,Bindings;
    KoopSocial::Fit Hands;
    KoopCrowd::Neck Collar;
    bool bPalette=false;
    KoopOutfit::View View;
    KoopExpression::View Expression;
    FProcMeshSection Body,Head,Fixed;
};
using FReady = TSharedPtr<FPrepared,ESPMode::ThreadSafe>;

// Validate and construct vertex buffers off the game thread. This job owns
// the immutable bytes referenced by View. Never capture an Actor or World.
inline FReady ReadOutfit(const FString& File,uint32 Session,uint32 Revision)
{
    const int64 Length=IFileManager::Get().FileSize(*File);
    if (Length<=0 || Length>KoopOutfit::MaximumBytes) return {};
    FReady Item=MakeShared<FPrepared,ESPMode::ThreadSafe>();
    auto& V=Item->View;
    if (!FFileHelper::LoadFileToArray(Item->Bytes,*File) ||
        !V.Open(Item->Bytes.GetData(),Item->Bytes.Num(),Session,Revision)) return {};
    const FString Curves=FPaths::Combine(FPaths::GetPath(File),TEXT("Expression.kwe"));
    const int64 Size=IFileManager::Get().FileSize(*Curves);
    auto& Expression=Item->Expression;
    if (Size>0 && Size<=KoopExpression::MaximumBytes &&
        FFileHelper::LoadFileToArray(Item->Movement,*Curves) &&
        !Expression.Open(Item->Movement.GetData(),Item->Movement.Num(),V,Session)) Item->Movement.Empty();
    const bool Moving=Expression.Vertices()!=0;
    const FString Bindings=FPaths::Combine(FPaths::GetPath(File),TEXT("Hands.kwh"));
    const int64 BindingSize=IFileManager::Get().FileSize(*Bindings);
    if (BindingSize>0 && BindingSize<=KoopSocial::MaximumBytes &&
        FFileHelper::LoadFileToArray(Item->Bindings,*Bindings) &&
        !Item->Hands.Open(Item->Bindings.GetData(),Item->Bindings.Num(),V,Session,Expression))
        Item->Bindings.Empty();
    const FString Finish=FPaths::Combine(FPaths::GetPath(File),TEXT("Palette.kwp"));
    TArray<uint8> Bytes;
    const FString NeckPath=FPaths::Combine(FPaths::GetPath(File),TEXT("Neck.knk"));
    const int64 NeckSize=IFileManager::Get().FileSize(*NeckPath);
    if (NeckSize>0 && NeckSize<=KoopCrowd::Neck::MaximumBytes &&
        FFileHelper::LoadFileToArray(Bytes,*NeckPath))
        Item->Collar.Open(Bytes.GetData(),Bytes.Num(),V,Session);
    Bytes.Reset();
    KoopPalette::View Palette;
    const int64 LengthOfFinish=IFileManager::Get().FileSize(*Finish);
    Item->bPalette=LengthOfFinish>0 && LengthOfFinish<=KoopPalette::MaximumBytes &&
        FFileHelper::LoadFileToArray(Bytes,*Finish) && Palette.Open(Bytes.GetData(),Bytes.Num(),V,Session);
    // Keep hair and accessories out of the per-frame vertex upload.
    for (int32 Part=0;Part<(Moving?3:2);++Part)
    {
        const bool Face=Part!=0;
        const uint32 First=Part==2?Expression.Vertices():0;
        const uint32 Offset=Part==2?Expression.Indices():0;
        const uint32 N=Part==1 && Moving?Expression.Vertices():V.Vertices(Face)-First;
        const uint32 M=Part==1 && Moving?Expression.Indices():V.Indices(Face)-Offset;
        auto& Mesh=Part==2?Item->Fixed:Face?Item->Head:Item->Body;
        Mesh.bEnableCollision=false;
        Mesh.bSectionVisible=true;
        Mesh.ProcVertexBuffer.SetNum(int32(N));
        Mesh.ProcIndexBuffer.SetNumUninitialized(int32(M));
        for (uint32 I=0;I<N;++I)
        {
            const auto P=V.Point(Face,16,First+I);
            const auto C=V.Colour(Face,First+I);
            auto& Out=Mesh.ProcVertexBuffer[I];
            Out.Position=Vec(P.Point);
            Out.Normal=Vec(P.Normal).GetSafeNormal();
            if (Out.Normal.IsNearlyZero()) Out.Normal=FVector::UpVector;
            FVector Tangent,Other;
            Out.Normal.FindBestAxisVectors(Tangent,Other);
            Out.Tangent=FProcMeshTangent(Tangent,false);
            Out.Color=FColor(C.Red,C.Green,C.Blue,C.Roughness);
            if (Item->bPalette)
            {
                const auto Colour=Palette.At(Face,First+I);
                Out.Color=FColor(Colour.Red,Colour.Green,Colour.Blue,C.Roughness);
                // Store the neutral position in centimetres once. Shading
                // moves with the garment through every subsequent pose.
                Out.UV0=FVector2D(Out.Position.X,Out.Position.Y);
                Out.UV1=FVector2D(Out.Position.Z,uint8(Colour.Kind));
            }
            Mesh.SectionLocalBox+=Out.Position;
        }
        for (uint32 I=0;I<M;++I) Mesh.ProcIndexBuffer[I]=V.At(Face,Offset+I)-First;
    }
    return Item;
}

// Lifetime is tied to one development view. Invalid, superseded or
// unfinished outfits leave the existing crowd model available.
struct FDisplay
{
    TWeakObjectPtr<UProceduralMeshComponent> Body,Head;
    TFuture<FReady> Loading;
    FReady Worn;
    TArray<FVector> Vertices,Normals;
    TArray<FProcMeshTangent> Tangents;
    KoopExpression::Weights Previous{};
    float PreviousJaw=0,PreviousFrown=0;
    uint32 Requested=0,Session=0,Last=0;
    float Lift=0;
    void Clear()
    {
        for (auto* Ptr : {&Body,&Head})
        {
            if (Ptr->IsValid()) Ptr->Get()->DestroyComponent();
            Ptr->Reset();
        }
        Loading=TFuture<FReady>();
        Worn.Reset();
        Requested=Session=Last=0;
        Lift=0;
    }
    void Visible(bool On)
    {
        if (Body.IsValid()) Body->SetVisibility(On);
        if (Head.IsValid()) Head->SetVisibility(On);
    }
    bool Install(AActor* Owner,FReady Item)
    {
        UMaterialInterface* Mat=nullptr;
        if (Item->bPalette)
        {
            const FString Name=TEXT("M_V4_portrait2_Both")+KoopSurfaces::Suffix();
            const FString Path=TEXT("/Game/KOOP/Generated/V4/")+Name+TEXT(".")+Name;
            Mat=LoadObject<UMaterialInterface>(nullptr,*Path,nullptr,LOAD_NoWarn);
            if (!Mat)
            {
                // A previous bake can still display this outfit. Give it
                // the linear values that its material actually expects.
                auto Restore=[&](FProcMeshSection& Mesh,bool Face,uint32 First)
                {
                    for (auto& V : Mesh.ProcVertexBuffer)
                    {
                        const auto C=Item->View.Colour(Face,First++);
                        V.Color=FColor(C.Red,C.Green,C.Blue,C.Roughness);
                    }
                };
                Restore(Item->Body,false,0);
                Restore(Item->Head,true,0);
                Restore(Item->Fixed,true,Item->Expression.Vertices());
            }
        }
        if (!Mat) Mat=LoadObject<UMaterialInterface>(nullptr,
            TEXT("/Game/KOOP/Generated/V4/M_V4_portrait1_Both.M_V4_portrait1_Both"));
        if (!Mat) return false;
        auto Set=[&](TWeakObjectPtr<UProceduralMeshComponent>& Target,FProcMeshSection& Data)
        {
            if (!Data.ProcVertexBuffer.Num())
            {
                if (Target.IsValid()) Target->DestroyComponent();
                Target.Reset();
                return;
            }
            if (!Target.IsValid())
            {
                Target=NewObject<UProceduralMeshComponent>(Owner);
                Owner->AddInstanceComponent(Target.Get());
                Target->SetMobility(EComponentMobility::Movable);
                Target->SetCollisionEnabled(ECollisionEnabled::NoCollision);
                Target->SetGenerateOverlapEvents(false);
                Target->SetCastShadow(true);
                Target->RegisterComponent();
            }
            Target->SetMaterial(0,Mat);
            Target->SetProcMeshSection(0,Data);
            Data=FProcMeshSection();
        };
        Set(Body,Item->Body);
        Set(Head,Item->Head);
        if (Head.IsValid())
        {
            if (Item->Fixed.ProcVertexBuffer.Num())
            {
                Head->SetMaterial(1,Mat);
                Head->SetProcMeshSection(1,Item->Fixed);
                Item->Fixed=FProcMeshSection();
            }
            else if (Head->GetNumSections()>1) Head->ClearMeshSection(1);
        }
        Previous={};
        PreviousJaw=PreviousFrown=0;
        Worn=MoveTemp(Item);
        Last=0;
        Lift=0;
        return true;
    }
    void AnimateFace(uint32 Tick,const KoopCrowd::Closeup* Guest)
    {
        const auto& E=Worn->Expression;
        if (!E.Vertices() || !Head.IsValid()) return;
        const auto W=Guest ? Guest->Curves : E.Frame(Tick);
        const float Jaw=Guest?Guest->Jaw:0,Frown=Guest?Guest->Frown:0;
        if (W==Previous && Jaw==PreviousJaw && Frown==PreviousFrown) return;
        PreviousJaw=Jaw;
        PreviousFrown=Frown;
        Previous=W;
        const int32 N=int32(E.Vertices());
        Vertices.SetNumUninitialized(N,EAllowShrinking::No);
        Normals.SetNumUninitialized(N,EAllowShrinking::No);
        Tangents.SetNum(N,EAllowShrinking::No);
        for (int32 I=0;I<N;++I)
        {
            const auto Base=Worn->View.Point(true,0,I);
            Vertices[I]=Vec(Base.Point);
            Normals[I]=Vec(Base.Normal);
        }
        auto Add=[this](const KoopExpression::Delta& D,float Weight)
        {
            Vertices[int32(D.Index)]+=Vec(D.Point)*double(Weight);
            Normals[int32(D.Index)]+=Vec(D.Normal)*double(Weight);
        };
        E.Add(W,Add);
        Worn->Hands.Express(Jaw,Frown,Add);
        for (int32 I=0;I<N;++I)
        {
            if (!Normals[I].Normalize()) Normals[I]=FVector::UpVector;
            FVector Tangent,Other;
            Normals[I].FindBestAxisVectors(Tangent,Other);
            Tangents[I]=FProcMeshTangent(Tangent,false);
        }
        Head->UpdateMeshSection(0,Vertices,Normals,TArray<FVector2D>(),TArray<FColor>(),Tangents);
    }
    bool Apply(AActor* Owner,const FString& Folder,const KoopLive::Frame& F,
        const KoopCrowd::Closeup* Guest=nullptr)
    {
        if (Session!=F.Session)
        {
            Clear();
            Session=F.Session;
        }
        if (F.Mode!=1 || !F.Outfit) { Visible(false); return false; }
        if (Requested!=F.Outfit)
        {
            Requested=F.Outfit;
            const FString Path=FPaths::Combine(Folder,TEXT("Outfit.kwo"));
            Loading=Async(EAsyncExecution::ThreadPool,[Path,Id=Session,Revision=Requested]()
                { return ReadOutfit(Path,Id,Revision); });
        }
        if (Loading.IsValid() && Loading.IsReady())
        {
            FReady Item=Loading.Get();
            Loading=TFuture<FReady>();
            if (!Item || Item->View.Revision()!=Requested || !Install(Owner,MoveTemp(Item)))
                UE_LOG(LogTemp,Warning,TEXT("KOOP_LINK retained the shared model after an invalid outfit"));
        }
        if (!Worn || Worn->View.Revision()!=Requested || !Body.IsValid() ||
            (Guest && Guest->Action && Guest->Action->Legs && !Worn->Hands.Supports(Guest->Action)))
        {
            Visible(false);
            return false;
        }
        const auto& V=Worn->View;
        const uint32 A=Guest ? Guest->Current.A : KoopOutfit::Pose(F);
        const uint32 B=Guest ? Guest->Current.B : (A/16)*16+(A+1)%16;
        const float Alpha=Guest ? Guest->Current.Alpha :
            (A>=16 && A<32 ? float(F.Simulation%9)/9.f : FMath::Frac(F.Stride*16.f));
        if (Last!=F.Simulation)
        {
            Last=F.Simulation;
            const int32 N=int32(V.Vertices(false));
            Vertices.SetNumUninitialized(N,EAllowShrinking::No);
            Normals.SetNumUninitialized(N,EAllowShrinking::No);
            Tangents.SetNum(N,EAllowShrinking::No);
            for (int32 I=0;I<N;++I)
            {
                const auto From=V.Point(false,A,I),To=V.Point(false,B,I);
                Vertices[I]=FMath::Lerp(Vec(From.Point),Vec(To.Point),double(Alpha));
                Normals[I]=FMath::Lerp(Vec(From.Normal),Vec(To.Normal),double(Alpha));
                if (Guest && Guest->Weight>0)
                {
                    const auto& Prev=Guest->Previous;
                    const auto X=V.Point(false,Prev.A,I),Y=V.Point(false,Prev.B,I);
                    Vertices[I]=FMath::Lerp(Vertices[I],FMath::Lerp(Vec(X.Point),Vec(Y.Point),double(Prev.Alpha)),double(Guest->Weight));
                    Normals[I]=FMath::Lerp(Normals[I],FMath::Lerp(Vec(X.Normal),Vec(Y.Normal),double(Prev.Alpha)),double(Guest->Weight));
                }
            }
            if (Guest && Guest->Action) Worn->Hands.Move(Guest->Action,
                [this](uint32 I,KoopLive::Position P,KoopLive::Position D)
                {
                    Vertices[int32(I)]+=Vec(P);
                    Normals[int32(I)]+=Vec(D);
                });
            if (Guest) Worn->Collar.Turn(V,*Guest,Vertices,Normals);
            // Measure the surface of the actual coat and shoes after posing.
            auto Ground=Guest ? Guest->Ground : KoopCrowd::GroundContact{};
            for (int32 I=0;I<N;++I)
            {
                Ground.Include(float(Vertices[I].Z));
                Normals[I]=Normals[I].GetSafeNormal();
                if (Normals[I].IsNearlyZero()) Normals[I]=FVector::UpVector;
                FVector T,U;
                Normals[I].FindBestAxisVectors(T,U);
                Tangents[I]=FProcMeshTangent(T,false);
            }
            Body->UpdateMeshSection(0,Vertices,Normals,TArray<FVector2D>(),TArray<FColor>(),Tangents);
            Lift=Ground.Lift();
            AnimateFace(F.Simulation,Guest);
        }
        // A draw can repeat the simulation tick. Move the head and the
        // body together and reuse the correction with the cached vertices.
        const FTransform Root(FRotator(0,F.Yaw,0),Vec(F.Player)+FVector(0,0,Lift));
        Body->SetWorldTransform(Root);
        if (Head.IsValid())
        {
            FTransform Pose;
            Pose.Blend(Local(V.Transform(A)),Local(V.Transform(B)),Alpha);
            if (Guest)
            {
                if (Guest->Weight>0)
                {
                    const auto& Prev=Guest->Previous;
                    FTransform Prior;
                    Prior.Blend(Local(V.Transform(Prev.A)),Local(V.Transform(Prev.B)),Prev.Alpha);
                    Pose.BlendWith(Prior,Guest->Weight);
                }
                if (Guest->Action && Guest->Action->FittedLegs) Pose=Local(Guest->Action->Head());
                Pose.SetRotation(FQuat(FVector::UpVector,Guest->Yaw)*
                    FQuat(FVector::RightVector,Guest->Pitch)*Pose.GetRotation());
            }
            Head->SetWorldTransform(Pose*Root);
        }
        Visible(true);
        return true;
    }
};
}
