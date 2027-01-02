#pragma once
#include "CoreMinimal.h"
#include "Dom/JsonObject.h"
#include "Misc/Crc.h"
#include "KoopLandmark.h"
#include "KoopReliefLevels.h"
#include "KoopShops.h"
#include "KoopFrame.h"
#include "KoopSiteSeason.h"
#include "KoopBeaconSites.h"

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


inline FString LakeKey()
{
    constexpr uint64 Key=KOOP_LAKE_KEY;
    return FString::Printf(TEXT("_Lake%08X%08X"),uint32(Key>>32u),uint32(Key))+Suffix();
}

inline FString RainbowName()
{
    constexpr uint64 Key=KOOP_RAINBOW_KEY;
    return FString::Printf(TEXT("M_V4_Rainbow_%08X%08X"),uint32(Key>>32u),uint32(Key));
}

inline FString MoonName()
{
    constexpr uint64 Key=KOOP_MOON_KEY;
    return FString::Printf(TEXT("M_V4_Moon_%08X%08X"),uint32(Key>>32u),uint32(Key));
}

inline FString StarsName()
{
    constexpr uint64 Key=KOOP_STARS_KEY;
    return FString::Printf(TEXT("M_V4_Stars_%08X%08X"),uint32(Key>>32u),uint32(Key));
}

inline FString RosterKey()
{
    constexpr uint64 Key=KOOP_ROSTER_KEY;
    return FString::Printf(TEXT("_Roster%08X%08X"),uint32(Key>>32u),uint32(Key))+Suffix();
}

inline FString ClubKey()
{
    constexpr uint64 Key=KOOP_CLUB_KEY;
    return FString::Printf(TEXT("_Clubs%08X%08X"),uint32(Key>>32u),uint32(Key))+Suffix();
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
    if (Name==TEXT("yard-bronze")) return 4;
    return Name==TEXT("yard-timber") ? 3 : 0;
}

// Bounds checked again in the client, independently of the pack verifier.
// 1..4 are rigid pieces. The other two have a dynamic material only.
inline int32 YardSlot(const FJsonObject& Part)
{
    double Value=0.;
    if (!Part.TryGetNumberField(TEXT("yardSlot"),Value) || !(Value>=1. && Value<=6.) ||
        int32(Value)!=Value) return 0;
    return int32(Value);
}

inline bool Lobby(const FJsonObject& Part)
{
    bool bValue=false;
    FString Node;
    return Part.TryGetBoolField(TEXT("lobby"),bValue) && bValue &&
        Part.TryGetStringField(TEXT("sourceNode"),Node) && Node==TEXT("Jamsil_Curtain") &&
        !Part.HasField(TEXT("officeBands")) && !Part.HasField(TEXT("paneGrid")) &&
        !Part.HasField(TEXT("alpha"));
}

// The palace uses separate constant branches, one for each authored finish.
inline int32 Palace(const FJsonObject& Part)
{
    FString Profile;
    if (!Part.TryGetStringField(TEXT("palaceSurface"),Profile) ||
        Part.GetStringField(TEXT("material"))!=TEXT("prop") || !Part.GetBoolField(TEXT("twoSided")) ||
        !Part.HasField(TEXT("lampTint")) || !Part.HasField(TEXT("lampPower")) ||
        Part.HasField(TEXT("vertexLight")) || Part.HasField(TEXT("shrineBounce")) ||
        Part.HasField(TEXT("lampRamp")) || Part.HasField(TEXT("maps")) || Part.HasField(TEXT("alpha"))) return 0;
    if (Profile==TEXT("Stone_Granite")) return 1;
    if (Profile==TEXT("Timber_Dancheong")) return 2;
    if (Profile==TEXT("Roof_Giwa")) return 3;
    if (Profile==TEXT("Bronze_Gold")) return 4;
    if (Profile==TEXT("Night_Emissive")) return 5;
    return 0;
}

// Keep the survey's linear-light correction separate from 8-bit contact
// shading. Only the registered hall materials may receive the coating.
struct FSurveyPaint
{
    float Gains[3]{};
    uint32 Revision=0;
    enum class EKind : uint8 { Covered,Stone,Giwa,Timber,Granite };
    EKind Kind=EKind::Covered;

