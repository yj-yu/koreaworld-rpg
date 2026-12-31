#pragma once

#include "CoreMinimal.h"
#include "Dom/JsonObject.h"
#include "KoopSurfaces.h"

class UMaterialInterface;

// One shared pair from the source GLBs. Match both the declared image
// and the actual cooked surface. Never infer a roof from a place name.
struct FKoopGiwa
{
    using FObject = TSharedPtr<FJsonObject>;
    FObject Donor;
    FString SourceImage, DayHash, SurfaceKey;

    static FString Map(const FObject& Maps, const TCHAR* Slot)
    {
        const FObject* Ref = nullptr;
        if (!Maps->TryGetObjectField(Slot,Ref) || !Ref || !*Ref ||
            (*Ref)->GetIntegerField(TEXT("uv"))!=0) return {};
        const FString Hash=(*Ref)->GetStringField(TEXT("hash"));
        return Hash.Len()==64 && (*Ref)->GetStringField(TEXT("name"))==TEXT("T_1_")+Hash.Left(24)
            ? Hash : FString();
    }

    static FString Day(const FJsonObject& Variant, FString* Normal=nullptr)
    {
        const FObject* Files = nullptr;
        if (!Variant.TryGetObjectField(TEXT("images"),Files) || !Files || !*Files) return {};
        FString Id;
        if (!(*Files)->TryGetStringField(TEXT("tex/palace-giwa.jpg"),Id) || Id.Len()!=64) return {};
        if (Normal) (*Files)->TryGetStringField(TEXT("tex/palace-giwa-n.jpg"),*Normal);
        return Id;
    }

    static FKoopGiwa Find(const FJsonObject& World)
    {
        FKoopGiwa Match;
        for (const auto& Item:World.GetArrayField(TEXT("groups")))
        {
            const auto Group=Item->AsObject();
            if (!Group->GetStringField(TEXT("id")).StartsWith(TEXT("models/heroes/"))) continue;
            const auto& Tiers=Group->GetArrayField(TEXT("variants"));
            if (Tiers.IsEmpty()) continue;
            const auto Base=Tiers.Last()->AsObject();
            FString SourceNormal;
            const FString Image=Day(*Base,&SourceNormal);
            if (Image.IsEmpty() || SourceNormal.Len()!=64 || Base->GetStringField(TEXT("tier"))!=TEXT("base")) continue;
            for (const auto& Surface:Base->GetArrayField(TEXT("parts")))
            {
                const auto Part=Surface->AsObject();
                const FObject* Maps=nullptr;
                if (!Part->TryGetObjectField(TEXT("maps"),Maps) || !Maps || !*Maps ||
                    !(*Maps)->HasField(TEXT("normal"))) continue;
                const FString Albedo=Map(*Maps,TEXT("albedo"));
                if ((*Maps)->Values.Num()!=2 || Albedo.IsEmpty() || Map(*Maps,TEXT("normal")).IsEmpty())
                    return {};
                const FString Key=Part->GetStringField(TEXT("surfaceKey"));
                if (Key.Len()!=24 || (Match.Donor && (Key!=Match.SurfaceKey || Match.SourceImage!=Image))) return {};
                for (TCHAR C:Key) if (!FChar::IsHexDigit(C)) return {};
                Match={Part,Image,Albedo,Key};
            }
        }
        return Match;
    }

    UMaterialInterface* Resolve(const FJsonObject& Variant, const FJsonObject& Part) const;

    FString Suffix() const { return TEXT("_P")+SurfaceKey+KoopSurfaces::Suffix(); }

    FString Package(const FJsonObject& Variant, const FJsonObject& Part) const
    {
        if (!Donor || Variant.GetStringField(TEXT("tier"))!=TEXT("base") ||
            !Part.HasField(TEXT("maps")) || Part.HasField(TEXT("alpha")) ||
            Part.HasField(TEXT("lampTint")) || Part.HasField(TEXT("paneGrid")) ||
            Part.GetStringField(TEXT("material"))!=TEXT("prop") || Day(Variant)!=SourceImage) return {};
        const auto Maps=Part.GetObjectField(TEXT("maps"));
        if (!Maps || Map(Maps,TEXT("albedo"))!=DayHash || (Maps->Values.Num()!=1 &&
            Part.GetStringField(TEXT("surfaceKey"))!=SurfaceKey)) return {};
        const FString Side=Part.GetBoolField(TEXT("twoSided")) ? TEXT("Both") : TEXT("Front");
        return TEXT("/Game/KOOP/Generated/V4/M_V4_giwa_")+Side+Suffix();
    }
};
