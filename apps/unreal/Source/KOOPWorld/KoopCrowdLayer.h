#pragma once

#include "KoopFaces.h"
#include "KoopCrowdView.h"
#include "KoopWalks.h"
#include "KoopDress.h"
#include "KoopHandsetLayer.h"
#include "GameFramework/Actor.h"
#include "HAL/FileManager.h"
#include "HAL/IConsoleManager.h"
#include "Materials/MaterialInterface.h"
#include "Misc/Crc.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"
#include "ProceduralMeshComponent.h"

namespace KoopCrowd
{
// Only nearby, ordinary actors need a deforming component. Farther citizens
// and artist-supplied variants continue through the existing mesh batches.
static TAutoConsoleVariable<int32> NearCount(TEXT("r.KOOP.CrowdRigCount"),12,
    TEXT("Nearby walkers with continuous gait. Zero keeps all original instances."));
static TAutoConsoleVariable<int32> CrowdPigment(TEXT("r.KOOP.CrowdPigment"),1,
    TEXT("Transfer actor skin colour and original hair shading to nearby walkers."));
static TAutoConsoleVariable<int32> CrowdViewPriority(TEXT("r.KOOP.CrowdViewPriority"),1,
    TEXT("Prefer in-view walkers within the existing crowd rig budget."));
static TAutoConsoleVariable<int32> CrowdExpressions(TEXT("r.KOOP.CrowdExpressions"),1,
    TEXT("Use the original eyelid, gaze and smile movements on nearby walkers."));
static TAutoConsoleVariable<int32> CrowdContact(TEXT("r.KOOP.CrowdContact"),1,
    TEXT("Reduce shoe penetration and sliding on the original walking plane."));
static TAutoConsoleVariable<int32> CrowdWalks(TEXT("r.KOOP.CrowdWalks"),1,
    TEXT("Use the source walking clips on nearby crowd rigs."));
struct FWalker
{
    TWeakObjectPtr<UProceduralMeshComponent> Mesh;
    uint32 Serial=0;
    const Rig* Body=nullptr;
    Face Outfit;
    Gait Motion{};
    KoopLayers::Walk Walking{};
    uint32 Holding=0;
    KoopHandsets::Basis PhonePose{};
    uint32 LastRow=0;
    float Openness=1,Gaze=0;
    bool bPortrait=false,bDetailedColour=false,bMovingFace=false,bContact=false;
    FootContact Contact;
    TArray<FVector> Points,Normals;
    TArray<FProcMeshTangent> Tangents;

    void Remove()
    {
        KoopMeshLifetime::Retire(Mesh);
        Body=nullptr;
    }

    bool Draw(AActor* Owner,const Rig& R,uint32 Row,const Gait& G,const Face& F,const KoopLive::Actor& A,uint32 Tick,
        bool UseColour,bool AnimateFace,bool GroundFeet,const WalkTable& Clips,uint32 Index,KoopLayers::Walk W,
        uint32 Joint,const KoopHandsets::Basis* Grip)
    {
        if (!Mesh.IsValid())
        {
            auto* Mat=KoopFitting::PortraitMaterial();
            bPortrait=Mat!=nullptr;
            if (!Mat) Mat=KoopFitting::PlainMaterial();
            if (!Mat) return false;
            Mesh=NewObject<UProceduralMeshComponent>(Owner);
            Owner->AddInstanceComponent(Mesh.Get());
            Mesh->SetMobility(EComponentMobility::Movable);
            Mesh->SetCastShadow(true);
            Mesh->SetCollisionEnabled(ECollisionEnabled::NoCollision);
            Mesh->SetGenerateOverlapEvents(false);
            Mesh->SetCanEverAffectNavigation(false);
            Mesh->SetMaterial(0,Mat);
            Mesh->RegisterComponent();
            Body=nullptr;
        }
        Expression E(F,A.Id);
        const bool Enabled=UseColour && bPortrait;
        const bool Changed=Body!=&R || !F.SameOutfit(Outfit) || bDetailedColour!=Enabled;
        const bool UpdateMotion=bMovingFace!=AnimateFace || bContact!=GroundFeet || Joint!=Holding ||
            W.Clip!=Walking.Clip || W.Previous!=Walking.Previous || W.Weight!=Walking.Weight;
        if (Body!=&R || bContact!=GroundFeet) Contact=FootContact{};
        bMovingFace=AnimateFace;
        bContact=GroundFeet;
        bDetailedColour=Enabled;
        // A frozen survey or a paused simulation can still move the camera.
        // Keep transforms live but leave the previous vertex buffer alone.
        if (Changed || UpdateMotion || LastRow!=Row || Motion.Phase!=G.Phase || Motion.From!=G.From ||
            Motion.Next!=G.Next || Motion.Weight!=G.Weight || F.Yaw!=Outfit.Yaw ||
            F.Posture!=Outfit.Posture || F.Smile!=Outfit.Smile ||
            Openness!=E.Openness || Gaze!=E.Gaze)
        {
            Pose P=Clips.Sample(R,Index,Row,G,W);
            E.Turned=R.Detailed && R.Look.Turn(P,F.Yaw);
            Holding=Joint;
            if (Grip) PhonePose=KoopHandsets::Attach(*Grip,Joint,R,P,Row,G,F,A.Id);
            PoseBody(R,Row,G,F,E,A,Changed,P);
            Walking=W;
            Body=&R;
            Outfit=F;
            Motion=G;
            LastRow=Row;
            Openness=E.Openness;
            Gaze=E.Gaze;
        }
        Mesh->SetWorldTransform(FTransform(FRotator(A.Pitch,A.Yaw,A.Roll),
            FVector(A.At.X,A.At.Y,A.At.Z),FVector(A.Scale*F.Width,A.Scale*F.Width,A.Scale)));
        Mesh->SetVisibility(true);
        Serial=Tick;
        return true;
    }