    bool Read(const FJsonObject& Part)
    {
        if (!Part.HasTypedField<EJson::Object>(TEXT("surveyPaint")) ||
            Part.GetStringField(TEXT("material"))!=TEXT("prop") ||
            !Part.GetBoolField(TEXT("twoSided")) || !Part.HasTypedField<EJson::Object>(TEXT("maps")) ||
            !Part.GetObjectField(TEXT("maps"))->HasTypedField<EJson::Object>(TEXT("albedo"))) return false;
        const auto& Paint=Part.GetObjectField(TEXT("surveyPaint"));
        FString Name;
        const TArray<TSharedPtr<FJsonValue>>* List=nullptr;
        FString Bridge,Gate,Hall;
        const bool bHall=Paint->TryGetStringField(TEXT("hall"),Hall) && Hall==TEXT("seokjojeon");
        const bool bGate=Paint->TryGetStringField(TEXT("gate"),Gate) &&
            (Gate==TEXT("daehanmun") || Gate==TEXT("donhwamun"));
        const bool bBridge=Paint->TryGetStringField(TEXT("bridge"),Bridge) &&
            (Bridge==TEXT("changdeok-bridge") || Bridge==TEXT("deoksu-bridge") || Bridge==TEXT("okcheongyo"));
        if (!Paint->TryGetStringField(TEXT("name"),Name) || (Paint->HasField(TEXT("bridge")) && !bBridge) ||
            (Paint->HasField(TEXT("gate")) && (!bGate || bBridge)) ||
            (Paint->HasField(TEXT("hall")) && (!bHall || bGate || bBridge)) ||
            Name.Len()>96 || !Paint->TryGetArrayField(TEXT("tint"),List) ||
            !List || List->Num()!=3) return false;
        if (bHall)
        {
            if (Name.Len()<=7 || !Name.StartsWith(TEXT("MI_SJJ_"))) return false;
            const bool bLamp=Name==TEXT("MI_SJJ_Lamp01a");
            FString Mask;
            if (bLamp ? !Part.TryGetStringField(TEXT("alpha"),Mask) || Mask!=TEXT("Mask460000") :
                Part.HasField(TEXT("alpha"))) return false;
        }
        else if (bBridge || bGate)
        {
            if (Name.Len()<=3 || !Name.StartsWith(TEXT("MI_")) || Name.StartsWith(TEXT("MI_KHL_")) ||
                Name.StartsWith(TEXT("MI_SJJ_"))) return false;
        }
        else if (Name.Len()<=7 || !Name.StartsWith(TEXT("MI_KHL_"))) return false;
        for (int32 I=0;I<3;++I)
        {
            double X=0;
            const auto& Value=(*List)[I];
            if (!Value.IsValid() || Value->Type!=EJson::Number || !Value->TryGetNumber(X) ||
                !FMath::IsFinite(X) || X<0. || X>4.) return false;
            Gains[I]=float(X);
        }
        // Keep the packed earth on both sides of the Deoksugung path.
        if (bBridge) Kind=Name.Contains(TEXT("Sand_")) ? EKind::Stone : EKind::Granite;
        else if (bHall)
        {
            // Keep the lamp cutout, roof metal and interior ceiling dry.
            if (Name.Contains(TEXT("Pillar")) || Name.Contains(TEXT("Wall")) || Name.Contains(TEXT("Stair")) ||
                Name.Contains(TEXT("Floor")) || Name.Contains(TEXT("Railing")))
                Kind=Part.GetObjectField(TEXT("maps"))->HasField(TEXT("normal")) ? EKind::Granite : EKind::Stone;
        }
        else if (bGate)
        {
            if (Name.Contains(TEXT("Gidan")) || Name.Contains(TEXT("Stone")) || Name.Contains(TEXT("Seocksu")))
                Kind=Part.GetObjectField(TEXT("maps"))->HasField(TEXT("normal")) ? EKind::Granite : EKind::Stone;
            else if (Name.Contains(TEXT("Roof")) || Name.Contains(TEXT("Giwa")) || Name.Contains(TEXT("Japsang")) ||
                     Name.Contains(TEXT("Yongdu")) || Name.Contains(TEXT("Chwidu")) || Name.Contains(TEXT("Tosu")))
                Kind=EKind::Giwa;
            else if (Name.Contains(TEXT("Sand_"))) Kind=EKind::Stone;
            else if (!Name.Contains(TEXT("Wall")) && !Name.Contains(TEXT("metal")) &&
                     !Name.Contains(TEXT("Stela")) && !Name.Contains(TEXT("Hyeonpan"))) Kind=EKind::Timber;
        }
        else if (Name.Contains(TEXT("Giwa")) || Name.Contains(TEXT("Roof0"))) Kind=EKind::Giwa;
        // The pale supports below the hall are stone. The red columns
        // start a storey higher and retain their painted timber finish.
        else if (Name==TEXT("MI_KHL_Stone") || Name==TEXT("MI_KHL_Pillar01A")) Kind=EKind::Granite;
        else if (Name.Contains(TEXT("Stone")) || Name.Contains(TEXT("KHL_Pillar")) ||
                 Name.Contains(TEXT("KHL_Stair")) || Name.Contains(TEXT("KHL_Land"))) Kind=EKind::Stone;
        else if (Name.Contains(TEXT("Redpillar")) || Name.Contains(TEXT("Rafter")) ||
                 Name.Contains(TEXT("Changbang")) || Name.Contains(TEXT("KHL_Window"))) Kind=EKind::Timber;
        Revision=FCrc::MemCrc32(Gains,sizeof(Gains),uint32(Kind));
        return true;
    }
};

// The two Jeongjeon finishes share a directional response. Per-part
// colours and the placement's own sunset schedule stay on the instance.
struct FShrineLight
{
    float Values[5]{};
    uint32 Revision=0;
    bool Read(const FJsonObject& Part)
    {
        const TArray<TSharedPtr<FJsonValue>>* List=nullptr;
        FString Mode;
        if (!Part.TryGetArrayField(TEXT("shrineBounce"),List) || !List || List->Num()!=5 ||
            !Part.TryGetStringField(TEXT("vertexLight"),Mode) || Mode!=TEXT("always") ||
            !Part.HasField(TEXT("lampTint")) || Part.HasField(TEXT("lampRamp")) ||
            Part.GetStringField(TEXT("material"))!=TEXT("prop") ||
            !Part.GetBoolField(TEXT("twoSided")) || Part.HasField(TEXT("maps")) ||
            Part.HasField(TEXT("alpha"))) return false;
        for (int32 I=0;I<5;++I)
        {
            double X=0.;
            const auto& Entry=(*List)[I];
            if (!Entry.IsValid() || Entry->Type!=EJson::Number || !Entry->TryGetNumber(X) ||
                !FMath::IsFinite(X) || X>8. || X<(I<3 ? -8. : 0.)) return false;
            Values[I]=float(X);
        }
        const double Length2=FMath::Square(Values[0])+FMath::Square(Values[1])+FMath::Square(Values[2]);
        if (Length2<.00000099) return false;
        Revision=FCrc::MemCrc32(Values,sizeof(Values));
        return true;
    }
};

// One seven-bit value per opening from the original painted sheet.
// Keep the 21 bit words exactly representable as material constants.
struct FOfficeSheet
{
    FLinearColor Rows[4];
    uint32 Revision=0;

    bool Read(const FJsonObject& Part)
    {
        const TArray<TSharedPtr<FJsonValue>>* Values=nullptr;
        if (!Part.TryGetArrayField(TEXT("officeBands"),Values) || !Values || Values->Num()!=48) return false;
        double Codes[48];
        for (int32 I=0;I<48;++I)
        {
            const auto& Entry=(*Values)[I];
            if (!Entry.IsValid() || Entry->Type!=EJson::Number || !Entry->TryGetNumber(Codes[I])) return false;
        }
        KoopLandmark::Offices Sheet;
        if (!Sheet.Set(Codes)) return false;
        Revision=FCrc::MemCrc32(Sheet.Words,sizeof(Sheet.Words));
        for (int32 I=0;I<4;++I)
        {
            const auto* P=Sheet.Words[I];
            Rows[I]=FLinearColor(float(P[0]),float(P[1]),float(P[2]),float(P[3]));
        }
        return true;
    }
};

// Only generated, untextured fixtures have the two local UV channels.
// A registered artist replacement keeps the original shader and data.
inline int32 ShopProfile(const FJsonObject& Part)
{
    double Kind=0.;
    FString Node;
    if (!Part.TryGetNumberField(TEXT("shopFinish"),Kind) || !(Kind>=1. && Kind<=KoopShops::Kinds && int32(Kind)==Kind) ||
        Part.HasField(TEXT("maps")) || Part.HasField(TEXT("alpha")) ||
        !Part.TryGetStringField(TEXT("sourceNode"),Node) || !Node.StartsWith(TEXT("shop-")) ||
        Part.GetStringField(TEXT("material"))!=TEXT("prop")) return 0;
    return int32(Kind);
}

