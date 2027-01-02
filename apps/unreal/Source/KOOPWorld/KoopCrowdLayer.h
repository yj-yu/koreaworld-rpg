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
    float Openness=1,Gaze=0,Lift=0;
    bool bGesture=false;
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
        uint32 Joint,const KoopHandsets::Basis* Grip,const KoopSocial::Gesture* Action)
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
        Expression E(F,A.Id,Action);
        const bool Enabled=UseColour && bPortrait;
        const bool Changed=Body!=&R || !F.SameOutfit(Outfit) || bDetailedColour!=Enabled;
        const bool UpdateMotion=Action || bGesture || bMovingFace!=AnimateFace || bContact!=GroundFeet || Joint!=Holding ||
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
            // Social joint deltas and prop anchors are relative to the
            // source gait. Keep its exact arm, spine and wrist transforms.
            bGesture=Action!=nullptr;
            if (Action) Action->Apply(P.V);
            GroundContact Ground(Action,P);
            if (Ground.Closed>0) E=Expression(F,A.Id,Action,Ground.Closed);
            E.Turned=R.Detailed && (!Action || (!Action->Body && !Action->Legs)) && R.Look.Turn(P,F.Yaw);
            Holding=Joint;
            if (Grip) PhonePose=KoopHandsets::Attach(*Grip,Joint,R,P,Row,G,F,A.Id);
            PoseBody(R,Row,G,F,E,A,Changed,P,Ground);
            Lift=Ground.Lift();
            Walking=W;
            Body=&R;
            Outfit=F;
            Motion=G;
            LastRow=Row;
            Openness=E.Openness;
            Gaze=E.Gaze;
        }
        Mesh->SetWorldTransform(FTransform(FRotator(A.Pitch,A.Yaw,A.Roll),
            FVector(A.At.X,A.At.Y,A.At.Z+Lift*A.Scale),FVector(A.Scale*F.Width,A.Scale*F.Width,A.Scale)));
        Mesh->SetVisibility(true);
        Serial=Tick;
        return true;
    }

    void PoseBody(const Rig& R,uint32 Row,const Gait& G,const Face& F,const Expression& E,
        const KoopLive::Actor& A,bool Changed,const Pose& P,GroundContact& Ground)
    {
        const int32 N=int32(R.Rest.size());
        Points.SetNumUninitialized(N,EAllowShrinking::No);
        Normals.SetNumUninitialized(N,EAllowShrinking::No);
        Tangents.SetNum(N,EAllowShrinking::No);
        const bool Curves=bMovingFace && !R.Tracks.empty();
        auto Next=bMovingFace && !Curves ? R.Expressions.begin() : R.Expressions.end();
        for (int32 I=0;I<N;++I)
        {
            const FaceDelta* Move=nullptr;
            if (Next!=R.Expressions.end() && Next->Index==uint32(I)) { Move=&*Next; ++Next; }
            const auto V=R.Detailed ? E.Skin(R,Curves ? E.Animate(R,I) : R.Rest[I],P,Row,G,F,Move) : R.Skin(R.Rest[I],P,Row,G);
            Ground.Include(V.P[2]);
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
    FHandsets Handsets,Flyers,Skewers,Umbrellas,Cups,Iced;
    FHandsets Bags[4];
    bool HasBags() const
    {
        for (const auto& Bag:Bags) if (!Bag.Ready()) return false;
        return true;
    }
    FHandsets& Props(const KoopSocial::Gesture& Action,bool Second=false)
    {
        if (Action.OnlyBag() || (Second && Action.Load())) return Bags[Action.Load()-1];
        if (Second) return Handsets;
        if (Action.IsCup()) return Cups;
        if (Action.IsIced()) return Iced;
        return Action.IsUmbrella() ? Umbrellas : Action.IsSkewer() ? Skewers : Action.IsFlyer() ? Flyers : Handsets;
    }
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
        Handsets.Clear();
        Flyers.Clear();
        Skewers.Clear();
        Umbrellas.Clear();
        Cups.Clear();
        Iced.Clear();
        for (auto& Bag:Bags) Bag.Clear();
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
        if (!HasFaces) return;
        Handsets.Attach(Folder,Session);
        Flyers.Attach(Folder,Session,KoopSocial::PropKind::Flyer);
        Skewers.Attach(Folder,Session,KoopSocial::PropKind::Skewer);
        Umbrellas.Attach(Folder,Session,KoopSocial::PropKind::Umbrella);
        Cups.Attach(Folder,Session,KoopSocial::PropKind::Cup);
        Iced.Attach(Folder,Session,KoopSocial::PropKind::Iced);
        Bags[0].Attach(Folder,Session,KoopSocial::PropKind::Briefcase);
        Bags[1].Attach(Folder,Session,KoopSocial::PropKind::Handbag);
        Bags[2].Attach(Folder,Session,KoopSocial::PropKind::Tote);
        Bags[3].Attach(Folder,Session,KoopSocial::PropKind::Plum);
        const FString Motion=FPaths::Combine(Folder,TEXT("Motion.kgm"));
        const int64 MotionBytes=IFileManager::Get().FileSize(*Motion);
        if (MotionBytes>=16 && MotionBytes<=FaceBudget && FFileHelper::LoadFileToArray(Table,*Motion))
            AddMotion(WithFaces,Table.GetData(),Table.Num());
    }

    template<typename Accept>
    void Update(AActor* Owner,const KoopLayers::Frame& Layers,Accept Eligible,bool bSingleFrame=false)
    {
        Shown.Reset();
        Phones.Instances.Reset();
        Handsets.Begin();
        Flyers.Begin();
        Skewers.Begin();
        Cups.Begin();
        Iced.Begin();
        for (auto& Bag:Bags) Bag.Begin();
        Umbrellas.Begin();
        if (!Ready) { Handsets.End(); Flyers.End(); Skewers.End(); Umbrellas.End(); Cups.End(); Iced.End(); for (auto& Bag:Bags) Bag.End(); return; }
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
            const KoopSocial::Gesture* Action;
            bool Reclining;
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
            // Both tables have strictly increasing actor indices.
            const auto& Gestures=Layers.Gestures;
            uint32 Next=0;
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
                while (Next<Gestures.Count && Gestures.List[Next].H.Index<G.Index) ++Next;
                const auto* Action=Next<Gestures.Count && Gestures.List[Next].H.Index==G.Index ? Gestures.List+Next : nullptr;
                const float Score=Priority.Score(D,X,Y,Z,A.Scale,People.Contains(A.Id),
                    Detailed && Layers.Closeup(G.Index)!=nullptr);
                KoopLayers::Walk W{};
                if (UseWalks && (!Action || (!Action->Body && !Action->Legs)))
                {
                    while (Cursor<Layers.WalkCount && Layers.AtWalk(Cursor).Index<G.Index) ++Cursor;
                    if (Cursor<Layers.WalkCount && Layers.AtWalk(Cursor).Index==G.Index) W=Layers.AtWalk(Cursor++);
                }
                Choices.Add(FCandidate{Score,A.Id,Row,G,Detailed ? Layers.AtFace(I) : Face{},R,
                    Action,GroundContact::Reclining(Action),uint32(R-Table.Rigs.data()),W});
            }
            Choices.Sort([](const FCandidate& A,const FCandidate& B)
            {
                if (A.Reclining!=B.Reclining) return A.Reclining;
                return A.Range==B.Range ? A.Id<B.Id : A.Range<B.Range;
            });
        }
        uint32 Used=0,FittedNow=0;
        for (const auto& C:Choices)
        {
            if (Shown.Num()>=Limit) break;
            const auto A=Packet.At(C.Motion.Index);
            const auto* Action=C.Action;
            const uint32 Joint=UsePhones && (!Action || (!Action->Device && !Action->Body && !Action->Legs)) && FVector::DistSquared(KoopFitting::Vec(A.At),
                KoopFitting::Vec(F.View.Eye))<=2500.*2500. ? KoopHandsets::Wrist(C.Row,C.Motion,C.Walk) : 0u;
            if (const auto* Fit=Layers.Closeup(C.Motion.Index))
            {
                Closeup Look;
                if (HasFaces && Look.Set(C.Row,C.Motion,C.Look,C.Id,Action,C.Model))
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
                        if (Action && Action->Device && Fittings[Fit->Slot].Worn->Hands.Supports(Action))
                        {
                            const FTransform At(FRotator(0,A.Yaw,0),FVector(A.At.X,A.At.Y,A.At.Z));
                            Props(*Action).Draw(Owner,Action->Prop(true),At,Action->Canopy);
                            if (Action->TwoProps()) Props(*Action,true).Draw(Owner,Action->Prop(true,true),At,Action->Canopy);
                        }
                        if (Joint) Phones.Fitted(Fittings[Fit->Slot],Look,C.Walk,Fit->Revision);
                        ++FittedNow;
                        Shown.Add(C.Motion.Index);
                        continue;
                    }
                }
            }
            auto& Person=People.FindOrAdd(C.Id);
            const auto* Grip=Joint ? Phones.Grip(Joint,*C.Model) : nullptr;
            if (Person.Draw(Owner,*C.Model,C.Row,C.Motion,C.Look,A,F.Serial,UseColour,AnimateFace,GroundFeet && !(Action && Action->Legs),
                Clips,C.Body,C.Walk,Grip ? Joint : 0u,Grip,Action))
            {
                if (Grip) Phones.Place(Person.PhonePose,Person.Mesh->GetComponentTransform());
                if (Action && Action->Device)
                {
                    const FTransform At(FRotator(A.Pitch,A.Yaw,A.Roll),FVector(A.At.X,A.At.Y,A.At.Z));
                    const float Bend=Expression(C.Look,C.Id,Action).Bend;
                    const auto PropGrip=[&](bool Second)
                    {
                        return Action->Prop(false,Second).OnCrowd(C.Model->Waist,C.Model->HeadZ,Bend,C.Look.Width,A.Scale);
                    };
                    Props(*Action).Draw(Owner,PropGrip(false),At,Action->Canopy);
                    if (Action->TwoProps()) Props(*Action,true).Draw(Owner,PropGrip(true),At,Action->Canopy);
                }
                Shown.Add(C.Motion.Index);
            }
        }
        Handsets.End();
        Flyers.End();
        Skewers.End();
        Umbrellas.End();
        Cups.End();
        Iced.End();
        for (auto& Bag:Bags) Bag.End();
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
