#pragma once

#include "KoopOutfit.h"
#include "KoopPoseWindow.h"
#include "KoopExpression.h"
#include "KoopCloseup.h"
#include "KoopHandsets.h"
#include "KoopMeshLifetime.h"
#include "KoopPalette.h"
#include "KoopPortraitBasis.h"
#include "KoopEyeSections.h"
#include "KoopSurfaces.h"
#include "Async/Async.h"
#include "HAL/FileManager.h"
#include "HAL/IConsoleManager.h"
#include "Materials/MaterialInterface.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"
#include "ProceduralMeshComponent.h"
#include "ProfilingDebugging/CsvProfiler.h"
#include "Serialization/Archive.h"
#include "GameFramework/Actor.h"

namespace KoopFitting
{
static TAutoConsoleVariable<int32> PoseCache(TEXT("r.KOOP.CrowdPoseCache"),1,
    TEXT("Prefetch nearby KWC1 poses. 0 expands all rows. Applies at the next fitting."));
static TAutoConsoleVariable<int32> ClothBasisMode(TEXT("r.KOOP.ClothBasis"),1,
    TEXT("Carry the fitted fabric tangent from its neutral pose. 0 uses the per-frame axes. Applies at the next fitting."));
static TAutoConsoleVariable<int32> SplitEyesMode(TEXT("r.KOOP.SplitEyes"),0,
    TEXT("Update the player's fitted eyes separately when possible. Adds a mesh section. Applies at the next fitting."));

inline UMaterialInterface* PortraitMaterial()
{
    const FString Name=TEXT("M_V4_portrait2_Both")+KoopSurfaces::Suffix();
    const FString Path=TEXT("/Game/KOOP/Generated/V4/")+Name+TEXT(".")+Name;
    return LoadObject<UMaterialInterface>(nullptr,*Path,nullptr,LOAD_NoWarn);
}
inline UMaterialInterface* PlainMaterial()
{
    return LoadObject<UMaterialInterface>(nullptr,
        TEXT("/Game/KOOP/Generated/V4/M_V4_portrait1_Both.M_V4_portrait1_Both"),nullptr,LOAD_NoWarn);
}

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
    bool bPalette=false,bClothGuide=false;
    KoopOutfit::View View;
    TSharedPtr<KoopOutfit::PoseWindow,ESPMode::ThreadSafe> Window;
    KoopExpression::View Expression;
    KoopHandsets::Track Handset;
    KoopPortrait::EyeSections Sections;
    FProcMeshSection Body,Head,Fixed,Eyes;
};
using FReady = TSharedPtr<FPrepared,ESPMode::ThreadSafe>;

// Read the header and payload from a single handle. A later wardrobe
// replacement cannot splice a different actor into this job. Reserve the
// final byte count up front to avoid a second copy of the file at resize.
inline bool ReadGuest(const FString& File,uint32 Session,uint32 Revision,FPrepared& Item,bool& bCompact,
    bool bCache,KoopOutfit::RowRequest First)
{
    TUniquePtr<FArchive> Reader(IFileManager::Get().CreateFileReader(*File));
    if (!Reader) return false;
    const int64 Length=Reader->TotalSize();
    KoopOutfit::Header H{};
    if (Length<int64(sizeof(H)) || Length>KoopOutfit::MaximumBytes) return false;
    Reader->Serialize(&H,sizeof(H));
    if (Reader->IsError() || H.Session!=Session || H.Revision!=Revision) return false;
    bCompact=!std::memcmp(H.Tag,"KWC1",4);
    if (!bCompact && std::memcmp(H.Tag,"KWO1",4)) return false;
    const uint32 Full=bCompact ? KoopOutfit::Compact::Capacity(H,Length,Session,Revision) : uint32(Length);
    if (!Full) return false;
    const bool bPaged=bCompact && bCache && KoopOutfit::PoseWindow::Fits(H,Length,Full);
    auto& Bytes=Item.Bytes;
    Bytes.SetNumUninitialized(bPaged ? int32(Length) : int32(Full));
    std::memcpy(Bytes.GetData(),&H,sizeof(H));
    Reader->Serialize(Bytes.GetData()+sizeof(H),Length-int64(sizeof(H)));
    if (Reader->IsError() || !Reader->Close()) return false;
    if (!bCompact) return true;
    if (bPaged)
    {
        Item.Window=MakeShared<KoopOutfit::PoseWindow,ESPMode::ThreadSafe>();
        return Item.Window->Open(Bytes.GetData(),Bytes.Num(),Session,Revision,Item.View,First);
    }
    KoopOutfit::Compact Skin;
    return Skin.Open(Bytes.GetData(),Length,Session,Revision) && Skin.Expand(Bytes.GetData(),Bytes.Num());
}