inline bool Lettering(const FJsonObject& Part)
{
    FString Key,Name,Alpha;
    if (!Part.TryGetStringField(TEXT("lettering"),Key) || Key.Len()!=16 ||
        !Part.TryGetStringField(TEXT("sourceNode"),Name) || Name!=TEXT("Seoul shop lettering") ||
        !Part.TryGetStringField(TEXT("alpha"),Alpha) || Alpha!=TEXT("Mask420000") ||
        !Part.HasTypedField<EJson::Object>(TEXT("maps")) || Part.GetBoolField(TEXT("twoSided")) ||
        Part.GetBoolField(TEXT("nanite")) || Part.GetStringField(TEXT("material"))!=TEXT("prop")) return false;
    for (const TCHAR C:Key)
        if (!((C>='0' && C<='9') || (C>='a' && C<='f'))) return false;
    const auto& Maps=Part.GetObjectField(TEXT("maps"));
    return Maps->Values.Num()==1 && Maps->HasTypedField<EJson::Object>(TEXT("albedo")) &&
        Maps->GetObjectField(TEXT("albedo"))->GetIntegerField(TEXT("uv"))==0;
}

inline bool Windbreak(const FJsonObject& Part)
{
    bool bTree=false;
    if (!Part.TryGetBoolField(TEXT("windbreak"),bTree) || !bTree) return false;
    FString Name,Alpha;
    if (!Part.TryGetStringField(TEXT("sourceNode"),Name) ||
        (Name!=TEXT("windbreak-road") && Name!=TEXT("windbreak-field")) ||
        !Part.TryGetStringField(TEXT("alpha"),Alpha) || Alpha!=TEXT("Mask386000") ||
        !Part.HasTypedField<EJson::Object>(TEXT("maps")) || !Part.GetBoolField(TEXT("twoSided")) ||
        Part.GetStringField(TEXT("material"))!=TEXT("prop")) return false;
    const auto& Maps=Part.GetObjectField(TEXT("maps"));
    return Maps->Values.Num()==1 && Maps->HasTypedField<EJson::Object>(TEXT("albedo")) &&
           Maps->GetObjectField(TEXT("albedo"))->GetIntegerField(TEXT("uv"))==0;
}

inline bool PondStone(const FJsonObject& Part)
{
    FString Name,Role;
    if (!Part.TryGetStringField(TEXT("pond"),Role) || Role!=TEXT("stone") ||
        !Part.TryGetStringField(TEXT("sourceNode"),Name) || Name!=TEXT("KP palace-pond-stone") ||
        Part.GetStringField(TEXT("material"))!=TEXT("prop") || Part.GetBoolField(TEXT("twoSided")) ||
        !Part.HasTypedField<EJson::Object>(TEXT("maps")) || Part.HasField(TEXT("alpha"))) return false;
    const auto& Maps=Part.GetObjectField(TEXT("maps"));
    return Maps->Values.Num()==1 && Maps->HasTypedField<EJson::Object>(TEXT("albedo")) &&
        Maps->GetObjectField(TEXT("albedo"))->GetIntegerField(TEXT("uv"))==0;
}

inline bool BridgeFace(const FJsonObject& Part,const TCHAR* Role)
{
    FString Name,Tag;
    if (!Part.TryGetStringField(TEXT("bridgeSurface"),Tag) || Tag!=Role ||
        !Part.TryGetStringField(TEXT("sourceNode"),Name) ||
        Part.GetStringField(TEXT("material"))!=TEXT("prop") ||
        Part.GetBoolField(TEXT("twoSided"))!=(Tag==TEXT("lining")) ||
        Part.HasField(TEXT("maps")) || Part.HasField(TEXT("alpha"))) return false;
    const FString Prefix=TEXT("palace-")+Tag+TEXT("-");
    return Name==Prefix+TEXT("okcheongyo") || Name==Prefix+TEXT("changdeok-bridge") ||
        Name==Prefix+TEXT("deoksu-bridge");
}

inline bool GardenCasting(const FJsonObject& Part,const TCHAR* Label)
{
    FString Name;
    return Part.TryGetStringField(TEXT("sourceNode"),Name) && Name==Label &&
        Part.GetStringField(TEXT("material"))==TEXT("prop") && Part.GetBoolField(TEXT("twoSided")) &&
        Part.GetBoolField(TEXT("nanite")) && !Part.HasField(TEXT("maps")) && !Part.HasField(TEXT("alpha")) &&
        !Part.HasField(TEXT("bridgeSurface")) && !Part.HasField(TEXT("surveyPaint"));
}

inline bool GardenBronze(const FJsonObject& Part)
{
    return GardenCasting(Part,TEXT("palace-seals-seokjojeon")) ||
        GardenCasting(Part,TEXT("palace-casements-seokjojeon"));
}

inline bool GardenCoping(const FJsonObject& Part)
{
    return GardenCasting(Part,TEXT("palace-coping-seokjojeon"));
}

inline bool Boxwood(const FJsonObject& Part)
{
    return GardenCasting(Part,TEXT("palace-boxwood-seokjojeon"));
}

inline bool GardenSpray(const FJsonObject& Part)
{
    FString Name,Alpha;
    return Part.TryGetStringField(TEXT("sourceNode"),Name) && Name==TEXT("palace-spray-seokjojeon") &&
        Part.TryGetStringField(TEXT("alpha"),Alpha) && Alpha==TEXT("Blend") &&
        Part.GetStringField(TEXT("material"))==TEXT("prop") && !Part.GetBoolField(TEXT("twoSided")) &&
        !Part.GetBoolField(TEXT("nanite")) && !Part.HasField(TEXT("maps")) &&
        !Part.HasField(TEXT("bridgeSurface")) && !Part.HasField(TEXT("surveyPaint"));
}

// Only on the shared palace stone batches. Leave the signs, plaster,
// trees, alt packages and painted surveys on their own finishes.
inline bool PalacePaving(const FJsonObject& Part)
{
    FString Name;
    if (!Part.TryGetStringField(TEXT("sourceNode"),Name) ||
        !(Name==TEXT("palace-terrace-donhwamun") || Name==TEXT("palace-path-daehanmun") ||
          Name==TEXT("palace-path-deoksu-bridge") || Name==TEXT("palace-path-changdeok-bridge") ||
          Name==TEXT("palace-path-okcheongyo") || Name==TEXT("palace-court-seokjojeon") ||
          Name==TEXT("palace-portico-seokjojeon") || Name==TEXT("palace-ashlar-seokjojeon"))) return false;
    return Part.GetStringField(TEXT("material"))==TEXT("prop") && Part.GetBoolField(TEXT("twoSided")) &&
        !Part.HasField(TEXT("maps")) && !Part.HasField(TEXT("alpha")) &&
        !Part.HasField(TEXT("bridgeSurface")) && !Part.HasField(TEXT("surveyPaint"));
}

