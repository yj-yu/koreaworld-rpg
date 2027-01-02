#pragma once

#include "KoopRoster.h"
#include "KoopMatchLayer.h"

// A field is live for a single match. Keep the immutable artist vertices
// on the GPU and update one table, including on a camera or tile change.
namespace KoopRoster
{
inline KoopScene::FReady Prepare(const FString& Path,U32 Slot,KoopScene::FFill Fill)
{
    const int64 Size=IFileManager::Get().FileSize(*Path);
    const bool Fine=Slot>=CountLimit;
    if (Slot>=SlotsTotal || Size<32 || Size>(Fine ? FineFileLimit : FileLimit)) return nullptr;
    TArray<uint8> Raw;
    Uniform Model;
    if (!FFileHelper::LoadFileToArray(Raw,*Path) || Raw.Num()!=Size ||
        !Model.Open(Raw.GetData(),Raw.Num(),Fine)) return nullptr;
    auto Output=MakeShared<KoopScene::FPrepared,ESPMode::ThreadSafe>();
    auto& Section=Output->Section;
    Section.bEnableCollision=false;
    Section.bSectionVisible=true;
    Section.ProcVertexBuffer.SetNum(Model.Shape.Vertices);
    Section.ProcIndexBuffer.SetNumUninitialized(Model.Shape.Indices);
    for (U32 I=0;I<Model.Shape.Vertices;++I)
    {
        Influence Extra[2]{};
        Fill(Section,int32(I),Model.At(I,Slot,Extra));
        auto& Vertex=Section.ProcVertexBuffer[I];
        Vertex.UV2=FVector2D(Extra[0].Joint,Extra[0].Weight);
        Vertex.UV3=FVector2D(Extra[1].Joint,Extra[1].Weight);
    }
    for (U32 I=0;I<Model.Shape.Indices;++I) Section.ProcIndexBuffer[I]=Model.Shape.Index(I);
    // Keep culling local to the athlete even on a long throw. The pose
    // table has already had the root translation removed.
    Section.SectionLocalBox=FBox(FVector(-420.),FVector(420.));
    return Output;
}

struct FMember
{
    U32 Id=0;
    uint64 Used=0;
    FVector Place=FVector::ZeroVector;
    TWeakObjectPtr<UProceduralMeshComponent> Mesh;
    TFuture<KoopScene::FReady> Pending;
    bool bStarted=false;
    void Clear()
    {
        if (auto* Part=Mesh.Get()) Part->DestroyComponent();
        *this=FMember{};
    }
};

struct FView : KoopMatch::FPalette
{
    FMember Slots[SlotsTotal];
    TWeakObjectPtr<UMaterialInterface> Parent;
    TWeakObjectPtr<UMaterialInstanceDynamic> Dye;
    U32 Field=0;
    uint64 Step=0;
    bool bFresh=false,bSettle=false;

    UMaterialInterface* Material()
    {
        if (!Parent.IsValid())
        {
            const FString Name=TEXT("M_V4_match_Both")+KoopSurfaces::RosterKey();
            const FString Path=TEXT("/Game/KOOP/Generated/V4/")+Name+TEXT(".")+Name;
            Parent=LoadObject<UMaterialInterface>(nullptr,*Path,nullptr,LOAD_NoWarn);
        }
        return Parent.Get();
    }

    void Clear()
    {
        if (!Field) return;
        for (auto& Member:Slots) Member.Clear();
        Field=0;
        Palette.Reset();
        Texture.Reset();
        Dye.Reset();
        Step=0;
        bDirty=bFresh=bSettle=false;
    }

    void Submit(const KoopMatch::View& Game,const View& Frame,const CloseView& Fine)
    {
        if (Field!=Game.Info.Mesh || !Game.Rows) Clear();
        if (!Field)
        {
            if (!Frame.Count) return;
            Field=Game.Info.Mesh;
            Palette.SetNum(PaletteSize);
        }
        ++Step;
        PlaceRows(Game,Frame,0,CountLimit);
        PlaceRows(Game,Fine,CountLimit,SlotsTotal);
        bFresh=true;
        bSettle=bDirty;
    }

