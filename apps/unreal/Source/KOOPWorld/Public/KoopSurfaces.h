#pragma once
#include "CoreMinimal.h"
#include "Dom/JsonObject.h"
#include "KoopFrame.h"

class UStaticMesh;
class FJsonObject;

// The editor and renderer must agree on material names even when an artist
// changes only a shader. The revision comes from KOOPWorld.Build.cs.
namespace KoopSurfaces
{
// Indexed only by validated KoopScene::Kind values.
inline constexpr const TCHAR* SceneStyles[] = {
    TEXT("platform"), TEXT("railpane"), TEXT("lightbox"), TEXT("notice"), TEXT("passage"), TEXT("footshade")
};
inline constexpr const TCHAR* Styles[] = {
    TEXT("terrain"), TEXT("water"), TEXT("road"),
    TEXT("wall"), TEXT("glass"), TEXT("shop")
};
static_assert(UE_ARRAY_COUNT(Styles) == int32(KoopLive::Surface::Detail));
static_assert(UE_ARRAY_COUNT(Styles)+2 == int32(KoopLive::Surface::Count));

inline const TCHAR* Name(KoopLive::Surface Kind)
{
    if (Kind==KoopLive::Surface::Detail) return TEXT("det");
    if (Kind==KoopLive::Surface::Model) return TEXT("prop");
    return Styles[int32(Kind)];
}

inline FString Suffix()
{
    constexpr uint64 Key=KOOP_SURFACE_KEY;
    return FString::Printf(TEXT("_G%08X%08X"),uint32(Key>>32u),uint32(Key));
}

inline bool IsWindTree(const FJsonObject& Item)
{
    bool Enabled=false;
    return Item.TryGetBoolField(TEXT("treeWind"),Enabled) && Enabled;
}

// Map layers and fitted landmark panels share the PC texture library.
// Keep each texture revision beside the previous one for older local bakes.
inline FString LibraryRevision(const FJsonObject& Item)
{
    // The avenue and block trees share the same texture keys. The latter
    // must keep the ordinary static shader and its cached meshes.
    if (IsWindTree(Item)) return TEXT("_W1")+Suffix();
    FString Key;
    if (!Item.TryGetStringField(TEXT("libraryKey"),Key) || Key.Len()!=24) return FString();
    for (const TCHAR C:Key) if (!FChar::IsHexDigit(C)) return FString();
    return TEXT("_L")+Key;
}

// Only the cooked vertex colour encoding changed. Keep old bakes and
// their unmodified KWM files readable without duplicating the materials.
inline constexpr const TCHAR* StaticRevision=TEXT("_C1");

// A static mesh retains a reference to its original material. Change
// both package names together, keeping the input KWM and logical ID intact.
inline FString MeshRevision(const FString& Kind, bool bBucket, bool bBoth=false)
{
    if (bBucket || (bBoth && Kind==TEXT("det"))) return Suffix();
    for (const auto* Style : Styles) if (Kind == Style) return Suffix();
    return FString();
}

inline FString PartRevision(const FJsonObject& Part)
{
    const FString Kind=Part.GetStringField(TEXT("material"));
    if (Kind==TEXT("prop") && Part.HasField(TEXT("fixtureTint"))) return TEXT("_U1")+Suffix();
    const bool bFront=Kind==TEXT("prop") && Part.HasField(TEXT("libraryKey"));
    return (bFront ? TEXT("_F1")+Suffix() : MeshRevision(Kind,Part.HasField(TEXT("lampRamp")),
        Part.GetBoolField(TEXT("twoSided")))) + LibraryRevision(Part);
}

template <class T> inline void BankDistances(T* Component, const FString& Id)
{
    const int32 End=Id==TEXT("nature/lawn") ? 800 : Id==TEXT("nature/hill-grass") ? 20000 :
        Id==TEXT("nature/willow") ? 64000 : Id==TEXT("nature/gravel") ? 16000 : 23000;
    Component->SetCullDistances(End*3/4,End);
}

// Thousands of identical frames can share the existing high detail bench.
// Keep a city block in view and avoid submitting distant castings to VSM.
template <class T> inline void FurnitureDistances(T* Component, const FString& Id)
{
    if (Id==TEXT("models/wall-ac-unit") || Id==TEXT("fixtures/window-bars") ||
        Id==TEXT("fixtures/wall-unit-pipes") || Id==TEXT("fixtures/wall-unit-hoses"))
    {
        // Keep the original near radius. The tiny grilles and pipes still
        // receive shadows but do not invalidate the shadow cache per villa.
        const int32 End=Id==TEXT("models/wall-ac-unit") ? 17000 : 9600;
        Component->SetCullDistances(End*3/4,End);
        Component->SetCastShadow(false);
        Component->SetVisibleInRayTracing(false);
    }
    if (Id==TEXT("models/park-bench-illustrative-front-stretcher-gussets-vc") ||
        Id==TEXT("models/seoul-park-seat-block-illustrative-tapered-supports"))
        Component->SetCullDistances(14000,19000);
    if (Id==TEXT("fixtures/kp-park-bench") || Id==TEXT("fixtures/kp-park-bin"))
        Component->SetCullDistances(17000,22000);
}

FString PartPackage(const FJsonObject& Part);
UStaticMesh* LoadPart(const FJsonObject& Part);
}