inline bool GardenBasin(const FJsonObject& Part)
{
    FString Name;
    return Part.TryGetStringField(TEXT("sourceNode"),Name) && Name==TEXT("palace-basin-seokjojeon") &&
        Part.GetStringField(TEXT("material"))==TEXT("prop") && !Part.GetBoolField(TEXT("twoSided")) &&
        !Part.GetBoolField(TEXT("nanite")) && !Part.HasField(TEXT("maps")) && !Part.HasField(TEXT("alpha")) &&
        !Part.HasField(TEXT("bridgeSurface")) && !Part.HasField(TEXT("surveyPaint"));
}

inline bool PondWater(const FJsonObject& Part)
{
    if (BridgeFace(Part,TEXT("stream")) || GardenBasin(Part)) return true;
    FString Name,Role;
    return Part.TryGetStringField(TEXT("pond"),Role) && Role==TEXT("water") &&
        Part.TryGetStringField(TEXT("sourceNode"),Name) && Name==TEXT("KP palace-pond-water") &&
        Part.GetStringField(TEXT("material"))==TEXT("prop") && !Part.GetBoolField(TEXT("twoSided")) &&
        !Part.HasField(TEXT("maps")) && !Part.HasField(TEXT("alpha"));
}

enum class EHan : uint8 { None, Deck, Steel, Water, Count };

inline EHan Crossing(const FJsonObject& Part)
{
    FString Key,Name;
    bool bTagged=false;
    if (!Part.TryGetBoolField(TEXT("han"),bTagged) || !bTagged ||
        !Part.TryGetStringField(TEXT("hanSource"),Key) || Key.Len()!=16 ||
        !Part.TryGetStringField(TEXT("sourceNode"),Name) ||
        Part.GetStringField(TEXT("material"))!=TEXT("prop") || Part.GetBoolField(TEXT("twoSided")) ||
        Part.HasField(TEXT("maps")) || Part.HasField(TEXT("alpha"))) return EHan::None;
    for (const TCHAR C:Key)
        if (!((C>='0' && C<='9') || (C>='a' && C<='f'))) return EHan::None;
    if (Name==TEXT("han-water")) return EHan::Water;
    if (Name==TEXT("han-bridge-steel")) return EHan::Steel;
    if (Name==TEXT("han-bridge-decks") || Name==TEXT("han-bridge-near")) return EHan::Deck;
    return EHan::None;
}

// Material class follows the original source node. Require the same
// UV0 colour sheet, leaving UV1 free for local field coordinates. A new
// normal, ORM or extra texture must retain its own material until reviewed.
inline bool Turf(const FJsonObject& Part)
{
    FString Surface;
    if (!Part.TryGetStringField(TEXT("sourceNode"),Surface) ||
        (Surface!=TEXT("Grass and infield") && Surface!=TEXT("gocheok-turf"))) return false;
    const TSharedPtr<FJsonObject>* Maps=nullptr;
    if (!Part.TryGetObjectField(TEXT("maps"),Maps) || !Maps || !Maps->IsValid() ||
        !(*Maps)->HasField(TEXT("albedo")) || Part.HasField(TEXT("alpha"))) return false;
    for (const auto& Entry:(*Maps)->Values)
    {
        if ((Entry.Key!=TEXT("albedo") && Entry.Key!=TEXT("glow")) || !Entry.Value.IsValid() ||
            Entry.Value->Type!=EJson::Object || Entry.Value->AsObject()->GetIntegerField(TEXT("uv"))!=0)
            return false;
    }
    return true;
}

inline FString FieldKey()
{
    constexpr uint64 Stamp=KOOP_FIELD_KEY;
    return FString::Printf(TEXT("_Turf%08X%08X"),uint32(Stamp>>32u),uint32(Stamp));
}

// A static mesh retains a reference to its original material. Change
// both package names together, keeping the input KWM and logical ID intact.
inline bool Fans(const FJsonObject& Part)
{
    FString Label;
    return Part.TryGetStringField(TEXT("sourceNode"),Label) && Label==TEXT("Jamsil supporters");
}

inline bool OutdoorPool(const FJsonObject& Part)
{
    FString Node;
    return Part.TryGetStringField(TEXT("sourceNode"),Node) && Node==TEXT("hangang-pool") &&
        Part.GetStringField(TEXT("material"))==TEXT("prop") && !Part.GetBoolField(TEXT("twoSided")) &&
        !Part.HasField(TEXT("maps")) && !Part.HasField(TEXT("alpha")) && !Part.HasField(TEXT("han"));
}

inline uint32 SeasonBit(const FJsonObject& Part)
{
    FString Node;
    if (!Part.TryGetStringField(TEXT("sourceNode"),Node) || !Node.StartsWith(TEXT("KP "))) return 0;
    if (Node==TEXT("KP Kuju stonework")) return KoopSiteSeason::Stone;
    if (Node==TEXT("KP Kuju leaves")) return KoopSiteSeason::Leaves;
    if (Node==TEXT("KP Hoeryong piers")) return KoopSiteSeason::Piers;
    if (Node==TEXT("KP Hoeryong willows")) return KoopSiteSeason::Trunks;
    if (Node==TEXT("KP Hoeryong crowns")) return KoopSiteSeason::Crowns;
    if (Node==TEXT("KP practice streets")) return KoopSiteSeason::Course;
    return 0;
}