    template<class Rows>
    void PlaceRows(const KoopMatch::View& Game,const Rows& Frame,U32 Start,U32 End)
    {
        // Preserve slots when distance sorting changes. Allocate only
        // after reserving every returning body, including a late join.
        U32 Map[CountLimit]{};
        for (U32 I=0; I<Frame.Count; ++I)
        {
            const U32 Id=Frame.At(I).Id;
            U32 Slot=Start;
            while (Slot<End && Slots[Slot].Id!=Id) ++Slot;
            Map[I]=Slot;
            if (Slot<End) Slots[Slot].Used=Step;
        }
        const auto* Centre=Game.Info.Centre;
        for (U32 I=0; I<Frame.Count; ++I)
        {
            auto Slot=Map[I];
            const auto Actor=Frame.At(I);
            if (Slot==End)
            {
                Slot=Start;
                for (U32 J=Start+1; J<End; ++J) if (Slots[J].Used<Slots[Slot].Used) Slot=J;
                Slots[Slot].Clear();
                Slots[Slot].Id=Actor.Id;
                Slots[Slot].Used=Step;
            }
            auto& Member=Slots[Slot];
            const auto Root=Actor.At(0);
            const FVector At(Centre[0]+Root.A[0][3],Centre[1]+Root.A[1][3],Centre[2]+Root.A[2][3]);
            const auto* Part=Member.Mesh.Get();
            const bool bCut=!Part || !Part->IsVisible() || FVector::DistSquared(Member.Place,At)>900.*900.;
            Member.Place=At;
            for (U32 J=0; J<Actor.Width; ++J)
            {
                auto Local=Actor.At(J);
                for (int D=0; D<3; ++D) Local.A[D][3]-=Root.A[D][3];
                bDirty|=Palette[BaseJoint(Slot)+J].Advance(Local,bCut);
            }
        }
    }

    bool HasClose(U32 Id) const
    {
        for (U32 I=CountLimit; I<SlotsTotal; ++I)
            if (Slots[I].Id==Id && Slots[I].Used==Step && Slots[I].Mesh.IsValid()) return true;
        return false;
    }

    UMaterialInstanceDynamic* Paint(AActor* Owner)
    {
        if (auto* Existing=Dye.Get()) return Existing;
        auto* Base=Material();
        if (!Base) return nullptr;
        auto* Map=CreatePalette();
        if (!Map) return nullptr;
        auto* Skin=UMaterialInstanceDynamic::Create(Base,Owner);
        if (!Skin) return nullptr;
        Skin->SetTextureParameterValue(TEXT("SportsJoints"),Map);
        Dye=Skin;
        return Skin;
    }

    void Pump(AActor* Owner,const FString& Folder,KoopScene::FFill Fill)
    {
        if (!Field) return;
        if (!bFresh && bSettle)
        {
            for (auto& Pair:Palette) bDirty|=Pair.Advance(Pair.Current,true);
            bSettle=false;
        }
        bFresh=false;
        int32 Loading=0,Installed=0;
        for (const auto& Member:Slots) if (Member.Pending.IsValid()) ++Loading;
        for (U32 I=0; I<SlotsTotal; ++I)
        {
            auto& Member=Slots[I];
            if (!Member.Id) continue;
            auto* Part=Member.Mesh.Get();
            const bool bVisible=Member.Used==Step;
            if (!bVisible)
            {
                if (Part && Part->IsVisible()) Part->SetVisibility(false);
                // Do not starve visible teammates when an async read
                // finishes after its owner has gone out of shot.
                if (Member.Pending.IsValid() && Member.Pending.IsReady()) Member.Clear();
                continue;
            }
            const bool Fine=I>=CountLimit;
            if (!Member.bStarted && Loading<3)
            {
                const auto File=FString::Printf(TEXT("Roster_%u.%s"),Member.Id,Fine ? TEXT("kfa") : TEXT("kam"));
                const auto Path=FPaths::Combine(Folder,File);
                Member.bStarted=true;
                ++Loading;
                Member.Pending=Async(EAsyncExecution::ThreadPool,
                    [Path,I,Fill](){return Prepare(Path,I,Fill);});
            }
            if (Member.Pending.IsValid() && Member.Pending.IsReady() && Installed<(Fine ? 1 : 2))
            {
                auto Ready=Member.Pending.Get();
                Member.Pending=TFuture<KoopScene::FReady>();
                if (!Ready) continue;
                auto* Surface=Paint(Owner);
                if (!Surface) continue;
                Part=NewObject<UProceduralMeshComponent>(Owner);
                Owner->AddInstanceComponent(Part);
                Part->SetMobility(EComponentMobility::Movable);
                Part->SetCollisionEnabled(ECollisionEnabled::NoCollision);
                Part->SetCanEverAffectNavigation(false);
                Part->SetCastShadow(false);
                Part->SetMaterial(0,Surface);
                Part->SetProcMeshSection(0,Ready->Section);
                Member.Mesh=Part;
                Installed+=Fine ? 2 : 1;
            }
        }
        // Choose once after all transfers this tick. A delayed, missing
        // or invalid close-up keeps the ordinary athlete in the scene.
        for (U32 I=0; I<SlotsTotal; ++I)
        {
            auto& Member=Slots[I];
            auto* Part=Member.Mesh.Get();
            if (!Part || Member.Used!=Step) continue;
            if (I<CountLimit && HasClose(Member.Id))
            {
                if (Part->IsVisible()) Part->SetVisibility(false);
                continue;
            }
            if (!Part->GetComponentLocation().Equals(Member.Place,.001)) Part->SetWorldLocation(Member.Place);
            if (!Part->IsVisible()) Part->SetVisibility(true);
            if (!Part->IsRegistered()) Part->RegisterComponent();
        }
        if (bDirty) Upload();
    }
};
}
