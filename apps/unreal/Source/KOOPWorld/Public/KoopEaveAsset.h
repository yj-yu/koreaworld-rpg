#pragma once

#include "KoopEaves.h"
#include "KoopGiwa.h"

namespace KoopEaveAsset
{
inline KoopEaves::Layout Kind(const FKoopGiwa& Clay,const FJsonObject& Variant,const FJsonObject& Part)
{
    using L=KoopEaves::Layout;
    if (!Clay.Donor || !Part.HasField(TEXT("maps")) || Part.HasField(TEXT("alpha")) ||
        Part.HasField(TEXT("paneGrid")) || Variant.GetStringField(TEXT("tier"))!=TEXT("base") ||
        FKoopGiwa::Day(Variant)!=Clay.SourceImage) return L::None;
    const auto Maps=Part.GetObjectField(TEXT("maps"));
    if (!Maps) return L::None;
    const FString Paint=FKoopGiwa::Map(Maps,TEXT("albedo"));
    if (Paint.IsEmpty() || Paint==Clay.DayHash) return L::None;
    const auto Images=Variant.GetObjectField(TEXT("images"));
    if (Images->HasField(TEXT("tex/palace-royal.jpg"))) return L::Royal;
    if (Images->HasField(TEXT("tex/palace-atlas.jpg"))) return L::Palace;
    if (Images->HasField(TEXT("tex/jeonju-atlas.jpg")) || Images->HasField(TEXT("tex/namsangol-atlas.jpg")))
        return L::TallHanok;
    if (Images->HasField(TEXT("tex/bukchon-atlas.jpg")) || Images->HasField(TEXT("tex/eunpyeong-atlas.jpg")) ||
        Images->HasField(TEXT("tex/buam-atlas.jpg"))) return L::Hanok;
    return L::None;
}

inline FString Name(KoopEaves::Layout Layout)
{
    constexpr uint64 Key=KOOP_EAVE_KEY;
    return FString::Printf(TEXT("EV_%08X%08X_%u_"),uint32(Key>>32u),uint32(Key),uint32(Layout));
}

inline FString Package(const FKoopGiwa& Clay,const FJsonObject& Variant,const FJsonObject& Part)
{
    const auto Style=Kind(Clay,Variant,Part);
    return Style==KoopEaves::Layout::None ? FString() :
        TEXT("/Game/KOOP/Generated/V4/")+Name(Style)+Part.GetStringField(TEXT("name"));
}
}