inline FString MaterialRevision(const FJsonObject& Part,const FString& Seats)
{
    if (OutdoorPool(Part))
    {
        constexpr uint64 Stamp=KOOP_POOL_KEY;
        return FString::Printf(TEXT("_Pool%08X%08X"),uint32(Stamp>>32),uint32(Stamp))+Suffix();
    }
    const uint32 Season=SeasonBit(Part);
    if (Season&(KoopSiteSeason::Trunks|KoopSiteSeason::Leaves|KoopSiteSeason::Crowns))
    {
        constexpr uint64 Stamp=KOOP_SEASON_KEY;
        return FString::Printf(TEXT("_Leaf%u_%08X%08X"),Season,uint32(Stamp>>32),uint32(Stamp))+Suffix();
    }
    if (Fans(Part))
    {
        FString CastKey;
        if (!Part.TryGetStringField(TEXT("wardrobe"),CastKey) || CastKey.Len()!=24)
            return TEXT("_Supporters")+Suffix();
        for (const TCHAR C:CastKey) if (!FChar::IsHexDigit(C)) return FString();
        constexpr uint64 Fit=KOOP_STAND_KEY;
        return FString::Printf(TEXT("_Supporters%08X%08X_"),uint32(Fit>>32u),uint32(Fit))+CastKey+Suffix();
    }
    if (GardenBronze(Part))
    {
        constexpr uint64 Stamp=KOOP_GARDEN_BRONZE_KEY;
        return FString::Printf(TEXT("_GardenBronze%08X%08X"),uint32(Stamp>>32u),uint32(Stamp))+Suffix();
    }
    if (Boxwood(Part))
    {
        constexpr uint64 Stamp=KOOP_BOXWOOD_KEY;
        return FString::Printf(TEXT("_Boxwood%08X%08X"),uint32(Stamp>>32u),uint32(Stamp))+Suffix();
    }
    if (GardenSpray(Part))
    {
        constexpr uint64 Stamp=KOOP_GARDEN_SPRAY_KEY;
        return FString::Printf(TEXT("_Spray%08X%08X"),uint32(Stamp>>32u),uint32(Stamp))+Suffix();
    }
    if (GardenCoping(Part))
    {
        constexpr uint64 Stamp=KOOP_CHANNEL_KEY;
        return FString::Printf(TEXT("_Coping16_%08X%08X"),uint32(Stamp>>32u),uint32(Stamp))+Suffix();
    }
    if (PalacePaving(Part))
    {
        constexpr uint64 Stamp=KOOP_CHANNEL_KEY;
        return FString::Printf(TEXT("_Paving16_%08X%08X"),uint32(Stamp>>32u),uint32(Stamp))+Suffix();
    }
    if (Part.HasField(TEXT("bridgeSurface")))
    {
        if (BridgeFace(Part,TEXT("stream"))) return TEXT("_PondWater")+Suffix();
        if (!BridgeFace(Part,TEXT("lining"))) return FString();
        constexpr uint64 Stamp=KOOP_CHANNEL_KEY;
        return FString::Printf(TEXT("_Channel%08X%08X"),uint32(Stamp>>32u),uint32(Stamp))+Suffix();
    }
    if (Part.HasField(TEXT("surveyPaint")))
    {
        FSurveyPaint Finish;
        if (!Finish.Read(Part)) return FString();
        const uint64 Stamp=Finish.Kind==FSurveyPaint::EKind::Granite ? KOOP_SURVEY_GRANITE_KEY :
            Finish.Kind==FSurveyPaint::EKind::Timber ? KOOP_SURVEY_PINE_KEY : KOOP_SURVEY_KEY;
        return FString::Printf(TEXT("_KHS%08X%08X_%08X"),uint32(Stamp>>32u),uint32(Stamp),Finish.Revision)+Suffix();
    }
    if (Part.HasField(TEXT("palaceSurface")))
    {
        const int32 Profile=Palace(Part);
        if (!Profile) return FString();
        FString Brush;
        if (Part.HasField(TEXT("palaceInk")))
        {
            FString Digest;
            if ((Profile!=2 && Profile!=4) || !Part.HasTypedField<EJson::Object>(TEXT("palaceInk")) ||
                !Part.GetObjectField(TEXT("palaceInk"))->TryGetStringField(TEXT("hash"),Digest) ||
                Digest.Len()!=64) return FString();
            for (const TCHAR C:Digest) if (!FChar::IsHexDigit(C)) return FString();
            Brush=TEXT("_Ink")+Digest.Left(24);
        }
        const uint64 Stamp=KOOP_PALACE_KEY ^ ((Profile==2 && !Brush.IsEmpty()) ? KOOP_PALACE_CARVING_KEY : 0ULL);
        return FString::Printf(TEXT("_Injeong%d_%08X%08X"),
            Profile,uint32(Stamp>>32u),uint32(Stamp))+Brush+Suffix();
    }
    if (Part.HasField(TEXT("shrineBounce")))
    {
        FShrineLight Reflect;
        if (!Reflect.Read(Part)) return FString();
        constexpr uint64 Stamp=KOOP_SHRINE_LIGHT_KEY;
        return FString::Printf(TEXT("_Shrine%08X%08X_%08X"),
            uint32(Stamp>>32u),uint32(Stamp),Reflect.Revision)+Suffix();
    }
    if (Lettering(Part)) return TEXT("_Ink")+Part.GetStringField(TEXT("lettering"))+Suffix();
    if (PondWater(Part)) return TEXT("_PondWater")+Suffix();
    const auto Span=Crossing(Part);
    if (Span!=EHan::None)
        return TEXT("_Han")+FString::FromInt(int32(Span))+TEXT("_")+Part.GetStringField(TEXT("hanSource"))+Suffix();
    if (Windbreak(Part)) return TEXT("_Windbreak")+Suffix();
    if (Turf(Part)) return FieldKey()+Suffix();
    if (const int32 Shop=ShopProfile(Part)) return TEXT("_Frontage")+FString::FromInt(Shop)+Suffix();
    const int32 Yard=YardProfile(Part),Slot=YardSlot(Part);
    if (Slot==5) return TEXT("_Picnic")+Suffix();
    if (Slot==6) return TEXT("_Brook")+Suffix();
    if (Yard) return TEXT("_Yard")+FString::FromInt(Yard)+Suffix();
    if (!Seats.IsEmpty()) return TEXT("_Seat_")+Seats.Left(24)+Suffix();
    if (Lobby(Part)) return TEXT("_Lobby")+Suffix();
    if (Part.HasField(TEXT("officeBands")))
    {
        FOfficeSheet Sheet;
        if (Sheet.Read(Part)) return FString::Printf(TEXT("_Office%08X"),Sheet.Revision)+Suffix();
    }
    if (Part.HasField(TEXT("paneGrid"))) return TEXT("_Pane")+Suffix();
    return PartRevision(Part);
}

// Cooked mesh colour bytes and the material they refer to have separate
// revisions. Relief copies, the editor and live lookups must all agree.
inline FString MeshRevision(const FJsonObject& Part,const FString& Seats)
{
    return StaticRevision+MaterialRevision(Part,Seats);
}

// These two named sheets come from the temple builder. Never infer a
// light from emissive colour on another landmark or on an artist override.
inline int32 PaperKind(const FJsonObject& Part)
{
    FString Node;
    if (!Part.HasField(TEXT("lampRamp")) || !Part.HasField(TEXT("maps")) ||
        !Part.TryGetStringField(TEXT("sourceNode"),Node)) return 0;
    if (Node==TEXT("place-bongeunsa-yard-glow") && !YardSlot(Part)) return 1;
    return Node==TEXT("yard-bell-lamp") && YardSlot(Part)==3 ? 2 : 0;
}

inline FString PaperSuffix()
{
    constexpr uint64 Stamp=KOOP_PAPER_KEY;
    return FString::Printf(TEXT("_P%08X%08X"),uint32(Stamp>>32u),uint32(Stamp));
}

inline int32 TurningKind(const FJsonObject& Part)
{
    const int32 Slot=YardSlot(Part);
    FString Node;
    if (!Slot || !Part.HasField(TEXT("lampRamp")) || !Part.HasField(TEXT("maps")) ||
        !Part.TryGetStringField(TEXT("sourceNode"),Node)) return 0;
    if (Slot==1 && Node==TEXT("yard-bell-log")) return 1;
    if (Slot==2 && Node==TEXT("yard-bell-ladle")) return 2;
    return Slot==4 && Node==TEXT("yard-bell-chime") ? 4 : 0;
}

