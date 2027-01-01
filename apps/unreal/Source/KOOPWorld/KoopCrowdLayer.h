#pragma once

#include "KoopFaces.h"
#include "KoopDress.h"
#include "KoopHandsetLayer.h"
#include "GameFramework/Actor.h"
#include "HAL/FileManager.h"
#include "HAL/IConsoleManager.h"
#include "Materials/MaterialInterface.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"
#include "ProceduralMeshComponent.h"

namespace KoopCrowd
{
// Only nearby, ordinary actors need a deforming component. Farther citizens
// and artist-supplied variants continue through the existing mesh batches.
static TAutoConsoleVariable<int32> NearCount(TEXT("r.KOOP.CrowdRigCount"),12,
    TEXT("Nearby walkers with continuous gait. Zero keeps all original instances."));
struct FWalker
{
    TWeakObjectPtr<UProceduralMeshComponent> Mesh;
    uint32 Serial=0;
    const Rig* Body=nullptr;
    Face Outfit;
    TArray<FVector> Points,Normals;
    TArray<FProcMeshTangent> Tangents;

    void Remove()
    {
        if (Mesh.IsValid()) Mesh->DestroyComponent();
        Mesh.Reset();
        Body=nullptr;
    }

    bool Draw(AActor* Owner,const Rig& R,uint32 Row,const Gait& G,const Face& F,const KoopLive::Actor& A,uint32 Tick,
        const KoopSocial::Gesture* Action)
    {
        if (!Mesh.IsValid())
        {
            auto* Mat=LoadObject<UMaterialInterface>(nullptr,
                TEXT("/Game/KOOP/Generated/V4/M_V4_portrait1_Both.M_V4_portrait1_Both"));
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
        const int32 N=int32(R.Rest.size());
        Pose P=R.Sample(Row,G);
        if (Action) Action->Apply(P.V);
        GroundContact Ground(Action,P);
        const Expression E(F,A.Id,Action,Ground.Closed);
        Points.SetNumUninitialized(N);
        Normals.SetNumUninitialized(N);
        Tangents.SetNum(N);
        for (int32 I=0;I<N;++I)
        {
            const auto V=R.Detailed ? E.Skin(R,E.Animate(R,I),P,Row,G,F) : R.Skin(R.Rest[I],P,Row,G);
            Ground.Include(V.P[2]);
            Points[I]=FVector(V.P[0],V.P[1],V.P[2]);
            Normals[I]=FVector(V.N[0],V.N[1],V.N[2]);
            if (Normals[I].IsNearlyZero()) Normals[I]=FVector::UpVector;
            FVector X,Y;
            Normals[I].FindBestAxisVectors(X,Y);
            Tangents[I]=FProcMeshTangent(X,false);
        }
        if (Body!=&R || !F.SameOutfit(Outfit))
        {
            TArray<int32> Indices;
            TArray<FColor> Colours;
            Indices.Reserve(int32(R.Triangles.size()));
            Colours.Reserve(N);
            for (std::size_t I=0;I<R.Triangles.size();I+=3)
            {
                const auto* Tri=R.Triangles.data()+I;
                if (R.Detailed && (Hidden(R.Rest[Tri[0]],F) || Hidden(R.Rest[Tri[1]],F) ||
                    Hidden(R.Rest[Tri[2]],F))) continue;
                for (int J=0;J<3;++J) Indices.Add(int32(Tri[J]));
            }
            for (const auto& V:R.Rest)
            {
                float Dye[3];
                if (R.Detailed) Tint(R,V,F,Dye);
                const float* C=R.Detailed ? Dye : V.Colour;
                FColor Tint=FLinearColor(C[0],C[1],C[2],1.f).ToFColor(false);
                Tint.A=184; // same .72 roughness as the ordinary crowd
                Colours.Add(Tint);
            }
            Mesh->CreateMeshSection(0,Points,Indices,Normals,TArray<FVector2D>(),Colours,Tangents,false);
            Body=&R;
            Outfit=F;
        }
        else Mesh->UpdateMeshSection(0,Points,Normals,TArray<FVector2D>(),TArray<FColor>(),Tangents);
        Mesh->SetWorldTransform(FTransform(FRotator(A.Pitch,A.Yaw,A.Roll),
            FVector(A.At.X,A.At.Y,A.At.Z+Ground.Lift()*A.Scale),FVector(A.Scale*F.Width,A.Scale*F.Width,A.Scale)));
        Mesh->SetVisibility(true);
        Serial=Tick;
        return true;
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
    TMap<uint32,FWalker> People;
    TSet<uint32> Shown;
    KoopFitting::FDisplay Fittings[KoopLayers::CloseupLimit];
    FString Paths[KoopLayers::CloseupLimit];
    uint32 ActiveSlots=0;
    bool Ready=false,HasFaces=false;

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
        Ready=HasFaces=false;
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
            FFileHelper::LoadFileToArray(Table,*Path) && Data.Open(Table.GetData(),Table.Num(),Session);
        HasFaces=false;
        if (!Ready) return;
        const FString Extra=FPaths::Combine(Folder,TEXT("Faces.kgf"));
        const int64 Length=IFileManager::Get().FileSize(*Extra);
        HasFaces=Length>=16 && Length<=FaceBudget && FFileHelper::LoadFileToArray(Table,*Extra) &&
            AddFaces(Data,Table.GetData(),Table.Num(),WithFaces);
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
    void Update(AActor* Owner,const KoopLayers::Frame& Layers,Accept Eligible)
    {
        Shown.Reset();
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
        struct FCandidate
        {
            float Range;
            uint32 Id,Row;
            Gait Motion;
            Face Look;
            const Rig* Model;
            const KoopSocial::Gesture* Action;
            bool Reclining;
        };
        TArray<FCandidate> Choices;
        if (Limit && F.Session==Data.Session && !F.Inside)
        {
            const bool Detailed=HasFaces && Layers.Faces;
            const auto& Table=Detailed ? WithFaces : Data;
            Choices.Reserve(int32(Layers.Count));
            // Both tables have strictly increasing actor indices.
            const auto& Gestures=Layers.Gestures;
            uint32 Next=0;
            for (uint32 I=0;I<Layers.Count;++I)
            {
                const Gait G=Layers.At(I);
                const auto A=Packet.At(G.Index);
                uint32 Row;
                const Rig* R=Table.Find(A.Model,Row);
                if (!R || A.Scale<.4f || A.Scale>2.f) continue;
                const auto V=F.View.Eye;
                const float X=V.X-A.At.X,Y=V.Y-A.At.Y,Z=V.Z-A.At.Z;
                const float D=X*X+Y*Y+Z*Z;
                if (D>8000.f*8000.f || !Eligible(A.Model)) continue;
                // A small distance hysteresis keeps two crossing people
                // from swapping their high-detail slots every frame.
                while (Next<Gestures.Count && Gestures.List[Next].H.Index<G.Index) ++Next;
                const auto* Action=Next<Gestures.Count && Gestures.List[Next].H.Index==G.Index ? Gestures.List+Next : nullptr;
                Choices.Add(FCandidate{People.Contains(A.Id) ? D*.86f : D,A.Id,Row,G,Detailed ? Layers.AtFace(I) : Face{},
                    R,Action,GroundContact::Reclining(Action)});
            }
            Choices.Sort([](const FCandidate& A,const FCandidate& B)
            {
                if (A.Reclining!=B.Reclining) return A.Reclining;
                return A.Range==B.Range ? A.Id<B.Id : A.Range<B.Range;
            });
        }
        uint32 Used=0;
        for (const auto& C:Choices)
        {
            if (Shown.Num()>=Limit) break;
            const auto A=Packet.At(C.Motion.Index);
            const auto* Action=C.Action;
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
                    if (Fittings[Fit->Slot].Apply(Owner,Paths[Fit->Slot],Guest,&Look))
                    {
                        if (Action && Action->Device && Fittings[Fit->Slot].Worn->Hands.Supports(Action))
                        {
                            const FTransform At(FRotator(0,A.Yaw,0),FVector(A.At.X,A.At.Y,A.At.Z));
                            Props(*Action).Draw(Owner,Action->Prop(true),At,Action->Canopy);
                            if (Action->TwoProps()) Props(*Action,true).Draw(Owner,Action->Prop(true,true),At,Action->Canopy);
                        }
                        Shown.Add(C.Motion.Index);
                        continue;
                    }
                }
            }
            auto& Person=People.FindOrAdd(C.Id);
            if (Person.Draw(Owner,*C.Model,C.Row,C.Motion,C.Look,A,F.Serial,Action))
            {
                if (Action && Action->Device)
                {
                    const FTransform At(FRotator(A.Pitch,A.Yaw,A.Roll),FVector(A.At.X,A.At.Y,A.At.Z));
                    const float Bend=Expression(C.Look,C.Id,Action).Bend;
                    const auto Grip=[&](bool Second)
                    {
                        return Action->Prop(false,Second).OnCrowd(C.Model->Waist,C.Model->HeadZ,Bend,C.Look.Width,A.Scale);
                    };
                    Props(*Action).Draw(Owner,Grip(false),At,Action->Canopy);
                    if (Action->TwoProps()) Props(*Action,true).Draw(Owner,Grip(true),At,Action->Canopy);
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