    void PoseBody(const Rig& R,uint32 Row,const Gait& G,const Face& F,const Expression& E,
        const KoopLive::Actor& A,bool Changed,const Pose& P)
    {
        const int32 N=int32(R.Rest.size());
        Points.SetNumUninitialized(N,EAllowShrinking::No);
        Normals.SetNumUninitialized(N,EAllowShrinking::No);
        Tangents.SetNum(N,EAllowShrinking::No);
        auto Next=bMovingFace ? R.Expressions.begin() : R.Expressions.end();
        for (int32 I=0;I<N;++I)
        {
            const FaceDelta* Move=nullptr;
            if (Next!=R.Expressions.end() && Next->Index==uint32(I)) { Move=&*Next; ++Next; }
            const auto V=R.Detailed ? E.Skin(R,R.Rest[I],P,Row,G,F,Move) : R.Skin(R.Rest[I],P,Row,G);
            Points[I]=FVector(V.P[0],V.P[1],V.P[2]);
            Normals[I]=FVector(V.N[0],V.N[1],V.N[2]);
            if (Normals[I].IsNearlyZero()) Normals[I]=FVector::UpVector;
            FVector X,Y;
            Normals[I].FindBestAxisVectors(X,Y);
            Tangents[I]=FProcMeshTangent(X,false);
        }
        // Only deform the active hand. Pausing, switching hands, losing
        // the asset or leaving the near range restores the ordinary mesh.
        if (Holding && R.Detailed)
            for (const auto& Finger:(Holding==9 ? R.LeftGrip : R.RightGrip))
            {
                auto Point=R.Rest[Finger.Index];
                Finger.Apply(Point);
                const auto V=E.Skin(R,Point,P,Row,G,F);
                Points[int32(Finger.Index)]=FVector(V.P[0],V.P[1],V.P[2]);
            }
        if (bContact) Contact.Apply(R.Shoes,A,Row,G.Phase,G.Weight,F.Width,F.Time,
            [this](uint32 I)
            {
                const FVector& V=Points[I];
                return KoopLive::Position{float(V.X),float(V.Y),float(V.Z)};
            },
            [this](uint32 I,const KoopLive::Position& Shift,float Weight)
            {
                Points[I]+=FVector(Shift.X,Shift.Y,Shift.Z)*Weight;
            });
        if (Changed)
        {
            TArray<int32> Indices;
            TArray<FColor> Colours;
            TArray<FVector2D> RestXY,RestZKind;
            Indices.Reserve(int32(R.Triangles.size()));
            Colours.Reserve(N);
            if (bPortrait) { RestXY.Reserve(N); RestZKind.Reserve(N); }
            for (std::size_t I=0;I<R.Triangles.size();I+=3)
            {
                const auto* Tri=R.Triangles.data()+I;
                if (R.Detailed && (Hidden(R.Rest[Tri[0]],F) || Hidden(R.Rest[Tri[1]],F) ||
                    Hidden(R.Rest[Tri[2]],F))) continue;
                for (int J=0;J<3;++J) Indices.Add(int32(Tri[J]));
            }
            const Complexion Tone(F,bDetailedColour);
            for (const auto& V:R.Rest)
            {
                const Pigment Paint(R,V,F,Tone);
                const auto* C=Paint.Linear;
                // KWP1 stores sRGB with a linear finish. Legacy portrait1
                // expects linear RGB and has no rest-space detail.
                Colours.Add(FLinearColor(C[0],C[1],C[2],Paint.Roughness).ToFColor(bPortrait));
                if (bPortrait)
                {
                    RestXY.Emplace(V.P[0],V.P[1]);
                    RestZKind.Emplace(V.P[2],uint8(Paint.Kind));
                }
            }
            Mesh->CreateMeshSection(0,Points,Indices,Normals,RestXY,RestZKind,
                TArray<FVector2D>(),TArray<FVector2D>(),Colours,Tangents,false);
        }
        else Mesh->UpdateMeshSection(0,Points,Normals,TArray<FVector2D>(),TArray<FColor>(),Tangents);
    }
};
struct FView
{
    Collection Data,WithFaces;
    WalkTable Clips;
    KoopHandsets::FLayer Phones;
    TMap<uint32,FWalker> People;
    TSet<uint32> Shown;
    KoopFitting::FDisplay Fittings[KoopLayers::CloseupLimit];
    FString Paths[KoopLayers::CloseupLimit];
    uint32 ActiveSlots=0;
    bool Ready=false,HasFaces=false,HasWalks=false;