inline FString TurningSuffix()
{
    constexpr uint64 Stamp=KOOP_TURNING_KEY;
    return FString::Printf(TEXT("_T%08X%08X"),uint32(Stamp>>32u),uint32(Stamp));
}

// Only the web skin has the registered panel chart. An artist's replacement
// owns its surfaces and UVs, even if the artist reuses the original names.
inline bool PlazaSkin(const FJsonObject& Part)
{
    FString Node;
    if (!Part.TryGetStringField(TEXT("sourceNode"),Node) || Node!=TEXT("DDP_Skin") ||
        Part.HasField(TEXT("alpha")) || Part.HasField(TEXT("paneGrid")) ||
        !Part.HasTypedField<EJson::Object>(TEXT("maps"))) return false;
    const auto Maps=Part.GetObjectField(TEXT("maps"));
    if (Maps->Values.Num()!=3) return false;
    for (const TCHAR* Name:{TEXT("albedo"),TEXT("normal"),TEXT("glow")})
    {
        if (!Maps->HasTypedField<EJson::Object>(Name)) return false;
        double Channel;
        if (!Maps->GetObjectField(Name)->TryGetNumberField(TEXT("uv"),Channel) ||
            Channel!=(FCString::Strcmp(Name,TEXT("glow"))==0 ? 1. : 0.)) return false;
    }
    return true;
}

inline bool JamsilMaps(const FJsonObject& Part,bool bLights)
{
    if (!Part.HasTypedField<EJson::Object>(TEXT("maps"))) return false;
    const auto Maps=Part.GetObjectField(TEXT("maps"));
    const int32 Count=bLights ? 2 : 4;
    if (Maps->Values.Num()!=Count) return false;
    const TCHAR* Names[]{TEXT("albedo"),TEXT("glow"),TEXT("normal"),TEXT("orm")};
    for (int32 Index=0;Index<Count;++Index)
    {
        const TCHAR* Key=Names[Index];
        double Channel;
        if (!Maps->HasTypedField<EJson::Object>(Key) ||
            !Maps->GetObjectField(Key)->TryGetNumberField(TEXT("uv"),Channel) || Channel!=0.) return false;
    }
    return true;
}

// The automatic entrance kit reuses original parts byte for byte.
// Leave artist replacements and packages alone even if the names match.
inline bool OriginalJamsilPart(const FJsonObject& Group,const FJsonObject& Variant,const FJsonObject& Part,
                               const FString& Node)
{
    const FString Tier=Variant.GetStringField(TEXT("tier"));
    if (Tier==TEXT("base")) return true;
    FString Source;
    if (Tier!=TEXT("detail") || !Variant.TryGetStringField(TEXT("baseHash"),Source)) return false;
    for (const auto& Item:Group.GetArrayField(TEXT("variants")))
    {
        const auto Base=Item->AsObject();
        if (Base->GetStringField(TEXT("tier"))!=TEXT("base") || Base->HasField(TEXT("package")) ||
            Source!=Base->GetStringField(TEXT("sourceHash"))) continue;
        for (const auto& Entry:Base->GetArrayField(TEXT("parts")))
        {
            const auto Skin=Entry->AsObject();
            FString SourceNode;
            if (Skin->TryGetStringField(TEXT("sourceNode"),SourceNode) && SourceNode==Node &&
                Part.GetStringField(TEXT("hash"))==Skin->GetStringField(TEXT("hash")) &&
                Part.GetStringField(TEXT("name"))==Skin->GetStringField(TEXT("name"))) return true;
        }
    }
    return false;
}

inline const KoopBeacon::Site* Lighthouse(const FString& Id)
{
    if (!Id.EndsWith(TEXT("-lighthouse")) || !Id.StartsWith(TEXT("models/heroes/"))) return nullptr;
    const FString SiteName=Id.RightChop(14);
    for (const auto& Site:KoopBeacon::Survey)
        if (SiteName==UTF8_TO_TCHAR(Site.Id)) return &Site;
    return nullptr;
}

