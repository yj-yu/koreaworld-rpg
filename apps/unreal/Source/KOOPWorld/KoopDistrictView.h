#pragma once
#include "KoopDistrict.h"
#include "Engine/AssetManager.h"
#include "Engine/StreamableManager.h"
#include "Dom/JsonObject.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "ProceduralMeshComponent.h"

// No synchronous asset lookup on entry. The source mesh remains visible
// when a cook has no district maps or while a material is streaming.
namespace KoopDistrict
{
struct FFinish
{
    FLinearColor Emission=FLinearColor::Black;
    float Metal=0, Rough=.8f;
    bool Read(const TSharedPtr<FJsonObject>& Row)
    {
        const TArray<TSharedPtr<FJsonValue>>* Values=nullptr;
        if (!Row || !Row->TryGetArrayField(TEXT("emissive"),Values) || !Values || Values->Num()!=3)
            return false;
        double R=0,G=0,B=0,M=0,H=0;
        const auto Valid=[](double V){return V>=0. && V<=1.;};
        if (!(*Values)[0]->TryGetNumber(R) || !(*Values)[1]->TryGetNumber(G) ||
            !(*Values)[2]->TryGetNumber(B) || !Row->TryGetNumberField(TEXT("metal"),M) ||
            !Row->TryGetNumberField(TEXT("rough"),H) || !Valid(R) || !Valid(G) || !Valid(B) ||
            !Valid(H) || !Valid(M)) return false;
        Emission=FLinearColor(float(R),float(G),float(B));
        Metal=float(M);
        Rough=float(H);
        return true;
    }
};

struct FPaint
{
    FSoftObjectPath Path;
    FFinish Wall,Trim;
    int32 Type=0;
    uint32 Users=0;
    TSharedPtr<FStreamableHandle> Handle;
    TWeakObjectPtr<UMaterialInstanceDynamic> Material;
    float LastStone=-1, LastTrim=-1, LastWet=-1;

    void Retire()
    {
        Handle.Reset();
        Material.Reset();
    }
    UMaterialInstanceDynamic* Get(UObject* Owner,const float (&Levels)[4],float Wet)
    {
        if (!Handle) Handle=UAssetManager::GetStreamableManager().RequestAsyncLoad(Path);
        if (!Handle || !Handle->HasLoadCompleted()) return nullptr;
        if (!Material.IsValid())
        {
            auto* Source=Cast<UMaterialInterface>(Handle->GetLoadedAsset());
            if (!Source) return nullptr;
            auto* Dynamic=UMaterialInstanceDynamic::Create(Source,Owner);
            if (!Dynamic) return nullptr;
            Dynamic->SetScalarParameterValue(TEXT("SurfaceMetal"),Wall.Metal);
            Dynamic->SetScalarParameterValue(TEXT("SurfaceRoughness"),Wall.Rough);
            Dynamic->SetScalarParameterValue(TEXT("TrimMetal"),Trim.Metal);
            Dynamic->SetScalarParameterValue(TEXT("TrimRough"),Trim.Rough);
            Dynamic->SetScalarParameterValue(TEXT("Night"),1.f);
            Material=Dynamic;
            LastStone=LastTrim=LastWet=-1;
        }
        auto* Instance=Material.Get();
        if (LastStone!=Levels[0])
        {
            LastStone=Levels[0];
            Instance->SetScalarParameterValue(TEXT("LensR"),Wall.Emission.R*LastStone);
            Instance->SetScalarParameterValue(TEXT("LensG"),Wall.Emission.G*LastStone);
            Instance->SetScalarParameterValue(TEXT("LensB"),Wall.Emission.B*LastStone);
        }
        if (LastTrim!=Levels[Type])
        {
            LastTrim=Levels[Type];
            Instance->SetScalarParameterValue(TEXT("TrimR"),Trim.Emission.R*LastTrim);
            Instance->SetScalarParameterValue(TEXT("TrimG"),Trim.Emission.G*LastTrim);
            Instance->SetScalarParameterValue(TEXT("TrimB"),Trim.Emission.B*LastTrim);
        }
        if (LastWet!=Wet)
        {
            Instance->SetScalarParameterValue(TEXT("Wetness"),Wet);
            LastWet=Wet;
        }
        return Instance;
    }
};

struct FBinding
{
    TWeakObjectPtr<UProceduralMeshComponent> Component;
    int32 Section=0,Style=0;
    bool bAttached=false;
};
struct FView
{
    TArray<FPaint> Paints;
    TMap<int32,int32> Catalog;
    TArray<FBinding> Bindings;
    float Levels[4]={.0855f,.345f,.24495f,.2461f};