    void Clear()
    {
        for (auto& Pair:People) Pair.Value.Remove();
        for (auto& Outfit:Fittings) Outfit.Clear();
        ActiveSlots=0;
        People.Empty();
        Data=Collection{};
        WithFaces=Collection{};
        Clips=WalkTable{};
        Phones=KoopHandsets::FLayer{};
        Ready=HasFaces=HasWalks=false;
        Shown.Empty();
    }

    // Negotiate the available features after the first verified
    // base frame. A missing skeleton cannot disable time of day lighting.
    void Attach(const FString& Folder,uint32 Session)
    {
        for (uint32 I=0;I<KoopLayers::CloseupLimit;++I)
            Paths[I]=FPaths::Combine(Folder,FString::Printf(TEXT("Close%u"),I));
        const FString Path=FPaths::Combine(Folder,TEXT("Citizens.kgc"));
        const int64 Bytes=IFileManager::Get().FileSize(*Path);
        TArray<uint8> Table;
        Ready=Bytes>=16 && Bytes<=Collection::Budget &&
            FFileHelper::LoadFileToArray(Table,*Path) && Data.Open(Table.GetData(),Table.Num(),Session,
                [](const Byte* P,U32 Size){ return FCrc::MemCrc32(P,int32(Size)); });
        HasFaces=HasWalks=false;
        if (!Ready) return;
        const FString Extra=FPaths::Combine(Folder,TEXT("Faces.kgf"));
        const int64 Length=IFileManager::Get().FileSize(*Extra);
        HasFaces=Length>=16 && Length<=FaceBudget && FFileHelper::LoadFileToArray(Table,*Extra) &&
            AddFaces(Data,Table.GetData(),Table.Num(),WithFaces);
        const FString WalkPath=FPaths::Combine(Folder,TEXT("Walks.kgw"));
        const int64 WalkBytes=IFileManager::Get().FileSize(*WalkPath);
        HasWalks=WalkBytes>=16 && WalkBytes<=WalkTable::Budget &&
            FFileHelper::LoadFileToArray(Table,*WalkPath) && Clips.Open(Data,Table.GetData(),Table.Num());
    }