// Do not match on a material name alone. Only an original base part
// with the registered texture layout can acquire a relief.
inline EFinish Relief(const FJsonObject& Group,const FJsonObject& Variant,const FJsonObject& Part)
{
    if (Variant.HasField(TEXT("package"))) return EFinish::Original;
    const FString Id=Group.GetStringField(TEXT("id"));
    if (Id.StartsWith(TEXT("exhibits/pond-")) && Variant.HasTypedField<EJson::Object>(TEXT("garden")) &&
        PondStone(Part)) return EFinish::Garden;
    if (Id==TEXT("models/heroes/lotte-tower"))
    {
        FString Node;
        if (!Part.TryGetStringField(TEXT("sourceNode"),Node) || !Part.GetBoolField(TEXT("nanite")) ||
            !Part.GetBoolField(TEXT("twoSided")) || Part.GetStringField(TEXT("material"))!=TEXT("prop") ||
            Part.HasField(TEXT("alpha")) || Part.HasField(TEXT("paneGrid"))) return EFinish::Original;
        EFinish Pick=EFinish::Original;
        if (Node==TEXT("Jamsil_Structure") && !Part.HasField(TEXT("maps"))) Pick=EFinish::JamsilSteel;
        else if (Node==TEXT("Jamsil_Crown") && Part.HasField(TEXT("lampTint")) &&
                 !Part.HasField(TEXT("lobby")) && JamsilMaps(Part,true)) Pick=EFinish::JamsilLights;
        else if (Lobby(Part) && JamsilMaps(Part,false)) Pick=EFinish::JamsilCurtain;
        return Pick!=EFinish::Original && OriginalJamsilPart(Group,Variant,Part,Node) ? Pick : EFinish::Original;
    }
    if (Variant.GetStringField(TEXT("tier"))!=TEXT("base")) return EFinish::Original;
    if (Id==TEXT("models/heroes/jongmyo"))
    {
        FString Name;
        FShrineLight Light;
        if (!Part.TryGetStringField(TEXT("shrineSurface"),Name) || !Part.GetBoolField(TEXT("nanite")))
            return EFinish::Original;
        if (Name==TEXT("Stone_Granite") && Part.GetStringField(TEXT("material"))==TEXT("prop") &&
            Part.GetBoolField(TEXT("twoSided")) && !Part.HasField(TEXT("alpha")) &&
            !Part.HasField(TEXT("maps")) && !Part.HasField(TEXT("lampTint")) &&
            !Part.HasField(TEXT("lampRamp")) && !Part.HasField(TEXT("vertexLight")) &&
            !Part.HasField(TEXT("palaceSurface")) && !Part.HasField(TEXT("shrineBounce"))) return EFinish::Bakseok;
        if (Light.Read(Part))
        {
            if (Name==TEXT("Timber_Dancheong")) return EFinish::JeongjeonTimber;
            if (Name==TEXT("Roof_Giwa")) return EFinish::JeongjeonRoof;
        }
        return EFinish::Original;
    }
    if (Id==TEXT("models/heroes/gyeongju-cheomseongdae"))
    {
        FString Node,Light;
        if (!Part.TryGetStringField(TEXT("sourceNode"),Node) || Node!=TEXT("Cheomseongdae") ||
            !Part.TryGetStringField(TEXT("vertexLight"),Light) || Light!=TEXT("always") ||
            !Part.HasField(TEXT("lampTint")) || Part.HasField(TEXT("lampRamp")) ||
            Part.GetStringField(TEXT("material"))!=TEXT("prop") || !Part.GetBoolField(TEXT("nanite")) ||
            Part.GetBoolField(TEXT("twoSided")) || Part.HasField(TEXT("maps")) ||
            Part.HasField(TEXT("alpha")) || Part.HasField(TEXT("paneGrid"))) return EFinish::Original;
        return EFinish::Observatory;
    }
    if (Id==TEXT("models/heroes/63-building"))
    {
        // The vestibules share this atlas. Only the original metallic
        // curtain has both the day chart and the mirrored office chart.
        double Metal=0.;
        if (Part.GetStringField(TEXT("material"))!=TEXT("prop") || !Part.GetBoolField(TEXT("nanite")) ||
            Part.GetBoolField(TEXT("twoSided")) || !Part.HasField(TEXT("lampTint")) ||
            Part.HasField(TEXT("alpha")) || Part.HasField(TEXT("paneGrid")) ||
            !Part.TryGetNumberField(TEXT("metal"),Metal) || Metal<.3 || Metal>.55 ||
            !Part.HasTypedField<EJson::Object>(TEXT("maps"))) return EFinish::Original;
        auto Maps=Part.GetObjectField(TEXT("maps"));
        if (Maps->Values.Num()!=2 || !Maps->HasTypedField<EJson::Object>(TEXT("albedo")) ||
            !Maps->HasTypedField<EJson::Object>(TEXT("glow"))) return EFinish::Original;
        const auto Day=Maps->GetObjectField(TEXT("albedo")),Light=Maps->GetObjectField(TEXT("glow"));
        if (Day->GetNumberField(TEXT("uv"))==0. && Light->GetNumberField(TEXT("uv"))==1. &&
            Day->GetStringField(TEXT("hash"))==Light->GetStringField(TEXT("hash"))) return EFinish::Yeouido;
        return EFinish::Original;
    }
    if (const auto* Site=Lighthouse(Id))
    {
        FString Node;
        if (!Part.TryGetStringField(TEXT("sourceNode"),Node) || !Part.GetBoolField(TEXT("twoSided")) ||
            Part.GetStringField(TEXT("material"))!=TEXT("prop") || Part.HasField(TEXT("alpha")) ||
            Part.HasField(TEXT("maps")) || Part.HasField(TEXT("paneGrid"))) return EFinish::Original;
        const FString Base=Id.RightChop(14);
        if (Node==Base+TEXT("_glow") && Part.HasField(TEXT("lampTint"))) return EFinish::Lighthouse;
        if (Site->Loops && Node==Base+TEXT("_panel") && !Part.HasField(TEXT("lampTint")) &&
            Part.GetBoolField(TEXT("nanite"))) return EFinish::Gallery;
        return EFinish::Original;
    }
    bool bRaised=false;
    if (Id.StartsWith(TEXT("exhibits/seoul-")) && Group.TryGetBoolField(TEXT("raisedLetters"),bRaised) &&
        bRaised && Lettering(Part)) return EFinish::ChannelLetters;
    if (Id==TEXT("models/heroes/ddp")) return PlazaSkin(Part) ? EFinish::Plaza : EFinish::Original;
    const bool bTower=Id==TEXT("models/heroes/namsan-tower");
    if (!bTower && Id!=TEXT("models/heroes/gwanghwamun-gate") && Id!=TEXT("models/heroes/sungnyemun") &&
        Id!=TEXT("models/heroes/heunginjimun")) return EFinish::Original;
    if (Part.HasField(TEXT("alpha")) || Part.HasField(TEXT("paneGrid")) ||
        Part.GetBoolField(TEXT("twoSided")) || Part.GetStringField(TEXT("material"))!=TEXT("prop") ||
        !Part.HasTypedField<EJson::Object>(TEXT("maps"))) return EFinish::Original;
    const auto Maps=Part.GetObjectField(TEXT("maps"));
    if (bTower)
    {
        if (!Part.GetBoolField(TEXT("nanite")) || Maps->Values.Num()!=4) return EFinish::Original;
        for (const TCHAR* Key:{TEXT("albedo"),TEXT("glow"),TEXT("normal"),TEXT("orm")})
        {
            double Channel;
            if (!Maps->HasTypedField<EJson::Object>(Key) ||
                !Maps->GetObjectField(Key)->TryGetNumberField(TEXT("uv"),Channel) || Channel!=0.) return EFinish::Original;
        }
        return EFinish::Namsan;
    }
    if (Maps->Values.Num()==1 && Part.GetBoolField(TEXT("nanite")) &&
        Part.GetNumberField(TEXT("vertices"))>=1000 && Maps->HasTypedField<EJson::Object>(TEXT("albedo")))
    {
        double Channel;
        if (Maps->GetObjectField(TEXT("albedo"))->TryGetNumberField(TEXT("uv"),Channel) && Channel==0.)
            return EFinish::GateTiles;
    }
    if (Maps->Values.Num()!=2 || !Maps->HasTypedField<EJson::Object>(TEXT("albedo")) ||
        !Maps->HasTypedField<EJson::Object>(TEXT("glow"))) return EFinish::Original;
    const auto Colour=Maps->GetObjectField(TEXT("albedo")),Glow=Maps->GetObjectField(TEXT("glow"));
    double AlbedoUV,LightUV;
    if (!Colour->TryGetNumberField(TEXT("uv"),AlbedoUV) || AlbedoUV!=0. ||
        !Glow->TryGetNumberField(TEXT("uv"),LightUV)) return EFinish::Original;
    if (LightUV==0. && Part.GetNumberField(TEXT("vertices"))==4 && Part.GetNumberField(TEXT("indices"))==6)
        return EFinish::Tablet;
    if (Part.GetNumberField(TEXT("vertices"))>=1000 && Part.GetBoolField(TEXT("nanite")) &&
        Colour->GetStringField(TEXT("name"))==Glow->GetStringField(TEXT("name")))
    {
        if (LightUV==1.) return EFinish::GateStone;
        if (LightUV==0.) return EFinish::GateTimber;
    }
    return EFinish::Original;
}

