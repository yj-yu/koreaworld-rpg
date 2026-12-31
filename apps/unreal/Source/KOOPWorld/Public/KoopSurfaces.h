#pragma once
#include "CoreMinimal.h"
#include "Dom/JsonObject.h"
#include "KoopFrame.h"

class UStaticMesh;
class UMaterialInstanceDynamic;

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

// Reserved, untextured attachments emitted by yard-finish.mjs. Decide
// once per part, independently of changes to the artist's PBR values.
inline int32 YardProfile(const FJsonObject& Part)
{
    FString Name;
    if (Part.HasField(TEXT("maps")) || Part.HasField(TEXT("alpha")) ||
        !Part.TryGetStringField(TEXT("sourceNode"),Name) ||
        !Name.StartsWith(TEXT("yard-"),ESearchCase::CaseSensitive) ||
        Part.GetStringField(TEXT("material"))!=TEXT("prop")) return 0;
    if (Name==TEXT("yard-ceramics")) return 1;
    if (Name==TEXT("yard-forged")) return 2;
    return Name==TEXT("yard-timber") ? 3 : 0;
}

// A static mesh retains a reference to its original material. Change
// both package names together, keeping the input KWM and logical ID intact.
inline FString MeshRevision(const FString& Kind, bool bBucket, bool bPanes=false, const FString& Seats=FString(),
                            int32 Yard=0)
{
    if (Yard) return TEXT("_Yard")+FString::FromInt(Yard)+Suffix();
    if (!Seats.IsEmpty()) return TEXT("_Seat_")+Seats.Left(24)+Suffix();
    if (bPanes) return TEXT("_Pane")+Suffix();
    if (bBucket) return Suffix();
    for (const auto* Style : Styles) if (Kind == Style) return Suffix();
    return FString();
}

FString PartPackage(const FJsonObject& Part);
bool AllowYardFinish(bool bCinematic);
UStaticMesh* LoadPart(const FJsonObject& Part);
bool BindPanes(UMaterialInstanceDynamic* Mat, const FJsonObject& Part);
}