    template<typename Accept>
    void Update(AActor* Owner,const KoopLayers::Frame& Layers,Accept Eligible,bool bSingleFrame=false)
    {
        Shown.Reset();
        Phones.Instances.Reset();
        if (!Ready) return;
        const auto& Packet=Layers.Base;
        const auto& F=Packet.State;
        const int32 Limit=FMath::Clamp(NearCount.GetValueOnGameThread(),0,512);
        const bool UseColour=CrowdPigment.GetValueOnGameThread()!=0;
        const bool AnimateFace=CrowdExpressions.GetValueOnGameThread()!=0;
        const bool GroundFeet=CrowdContact.GetValueOnGameThread()!=0;
        const bool UseWalks=HasWalks && Layers.WalkCount && CrowdWalks.GetValueOnGameThread()!=0;
        const bool UsePhones=!Phones.Hands.IsEmpty() && KoopHandsets::Enabled.GetValueOnGameThread()!=0;
        struct FCandidate
        {
            float Range;
            uint32 Id,Row;
            Gait Motion;
            Face Look;
            const Rig* Model;
            uint32 Body;
            KoopLayers::Walk Walk;
        };
        TArray<FCandidate> Choices;
        if (Limit && F.Session==Data.Session && !F.Inside)
        {
            const bool Detailed=HasFaces && Layers.Faces;
            const auto& Table=Detailed ? WithFaces : Data;
            const ViewPriority Priority(F.View,CrowdViewPriority.GetValueOnGameThread()!=0);
            Choices.Reserve(int32(Layers.Count));
            uint32 Cursor=0;
            for (uint32 I=0;I<Layers.Count;++I)
            {
                const Gait G=Layers.At(I);
                const auto A=Packet.At(G.Index);
                uint32 Row;
                const Rig* R=Table.Find(A.Model,Row);
                if (!R || A.Scale<.4f || A.Scale>2.f) continue;
                const auto V=F.View.Eye;
                const float X=A.At.X-V.X,Y=A.At.Y-V.Y,Z=A.At.Z-V.Z;
                const float D=X*X+Y*Y+Z*Z;
                if (D>ViewPriority::RadiusSquared || !Eligible(A.Model)) continue;
                // A small distance hysteresis keeps two crossing people
                // from swapping their high-detail slots every frame.
                const float Score=Priority.Score(D,X,Y,Z,A.Scale,People.Contains(A.Id),
                    Detailed && Layers.Closeup(G.Index)!=nullptr);
                KoopLayers::Walk W{};
                if (UseWalks)
                {
                    while (Cursor<Layers.WalkCount && Layers.AtWalk(Cursor).Index<G.Index) ++Cursor;
                    if (Cursor<Layers.WalkCount && Layers.AtWalk(Cursor).Index==G.Index) W=Layers.AtWalk(Cursor++);
                }
                Choices.Add(FCandidate{Score,A.Id,Row,G,Detailed ? Layers.AtFace(I) : Face{},R,
                    uint32(R-Table.Rigs.data()),W});
            }
            Choices.Sort([](const FCandidate& A,const FCandidate& B)
                { return A.Range==B.Range ? A.Id<B.Id : A.Range<B.Range; });
        }
        uint32 Used=0,FittedNow=0;
        for (const auto& C:Choices)
        {
            if (Shown.Num()>=Limit) break;
            const auto A=Packet.At(C.Motion.Index);
            const uint32 Joint=UsePhones && FVector::DistSquared(KoopFitting::Vec(A.At),
                KoopFitting::Vec(F.View.Eye))<=2500.*2500. ? KoopHandsets::Wrist(C.Row,C.Motion,C.Walk) : 0u;
            if (const auto* Fit=Layers.Closeup(C.Motion.Index))
            {
                Closeup Look;
                if (HasFaces && Look.Set(C.Row,C.Motion,C.Look,C.Id))
                {
                    Used|=1u<<Fit->Slot;
                    auto Guest=F;
                    Guest.Outfit=Fit->Revision;
                    Guest.Player=A.At;
                    Guest.Yaw=A.Yaw;
                    // A verified fit already has the citizen's exact height.
                    // Keep the lower layer until both meshes are installed.
                    if (Fittings[Fit->Slot].Apply(Owner,Paths[Fit->Slot],Guest,&Look,bSingleFrame,C.Id))
                    {
                        if (Joint) Phones.Fitted(Fittings[Fit->Slot],Look,C.Walk,Fit->Revision);
                        ++FittedNow;
                        Shown.Add(C.Motion.Index);
                        continue;
                    }
                }
            }
            auto& Person=People.FindOrAdd(C.Id);
            const auto* Grip=Joint ? Phones.Grip(Joint,*C.Model) : nullptr;
            if (Person.Draw(Owner,*C.Model,C.Row,C.Motion,C.Look,A,F.Serial,UseColour,AnimateFace,GroundFeet,
                Clips,C.Body,C.Walk,Grip ? Joint : 0u,Grip))
            {
                if (Grip) Phones.Place(Person.PhonePose,Person.Mesh->GetComponentTransform());
                Shown.Add(C.Motion.Index);
            }
        }
        if (bSingleFrame && Layers.Fitted)
            UE_LOG(LogTemp,Display,TEXT("KOOP_CLOSEUPS requested=%u shown=%u"),Layers.Fitted,FittedNow);
        for (uint32 I=0;I<KoopLayers::CloseupLimit;++I)
            if ((ActiveSlots&~Used)&(1u<<I)) Fittings[I].Clear();
        ActiveSlots=Used;
        for (auto It=People.CreateIterator();It;++It)
            if (It.Value().Serial!=F.Serial)
            {
                It.Value().Remove();
                It.RemoveCurrent();
            }
    }
};
}