inline FString ReliefSuffix(EFinish Finish,const FJsonObject& Part)
{
    if (Finish==EFinish::Gallery)
    {
        constexpr uint64 Stamp=KOOP_GALLERY_KEY;
        return FString::Printf(TEXT("_Gallery%08X%08X"),uint32(Stamp>>32u),uint32(Stamp));
    }
    if (Finish==EFinish::Lighthouse)
    {
        constexpr uint64 Stamp=KOOP_BEACON_KEY;
        return FString::Printf(TEXT("_Beacon%08X%08X"),uint32(Stamp>>32u),uint32(Stamp))+Suffix();
    }
    if (Finish==EFinish::Yeouido)
    {
        constexpr uint64 Stamp=KOOP_YEOUIDO_KEY;
        return FString::Printf(TEXT("_Yeouido%08X%08X"),uint32(Stamp>>32u),uint32(Stamp))+Suffix();
    }
    if (Finish==EFinish::JamsilLights)
    {
        constexpr uint64 Stamp=KOOP_JAMSIL_LENS_KEY;
        return FString::Printf(TEXT("_Lens%08X%08X"),uint32(Stamp>>32u),uint32(Stamp))+Suffix();
    }
    if (Finish==EFinish::JamsilSteel)
    {
        constexpr uint64 Stamp=KOOP_JAMSIL_STEEL_KEY;
        return FString::Printf(TEXT("_Steel%08X%08X"),uint32(Stamp>>32u),uint32(Stamp));
    }
    if (Finish==EFinish::JamsilCurtain)
    {
        constexpr uint64 Stamp=KOOP_JAMSIL_CURTAIN_KEY;
        return FString::Printf(TEXT("_Jamsil%08X%08X"),uint32(Stamp>>32u),uint32(Stamp))+Suffix();
    }
    if (Finish==EFinish::Namsan)
    {
        constexpr uint64 Stamp=KOOP_NAMSAN_KEY;
        FString Wash;
        if (Part.HasTypedField<EJson::Object>(TEXT("towerLight")))
        {
            FString Digest;
            if (!Part.GetObjectField(TEXT("towerLight"))->TryGetStringField(TEXT("hash"),Digest) || Digest.Len()!=64)
                return FString();
            for (const TCHAR C:Digest) if (!FChar::IsHexDigit(C)) return FString();
            Wash=TEXT("_W")+Digest.Left(24);
        }
        return FString::Printf(TEXT("_Namsan%08X%08X"),uint32(Stamp>>32u),uint32(Stamp))+Wash+Suffix();
    }
    if (Finish==EFinish::ChannelLetters)
    {
        constexpr uint64 Stamp=KOOP_LETTER_KEY;
        return FString::Printf(TEXT("_Rim%08X%08X"),uint32(Stamp>>32u),uint32(Stamp));
    }
    if (Finish==EFinish::Garden)
    {
        constexpr uint64 Stamp=KOOP_GARDEN_KEY;
        return FString::Printf(TEXT("_Bank%08X%08X"),uint32(Stamp>>32u),uint32(Stamp))+Suffix();
    }
    if (Finish==EFinish::Bakseok)
    {
        constexpr uint64 Stamp=KOOP_BAKSEOK_KEY;
        return FString::Printf(TEXT("_Bakseok%08X%08X"),uint32(Stamp>>32u),uint32(Stamp))+Suffix();
    }
    if (Finish==EFinish::JeongjeonRoof)
    {
        constexpr uint64 Stamp=KOOP_SHRINE_ROOF_KEY;
        return FString::Printf(TEXT("_JeongjeonRoof%08X%08X"),uint32(Stamp>>32u),uint32(Stamp));
    }
    if (Finish==EFinish::JeongjeonTimber)
    {
        constexpr uint64 Stamp=KOOP_JEONGJEON_KEY;
        return FString::Printf(TEXT("_Jeongjeon%08X%08X"),uint32(Stamp>>32u),uint32(Stamp));
    }
    if (Finish==EFinish::Observatory)
    {
        constexpr uint64 Stamp=KOOP_OBSERVATORY_KEY;
        return FString::Printf(TEXT("_Observatory%08X%08X"),uint32(Stamp>>32u),uint32(Stamp))+Suffix();
    }
    if (Finish==EFinish::GateStone)
    {
        constexpr uint64 Stamp=KOOP_GATE_STONE_KEY;
        return FString::Printf(TEXT("_GateStone%08X%08X"),uint32(Stamp>>32u),uint32(Stamp))+Suffix();
    }
    if (Finish==EFinish::GateTimber)
    {
        constexpr uint64 Stamp=KOOP_TIMBER_KEY;
        return FString::Printf(TEXT("_Timber%08X%08X"),uint32(Stamp>>32u),uint32(Stamp))+Suffix();
    }
    if (Finish==EFinish::GateTiles)
    {
        constexpr uint64 Stamp=KOOP_TILE_KEY;
        return FString::Printf(TEXT("_Tiles%08X%08X"),uint32(Stamp>>32u),uint32(Stamp))+Suffix();
    }
    if (Finish==EFinish::Tablet)
    {
        constexpr uint64 Stamp=KOOP_GATE_KEY;
        return FString::Printf(TEXT("_Tablet%08X%08X"),uint32(Stamp>>32u),uint32(Stamp))+Suffix();
    }
    if (Finish==EFinish::Plaza)
    {
        constexpr uint64 Stamp=KOOP_PLAZA_KEY;
        return FString::Printf(TEXT("_DDP%08X%08X"),uint32(Stamp>>32u),uint32(Stamp))+Suffix();
    }
    return FString();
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

FString PartPackage(const FJsonObject& Part,EFinish Finish=EFinish::Original);
bool AllowNaniteDetail(bool bCinematic);
inline bool AllowVariant(const FJsonObject& Variant,bool bCinematic,int Layer=KoopScenery::Streets)
{
    if (Variant.HasField(TEXT("palaceSurvey")))
        return SurveyInRange(Layer,AllowNaniteDetail(bCinematic));
    return !Variant.HasField(TEXT("yardFinish")) || AllowNaniteDetail(bCinematic);
}
inline EFinish SelectFinish(bool bYard,bool bDetail,const FJsonObject& Group,const FJsonObject& Variant,
                            const FJsonObject& Part,int Layer=KoopScenery::Streets)
{
    if (bYard) return EFinish::Yard;
    if (!bDetail) return EFinish::Original;
    const EFinish Finish=InRange(Relief(Group,Variant,Part),Layer);
    if (HasRaster(Finish)) return Finish;
    return Finish!=EFinish::Original && AllowNaniteDetail(bDetail) ? Finish : EFinish::Original;
}
UStaticMesh* LoadPart(const FJsonObject& Part,EFinish Finish=EFinish::Original);
bool BindPanes(UMaterialInstanceDynamic* Mat, const FJsonObject& Part);
}