// Validate and construct vertex buffers off the game thread. This job owns
// the immutable bytes referenced by View. Never capture an Actor or World.
inline FReady ReadOutfit(const FString& File,uint32 Session,uint32 Revision,bool bGuest,
    bool bCache,KoopOutfit::RowRequest FirstRows,bool bCloth,bool bSplitEyes)
{
    const int64 Length=IFileManager::Get().FileSize(*File);
    if (Length<=0 || Length>KoopOutfit::MaximumBytes) return {};
    FReady Item=MakeShared<FPrepared,ESPMode::ThreadSafe>();
    auto& V=Item->View;
    bool bCompact=false;
    const bool Loaded=bGuest ? ReadGuest(File,Session,Revision,*Item,bCompact,bCache,FirstRows) :
        FFileHelper::LoadFileToArray(Item->Bytes,*File);
    if (!Loaded || (!Item->Window && !V.Open(Item->Bytes.GetData(),Item->Bytes.Num(),Session,Revision))) return {};
    const auto* Neutral=Item->Window ? Item->Window->Neutral() : nullptr;
    if (Item->Window && !Neutral) return {};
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
    if (bGuest)
    {
        const FString Grip=FPaths::Combine(FPaths::GetPath(File),TEXT("Handset.kph"));
        if (IFileManager::Get().FileSize(*Grip)==KoopHandsets::Track::Size &&
            FFileHelper::LoadFileToArray(Bytes,*Grip))
            Item->Handset.Open(Bytes.GetData(),Bytes.Num(),V,Session);
    }
    KoopPalette::View Palette;
    const int64 LengthOfFinish=IFileManager::Get().FileSize(*Finish);
    Item->bPalette=LengthOfFinish>0 && LengthOfFinish<=KoopPalette::MaximumBytes &&
        FFileHelper::LoadFileToArray(Bytes,*Finish) && Palette.Open(Bytes.GetData(),Bytes.Num(),V,Session);
    // A compact close-up is offered only as an atomic, fully dressed set.
    if (bCompact && (!Moving || !Item->bPalette)) return {};
    auto& Sections=Item->Sections;
    if (bSplitEyes && !bGuest && Moving && Item->bPalette) Sections.Open(V,Palette,Expression);
    // Keep hair and accessories out of the per-frame vertex upload.
    const int32 Parts=Sections.Split()?4:Moving?3:2;
    for (int32 Part=0;Part<Parts;++Part)
    {
        const bool Face=Part!=0;
        const bool Eye=Part==3;
        const bool Dynamic=Moving && (Part==1 || Eye);
        const uint32 First=Part==2?Expression.Vertices():0;
        const uint32 Offset=Part==2?Expression.Indices():0;
        const uint32 N=Dynamic?Sections.Vertices(Eye,Expression.Vertices()):V.Vertices(Face)-First;
        const uint32 M=Dynamic?Sections.Indices(Eye,Expression.Indices()):V.Indices(Face)-Offset;
        auto& Mesh=Eye?Item->Eyes:Part==2?Item->Fixed:Face?Item->Head:Item->Body;
        Mesh.bEnableCollision=false;
        Mesh.bSectionVisible=true;
        Mesh.ProcVertexBuffer.SetNum(int32(N));
        Mesh.ProcIndexBuffer.SetNumUninitialized(int32(M));
        for (uint32 I=0;I<N;++I)
        {
            const uint32 Source=Dynamic?Sections.Source(Eye,I):First+I;
            const auto P=(!Face && Neutral) ? Neutral[I] : V.Point(Face,16,Source);
            const auto C=V.Colour(Face,Source);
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
                const auto Colour=Palette.At(Face,Source);
                Out.Color=FColor(Colour.Red,Colour.Green,Colour.Blue,C.Roughness);
                // Store the neutral position in centimetres once. Shading
                // moves with the garment through every subsequent pose.
                Out.UV0=FVector2D(Out.Position.X,Out.Position.Y);
                Out.UV1=FVector2D(Out.Position.Z,uint8(Colour.Kind));
                if (bCloth && !Face && Colour.Kind==KoopPalette::Surface::Fabric)
                {
                    // The section already keeps four UVs. Preserve the
                    // guide in its CPU doubles when row 16 is evicted.
                    // The material reads UV0/1 only.
                    const auto Guide=KoopPortrait::ClothBasis::Neutral(Out.Normal.X,Out.Normal.Y,Out.Normal.Z);
                    Out.UV2=FVector2D(Guide.X,Guide.Y);
                    Out.UV3=FVector2D(Guide.Z,Guide.Scale);
                    Item->bClothGuide=true;
                }
            }
            Mesh.SectionLocalBox+=Out.Position;
        }
        for (uint32 I=0;I<M;++I)
            Mesh.ProcIndexBuffer[I]=Dynamic?Sections.Index(V,Eye,I):V.At(Face,Offset+I)-First;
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
    uint32 Requested=0,Session=0,LastA=0,LastB=0,WornActor=0,RequestedActor=0;
    float LastBlend=-1.f;
    float Lift=0,LastYaw=0,LastPitch=0;
    bool bPosed=false;
    void Clear()
    {
        KoopMeshLifetime::Retire(Body);
        KoopMeshLifetime::Retire(Head);
        Loading=TFuture<FReady>();
        Worn.Reset();
        Requested=Session=WornActor=RequestedActor=0;
        LastBlend=-1.f;
        Lift=LastYaw=LastPitch=0;
        bPosed=false;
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
            Mat=PortraitMaterial();
            if (!Mat)
            {
                // A previous bake can still display this outfit. Give it
                // the linear values that its material actually expects.
                Item->bClothGuide=false;
                auto Restore=[&](FProcMeshSection& Mesh,bool Face,uint32 First,bool Eye=false)
                {
                    uint32 I=0;
                    for (auto& V : Mesh.ProcVertexBuffer)
                    {
                        const uint32 Source=Face && First==0 ? Item->Sections.Source(Eye,I) : First+I;
                        const auto C=Item->View.Colour(Face,Source);
                        V.Color=FColor(C.Red,C.Green,C.Blue,C.Roughness);
                        ++I;
                    }
                };
                Restore(Item->Body,false,0);
                Restore(Item->Head,true,0);
                Restore(Item->Fixed,true,Item->Expression.Vertices());
                Restore(Item->Eyes,true,0,true);
            }
        }
        if (!Mat) Mat=PlainMaterial();
        if (!Mat) return false;
        auto Set=[&](TWeakObjectPtr<UProceduralMeshComponent>& Target,FProcMeshSection& Data)
        {
            if (!Data.ProcVertexBuffer.Num())
            {
                KoopMeshLifetime::Retire(Target);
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
            if (Item->Eyes.ProcVertexBuffer.Num())
            {
                Head->SetMaterial(2,Mat);
                Head->SetProcMeshSection(2,Item->Eyes);
                Item->Eyes=FProcMeshSection();
            }
            else if (Head->GetNumSections()>2) Head->ClearMeshSection(2);
        }
        Previous={};
        PreviousJaw=PreviousFrown=0;
        Worn=MoveTemp(Item);
        LastBlend=-1.f;
        Lift=LastYaw=LastPitch=0;
        bPosed=false;
        return true;
    }
    void UploadFace(const KoopExpression::Weights& W,bool Eye,float Jaw=0,float Frown=0)
    {
        const auto& E=Worn->Expression;
        const auto& Sections=Worn->Sections;
        const int32 N=int32(Sections.Vertices(Eye,E.Vertices()));
        Vertices.SetNumUninitialized(N,EAllowShrinking::No);
        Normals.SetNumUninitialized(N,EAllowShrinking::No);
        Tangents.SetNum(N,EAllowShrinking::No);
        for (int32 I=0;I<N;++I)
        {
            const auto Base=Worn->View.Point(true,0,Sections.Source(Eye,uint32(I)));
            Vertices[I]=Vec(Base.Point);
            Normals[I]=Vec(Base.Normal);
        }
        Sections.Add(E,Eye,W,[this](uint32 I,const KoopExpression::Delta& D,float Weight)
        {
            Vertices[int32(I)]+=Vec(D.Point)*double(Weight);
            Normals[int32(I)]+=Vec(D.Normal)*double(Weight);
        });
        // Only player eyes can split. Guest jaw and frown tracks always
        // address the original moving portrait and use its vertex indices.
        if (!Sections.Split() && (Jaw || Frown))
            Worn->Hands.Express(Jaw,Frown,[this](const KoopExpression::Delta& D,float Weight)
            {
                Vertices[int32(D.Index)]+=Vec(D.Point)*double(Weight);
                Normals[int32(D.Index)]+=Vec(D.Normal)*double(Weight);
            });
        for (int32 I=0;I<N;++I)
        {
            if (!Normals[I].Normalize()) Normals[I]=FVector::UpVector;
            FVector Tangent,Other;
            Normals[I].FindBestAxisVectors(Tangent,Other);
            Tangents[I]=FProcMeshTangent(Tangent,false);
        }
        Head->UpdateMeshSection(Eye?2:0,Vertices,Normals,TArray<FVector2D>(),TArray<FColor>(),Tangents);
    }
    void AnimateFace(uint32 Tick,const KoopCrowd::Closeup* Guest)
    {
        const auto& E=Worn->Expression;
        if (!E.Vertices() || !Head.IsValid()) return;
        const auto W=Guest ? Guest->Curves : E.Frame(Tick);
        const float Jaw=Guest ? Guest->Jaw : 0,Frown=Guest ? Guest->Frown : 0;
        if (W==Previous && Jaw==PreviousJaw && Frown==PreviousFrown) return;
        PreviousJaw=Jaw;
        PreviousFrown=Frown;
        if (Guest)
        {
            UploadFace(W,false,Jaw,Frown);
        }
        else
        {
            CSV_SCOPED_TIMING_STAT(KoopWorld,PlayerExpression);
            const auto& Sections=Worn->Sections;
            const bool bFace=!Sections.Split() || Sections.Changed(false,Previous,W);
            const bool bEye=Sections.Changed(true,Previous,W);
            if (bFace) UploadFace(W,false);
            if (bEye) UploadFace(W,true);
#if CSV_PROFILER && !CSV_PROFILER_MINIMAL
            const uint32 Count=E.Vertices();
            const uint32 Sent=(bFace?Sections.Vertices(false,Count):0u)+(bEye?Sections.Vertices(true,Count):0u);
            CSV_CUSTOM_STAT(KoopWorld,PlayerExpressionFull,int32(Count),ECsvCustomStatOp::Accumulate);
            CSV_CUSTOM_STAT(KoopWorld,PlayerExpressionSent,int32(Sent),ECsvCustomStatOp::Accumulate);
            CSV_CUSTOM_STAT(KoopWorld,PlayerEyeUpdates,int32(bEye),ECsvCustomStatOp::Accumulate);
#endif
        }
        Previous=W;
    }
    bool Apply(AActor* Owner,const FString& Folder,const KoopLive::Frame& F,
        const KoopCrowd::Closeup* Guest=nullptr,bool bSingleFrame=false,uint32 GuestActor=0)
    {
        if (Session!=F.Session)
        {
            Clear();
            Session=F.Session;
        }
        if (F.Mode!=1 || !F.Outfit) { Visible(false); return false; }
        if (Requested==F.Outfit && RequestedActor!=GuestActor) { Visible(false); return false; }
        const bool Transition=Guest && Guest->Weight>0;
        KoopOutfit::RowRequest Rows;
        if (Guest)
        {
            Rows.A=Guest->Current.A;
            Rows.B=Guest->Current.B;
            if (Transition) { Rows.C=Guest->Previous.A; Rows.D=Guest->Previous.B; }
        }
        if (Requested!=F.Outfit)
        {
            Requested=F.Outfit;
            RequestedActor=GuestActor;
            const FString Path=FPaths::Combine(Folder,TEXT("Outfit.kwo"));
            const bool bCache=Guest && PoseCache.GetValueOnGameThread()!=0;
            const bool bCloth=ClothBasisMode.GetValueOnGameThread()!=0;
            const bool bSplitEyes=!Guest && SplitEyesMode.GetValueOnGameThread()!=0;
            Loading=Async(EAsyncExecution::ThreadPool,[Path,Id=Session,Revision=Requested,bGuest=Guest!=nullptr,
                bCache,Rows,bCloth,bSplitEyes]()
                { return ReadOutfit(Path,Id,Revision,bGuest,bCache,Rows,bCloth,bSplitEyes); });
        }
        // Only a finite, disconnected atlas survey has no second frame.
        // Keep loading asynchronous throughout normal play.
        if (Loading.IsValid() && (bSingleFrame || Loading.IsReady()))
        {
            FReady Item=Loading.Get();
            Loading=TFuture<FReady>();
            if (!Item || Item->View.Revision()!=Requested || !Install(Owner,MoveTemp(Item)))
            {
                UE_LOG(LogTemp,Warning,TEXT("KOOP_LINK retained the shared model after an invalid outfit"));
            }
            else WornActor=GuestActor;
        }
        // Avoid a one-frame return to the shared rig when only a nearby
        // walk recording changed. A different actor, session or failed job
        // must never be shown in an earlier visitor's outfit.
        const bool SameGuest=Guest && GuestActor && WornActor==GuestActor;
        if (!Worn || (Guest && !SameGuest) || !Body.IsValid() ||
            (Guest && Guest->Action && Guest->Action->Legs && !Worn->Hands.Supports(Guest->Action)) ||
            (Worn->View.Revision()!=Requested && !(SameGuest && Loading.IsValid() && !Guest->Action)))
        {
            Visible(false);
            return false;
        }
        const auto& V=Worn->View;
        const auto& Window=Worn->Window;
        if (Guest)
        {
            // Only the active wardrobe payload and row cache. The same
            // expression file and render mesh are used by both readers.
            const int32 Resident=int32(Worn->Bytes.GetAllocatedSize()+(Window ? Window->Bytes() : 0));
            const int32 Expanded=Window ? int32(Window->Expanded()) : Worn->Bytes.Num();
            CSV_CUSTOM_STAT(KoopWorld,CrowdPoseBytes,Resident,ECsvCustomStatOp::Accumulate);
            CSV_CUSTOM_STAT(KoopWorld,CrowdPoseFullBytes,Expanded,ECsvCustomStatOp::Accumulate);
            if (bSingleFrame)
                UE_LOG(LogTemp,Display,TEXT("KOOP_POSE_CACHE active=%d bytes=%d expanded=%d"),Window.IsValid()?1:0,Resident,Expanded);
        }
        const uint32 A=Guest ? Guest->Current.A : KoopOutfit::Pose(F);
        const uint32 B=Guest ? Guest->Current.B : (A/16)*16+(A+1)%16;
        const float Alpha=Guest ? Guest->Current.Alpha :
            (A>=16 && A<32 ? float(F.Simulation%9)/9.f : FMath::Frac(F.Stride*16.f));
        // A changing gaze need not upload a stationary outfit. Invalidate
        // the cached pair during a crossfade, including its last frame.
        const bool Posed=Guest && Guest->Action && Guest->Action->Hands;
        const bool Turned=Guest && (Guest->Yaw!=LastYaw || Guest->Pitch!=LastPitch);
        if (Transition || Posed || bPosed || Turned || A!=LastA || B!=LastB || Alpha!=LastBlend)
        {
            KoopOutfit::RowSample Sample;
            if (Window)
            {
                CSV_SCOPED_TIMING_STAT(KoopWorld,CrowdPoseRows);
                Sample=Window->Sample(Rows);
                if (!Sample.A || !Sample.B || (Transition && (!Sample.C || !Sample.D))) { Visible(false); return false; }
                CSV_CUSTOM_STAT(KoopWorld,CrowdPoseMisses,int32(Sample.Missing),ECsvCustomStatOp::Accumulate);
                if (!bSingleFrame && Window->Predict(Rows))
                {
                    // A late job cannot keep an outfit, component or actor
                    // alive. A replacement always owns a distinct window.
                    TWeakPtr<KoopOutfit::PoseWindow,ESPMode::ThreadSafe> Weak=Window;
                    AsyncTask(ENamedThreads::AnyBackgroundThreadNormalTask,[Weak]()
                    {
                        if (auto Pages=Weak.Pin()) Pages->Run();
                    });
                }
            }
            LastYaw=Guest ? Guest->Yaw : 0;
            LastPitch=Guest ? Guest->Pitch : 0;
            bPosed=Posed;
            LastA=A;
            LastB=B;
            LastBlend=Transition ? -1.f : Alpha;
            const int32 N=int32(V.Vertices(false));
            const auto* Section=Worn->bClothGuide ? Body->GetProcMeshSection(0) : nullptr;
            const auto* Guides=Section && Section->ProcVertexBuffer.Num()==N ? Section->ProcVertexBuffer.GetData() : nullptr;
            Vertices.SetNumUninitialized(N,EAllowShrinking::No);
            Normals.SetNumUninitialized(N,EAllowShrinking::No);
            Tangents.SetNum(N,EAllowShrinking::No);
            for (int32 I=0;I<N;++I)
            {
                const auto From=Sample.A ? Sample.A[I] : V.Point(false,A,I);
                Vertices[I]=Vec(From.Point);
                Normals[I]=Vec(From.Normal);
                if (Alpha>0)
                {
                    const auto To=Sample.B ? Sample.B[I] : V.Point(false,B,I);
                    Vertices[I]=FMath::Lerp(Vertices[I],Vec(To.Point),double(Alpha));
                    Normals[I]=FMath::Lerp(Normals[I],Vec(To.Normal),double(Alpha));
                }
                if (Transition)
                {
                    const auto& Prev=Guest->Previous;
                    const auto X=Sample.C ? Sample.C[I] : V.Point(false,Prev.A,I);
                    const auto Y=Sample.D ? Sample.D[I] : V.Point(false,Prev.B,I);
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
            if (Guest)
            {
                if (Window) Worn->Collar.Turn(*Window,*Guest,Vertices,Normals);
                else Worn->Collar.Turn(V,*Guest,Vertices,Normals);
            }
            // Measure the surface of the actual coat and shoes after posing.
            auto Ground=Guest ? Guest->Ground : KoopCrowd::GroundContact{};
            for (int32 I=0;I<N;++I)
            {
                Ground.Include(float(Vertices[I].Z));
                Normals[I]=Normals[I].GetSafeNormal();
                if (Normals[I].IsNearlyZero()) Normals[I]=FVector::UpVector;
                FVector T,U;
                bool bCarried=false;
                if (Guides && Guides[I].UV3.Y!=0.)
                {
                    const auto& G=Guides[I];
                    const KoopPortrait::ClothBasis Basis{G.UV2.X,G.UV2.Y,G.UV3.X,G.UV3.Y};
                    bCarried=Basis.Carry(Normals[I],T);
                }
                if (!bCarried) Normals[I].FindBestAxisVectors(T,U);
                Tangents[I]=FProcMeshTangent(T,false);
            }
            Body->UpdateMeshSection(0,Vertices,Normals,TArray<FVector2D>(),TArray<FColor>(),Tangents);
            Lift=Ground.Lift();
        }
        AnimateFace(F.Simulation,Guest);
        // A draw can repeat the simulation tick. Move the head and the
        // body together and reuse the correction with the cached vertices.
        const FTransform Root(FRotator(0,F.Yaw,0),Vec(F.Player)+FVector(0,0,Lift));
        Body->SetWorldTransform(Root);
        if (Head.IsValid())
        {
            FTransform Pose;
            auto At=[&](uint32 Row){return Local(Window ? Window->Transform(Row) : V.Transform(Row));};
            Pose.Blend(At(A),At(B),Alpha);
            if (Guest)
            {
                if (Guest->Weight>0)
                {
                    const auto& Prev=Guest->Previous;
                    FTransform Prior;
                    Prior.Blend(At(Prev.A),At(Prev.B),Prev.Alpha);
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