    // A reconnect changes the scene, but keeps the same baked World.json.
    void ClearSession()
    {
        Bindings.Reset();
        for (auto& Style:Paints)
        {
            Style.Users=0;
            Style.Retire();
        }
    }
    void Reset()
    {
        Bindings.Reset();
        Paints.Reset();
        Catalog.Reset();
    }
    bool Read(const TSharedPtr<FJsonObject>& Doc)
    {
        Reset();
        const TArray<TSharedPtr<FJsonValue>>* Rows=nullptr;
        if (!Doc->TryGetArrayField(TEXT("districtPaint"),Rows)) return true;
        if (!Rows || Rows->Num()>256) return false;
        for (const auto& Entry:*Rows)
        {
            const auto Row=Entry->AsObject();
            const TArray<TSharedPtr<FJsonValue>>* Types=nullptr;
            const TArray<TSharedPtr<FJsonValue>>* Sites=nullptr;
            FString Digest;
            if (!Row || !Row->TryGetStringField(TEXT("surfaceKey"),Digest) || Digest.Len()!=24 ||
                !Row->TryGetArrayField(TEXT("properties"),Types) || !Types || Types->Num()!=4 ||
                !Row->TryGetArrayField(TEXT("sites"),Sites) || !Sites || Sites->IsEmpty() ||
                Sites->Num()>4096-Catalog.Num()) return false;
            for (const TCHAR C:Digest) if (!FChar::IsHexDigit(C)) return false;
            FFinish Finish[4];
            for (int32 I=0;I<4;I++) if (!Finish[I].Read((*Types)[I]->AsObject())) return false;
            const FString Name=TEXT("M_V4_district1_Both_P")+Digest;
            int32 Ids[4]={-1,-1,-1,-1};
            for (const auto& Value:*Sites)
            {
                const auto Site=Value->AsObject();
                int32 SiteId=0,Index=0;
                if (!Site || !Site->TryGetNumberField(TEXT("code"),SiteId) || SiteId<0 || SiteId>0xffffff ||
                    Catalog.Contains(SiteId) || !Site->TryGetNumberField(TEXT("sheen"),Index) ||
                    Index<1 || Index>3) return false;
                if (Ids[Index]<0)
                {
                    Ids[Index]=Paints.AddDefaulted();
                    auto& Style=Paints[Ids[Index]];
                    Style.Path=FSoftObjectPath(TEXT("/Game/KOOP/Generated/V4/")+Name+TEXT(".")+Name);
                    Style.Wall=Finish[0];
                    Style.Trim=Finish[Index];
                    Style.Type=Index;
                }
                Catalog.Add(SiteId,Ids[Index]);
            }
        }
        return true;
    }
    void Track(UProceduralMeshComponent* Component,int32 Section,const FProcMeshSection& Data)
    {
        if (Data.ProcVertexBuffer.IsEmpty()) return;
        const FVector2D& V=Data.ProcVertexBuffer[0].UV1;
        const auto* Found=Catalog.Find(Code(V.X,V.Y));
        if (!Found) return;
        auto& Binding=Bindings.AddDefaulted_GetRef();
        Binding.Component=Component;
        Binding.Section=Section;
        Binding.Style=*Found;
        ++Paints[*Found].Users;
    }
    void Pump(UObject* Owner,float Wet)
    {
        for (int32 I=Bindings.Num()-1;I>=0;--I)
        {
            auto& Binding=Bindings[I];
            auto& Style=Paints[Binding.Style];
            auto* Component=Binding.Component.Get();
            if (!Component)
            {
                if (!--Style.Users) Style.Retire();
                Bindings.RemoveAtSwap(I,1,EAllowShrinking::No);
                continue;
            }
            if (auto* Surface=Style.Get(Owner,Levels,Wet))
                if (!Binding.bAttached)
                {
                    Component->SetMaterial(Binding.Section,Surface);
                    Binding.bAttached=true;
                }
        }
    }
};
}
