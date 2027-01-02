#include "KoopBakeCommandlet.h"
#include "KoopBakeMemory.h"
#include "HAL/PlatformMemory.h"
#include "UObject/UObjectGlobals.h"
#include "UObject/StrongObjectPtr.h"
#include "KoopMaterials.h"
#include "KoopSurfaces.h"
#include "KoopGiwa.h"
#include "KoopEaveAsset.h"
#include "KoopEaveMould.h"
#include "KoopEavePlan.h"
#include "KoopLanternPlan.h"
#include "KoopCanopy.h"
#include "KoopLanternMould.h"
#include "KoopYardMould.h"
#include "KoopSeats.h"
#include "KoopSupportMould.h"
#include "KoopClubInk.h"
#include "KoopRosterSkin.h"
#include "KoopFieldFinish.h"
#include "KoopSeatPlan.h"
#include "KoopSkips.h"
#include "KoopMesh.h"
#include "KoopRoad.h"
#include <type_traits>
#include "KwtReader.h"
#include "KoopEditorInput.h"
#include "KoopLettering.h"
#include "KoopPlazaFold.h"
#include "KoopTabletLods.h"
#include "KoopChannelLetters.h"
#include "KoopNamsan.h"
#include "KoopJamsilCurtain.h"
#include "KoopYeouidoGlass.h"
#include "KoopYeouidoFinish.h"
#include "KoopJamsilSteel.h"
#include "KoopJamsilLights.h"
#include "KoopBeaconDrum.h"
#include "KoopGalleryRail.h"
#include "KoopCoastalLods.h"
#include "KoopCloudMaterial.h"
#include "KoopRainbowMaterial.h"
#include "KoopMoonMaterial.h"
#include "KoopStarMaterial.h"
#include "KoopCloudAssets.h"
#include "KoopBeaconFinish.h"
#include "KoopJamsilLenses.h"
#include "KoopJamsilFinish.h"
#include "KoopSeasonPaint.h"
#include "KoopTowerLight.h"
#include "KoopTowerLightMaterial.h"
#include "KoopGateTiles.h"
#include "KoopTilePress.h"
#include "KoopGateTimber.h"
#include "KoopGateStone.h"
#include "KoopGateStoneFinish.h"
#include "KoopGardenFinish.h"
#include "KoopLakeFinish.h"
#include "KoopGardenStone.h"
#include "KoopBakseok.h"
#include "KoopObservatory.h"
#include "KoopObservatoryWash.h"
#include "KoopHallLight.h"
#include "KoopSurveyFinish.h"
#include "KoopSurveyGrain.h"
#include "KoopSurveyTimber.h"
#include "KoopChannelFinish.h"
#include "KoopGardenSpray.h"
#include "KoopBoxwood.h"
#include "KoopPoolFinish.h"
#include "KoopGardenBronze.h"
#include "KoopJeongjeon.h"
#include "KoopJeongjeonRoof.h"
#include "KoopJeongjeonFinish.h"
#include "KoopJeongjeonGiwa.h"
#include "KoopPalaceFinish.h"
#include "KoopPalaceRelief.h"
#include <type_traits>
#include "Engine/Texture2D.h"
#include "AssetCompilingManager.h"
#include "AssetRegistry/AssetRegistryModule.h"
#include "Dom/JsonObject.h"
#include "Engine/StaticMesh.h"
#include "HAL/FileManager.h"
#include "HAL/PlatformMisc.h"
#include "MeshDescription.h"
#include "Misc/FileHelper.h"
#include "Misc/PackageName.h"
#include "Misc/Paths.h"
#include "Serialization/JsonSerializer.h"
#include "StaticMeshAttributes.h"
#include "UObject/GarbageCollection.h"
#include "UObject/SavePackage.h"

namespace
{
const FString ContentRoot = TEXT("/Game/KOOP/Generated/V4/");
const FName SlotName(TEXT("Surface"));

// This state belongs to the single-threaded KoopBake commandlet only.
// No UObject addresses survive here. The manifest and all lookup tables
// across checkpoints own JSON, names or numeric values.
KoopBakeMemory::Window BakeMemory;

void CheckBakeMemory(int32 Parts)
{
    if (!BakeMemory.Sample() || !IsRunningCommandlet()) return;
    const auto Before=FPlatformMemory::GetStats();
    if (!BakeMemory.Due(Before.UsedPhysical,Before.AvailablePhysical)) return;
    FAssetCompilingManager::Get().FinishAllCompilation();
    // Packages are already saved. In this dedicated editor process even
    // standalone assets can be reloaded by name when a later part needs one.
    CollectGarbage(RF_NoFlags,true);
    const auto After=FPlatformMemory::GetStats();
    BakeMemory.Resume(After.UsedPhysical);
    UE_LOG(LogTemp,Display,TEXT("KOOP_BAKE_FLUSH parts=%d beforeMiB=%u afterMiB=%u"),Parts,
        uint32(Before.UsedPhysical/KoopBakeMemory::MiB),uint32(After.UsedPhysical/KoopBakeMemory::MiB));
}

bool SaveGenerated(UObject* Asset)
{
    UPackage* Package = Asset->GetOutermost();
    const FString Filename = FPackageName::LongPackageNameToFilename(
        Package->GetName(), FPackageName::GetAssetPackageExtension());
    if (!IFileManager::Get().MakeDirectory(*FPaths::GetPath(Filename), true)) return false;
    FAssetRegistryModule::AssetCreated(Asset);
    Package->MarkPackageDirty();
    FSavePackageArgs Opt;
    Opt.TopLevelFlags = RF_Public | RF_Standalone;
    Opt.SaveFlags = SAVE_NoError;
    if (!UPackage::SavePackage(Package,Asset,*Filename,Opt)) return false;
    if (auto* Mesh=Cast<UStaticMesh>(Asset))
    {
        // CommitMeshDescription wrote the bulk data and SavePackage
        // succeeded. Release only the editor's expanded per-LOD cache.
        Mesh->ClearMeshDescriptions();
        ++BakeMemory.Released;
    }
    return true;
}

bool BakeSky(const FString& Name,void (*Paint)(UMaterial*))
{
    const FString Path=ContentRoot+Name;
    if (FPackageName::DoesPackageExist(Path))
        return LoadObject<UMaterial>(nullptr,*(Path+TEXT(".")+Name))!=nullptr;
    auto* M=NewObject<UMaterial>(CreatePackage(*Path),*Name,RF_Public|RF_Standalone);
    Paint(M);
    FAssetCompilingManager::Get().FinishAllCompilation();
    return SaveGenerated(M);
}

bool BakeClouds()
{
    const FString Volume=KoopClouds::VolumeName(),Material=KoopClouds::MaterialName();
    const FString Path=ContentRoot+Volume,Graph=ContentRoot+Material;
    UVolumeTexture* Field=nullptr;
    if (FPackageName::DoesPackageExist(Path))
        Field=LoadObject<UVolumeTexture>(nullptr,*(Path+TEXT(".")+Volume));
    else
    {
        Field=NewObject<UVolumeTexture>(CreatePackage(*Path),*Volume,RF_Public|RF_Standalone);
        KoopClouds::Fill(Field);
        FAssetCompilingManager::Get().FinishAllCompilation();
        if (!SaveGenerated(Field)) return false;
    }
    if (!Field) return false;
    if (FPackageName::DoesPackageExist(Graph))
        return LoadObject<UMaterial>(nullptr,*(Graph+TEXT(".")+Material))!=nullptr;
    auto* M=NewObject<UMaterial>(CreatePackage(*Graph),*Material,RF_Public|RF_Standalone);
    KoopClouds::Paint(M,Field);
    FAssetCompilingManager::Get().FinishAllCompilation();
    UE_LOG(LogTemp,Display,TEXT("KOOP_CLOUDS %s %s"),*Volume,*Material);
    return SaveGenerated(M);
}

bool IsDigest(const FString& Text, int32 N)
{
    if (Text.Len() != N) return false;
    for (const TCHAR C : Text) if (!FChar::IsHexDigit(C)) return false;
    return true;
}

UTexture2D* BakeTexture(const FString& Directory, const TSharedPtr<FJsonObject>& Map, uint32 Mode)
{
    const FString Name = Map->GetStringField(TEXT("name"));
    const FString Hash = Map->GetStringField(TEXT("hash"));
    if (!IsDigest(Hash, 64) || Name != TEXT("T_1_") + Hash.Left(24)) return nullptr;
    const FString Path = ContentRoot + Name;
    if (FPackageName::DoesPackageExist(Path))
        return LoadObject<UTexture2D>(nullptr, *(Path + TEXT(".") + Name));

    TArray<uint8> Bytes;
    KoopTexture::View Image;
    if (!KoopEditorInput::Load(Bytes, *FPaths::Combine(Directory, TEXT("Textures"), Name + TEXT(".kwt"))) ||
        !Image.Open(Bytes.GetData(), Bytes.Num(), Mode==3) || Image.Mode != Mode) return nullptr;

    UPackage* Package = CreatePackage(*Path);
    UTexture2D* Texture = NewObject<UTexture2D>(Package, *Name, RF_Public | RF_Standalone);
    Texture->PreEditChange(nullptr);
    Texture->Source.Init(Image.Width, Image.Height, 1, 1, Mode==3 ? TSF_G8 : TSF_BGRA8, Image.Pixels);
    Texture->SRGB = Mode == 0;
    Texture->CompressionSettings = Mode==3 ? TC_Grayscale : Mode == 2 ? TC_Normalmap : Mode == 1 ? TC_Masks : TC_Default;
    const TextureAddress Address[] = {TA_Wrap, TA_Clamp, TA_Mirror};
    Texture->AddressX = Address[Image.WrapS];
    Texture->AddressY = Address[Image.WrapT];
    Texture->PostEditChange();
    FAssetCompilingManager::Get().FinishAllCompilation();
    return SaveGenerated(Texture) ? Texture : nullptr;
}

// The default texture establishes the linear R8 sampler for cooked shaders.
// A live region supplies its own sheet of type. No fonts go into the bake.
UTexture2D* LetteringDefault()
{
    const FString Name=TEXT("T_KSG2_White");
    const FString Path=ContentRoot+Name;
    if (FPackageName::DoesPackageExist(Path))
        return LoadObject<UTexture2D>(nullptr,*(Path+TEXT(".")+Name));
    auto* Texture=NewObject<UTexture2D>(CreatePackage(*Path),*Name,RF_Public|RF_Standalone);
    uint8 Pixels[64*64];
    FMemory::Memset(Pixels,255,sizeof(Pixels));
    Texture->PreEditChange(nullptr);
    Texture->Source.Init(64,64,1,1,TSF_G8,Pixels);
    Texture->SRGB=false;
    Texture->CompressionSettings=TC_Grayscale;
    Texture->AddressX=TA_Clamp;
    Texture->AddressY=TA_Clamp;
    Texture->PostEditChange();
    FAssetCompilingManager::Get().FinishAllCompilation();
    return SaveGenerated(Texture) ? Texture : nullptr;
}

// These are linear signed slopes, coverage and colour variation.
// Preserve the source masks in every mip. The same two textures serve
// every field with no extra runtime mesh, tick or download.
UTexture2D* BakeGround(KoopFieldFinish::Surface Kind,const TCHAR* Role)
{
    const FString Name=FString(TEXT("T_V4_"))+Role+KoopSurfaces::FieldKey();
    const FString Path=ContentRoot+Name;
    if (FPackageName::DoesPackageExist(Path))
        return LoadObject<UTexture2D>(nullptr,*(Path+TEXT(".")+Name));
    const int32 N=KoopFieldFinish::Edge(Kind);
    TArray<uint8> Pixels;
    Pixels.SetNumUninitialized(N*N*4);
    if (!KoopFieldFinish::Paint(Kind,Pixels.GetData(),Pixels.Num())) return nullptr;
    UPackage* Package=CreatePackage(*Path);
    auto* Map=NewObject<UTexture2D>(Package,*Name,RF_Public | RF_Standalone);
    Map->PreEditChange(nullptr);
    Map->Source.Init(N,N,1,1,TSF_BGRA8,Pixels.GetData());
    Map->SRGB=false;
    Map->CompressionSettings=TC_VectorDisplacementmap;
    Map->MipGenSettings=TMGS_SimpleAverage;
    Map->AddressX=TA_Wrap;
    Map->AddressY=TA_Wrap;
    Map->PostEditChange();
    return SaveGenerated(Map) ? Map : nullptr;
}

// The same linear format serves pressed roof tiles and arch stones.
// Their patterns, addressing modes and cache keys stay independent.
template <typename Painter>
UTexture2D* BakeDetailMap(const TCHAR* Role,uint64 Key,int32 Size,bool bWrap,Painter Paint)
{
    const FString Name=FString::Printf(TEXT("T_V4_%s%08X%08X"),Role,uint32(Key>>32u),uint32(Key));
    const FString Path=ContentRoot+Name;
    if (FPackageName::DoesPackageExist(Path))
        return LoadObject<UTexture2D>(nullptr,*(Path+TEXT(".")+Name));

    TArray<uint8> Pixels;
    Pixels.SetNumUninitialized(Size*Size*4);
    if (!Paint(Pixels.GetData(),Pixels.Num())) return nullptr;
    auto* Map=NewObject<UTexture2D>(CreatePackage(*Path),*Name,RF_Public|RF_Standalone);
    Map->PreEditChange(nullptr);
    Map->Source.Init(Size,Size,1,1,TSF_BGRA8,Pixels.GetData());
    Map->SRGB=false;
    Map->CompressionSettings=TC_VectorDisplacementmap;
    Map->MipGenSettings=TMGS_SimpleAverage;
    Map->AddressX=bWrap ? TA_Wrap : TA_Clamp;
    Map->AddressY=bWrap ? TA_Wrap : TA_Clamp;
    Map->PostEditChange();
    FAssetCompilingManager::Get().FinishAllCompilation();
    return SaveGenerated(Map) ? Map : nullptr;
}

UTexture2D* BakeKilnPress()
{
    auto* Map=BakeDetailMap(TEXT("Press"),KOOP_TILE_PRESS_KEY,KoopTilePress::Size,false,
        [](uint8* Pixels,int32 Bytes){return KoopTilePress::Die().Paint(Pixels,Bytes);});
    if (!Map || Map->SRGB || Map->CompressionSettings!=TC_VectorDisplacementmap ||
        Map->Source.GetSizeX()!=KoopTilePress::Size || Map->Source.GetSizeY()!=KoopTilePress::Size)
        return nullptr;
    return Map;
}

UMaterial* BakeMaterial(const FString& Directory, const TSharedPtr<FJsonObject>& Part, const FString& Suffix,
                        bool bPaper=false,const FLinearColor* Palette=nullptr,
                        KoopSurfaces::EFinish Finish=KoopSurfaces::EFinish::Original)
{
    const FString Kind = Part->GetStringField(TEXT("material"));
    const bool DoubleSided = Part->GetBoolField(TEXT("twoSided"));
    const FString Name = TEXT("M_V4_") + Kind + (DoubleSided ? TEXT("_Both") : TEXT("_Front")) + Suffix;
    const FString Path = ContentRoot + Name;
    if (FPackageName::DoesPackageExist(Path))
        return LoadObject<UMaterial>(nullptr, *(Path + TEXT(".") + Name));
    TMap<FString, KoopMaterials::FLayer> Layers;
    const bool bLettering=KoopSurfaces::Lettering(*Part);
    if (Kind==TEXT("sign1"))
    {
        UTexture2D* Sheet=LetteringDefault();
        if (!Sheet) return nullptr;
        Layers.Add(TEXT("lettering"),KoopMaterials::FLayer{Sheet,0,SAMPLERTYPE_LinearGrayscale});
    }
    const TSharedPtr<FJsonObject>* Shared=nullptr;
    if (Part->TryGetObjectField(TEXT("surfaceLibrary"),Shared) && Shared)
    {
        // The name of a shader input is fixed by the module. A data pack
        // may only supply the matching content-addressed KWT payload.
        for (const TCHAR* NameKey : {TEXT("ScanTint"),TEXT("ScanRelief"),TEXT("Turf"),
            TEXT("StreetGrain"),TEXT("StreetPBR"),TEXT("StreetWear"),TEXT("RoadAge"),
            TEXT("ShopRooms"),TEXT("ExteriorFinish")})
        {
            const FString Slot=NameKey;
            const bool bColour=Slot==TEXT("ShopRooms");
            const TSharedPtr<FJsonObject>* Map=nullptr;
            if (!(*Shared)->TryGetObjectField(Slot,Map) || !Map) return nullptr;
            auto* Texture=BakeTexture(Directory,*Map,bColour ? 0 : 1);
            if (!Texture) return nullptr;
            Layers.Add(Slot,KoopMaterials::FLayer{Texture,0,bColour ? SAMPLERTYPE_Color : SAMPLERTYPE_Masks});
        }
    }
    if (Part->HasField(TEXT("maps")))
    {
        const auto Maps = Part->GetObjectField(TEXT("maps"));
        for (const auto& Pair : Maps->Values)
        {
            const FString Slot(Pair.Key.Len(), *Pair.Key);
            const bool bColour = Slot == TEXT("albedo") || Slot == TEXT("glow");
            const bool bNormal = Slot == TEXT("normal");
            if (!bColour && !bNormal && Slot != TEXT("ao") && Slot != TEXT("orm")) return nullptr;
            const auto Map = Pair.Value->AsObject();
            const int32 Channel = Map->GetIntegerField(TEXT("uv"));
            if (Channel < 0 || Channel > 1 || (bNormal && Channel != 0)) return nullptr;
            auto* Texture = BakeTexture(Directory, Map, bLettering ? 3 : bNormal ? 2 : bColour ? 0 : 1);
            if (!Texture) return nullptr;
            Layers.Add(Slot, KoopMaterials::FLayer{Texture, Channel,
                bLettering ? SAMPLERTYPE_LinearGrayscale :
                bNormal ? SAMPLERTYPE_Normal : bColour ? SAMPLERTYPE_Color : SAMPLERTYPE_Masks});
        }
    }
    const bool bGround=KoopSurfaces::Turf(*Part);
    if (bGround)
    {
        auto* Grass=BakeGround(KoopFieldFinish::Surface::Blades,TEXT("Pile"));
        auto* Earth=BakeGround(KoopFieldFinish::Surface::Clay,TEXT("Earth"));
        if (!Grass || !Earth) return nullptr;
        Layers.Add(TEXT("Pile"),KoopMaterials::FLayer{Grass,1,SAMPLERTYPE_LinearColor});
        Layers.Add(TEXT("Earth"),KoopMaterials::FLayer{Earth,1,SAMPLERTYPE_LinearColor});
    }
    UPackage* Pkg = CreatePackage(*Path);
    UMaterial* Material = NewObject<UMaterial>(Pkg, *Name, RF_Public | RF_Standalone);
    if (Finish==KoopSurfaces::EFinish::GateTiles)
    {
        auto* Map=BakeKilnPress();
        if (!Map) return nullptr;
        auto* Press=KoopMaterials::Node<UMaterialExpressionTextureObjectParameter>(Material,-1430,-910);
        Press->Texture=Map;
        Press->SamplerType=SAMPLERTYPE_LinearColor;
        Press->ParameterName=TEXT("KilnPress");
        Press->UpdateParameterGuid(true,true);
    }
    FString Alpha;
    Part->TryGetStringField(TEXT("alpha"),Alpha);
    const int32 Slot=KoopSurfaces::YardSlot(*Part);
    const auto Span=KoopSurfaces::Crossing(*Part);
    const bool bClub=Kind==TEXT("match") && Suffix==KoopSurfaces::ClubKey();
    const FString Style=Span==KoopSurfaces::EHan::Deck ? FString(TEXT("crossing")) :
        Span==KoopSurfaces::EHan::Steel ? FString(TEXT("girder")) :
        Span==KoopSurfaces::EHan::Water ? FString(TEXT("hanWater")) :
        KoopSurfaces::PondWater(*Part) ? FString(TEXT("water")) :
        bLettering ? FString(TEXT("lettering")) :
        KoopSurfaces::Fans(*Part) ? FString(TEXT("supporters")) :
        KoopSurfaces::Windbreak(*Part) ? FString(TEXT("windbreak")) :
        Finish==KoopSurfaces::EFinish::Tablet ? FString(TEXT("tablet")) :
        Finish==KoopSurfaces::EFinish::GateTiles ? FString(TEXT("roofTiles")) :
        Finish==KoopSurfaces::EFinish::GateTimber ? FString(TEXT("gateTimber")) :
        bGround ? FString(TEXT("turf")) :
        KoopSurfaces::ShopProfile(*Part) ? FString(TEXT("frontage")) :
        bPaper ? FString(TEXT("paper")) : Slot==5 ? FString(TEXT("picnic")) : Slot==6 ? FString(TEXT("brook")) :
        KoopSurfaces::YardProfile(*Part) ? FString(TEXT("yard")) : Kind;
    KoopSurfaces::FOfficeSheet Sheet;
    const bool bOffice=Part->HasField(TEXT("officeBands"));
    if (bOffice && !Sheet.Read(*Part)) return nullptr;
    if (Kind==TEXT("match") && Suffix==KoopSurfaces::RosterKey())
    {
        if (!KoopRosterSkin::Paint(Material)) return nullptr;
    }
    else if (KoopSurfaces::OutdoorPool(*Part))
    {
        KoopPoolFinish::Paint(Material);
    }
    else if (KoopSurfaces::GardenBronze(*Part))
    {
        KoopGardenBronze::Paint(Material);
    }
    else if (KoopSurfaces::Boxwood(*Part))
    {
        KoopBoxwood::Paint(Material);
    }
    else if (KoopSurfaces::GardenSpray(*Part))
    {
        KoopGardenSpray::Paint(Material);
    }
    else if (KoopSurfaces::Fans(*Part))
    {
        const auto* FanSheet=Layers.Find(TEXT("albedo"));
        if (!FanSheet || Layers.Num()!=1 || FanSheet->UV || Alpha!=TEXT("Mask360000")) return nullptr;
        KoopSupportMould::Paint(Material,*FanSheet);
    }
    else KoopMaterials::Create(Material, Style, DoubleSided, Layers, Alpha, Part->HasField(TEXT("paneGrid")),
                          Part->HasField(TEXT("seatPlan")),bOffice ? Sheet.Rows : nullptr,KoopSurfaces::Lobby(*Part),
                          Finish==KoopSurfaces::EFinish::Plaza ? Palette : nullptr,
                          Finish==KoopSurfaces::EFinish::GateTimber ? Palette : nullptr,
                          KoopSurfaces::IsWindTree(*Part), Kind==TEXT("prop") && Part->HasField(TEXT("fixtureTint")));
    if (Kind==TEXT("water") && Suffix==KoopSurfaces::LakeKey() && !KoopLakeFinish::Bind(Material))
        return nullptr;
    const bool bObservatory=Finish==KoopSurfaces::EFinish::Observatory;
    const bool bPaving=Finish==KoopSurfaces::EFinish::Bakseok;
    if (Part->HasField(TEXT("palaceSurface")))
    {
        const int32 Profile=KoopSurfaces::Palace(*Part);
        UTexture2D* Mask=nullptr;
        if (Profile==2 && Part->HasField(TEXT("palaceInk")))
        {
            Mask=BakeTexture(Directory,Part->GetObjectField(TEXT("palaceInk")),1);
            if (!Mask) return nullptr;
        }
        if (!KoopPalaceFinish::Bind(Material,Profile,Mask)) return nullptr;
    }
    if (Finish==KoopSurfaces::EFinish::JeongjeonTimber)
    {
        auto* Grain=BakeDetailMap(TEXT("Pine"),KOOP_PINE_KEY,KoopPine::Edge,true,KoopPine::Paint);
        if (!KoopJeongjeonFinish::Bind(Material,Grain)) return nullptr;
    }
    if (Finish==KoopSurfaces::EFinish::JeongjeonRoof && !KoopJeongjeonGiwa::Bind(Material,BakeKilnPress())) return nullptr;
    const bool bWaterline=KoopSurfaces::BridgeFace(*Part,TEXT("lining")) || KoopSurfaces::GardenCoping(*Part);
    if (bWaterline || KoopSurfaces::PalacePaving(*Part))
    {
        auto* Rock=BakeDetailMap(TEXT("Granite"),KOOP_GRANITE_KEY,KoopGranite::Edge,true,KoopGranite::Paint);
        if (!KoopChannelFinish::Bind(Material,Rock,bWaterline)) return nullptr;
    }
    if (Part->HasField(TEXT("surveyPaint")))
    {
        KoopSurfaces::FSurveyPaint Paint;
        if (!Paint.Read(*Part)) return nullptr;
        UTexture2D* Rock=nullptr;
        if (Paint.Kind==KoopSurfaces::FSurveyPaint::EKind::Granite)
            Rock=BakeDetailMap(TEXT("Granite"),KOOP_GRANITE_KEY,KoopGranite::Edge,true,KoopGranite::Paint);
        if (Paint.Kind==KoopSurfaces::FSurveyPaint::EKind::Timber)
        {
            auto* Grain=BakeDetailMap(TEXT("Pine"),KOOP_PINE_KEY,KoopPine::Edge,true,KoopPine::Paint);
            if (!KoopSurveyTimber::Bind(Material,Grain)) return nullptr;
        }
        if (!KoopSurveyFinish::Bind(Material,Paint,Rock)) return nullptr;
    }
    if (Part->HasField(TEXT("shrineBounce")) && !KoopHallLight::Bind(Material,*Part)) return nullptr;
    if (bObservatory && !KoopObservatoryWash::Bind(Material)) return nullptr;
    if (Finish==KoopSurfaces::EFinish::Garden)
    {
        auto* Map=BakeDetailMap(TEXT("Granite"),KOOP_GRANITE_KEY,KoopGranite::Edge,true,KoopGranite::Paint);
        if (!KoopGardenFinish::Bind(Material,Map)) return nullptr;
    }
    if (Finish==KoopSurfaces::EFinish::GateStone || bObservatory || bPaving)
    {
        auto* Map=BakeDetailMap(TEXT("Granite"),KOOP_GRANITE_KEY,KoopGranite::Edge,true,KoopGranite::Paint);
        if (!KoopGateStoneFinish::Bind(Material,Map,(bObservatory || bPaving) ? 0 : 2,bPaving)) return nullptr;
    }
    if (Finish==KoopSurfaces::EFinish::JamsilCurtain && !KoopJamsilFinish::Bind(Material)) return nullptr;
    if (Finish==KoopSurfaces::EFinish::Yeouido && !KoopYeouidoFinish::Bind(Material)) return nullptr;
    if (Finish==KoopSurfaces::EFinish::JamsilLights && !KoopJamsilLenses::Bind(Material)) return nullptr;
    if (Finish==KoopSurfaces::EFinish::Lighthouse && !KoopBeaconFinish::Bind(Material)) return nullptr;
    if (Finish==KoopSurfaces::EFinish::Namsan && Part->HasTypedField<EJson::Object>(TEXT("towerLight")))
    {
        auto* Mask=BakeTexture(Directory,Part->GetObjectField(TEXT("towerLight")),1);
        if (!KoopTowerLightMaterial::Bind(Material,Mask)) return nullptr;
    }
    if (!KoopSeasonPaint::Bind(Material,KoopSurfaces::SeasonBit(*Part))) return nullptr;
    if (bClub && !KoopClubInk::Bind(Material)) return nullptr;
    return SaveGenerated(Material) ? Material : nullptr;
}

// MeshBuilder encodes corrected linear RGB with ToFColor(true). The local
// and Nanite vertex factories then expose the byte values as linear. Invert
// just that encoding here so KWM and the live mesh agree, including alpha.
static FVector4f StaticTint(const FLinearColor& Linear)
{
    const FLinearColor Input(Linear.ToFColor(false));
    return FVector4f(Input.R,Input.G,Input.B,Input.A);
}

// All imported sizes use the exact same material slot and vertex basis.
// Each level is the original model, with no second reduction pass.
template<class ReaderType>
bool AddLevel(UStaticMesh* Mesh,const ReaderType& Reader,int32 Level,
              bool bRecompute,bool bTangents,float ScreenSize,int32 LocalProfile=0,bool bLocalCm=false,
              const KoopLettering::Frame* Letters=nullptr,bool bTowerLight=false,bool bStone=false,bool bGarden=false,
              const KoopSurveyGrain::Table* Boards=nullptr,bool bStreet=false)
{
    FMeshDescription Desc;
    FStaticMeshAttributes Attr(Desc);
    Attr.Register();
    auto Positions = Attr.GetVertexPositions();
    auto Normals = Attr.GetVertexInstanceNormals();
    auto Colours = Attr.GetVertexInstanceColors();
    auto UVs = Attr.GetVertexInstanceUVs();
    if (Boards && (Boards->Chart.size()!=size_t(Reader.Vertices) || Letters || bTowerLight || bStone)) return false;
    if (bStreet && (Letters || bTowerLight || bStone || Boards || bGarden || bLocalCm || LocalProfile)) return false;
    UVs.SetNumChannels(bStreet ? 4 : (Letters || bTowerLight || bStone || Boards) ? 3 : 2);
    TArray<KoopTowerLight::UV> Light;
    if (bTowerLight) Light.Reserve(Reader.Vertices);
    Desc.ReserveNewVertices(Reader.Vertices);
    Desc.ReserveNewVertexInstances(Reader.Indices);
    Desc.ReserveNewTriangles(Reader.Indices / 3);
    const FPolygonGroupID Group = Desc.CreatePolygonGroup();
    Attr.GetPolygonGroupMaterialSlotNames()[Group] = SlotName;
    TArray<FVertexID> Vertices;
    Vertices.Reserve(Reader.Vertices);
    for (uint32 I = 0; I < Reader.Vertices; ++I)
    {
        const auto V = Reader.At(I);
        const auto ID = Desc.CreateVertex();
        Positions[ID] = FVector3f(V.P[0], V.P[1], V.P[2]);
        Vertices.Add(ID);
        if (bTowerLight) Light.Add(KoopTowerLight::Project(V));
    }

    for (uint32 T = 0; T < Reader.Indices; T += 3)
    {
        FVertexInstanceID Corners[3];
        if (Reader.Index(T) == Reader.Index(T+1) || Reader.Index(T) == Reader.Index(T+2)
            || Reader.Index(T+1) == Reader.Index(T+2)) continue;
        for (uint32 K = 0; K < 3; ++K)
        {
            const uint32 I = Reader.Index(T+K);
            const auto V = Reader.At(I);
            const auto Corner = Desc.CreateVertexInstance(Vertices[I]);
            Corners[K] = Corner;
            Normals[Corner] = FVector3f(V.N[0], V.N[1], V.N[2]);
            FLinearColor Tint(V.Colour[0],V.Colour[1],V.Colour[2],V.Colour[3]);
            // Preserve the precision of the local position through world
            // rebasing. Only untextured yard and shop fixtures opt in.
            UVs.Set(Corner,0,LocalProfile ? FVector2f(V.P[0]*.01f,V.P[1]*.01f) : FVector2f(V.UV[0],V.UV[1]));
            // Windbreaks and grounds keep the authored UV0. Their spare
            // channel carries centimetres unaffected by a world rebase.
            UVs.Set(Corner,1,bLocalCm ? FVector2f(V.P[0],V.P[1]) :
                LocalProfile ? FVector2f(V.P[2]*.01f,float(LocalProfile)) : FVector2f(V.Tags[0],V.Tags[1]));
            if constexpr (std::is_same_v<ReaderType,KoopGeometry::View>)
            {
                if (bStreet)
                {
                    const KoopRoad::Survey Lane(V);
                    if (KoopRoad::IsWaterWalk(V.Tags[0]))
                        UVs.Set(Corner,0,FVector2f(V.UV[0],KoopRoad::WalkHigh(V.UV[1])));
                    Tint=FLinearColor(Lane.R,Lane.G,Lane.B,1.f);
                    UVs.Set(Corner,2,FVector2f(Lane.LineX,Lane.LineY));
                    UVs.Set(Corner,3,FVector2f(Lane.MarkX,Lane.MarkY));
                }
            }
            Colours[Corner]=StaticTint(Tint);
            if (bGarden) UVs.Set(Corner,1,KoopGardenFinish::Chart(V));
            if (Boards)
            {
                const auto& Grain=Boards->Chart[I];
                UVs.Set(Corner,2,FVector2f(Grain.U,Grain.V));
            }
            if (bTowerLight)
            {
                const auto& Beam=Light[I];
                UVs.Set(Corner,1,FVector2f(Beam.U,Beam.V));
                UVs.Set(Corner,2,FVector2f(Beam.Radius,Beam.Exposure));
            }
            else if (bStone)
            {
                // The unmodified far level always samples the original material.
                FVector2f Grain(0.f,0.f);
                if constexpr (std::is_same_v<ReaderType,KoopGate::Arch>)
                    Grain=FVector2f(Reader.Grain[I][0],Reader.Grain[I][1]);
                UVs.Set(Corner,2,Grain);
            }
            else if (Letters)
            {
                const auto Ink=Letters->Project(V.P[0],V.P[1],V.N[0],V.N[1]);
                UVs.Set(Corner,2,FVector2f(Ink.Along,Ink.Phase));
            }
        }
        Desc.CreateTriangle(Group, MakeArrayView(Corners), nullptr);
    }
    if (!Desc.Triangles().Num()) return false;
    auto& Source=Mesh->AddSourceModel();
    auto& Build=Source.BuildSettings;
    Build.bRecomputeNormals = bRecompute;
    Build.bRecomputeTangents = true;
    Build.bUseMikkTSpace = bTangents;
    Build.bRemoveDegenerates = true;
    Build.bGenerateLightmapUVs = false;
    Build.bUseFullPrecisionUVs = true;
    if (ScreenSize>0.f)
    {
        Source.ScreenSize.Default=ScreenSize;
        Source.ReductionSettings.BaseLODModel=Level;
        Source.ReductionSettings.PercentTriangles=1.f;
        Source.ReductionSettings.PercentVertices=1.f;
    }
    Mesh->CreateMeshDescription(Level, MoveTemp(Desc));
    Mesh->CommitMeshDescription(Level);
    BakeMemory.Level(Reader.Vertices,Reader.Indices);
    return true;
}

// A single mould serves every roof sharing a strip layout. The component
// overrides the neutral slot with its parent's original atlas material.
UStaticMesh* BakeCap(KoopEaves::Layout Kind)
{
    const FString Name=KoopEaveAsset::Name(Kind)+TEXT("Cap");
    const FString Path=ContentRoot+Name;
    if (FPackageName::DoesPackageExist(Path))
        return LoadObject<UStaticMesh>(nullptr,*(Path+TEXT(".")+Name));
    auto* Mesh=NewObject<UStaticMesh>(CreatePackage(*Path),*Name,RF_Public|RF_Standalone);
    Mesh->GetStaticMaterials().Add(FStaticMaterial(UMaterial::GetDefaultMaterial(MD_Surface),SlotName,SlotName));
    Mesh->bAutoComputeLODScreenSize=false;
    const float Sizes[]={1.f,.042f,.015f};
    for (int32 I=0;I<3;++I)
        if (!AddLevel(Mesh,KoopEaves::Mould(Kind,I),I,false,true,Sizes[I])) return nullptr;
    TArray<FText> Errors;
    Mesh->Build(true,&Errors);
    FAssetCompilingManager::Get().FinishAllCompilation();
    for (const auto& Error:Errors) UE_LOG(LogTemp,Warning,TEXT("%s"),*Error.ToString());
    if (!Mesh->GetRenderData() || Mesh->GetNumLODs()<3) return nullptr;
    return SaveGenerated(Mesh) ? Mesh : nullptr;
}

bool BakeEaves(const FString& Source,const FKoopGiwa& Clay,const FJsonObject& Variant,const FJsonObject& Part)
{
    const auto Kind=KoopEaveAsset::Kind(Clay,Variant,Part);
    if (Kind==KoopEaves::Layout::None) return true;
    const FString Stem=Part.GetStringField(TEXT("name"));
    const FString Name=KoopEaveAsset::Name(Kind)+Stem,Path=ContentRoot+Name;
    if (FPackageName::DoesPackageExist(Path)) return true;
    TArray<uint8> Bytes;
    KoopGeometry::View Input;
    if (!KoopEditorInput::Load(Bytes,*FPaths::Combine(Source,TEXT("Meshes"),Stem+TEXT(".kwm"))) ||
        !Input.Open(Bytes.GetData(),Bytes.Num())) return false;
    const auto Rows=KoopEaves::Extract(Input,Kind);
    if (Rows.empty()) return true;
    auto* Cap=BakeCap(Kind);
    if (!Cap) return false;
    auto* Plan=NewObject<UKoopEavePlan>(CreatePackage(*Path),*Name,RF_Public|RF_Standalone);
    Plan->Cap=Cap;
    Plan->Rows.Append(reinterpret_cast<const uint8*>(Rows.data()),int32(Rows.size()*sizeof(KoopEaves::Row)));
    return SaveGenerated(Plan);
}

// The original mesh is baked separately. Save the optional variant
// only once the editor has accepted all three authored sizes.
template<class BuildSize>
UStaticMesh* BakeYardShape(const FString& Name,UMaterialInterface* Material,BuildSize AddSize)
{
    const FString Path=ContentRoot+Name;
    if (FPackageName::DoesPackageExist(Path))
        return LoadObject<UStaticMesh>(nullptr,*(Path+TEXT(".")+Name));
    auto* Mesh=NewObject<UStaticMesh>(CreatePackage(*Path),*Name,RF_Public | RF_Standalone);
    Mesh->GetStaticMaterials().Add(FStaticMaterial(Material,SlotName,SlotName));
    Mesh->bAutoComputeLODScreenSize=false;
    for (int32 I=0;I<3;++I) if (!AddSize(Mesh,I)) return nullptr;
    TArray<FText> Errors;
    Mesh->Build(true,&Errors);
    FAssetCompilingManager::Get().FinishAllCompilation();
    for (const auto& Error:Errors) UE_LOG(LogTemp,Warning,TEXT("%s: %s"),*Name,*Error.ToString());
    return Mesh->GetRenderData() && Mesh->GetNumLODs()>=3 && SaveGenerated(Mesh) ? Mesh : nullptr;
}

UStaticMesh* BakePaperShape(const FString& Name,UMaterialInterface* Material,const KoopPaper::Pattern& Form,
                            const KoopPaper::Layout* Wish=nullptr)
{
    return BakeYardShape(Name,Material,[&](UStaticMesh* Mesh,int32 I)
    {
        constexpr float Sizes[]={1.f,.098f,.022f};
        const auto Level=Wish ? KoopPaper::Wish(*Wish,I) : KoopPaper::Mould(Form,I);
        return AddLevel(Mesh,Level,I,false,true,Sizes[I]);
    });
}

// Reuse one material for all three moving slots. Only replace the
// original sheet when its sampled texel still means pure vertex colour.
bool BakeTurning(const FString& Directory,const TSharedPtr<FJsonObject>& Part,TMap<FString,bool>& Corners)
{
    const int32 Kind=KoopSurfaces::TurningKind(*Part);
    if (!Kind) return true;
    const FString Original=Part->GetStringField(TEXT("name"));
    const FString Name=Original+KoopSurfaces::MeshRevision(*Part,FString())+KoopSurfaces::TurningSuffix();
    if (FPackageName::DoesPackageExist(ContentRoot+Name)) return true;
    FString Mask;
    if (!Part->TryGetStringField(TEXT("alpha"),Mask) || Mask!=TEXT("Mask400000") ||
        !Part->GetBoolField(TEXT("twoSided")) || Part->GetBoolField(TEXT("recalcNormals"))) return false;
    TArray<uint8> Bytes;
    KoopGeometry::View Reader;
    KoopTurning::Plan Fit;
    if (!KoopEditorInput::Load(Bytes,*FPaths::Combine(Directory,TEXT("Meshes"),Original+TEXT(".kwm"))) ||
        !Reader.Open(Bytes.GetData(),Bytes.Num()) || !Fit.Read(Reader,Kind)) return false;
    const auto Maps=Part->GetObjectField(TEXT("maps"));
    if (!Maps.IsValid() || Maps->Values.Num()!=2) return false;
    for (const auto& Pair:Maps->Values)
    {
        const bool bGlow=Pair.Key==TEXT("glow");
        if (!bGlow && Pair.Key!=TEXT("albedo")) return false;
        const auto Map=Pair.Value->AsObject();
        FString Key;
        if (!Map.IsValid() || Map->GetIntegerField(TEXT("uv"))!=0 ||
            !Map->TryGetStringField(TEXT("name"),Key) || !Key.StartsWith(TEXT("T_1_")) ||
            !IsDigest(Key.Mid(4),24)) return false;
        const FString Cell=Pair.Key+Key;
        if (!Corners.Contains(Cell))
        {
            TArray<uint8> Data;
            KoopTexture::View Sheet;
            Corners.Add(Cell,KoopEditorInput::Load(Data,*FPaths::Combine(Directory,TEXT("Textures"),Key+TEXT(".kwt"))) &&
                        Sheet.Open(Data.GetData(),Data.Num()) && KoopTurning::Neutral(Sheet,bGlow));
        }
        if (!Corners.FindChecked(Cell)) return false;
    }
    auto Recipe=MakeShared<FJsonObject>();
    Recipe->SetStringField(TEXT("material"),TEXT("turning"));
    Recipe->SetBoolField(TEXT("twoSided"),true);
    auto* Material=BakeMaterial(Directory,Recipe,KoopSurfaces::Suffix());
    if (!Material) return false;
    return BakeYardShape(Name,Material,[&](UStaticMesh* Mesh,int32 I)
    {
        if (I==2) return AddLevel(Mesh,Reader,I,false,false,.025f);
        return AddLevel(Mesh,KoopTurning::Mould(Fit,I),I,false,true,I==0 ? 1.f : .135f);
    })!=nullptr;
}

bool BakePaper(const FString& Directory,const TSharedPtr<FJsonObject>& Part)
{
    const int32 Kind=KoopSurfaces::PaperKind(*Part);
    if (!Kind) return true;
    const FString SourceName=Part->GetStringField(TEXT("name"));
    const FString Original=SourceName+KoopSurfaces::MeshRevision(*Part,FString());
    const FString Name=Original+KoopSurfaces::PaperSuffix();
    const FString Path=ContentRoot+Name;
    if (FPackageName::DoesPackageExist(Path)) return true;
    TArray<uint8> Bytes;
    KoopGeometry::View Reader;
    KoopPaper::Layout Layout;
    if (!KoopEditorInput::Load(Bytes,*FPaths::Combine(Directory,TEXT("Meshes"),SourceName+TEXT(".kwm"))) ||
        !Reader.Open(Bytes.GetData(),Bytes.Num()) || !Layout.Read(Reader)) return false;
    // The hanging rows and the live wish share the original texture
    // pair. Preserve the baked mask on their attached paper slips.
    FString Surface,Mask;
    if (!Part->TryGetStringField(TEXT("surfaceKey"),Surface) || !IsDigest(Surface,24) ||
        !Part->TryGetStringField(TEXT("alpha"),Mask) || !Mask.StartsWith(TEXT("Mask"))) return false;
    const FString Graph=TEXT("_Paper_")+Surface+TEXT("_")+Mask+KoopSurfaces::Suffix();
    UMaterialInterface* Material=BakeMaterial(Directory,Part,Graph,true);
    if (!Material) return false;
    if (Kind==2) return Layout.Count==1 && BakePaperShape(Name,Material,Layout.Styles[1],&Layout);
    auto* Mesh=NewObject<UStaticMesh>(CreatePackage(*Path),*Name,RF_Public | RF_Standalone);
    Mesh->GetStaticMaterials().Add(FStaticMaterial(Material,SlotName,SlotName));
    auto* Plan=NewObject<UKoopLanternPlan>(Mesh);
    std::vector<KoopCanopy::Cell> Cells;
    for (int32 I=0;I<2;++I)
    {
        const auto& Form=Layout.Styles[I];
        if (Form.Instances.empty()) continue;
        auto& Row=Plan->Strings.AddDefaulted_GetRef();
        Row.Shell=BakePaperShape(Name+FString::Printf(TEXT("_C%d"),I),Material,Form);
        if (!Row.Shell) return false;
        for (const auto& P:Form.Instances)
        {
            const FQuat Spin(FVector::UpVector,FMath::Atan2(P.S,P.C));
            Row.Local.Emplace(Spin,FVector(P.X,P.Y,P.Z),FVector(P.Scale));
            if (!KoopCanopy::Add(Cells,P.X,P.Y,P.Z,Form.Radius*P.Scale,I==1)) return false;
        }
    }
    // The sheet was validated by BakeMaterial above. Missing optional
    // light data must leave the original emissive paper visible.
    const TSharedPtr<FJsonObject>* Glow=nullptr;
    FString Key;
    TArray<uint8> Sheet;
    KoopTexture::View Image;
    if (Part->GetObjectField(TEXT("maps"))->TryGetObjectField(TEXT("glow"),Glow) &&
        Glow && (*Glow).IsValid() && (*Glow)->TryGetStringField(TEXT("name"),Key) &&
        Key.StartsWith(TEXT("T_1_")) && IsDigest(Key.Mid(4),24) &&
        KoopEditorInput::Load(Sheet,*FPaths::Combine(Directory,TEXT("Textures"),Key+TEXT(".kwt"))) &&
        Image.Open(Sheet.GetData(),Sheet.Num()) && Image.Mode==0)
    {
        FLinearColor Paint[2]={FLinearColor::Black,FLinearColor::Black};
        for (int32 I=0;I<2;++I)
        {
            if (Layout.Styles[I].Instances.empty()) continue;
            const auto Dye=KoopPaper::Ink(Image,Layout.Styles[I]);
            Paint[I]=FLinearColor(float(Dye.R),float(Dye.G),float(Dye.B));
        }
        for (const auto& Cell:Cells)
        {
            auto& Pool=Plan->Pools.AddDefaulted_GetRef();
            Pool.Grid=FIntPoint(Cell.I,Cell.J);
            Pool.Centre=FVector(Cell.X,Cell.Y,Cell.Z);
            Pool.Dye=Paint[0]*float(1.-Cell.Pink)+Paint[1]*float(Cell.Pink);
            Pool.Peak=float(Cell.Candela());
        }
    }
    Mesh->AddAssetUserData(Plan);
    if (!AddLevel(Mesh,Layout.Rest,0,Part->GetBoolField(TEXT("recalcNormals")),true,0.f)) return false;
    TArray<FText> Errors;
    Mesh->Build(true,&Errors);
    FAssetCompilingManager::Get().FinishAllCompilation();
    for (const auto& Error:Errors) UE_LOG(LogTemp,Warning,TEXT("%s: %s"),*Name,*Error.ToString());
    return Mesh->GetRenderData() && SaveGenerated(Mesh);
}

// An optional Nanite package under the hash of this exact KWM, texture
// set and folding rule. BakePart has already saved the plain source first.
bool SignOrigin(const FJsonObject& Group,KoopLettering::Frame& Letters)
{
    const TArray<TSharedPtr<FJsonValue>>* Display=nullptr;
    if (!Group.GetStringField(TEXT("id")).StartsWith(TEXT("exhibits/seoul-")) ||
        !Group.TryGetArrayField(TEXT("display"),Display) || !Display || Display->Num()!=5) return false;
    double Origin[5];
    for (int32 I=0;I<5;++I)
    {
        const auto& Field=(*Display)[I];
        if (!Field.IsValid() || Field->Type!=EJson::Number || !Field->TryGetNumber(Origin[I])) return false;
    }
    return Letters.Open(Origin);
}

bool BakeChannelLetters(const FString& Directory,const FJsonObject& Part,const FJsonObject& Group,
                        const FString& Name,const FString& Original)
{
    KoopLettering::Frame Frame;
    if (!SignOrigin(Group,Frame)) return false;
    const FString Plate=Part.GetObjectField(TEXT("maps"))->GetObjectField(TEXT("albedo"))->GetStringField(TEXT("name"));
    if (!Plate.StartsWith(TEXT("T_1_")) || !IsDigest(Plate.Mid(4),24)) return false;
    TArray<uint8> Mask,Data;
    KoopGeometry::View Input;
    KoopTexture::View Image;
    if (!KoopEditorInput::Load(Mask,*FPaths::Combine(Directory,TEXT("Textures"),Plate+TEXT(".kwt"))) ||
        !Image.Open(Mask.GetData(),Mask.Num(),true) || Image.Mode!=3 ||
        !KoopEditorInput::Load(Data,*FPaths::Combine(Directory,TEXT("Meshes"),Part.GetStringField(TEXT("name"))+TEXT(".kwm"))) ||
        !Input.Open(Data.GetData(),Data.Num()) || Input.Vertices!=Part.GetNumberField(TEXT("vertices")) ||
        Input.Indices!=Part.GetNumberField(TEXT("indices"))) return false;
    KoopChannelLetters::Mesh Rim;
    if (!Rim.Form(Input,Image)) return false;
    // The original has just been baked and is the fallback on every
    // platform. Both levels use its material, UVs and weather parameters.
    const FString BasePath=ContentRoot+Original+TEXT(".")+Original;
    auto* Base=LoadObject<UStaticMesh>(nullptr,*BasePath);
    if (!Base || !Base->GetMaterial(0)) return false;
    auto* Package=CreatePackage(*(ContentRoot+Name));
    auto* Mesh=NewObject<UStaticMesh>(Package,*Name,RF_Public|RF_Standalone);
    Mesh->GetStaticMaterials().Add(FStaticMaterial(Base->GetMaterial(0),SlotName,SlotName));
    Mesh->bAutoComputeLODScreenSize=false;
    // The bounds cover up to a 500 m cell. Keep the full sheet as the
    // distant level. Never simplify the lettering with mesh reduction.
    if (!AddLevel(Mesh,Rim,0,false,false,1.f,0,false,&Frame) ||
        !AddLevel(Mesh,Input,1,false,false,.82f,0,false,&Frame)) return false;
    TArray<FText> Errors;
    Mesh->Build(true,&Errors);
    FAssetCompilingManager::Get().FinishAllCompilation();
    for (const auto& Error:Errors) UE_LOG(LogTemp,Warning,TEXT("%s: %s"),*Name,*Error.ToString());
    if (!Mesh->GetRenderData() || Mesh->GetNumLODs()<2 || !Errors.IsEmpty()) return false;
    UE_LOG(LogTemp,Display,TEXT("KOOP_SIGN_RIMS glyphs=%u close=%u far=%u"),Rim.Letters,Rim.Indices/3,Input.Indices/3);
    return SaveGenerated(Mesh);
}

bool BakeRelief(const FString& Directory,const TSharedPtr<FJsonObject>& Part,KoopSurfaces::EFinish Finish,
                const FJsonObject& Group)
{
    const FString Source=Part->GetStringField(TEXT("name"));
    const FString Original=Source+KoopSurfaces::MeshRevision(*Part,FString());
    const FString Name=Original+KoopSurfaces::ReliefSuffix(Finish,*Part);
    const FString Path=ContentRoot+Name;
    if (FPackageName::DoesPackageExist(Path))
    {
        auto* Cached=LoadObject<UStaticMesh>(nullptr,*(Path+TEXT(".")+Name));
        return Cached && Cached->GetMaterial(0);
    }

    if (Finish==KoopSurfaces::EFinish::ChannelLetters)
        return BakeChannelLetters(Directory,*Part,Group,Name,Original);
    const bool bObservatory=Finish==KoopSurfaces::EFinish::Observatory;
    const bool bPaving=Finish==KoopSurfaces::EFinish::Bakseok;
    const bool bShrineRoof=Finish==KoopSurfaces::EFinish::JeongjeonRoof;
    const bool bShrineTimber=Finish==KoopSurfaces::EFinish::JeongjeonTimber;
    const bool bGarden=Finish==KoopSurfaces::EFinish::Garden;
    const bool bStone=Finish==KoopSurfaces::EFinish::GateStone;
    const bool bSteel=Finish==KoopSurfaces::EFinish::JamsilSteel;
    const bool bLenses=Finish==KoopSurfaces::EFinish::JamsilLights;
    const bool bGold=Finish==KoopSurfaces::EFinish::Yeouido;
    const bool bPlaza=Finish==KoopSurfaces::EFinish::Plaza;
    const bool bGallery=Finish==KoopSurfaces::EFinish::Gallery;
    const bool bBeacon=Finish==KoopSurfaces::EFinish::Lighthouse;
    // Untextured landmarks share a material per finish.
    const FString Graph=(bSteel || bGallery) ? FString() :
        (bShrineTimber || bShrineRoof) ? KoopSurfaces::MaterialRevision(*Part,FString())+KoopSurfaces::ReliefSuffix(Finish,*Part) :
        (bBeacon || bObservatory || bPaving) ? KoopSurfaces::ReliefSuffix(Finish,*Part) :
        TEXT("_P")+Part->GetStringField(TEXT("surfaceKey"))+KoopSurfaces::ReliefSuffix(Finish,*Part);
    KoopGeometry::View Input;
    auto Save=[&](const auto& Panels,const FLinearColor* Sheet,
                  const auto* Raster,const KoopGate::Surface* Distant=nullptr,float SourceSize=0.f)
    {
        UMaterialInterface* Material=nullptr;
        if (bSteel || bGallery)
        {
            // Untextured geometry shares the existing vertex paint and PBR settings.
            const FString BasePath=ContentRoot+Original+TEXT(".")+Original;
            auto* Base=LoadObject<UStaticMesh>(nullptr,*BasePath);
            if (Base) Material=Base->GetMaterial(0);
        }
        else Material=BakeMaterial(Directory,Part,Graph,false,Sheet,Finish);
        if (!Material) return false;

        UPackage* Package=CreatePackage(*Path);
        UStaticMesh* Mesh=NewObject<UStaticMesh>(Package,*Name,RF_Public|RF_Standalone);
        Mesh->GetStaticMaterials().Add(FStaticMaterial(Material,SlotName,SlotName));
        const bool bLit=Finish==KoopSurfaces::EFinish::Namsan && Part->HasTypedField<EJson::Object>(TEXT("towerLight"));
        const bool bCoastal=bBeacon || bGallery;
        if (KoopSurfaces::HasRaster(Finish)!=(bGarden || bCoastal || Raster!=nullptr))
        {
            UE_LOG(LogTemp,Error,TEXT("Conventional detail mismatch for %s"),*Source);
            return false;
        }
        const float SourceScreen=SourceSize>0.f ? SourceSize : bPlaza ? .89f : bSteel ? .83f : bLenses ? .54f :
            Finish==KoopSurfaces::EFinish::GateTiles ? .29f :
            Finish==KoopSurfaces::EFinish::GateTimber ? .43f :
            bStone ? .48f : bGold ? .26f : Distant ? .31f : 0.f;
        FMeshNaniteSettings Nanite;
        if (bGarden && !Raster)
        {
            // Field stones without dressed blocks still take the waterline.
            if (!AddLevel(Mesh,Panels,0,false,false,0.f,0,false,nullptr,false,false,true)) return false;
        }
        else if (bCoastal)
        {
            const auto Plan=KoopCoastal::Levels::Choose(bGallery,Input,Panels.Indices/3);
            if (Plan.Fraction<=0.f) return false;
            Mesh->bAutoComputeLODScreenSize=false;
            if (!AddLevel(Mesh,Panels,0,false,false,1.f) ||
                !AddLevel(Mesh,Input,1,false,false,Plan.Screen)) return false;
            Nanite.FallbackTarget=ENaniteFallbackTarget::PercentTriangles;
            Nanite.FallbackPercentTriangles=Plan.Fraction;
            Nanite.FallbackRelativeError=0.f;
        }
        else if (Raster)
        {
            // Keep all source geometry in Nanite. Skip its automatic
            // reduction and use authored LOD1 for conventional rendering.
            Mesh->bAutoComputeLODScreenSize=false;
            if (!AddLevel(Mesh,Panels,0,false,!bGarden,1.f,0,false,nullptr,bLit,bStone,bGarden) ||
                !AddLevel(Mesh,*Raster,1,false,!bGarden,.96f,0,false,nullptr,bLit,bStone,bGarden)) return false;
            // Project the same tower wash on every Namsan level.
            if (Distant)
            {
                if (!AddLevel(Mesh,*Distant,2,false,false,SourceScreen,0,false,nullptr,bLit)) return false;
            }
            // At a distance keep the exact source and its two UV channels.
            // Grating bars disappear sooner than the light strips.
            // Both Jamsil originals include the podium in their bounds.
            else if (SourceScreen>0.f &&
                !AddLevel(Mesh,Input,2,false,false,SourceScreen,0,false,nullptr,false,bStone,bGarden)) return false;
            Nanite.FallbackTarget=ENaniteFallbackTarget::PercentTriangles;
            Nanite.FallbackPercentTriangles=0.f;
            FPerPlatformInt First;
            First.Default=1;
            Mesh->SetMinLOD(First);
        }
        else if (!AddLevel(Mesh,Panels,0,false,true,0.f,0,false,nullptr,bLit)) return false;
        Nanite.bEnabled=!bGarden || Raster!=nullptr || Part->GetBoolField(TEXT("nanite"));
        Nanite.PositionPrecision=4;
        Mesh->SetNaniteSettings(Nanite);
        TArray<FText> Errors;
        Mesh->Build(true,&Errors);
        FAssetCompilingManager::Get().FinishAllCompilation();
        for (const auto& Error:Errors) UE_LOG(LogTemp,Warning,TEXT("%s: %s"),*Name,*Error.ToString());
        if (!Mesh->GetRenderData() || Mesh->GetNumLODs()<1 || !Errors.IsEmpty()) return false;
        if (Raster)
        {
            if (Mesh->GetNumLODs()<2 || Mesh->GetNumTriangles(1)<=0) return false;
            if (SourceScreen>0.f && (Mesh->GetNumLODs()<3 || Mesh->GetNumTriangles(2)<=0)) return false;
            UE_LOG(LogTemp,Display,TEXT("KOOP_LANDMARK_LOD %s authored=%d distant=%d"),*Source,
                Mesh->GetNumTriangles(1),SourceScreen>0.f ? Mesh->GetNumTriangles(2) : 0);
        }
        if (bCoastal)
        {
            if (Mesh->GetNumLODs()<2 || Mesh->GetNumTriangles(1)<=0) return false;
            UE_LOG(LogTemp,Display,TEXT("KOOP_COASTAL_LOD %s near=%d source=%d"),*Source,
                Mesh->GetNumTriangles(0),Mesh->GetNumTriangles(1));
        }
        const TCHAR* Label=Finish==KoopSurfaces::EFinish::Plaza ? TEXT("KOOP_DDP") :
            Finish==KoopSurfaces::EFinish::Namsan ? TEXT("KOOP_NAMSAN") :
            Finish==KoopSurfaces::EFinish::JamsilCurtain ? TEXT("KOOP_JAMSIL_CURTAIN") :
            bGold ? TEXT("KOOP_YEOUIDO") :
            bShrineTimber ? TEXT("KOOP_JEONGJEON_TIMBER") :
            bShrineRoof ? TEXT("KOOP_JEONGJEON_ROOF") :
            bGarden ? TEXT("KOOP_GARDEN") :
            bPaving ? TEXT("KOOP_BAKSEOK") :
            bObservatory ? TEXT("KOOP_CHEOMSEONGDAE") :
            bStone ? TEXT("KOOP_GATE_STONE") :
            bSteel ? TEXT("KOOP_JAMSIL_STEEL") :
            bBeacon ? TEXT("KOOP_BEACON") :
            bGallery ? TEXT("KOOP_GALLERY") :
            Finish==KoopSurfaces::EFinish::JamsilLights ? TEXT("KOOP_JAMSIL_LIGHTS") :
            Finish==KoopSurfaces::EFinish::GateTimber ? TEXT("KOOP_GATE_TIMBER") :
            Finish==KoopSurfaces::EFinish::GateTiles ? TEXT("KOOP_GATE_ROOF") : TEXT("KOOP_TABLET");
        UE_LOG(LogTemp,Display,TEXT("%s vertices=%u triangles=%u"),Label,Panels.Vertices,Panels.Indices/3);
        return SaveGenerated(Mesh);
    };

    TArray<uint8> Data;
    if (!KoopEditorInput::Load(Data,*FPaths::Combine(Directory,TEXT("Meshes"),Source+TEXT(".kwm"))) ||
        !Input.Open(Data.GetData(),Data.Num()) || Input.Vertices!=Part->GetNumberField(TEXT("vertices")) ||
        Input.Indices!=Part->GetNumberField(TEXT("indices"))) return false;

    constexpr const KoopGate::Surface* NoRaster=nullptr;
    if (bGarden)
    {
        KoopGarden::Masonry Full,Street;
        if (!Full.Form(Input,false)) return false;
        if (!Full.Blocks) return Save(Input,nullptr,NoRaster);
        UE_LOG(LogTemp,Display,TEXT("KOOP_GARDEN_STONE posts=%u shared=%u rails=%u coping=%u deck=%u"),
            Full.Pillars,Full.Shared,Full.Rails,Full.Copings,Full.Decks);
        return Street.Form(Input,true) && Save(Full,nullptr,&Street,nullptr,.64f);
    }
    if (bPaving)
    {
        KoopJeongjeon::Court Full,Street;
        return Full.Form(Input,false) && Street.Form(Input,true) && Save(Full,nullptr,&Street,nullptr,.73f);
    }
    if (bShrineRoof)
    {
        KoopJeongjeon::Roof Full,Street;
        return Full.Form(Input) && Street.Form(Input,true) && Save(Full,nullptr,&Street,nullptr,.46f);
    }
    if (bShrineTimber)
    {
        KoopJeongjeon::Timber Full,Street;
        return Full.Form(Input) && Street.Form(Input,true) && Save(Full,nullptr,&Street,nullptr,.63f);
    }
    if (bObservatory)
    {
        KoopGate::Observatory Full,Street;
        return Full.Form(Input) && Street.Form(Input,true) && Save(Full,nullptr,&Street,nullptr,.29f);
    }
    if (bGallery)
    {
        const auto* Site=KoopSurfaces::Lighthouse(Group.GetStringField(TEXT("id")));
        KoopGallery::Gallery Rails;
        return Site && Rails.Form(Input,*Site) && Save(Rails,nullptr,NoRaster);
    }
    if (bBeacon)
    {
        const auto* Site=KoopSurfaces::Lighthouse(Group.GetStringField(TEXT("id")));
        KoopBeacon::Lantern Drum;
        return Site && Drum.Form(Input,*Site) && Save(Drum,nullptr,NoRaster);
    }
    if (bSteel)
    {
        KoopJamsilSteel::Steel Frame;
        KoopJamsilSteel::RasterSteel Compact;
        return Frame.Form(Input) && Compact.Form(Input) && Save(Frame,nullptr,&Compact);
    }

    const bool bTower=Finish==KoopSurfaces::EFinish::Namsan;
    const bool bCurtain=Finish==KoopSurfaces::EFinish::JamsilCurtain;
    const auto Maps=Part->GetObjectField(TEXT("maps"));
    TArray<uint8> Day,Night;
    KoopTexture::View Paint,Windows;
    for (const auto& Pair:Maps->Values)
    {
        const auto Map=Pair.Value->AsObject();
        const FString Key=Map->GetStringField(TEXT("name")),Hash=Map->GetStringField(TEXT("hash"));
        const bool bHalf=bTower && (Pair.Key==TEXT("glow") || Pair.Key==TEXT("orm"));
        const uint32 Size=bLenses ? 256u : bCurtain && Pair.Key==TEXT("orm") ? 128u :
            (bHalf || (bCurtain && Pair.Key==TEXT("normal"))) ? 512u :
            bPlaza && Pair.Key==TEXT("glow") ? 2048u : 1024u;
        const uint32 Mode=Pair.Key==TEXT("normal") ? 2u :
            (bTower || bCurtain) && Pair.Key==TEXT("orm") ? 1u : 0u;
        TArray<uint8> Other;
        const bool bDay=Pair.Key==TEXT("albedo");
        const bool bWindows=bCurtain && Pair.Key==TEXT("glow");
        TArray<uint8>& Raw=bDay ? Day : bWindows ? Night : Other;
        KoopTexture::View Image;
        if (!IsDigest(Hash,64) || Key!=TEXT("T_1_")+Hash.Left(24) ||
            !KoopEditorInput::Load(Raw,*FPaths::Combine(Directory,TEXT("Textures"),Key+TEXT(".kwt"))) ||
            !Image.Open(Raw.GetData(),Raw.Num()) || Image.Mode!=Mode ||
            Image.Width!=Size || Image.Height!=(bLenses ? 128u : Size) ||
            Image.WrapS || Image.WrapT) return false;
        if (bDay) Paint=Image;
        if (bWindows) Windows=Image;
    }
    if (bGold)
    {
        KoopYeouido::Curtain Wall,Compact;
        return Wall.Form(Input,Paint) && Compact.Form(Input,Paint,true) && Save(Wall,nullptr,&Compact);
    }
    if (bLenses)
    {
        KoopJamsilSteel::Crown Lenses,Compact;
        return Lenses.Form(Input) && Compact.Form(Input,true) && Save(Lenses,nullptr,&Compact);
    }
    if (bCurtain)
    {
        KoopJamsil::Curtain Wall,Compact;
        return Wall.Form(Input,Paint,Windows) && Compact.Form(Input,Paint,Windows,true) &&
            Save(Wall,nullptr,&Compact);
    }
    if (bTower)
    {
        KoopNamsan::Tower Tower,Compact,Distant;
        return Tower.Form(Input,Paint) &&
            Compact.Form(Input,Paint,KoopNamsan::Detail::Compact) &&
            Distant.Form(Input,Paint,KoopNamsan::Detail::Distant) &&
            Save(Tower,nullptr,&Compact,&Distant);
    }
    if (bStone)
    {
        KoopGate::Arch Blocks,Street;
        return Blocks.Form(Input,Paint) && Street.Form(Input,Paint,true) && Save(Blocks,nullptr,&Street);
    }
    if (Finish==KoopSurfaces::EFinish::GateTimber)
    {
        KoopGate::Timber Wood,Street;
        if (!Wood.Form(Input,Paint) || !Street.Form(Input,Paint,true)) return false;
        // Constant palette for the crossing bars, spiral and frame.
        // Sample this specific version of the atlas once at cook time.
        FLinearColor Dyes[UE_ARRAY_COUNT(KoopMaterials::GateDyes)];
        for (int32 I=0;I<int32(UE_ARRAY_COUNT(Dyes));++I)
        {
            const auto& Dye=KoopMaterials::GateDyes[I];
            const auto* Pixel=Paint.Pixels+4*(Dye.Y*1024+Dye.X);
            Dyes[I]=FLinearColor::FromSRGBColor(FColor(Pixel[2],Pixel[1],Pixel[0],255));
        }
        return Save(Wood,Dyes,&Street);
    }
    if (Finish==KoopSurfaces::EFinish::GateTiles)
    {
        KoopGate::Roof Tiles,Street;
        return Tiles.Form(Input,Paint) && Street.Form(Input,Paint,true) && Save(Tiles,nullptr,&Street);
    }
    if (Finish==KoopSurfaces::EFinish::Tablet)
    {
        KoopGate::Tablet Sign;
        KoopGate::StreetTablet Compact;
        return Sign.Form(Input,Paint) && Compact.Form(Sign) &&
            Save(Sign,nullptr,&Compact,nullptr,Compact.SourceSize());
    }
    KoopPlaza::Chart Chart;
    KoopPlaza::Shell Panels,Street;
    if (!bPlaza || !Chart.Read(Paint) || !Panels.Form(Input) || !Street.Form(Input,true)) return false;
    FLinearColor Sheet[4];
    for (int32 I=0;I<4;++I)
    {
        const auto* Row=Chart.Rows+4*I;
        Sheet[I]=FLinearColor(float(Row[0]),float(Row[1]),float(Row[2]),float(Row[3]));
    }
    return Save(Panels,Sheet,&Street);
}

bool BakePart(const FString& Directory, const TSharedPtr<FJsonObject>& Part,const FJsonObject& Group)
{
    const FString Name = Part->GetStringField(TEXT("name"));
    const FString Kind = Part->GetStringField(TEXT("material"));
    const FString Hash = Part->GetStringField(TEXT("hash"));
    FString Suffix;
    if (Part->HasField(TEXT("surfaceKey")))
    {
        const auto Key = Part->GetStringField(TEXT("surfaceKey"));
        if (!IsDigest(Key, 24) || Kind != TEXT("prop") || !Part->HasTypedField<EJson::Object>(TEXT("maps"))) return false;
        Suffix = TEXT("_P") + Key;
    }
    if (Part->HasField(TEXT("alpha")))
    {
        const FString Alpha = Part->GetStringField(TEXT("alpha"));
        if (Kind != TEXT("prop")) return false;
        if (Alpha == TEXT("Blend"))
        {
            if (Part->GetBoolField(TEXT("nanite"))) return false;
        }
        else
        {
            int32 Cutoff = -1;
            if (!Alpha.StartsWith(TEXT("Mask")) || !LexTryParseString(Cutoff,*Alpha.Mid(4)) ||
                Cutoff < 0 || Cutoff > 1000000 || Alpha != FString::Printf(TEXT("Mask%d"),Cutoff)) return false;
        }
        Suffix += TEXT("_") + Alpha;
    }
    const FString Expected = TEXT("SM_1_") + Kind + (Part->GetBoolField(TEXT("twoSided")) ?
        TEXT("_Both_") : TEXT("_Front_")) + Hash.Left(24) + Suffix;
    if (Name != Expected || Hash.Len() != 64 || Kind.IsEmpty()) return false;
    for (const TCHAR C : Hash) if (!FChar::IsHexDigit(C)) return false;
    for (const TCHAR C : Kind) if (!FChar::IsAlpha(C)) return false;

    const bool bPanes=Part->HasField(TEXT("paneGrid"));
    if (Part->HasField(TEXT("lobby")))
    {
        if (!KoopSurfaces::Lobby(*Part) || Kind!=TEXT("prop") ||
            !Part->HasTypedField<EJson::Object>(TEXT("maps"))) return false;
        const auto Maps=Part->GetObjectField(TEXT("maps"));
        if (Maps->Values.Num()!=4) return false;
        for (const TCHAR* Key : {TEXT("albedo"),TEXT("glow"),TEXT("normal"),TEXT("orm")})
        {
            if (!Maps->HasTypedField<EJson::Object>(Key) ||
                Maps->GetObjectField(Key)->GetIntegerField(TEXT("uv"))!=0) return false;
        }
        if (Maps->GetObjectField(TEXT("albedo"))->GetStringField(TEXT("name"))==
            Maps->GetObjectField(TEXT("glow"))->GetStringField(TEXT("name"))) return false;
    }
    if (Part->HasField(TEXT("officeBands")))
    {
        KoopSurfaces::FOfficeSheet Sheet;
        if (bPanes || Kind!=TEXT("prop") || Part->HasField(TEXT("alpha")) ||
            !Part->HasTypedField<EJson::Object>(TEXT("maps")) || !Sheet.Read(*Part)) return false;
        const auto Maps=Part->GetObjectField(TEXT("maps"));
        if (Maps->Values.Num()!=2 || !Maps->HasTypedField<EJson::Object>(TEXT("albedo")) ||
            !Maps->HasTypedField<EJson::Object>(TEXT("glow"))) return false;
        const auto Day=Maps->GetObjectField(TEXT("albedo"));
        const auto Night=Maps->GetObjectField(TEXT("glow"));
        if (Day->GetIntegerField(TEXT("uv"))!=0 || Night->GetIntegerField(TEXT("uv"))!=1 ||
            Day->GetStringField(TEXT("name"))!=Night->GetStringField(TEXT("name"))) return false;
    }
    if (bPanes)
    {
        if (Kind!=TEXT("prop") || Part->HasField(TEXT("alpha")) ||
            !Part->HasTypedField<EJson::Object>(TEXT("maps")) ||
            !Part->HasTypedField<EJson::Array>(TEXT("paneGrid"))) return false;
        const auto Maps=Part->GetObjectField(TEXT("maps"));
        if (Maps->Values.Num()!=2 || !Maps->HasTypedField<EJson::Object>(TEXT("albedo")) ||
            !Maps->HasTypedField<EJson::Object>(TEXT("glow"))) return false;
        for (const auto& Pair:Maps->Values)
            if (Pair.Value->AsObject()->GetIntegerField(TEXT("uv"))!=0) return false;
    }
    FString Seats;
    if (Part->HasField(TEXT("seatPlan")) &&
        (!Part->TryGetStringField(TEXT("seatPlan"),Seats) || !IsDigest(Seats,64) ||
         Kind!=TEXT("prop") || !Part->GetBoolField(TEXT("twoSided")) ||
         Part->HasField(TEXT("maps")) || Part->HasField(TEXT("alpha")) || bPanes)) return false;
    const int32 Yard=KoopSurfaces::YardProfile(*Part);
    const int32 Shop=KoopSurfaces::ShopProfile(*Part);
    const bool bWindbreak=KoopSurfaces::Windbreak(*Part);
    const bool bFans=KoopSurfaces::Fans(*Part);
    const TArray<TSharedPtr<FJsonValue>>* Guests=nullptr;
    if (bFans || Part->HasField(TEXT("wardrobe")) || Part->HasField(TEXT("seated")))
    {
        FString CastKey;
        if (!bFans || Group.GetStringField(TEXT("id"))!=TEXT("models/heroes/jamsil-stadium") ||
            !Part->TryGetStringField(TEXT("wardrobe"),CastKey) || !IsDigest(CastKey,24) ||
            !Part->TryGetArrayField(TEXT("seated"),Guests) || Guests->Num()!=1 ||
            Kind!=TEXT("prop") || Part->GetBoolField(TEXT("nanite")) || !Seats.IsEmpty() ||
            !Part->GetBoolField(TEXT("twoSided")) || !Part->HasField(TEXT("maps")) || !Part->HasField(TEXT("alpha")))
            return false;
    }
    if (Part->HasField(TEXT("windbreak")) && !bWindbreak) return false;
    KoopLettering::Frame Letters;
    const bool bLettering=Part->HasField(TEXT("lettering"));
    if (bLettering && (!KoopSurfaces::Lettering(*Part) ||
        Part->GetStringField(TEXT("lettering"))!=KoopMaterials::InkRevision || !SignOrigin(Group,Letters))) return false;
    if (KoopSurfaces::OutdoorPool(*Part)!=Group.HasField(TEXT("pool")) ||
        (Group.HasField(TEXT("pool")) && !Group.GetStringField(TEXT("id")).StartsWith(TEXT("exhibits/hangang-pool-"))))
        return false;
    if (Part->HasField(TEXT("hanSource")) &&
        (Part->GetStringField(TEXT("hanSource"))!=KoopMaterials::HanRevision ||
         !Group.GetStringField(TEXT("id")).StartsWith(TEXT("exhibits/han-")) ||
         KoopSurfaces::Crossing(*Part)==KoopSurfaces::EHan::None)) return false;
    if (Part->HasField(TEXT("palaceInk")) && !Part->HasField(TEXT("palaceSurface"))) return false;
    if (Part->HasField(TEXT("palaceSurface")) &&
        (Group.GetStringField(TEXT("id"))!=TEXT("models/heroes/changdeokgung") ||
         !KoopSurfaces::Palace(*Part))) return false;
    if (Part->HasField(TEXT("shrineBounce")))
    {
        KoopSurfaces::FShrineLight Fit;
        if (Group.GetStringField(TEXT("id"))!=TEXT("models/heroes/jongmyo") || !Fit.Read(*Part)) return false;
    }
    if ((KoopSurfaces::GardenSpray(*Part) || KoopSurfaces::Boxwood(*Part) ||
         KoopSurfaces::GardenBronze(*Part) || KoopSurfaces::GardenBasin(*Part) ||
         KoopSurfaces::GardenCoping(*Part)) &&
        Group.GetStringField(TEXT("id"))!=TEXT("models/procedural/seokjojeon")) return false;
    const FString Revision = KoopSurfaces::MaterialRevision(*Part,Seats);
    const FString PackageName = Name + KoopSurfaces::StaticRevision + Revision;
    const FString Path = ContentRoot + PackageName;
    if (FPackageName::DoesPackageExist(Path))
        return LoadObject<UStaticMesh>(nullptr, *(Path + TEXT(".") + PackageName)) != nullptr;
    TArray<uint8> Data;
    KoopGeometry::View Reader;
    if (!KoopEditorInput::Load(Data, *FPaths::Combine(Directory, TEXT("Meshes"), Name + TEXT(".kwm"))) ||
        !Reader.Open(Data.GetData(), Data.Num()) ||
        Part->GetNumberField(TEXT("vertices")) != Reader.Vertices ||
        Part->GetNumberField(TEXT("indices")) != Reader.Indices) return false;
    KoopSurveyGrain::Table Boards;
    if (Part->HasField(TEXT("surveyPaint")))
    {
        KoopSurfaces::FSurveyPaint Paint;
        if (!Paint.Read(*Part) ||
            (Paint.Kind==KoopSurfaces::FSurveyPaint::EKind::Timber && !Boards.Fit(Reader))) return false;
    }
    // Share one graph, with the material class in the static mesh.
    const FString Graph=Shop ? TEXT("_Frontage")+KoopSurfaces::Suffix() :
        bFans ? Suffix+FString::Printf(TEXT("_Supporters%08X%08X"),uint32(KOOP_STAND_KEY>>32u),uint32(KOOP_STAND_KEY))+KoopSurfaces::Suffix() :
        Yard ? TEXT("_Yard")+KoopSurfaces::Suffix() :
        Seats.IsEmpty() ? Suffix+Revision : TEXT("_Seat")+KoopSurfaces::Suffix();
    UMaterial* Material = BakeMaterial(Directory,Part,Graph);
    if (!Material) return false;

    UPackage* Package = CreatePackage(*Path);
    auto* Mesh = NewObject<UStaticMesh>(Package, *PackageName, RF_Public | RF_Standalone);
    KoopSeats::Stand Check;
    if (!Seats.IsEmpty())
    {
        auto* Plan=NewObject<UKoopSeatPlan>(Mesh);
        Plan->Digest=Seats;
        if (!FFileHelper::LoadFileToArray(Plan->Bytes,*FPaths::Combine(Directory,TEXT("Meshes"),Seats+TEXT(".kst"))) ||
            !Check.Open(Plan->Bytes.GetData(),Plan->Bytes.Num())) return false;
        Mesh->AddAssetUserData(Plan);
    }
    Mesh->GetStaticMaterials().Add(FStaticMaterial(Material, SlotName, SlotName));
    const bool bLods=Check.HasLods();
    bool bCarved=Part->HasField(TEXT("palaceInk")) && KoopSurfaces::Palace(*Part)==2;
    if (bLods || bFans || bCarved) Mesh->bAutoComputeLODScreenSize=false;
    if (bFans)
    {
        // Reuse the staged sitting poses. Only build a detailed body
        // once in the editor. No skinning or seat-by-seat CPU work.
        KoopSupportMould::Mesh Close;
        FString Key;
        const auto& Item=(*Guests)[0];
        if (!Item.IsValid() || !Item->TryGetString(Key) || !IsDigest(Key,24)) return false;
        TArray<uint8> Bytes;
        KoopGeometry::View Person;
        const auto File=FPaths::Combine(Directory,TEXT("Meshes"),TEXT("SM_1_prop_Both_")+Key+TEXT(".kwm"));
        if (IFileManager::Get().FileSize(*File)>2*1024*1024 ||
            !KoopEditorInput::Load(Bytes,*File,2*1024*1024) || !Person.Open(Bytes.GetData(),Bytes.Num()) ||
            !Close.Fit(Reader,Person)) return false;
        if (!AddLevel(Mesh,Close,0,false,false,1.f)) return false;
        auto& Mid=Mesh->AddSourceModel();
        Mid.ScreenSize.Default=.060f;
        Mid.ReductionSettings.BaseLODModel=0;
        Mid.ReductionSettings.PercentTriangles=.12f;
        Mid.BuildSettings.bGenerateLightmapUVs=false;
        if (!AddLevel(Mesh,Reader,2,false,false,.018f)) return false;
        UE_LOG(LogTemp,Display,TEXT("KOOP_SUPPORTERS close=%u far=%u"),Close.Indices/3,Reader.Indices/3);
    }
    else if (bCarved)
    {
        const auto Entry=Part->GetObjectField(TEXT("palaceInk"));
        const FString Key=Entry->GetStringField(TEXT("name"));
        const FString HashInk=Entry->GetStringField(TEXT("hash"));
        TArray<uint8> Bytes;
        KoopTexture::View Ink;
        KoopPalace::Relief Front;
        if (!IsDigest(HashInk,64) || Key!=TEXT("T_1_")+HashInk.Left(24) ||
            !KoopEditorInput::Load(Bytes,*FPaths::Combine(Directory,TEXT("Textures"),Key+TEXT(".kwt"))) ||
            !Ink.Open(Bytes.GetData(),Bytes.Num())) return false;
        // Keep the whole timber part at distance. Only the face is raised
        // in close views. Both levels still read the same antialiased ink.
        bCarved=Front.Form(Reader,Ink);
        if (bCarved)
        {
            if (!AddLevel(Mesh,Front,0,false,false,1.f) ||
                !AddLevel(Mesh,Reader,1,false,false,.54f)) return false;
            UE_LOG(LogTemp,Display,TEXT("KOOP_INJEONGJEON wood=%u source=%u"),Front.Indices/3,Reader.Indices/3);
        }
        else
        {
            // Different font metrics can move a stroke onto the margin.
            UE_LOG(LogTemp,Warning,TEXT("KOOP_INJEONGJEON keeping flat source ink"));
            if (!AddLevel(Mesh,Reader,0,false,false,1.f)) return false;
        }
    }
    else if (Part->HasField(TEXT("palaceInk")) && KoopSurfaces::Palace(*Part)==4)
    {
        KoopPalace::Frame Frame;
        if (!Frame.Read(Reader) || !AddLevel(Mesh,Frame,0,false,false,0.f)) return false;
    }
    else if (!AddLevel(Mesh,Reader,0,Part->GetBoolField(TEXT("recalcNormals")),!Suffix.IsEmpty(),bLods ? 1.f : 0.f,
                  Shop ? Shop : Yard,bWindbreak || KoopSurfaces::Turf(*Part),bLettering ? &Letters : nullptr,
                  false,false,false,Boards.Chart.empty() ? nullptr : &Boards,Kind==TEXT("road")))
        return false;
    // A rigid shared mould throughout the stands. Let ISM choose one
    // authored size per chair by projected diameter, including telephoto views.
    if (bLods && (!AddLevel(Mesh,Check.Lod(0),1,false,false,.046f) ||
                  !AddLevel(Mesh,Check.Lod(1),2,false,false,.014f))) return false;
    FMeshNaniteSettings Nanite;
    Nanite.bEnabled = !bLods && Part->GetBoolField(TEXT("nanite"));
    // All dressed blocks share a 1/16 cm grid. A coarse, automatic
    // precision can collapse the narrow lips between the upper facets.
    if (Nanite.bEnabled && (KoopSurfaces::PalacePaving(*Part) || KoopSurfaces::GardenCoping(*Part)))
        Nanite.PositionPrecision=4;
    // The smallest mouth fitting has a recess of only a few millimetres.
    if (Nanite.bEnabled && KoopSurfaces::GardenBronze(*Part)) Nanite.PositionPrecision=5;
    if (Nanite.bEnabled && KoopSurfaces::Boxwood(*Part))
    {
        Nanite.PositionPrecision=4;
        // The foliage option became a choice of preservation methods.
        // Retain the same surface-area heuristic across engine versions.
        [](auto& Settings)
        {
            if constexpr (requires { Settings.ShapePreservation; })
                Settings.ShapePreservation=decltype(Settings.ShapePreservation)::PreserveArea;
            else
                Settings.bPreserveArea=true;
        }(Nanite);
    }
    if (bCarved)
    {
        Nanite.FallbackTarget=ENaniteFallbackTarget::PercentTriangles;
        Nanite.FallbackPercentTriangles=1.f;
        Nanite.FallbackRelativeError=0.f;
    }
    Mesh->SetNaniteSettings(Nanite);
    TArray<FText> Errors;
    Mesh->Build(true, &Errors);
    FAssetCompilingManager::Get().FinishAllCompilation();
    for (const FText& Error : Errors) UE_LOG(LogTemp, Warning, TEXT("%s: %s"), *Name, *Error.ToString());
    if (!Mesh->GetRenderData() || Mesh->GetNumLODs()<((bLods || bFans) ? 3 : bCarved ? 2 : 1)) return false;
    return SaveGenerated(Mesh);
}
}

UKoopBakeCommandlet::UKoopBakeCommandlet()
{
    IsClient = false;
    IsServer = false;
    IsEditor = true;
    LogToConsole = true;
}

int32 UKoopBakeCommandlet::Main(const FString& Params)
{
    const TStrongObjectPtr<UKoopBakeCommandlet> KeepAlive(this);
    const auto StartMemory=FPlatformMemory::GetStats();
    BakeMemory.Begin(StartMemory.TotalPhysical,StartMemory.UsedPhysical);
    for (int32 I=0;I<256;++I)
    {
        const float Value=float(I)/255.f;
        const FLinearColor Test(Value,1.f-Value,.5f,Value);
        const auto V=StaticTint(Test);
        if (FLinearColor(V.X,V.Y,V.Z,V.W).ToFColor(true)!=Test.ToFColor(false))
        {
            UE_LOG(LogTemp,Error,TEXT("KOOP_BAKE bad vertex colour round trip for %d"),I);
            return 1;
        }
    }
    UE_LOG(LogTemp,Display,TEXT("KOOP_BAKE linear vertex colours verified across 256 levels"));
    FString Source, Text;
    TSharedPtr<FJsonObject> World;
    // The launcher uses the subprocess environment to preserve spaces on every OS.
    Source = FPlatformMisc::GetEnvironmentVariable(TEXT("KOOP_SCENE"));
    if ((Source.IsEmpty() && !FParse::Value(*Params, TEXT("KoopSource="), Source)) ||
        !FFileHelper::LoadFileToString(Text, *FPaths::Combine(Source, TEXT("World.json"))) ||
        !FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(Text), World) || !World ||
        World->GetNumberField(TEXT("schema")) != 1 ||
        World->GetStringField(TEXT("world")) != TEXT("seoulworld-rpg"))
    {
        UE_LOG(LogTemp, Error, TEXT("Expected a verified KO-OP pack. Set -KoopSource=<directory>"));
        return 1;
    }
    // Keep the ordinary mesh and its slot untouched. A single pair of
    // materials handles every matching roof, including open eave sheets.
    const FKoopGiwa Giwa=FKoopGiwa::Find(*World);
    if (Giwa.Donor)
    {
        auto Roof=MakeShared<FJsonObject>();
        Roof->SetStringField(TEXT("material"),TEXT("giwa"));
        Roof->SetObjectField(TEXT("maps"),Giwa.Donor->GetObjectField(TEXT("maps")));
        for (bool bBoth : {false,true})
        {
            Roof->SetBoolField(TEXT("twoSided"),bBoth);
            if (!BakeMaterial(Source,Roof,Giwa.Suffix())) return 2;
        }
    }
    const TSharedPtr<FJsonObject>* Library=nullptr;
    const FString LibraryRevision=KoopSurfaces::LibraryRevision(*World);
    if (World->TryGetObjectField(TEXT("surfaceLibrary"),Library) != !LibraryRevision.IsEmpty()) return 2;
    const TArray<TSharedPtr<FJsonValue>>* Paints=nullptr;
    if (World->TryGetArrayField(TEXT("liveries"),Paints) && Paints)
    {
        if (Paints->Num()>64) return 2;
        for (const auto& Row:*Paints)
        {
            const auto Part=Row->AsObject();
            if (!Part || Part->GetStringField(TEXT("material"))!=TEXT("prop") ||
                !Part->HasTypedField<EJson::Object>(TEXT("maps")) || Part->GetBoolField(TEXT("twoSided"))) return 2;
            const FString Key=Part->GetStringField(TEXT("surfaceKey"));
            if (!IsDigest(Key,24) || !BakeMaterial(Source,Part,TEXT("_P")+Key)) return 2;
            CheckBakeMemory(0);
        }
    }
    const TArray<TSharedPtr<FJsonValue>>* Districts=nullptr;
    if (World->TryGetArrayField(TEXT("districtPaint"),Districts) && Districts)
    {
        if (Districts->Num()>256) return 2;
        for (const auto& Row:*Districts)
        {
            const auto Part=Row->AsObject();
            const TSharedPtr<FJsonObject>* Maps=nullptr;
            if (!Part || Part->GetStringField(TEXT("material"))!=TEXT("prop") || !Part->GetBoolField(TEXT("twoSided")) ||
                !Part->TryGetObjectField(TEXT("maps"),Maps) || !Maps || !Maps->IsValid() ||
                !(*Maps)->HasTypedField<EJson::Object>(TEXT("albedo")) ||
                !(*Maps)->HasTypedField<EJson::Object>(TEXT("glow"))) return 2;
            const FString Key=Part->GetStringField(TEXT("surfaceKey"));
            if (!IsDigest(Key,24)) return 2;
            auto Recipe=MakeShared<FJsonObject>();
            Recipe->SetStringField(TEXT("material"),TEXT("district1"));
            Recipe->SetBoolField(TEXT("twoSided"),true);
            Recipe->SetObjectField(TEXT("maps"),*Maps);
            if (!BakeMaterial(Source,Recipe,TEXT("_P")+Key)) return 2;
            CheckBakeMemory(0);
        }
    }
    if (World->HasField(TEXT("river")) && World->GetObjectField(TEXT("river"))->HasField(TEXT("shows")))
    {
        const auto& Shows=World->GetObjectField(TEXT("river"))->GetObjectField(TEXT("shows"));
        if (Shows->GetStringField(TEXT("revision"))!=KoopMaterials::HanRevision) return 2;
        const FString Suffix=FString(TEXT("_H"))+KoopMaterials::HanRevision+KoopSurfaces::Suffix();
        for (const auto* Name:{TEXT("beams"),TEXT("banpo")})
        {
            auto Strip=MakeShared<FJsonObject>();
            Strip->SetStringField(TEXT("material"),Name);
            Strip->SetBoolField(TEXT("twoSided"),true);
            Strip->SetStringField(TEXT("alpha"),TEXT("Blend"));
            if (!BakeMaterial(Source,Strip,Suffix)) return 2;
        }
    }
    // A fitted character uses vertex colour plus roughness in the alpha
    // channel. No user data or local models enter cooked content.
    // Both inspection packs and live scenes need the shared materials,
    // even when the initial tile has no fitted crowd model.
    {
        auto Character = MakeShared<FJsonObject>();
        Character->SetStringField(TEXT("material"),TEXT("portrait1"));
        Character->SetBoolField(TEXT("twoSided"),true);
        if (!BakeMaterial(Source,Character,FString())) return 2;
        // Shader edits should never return a stale generated material or
        // invalidate thousands of unrelated mesh and texture packages.
        const FString Revision=KoopSurfaces::Suffix();
        auto Rail=MakeShared<FJsonObject>();
        Rail->SetStringField(TEXT("material"),TEXT("rail"));
        Rail->SetBoolField(TEXT("twoSided"),false);
        if (!BakeMaterial(Source,Rail,Revision)) return 2;
        for (bool Both:{false,true})
        {
            auto Site=MakeShared<FJsonObject>();
            Site->SetStringField(TEXT("material"),TEXT("localSite"));
            Site->SetBoolField(TEXT("twoSided"),Both);
            if (!BakeMaterial(Source,Site,Revision)) return 2;
            Site->SetStringField(TEXT("material"),TEXT("siteMask"));
            Site->SetStringField(TEXT("alpha"),TEXT("Mask500000"));
            if (!BakeMaterial(Source,Site,Revision)) return 2;
        }
        auto Decor=MakeShared<FJsonObject>();
        Decor->SetBoolField(TEXT("twoSided"),true);
        for (const TCHAR* Finish:{TEXT("vehicleTint"),TEXT("passers"),TEXT("windTurbine"),TEXT("meadow"),TEXT("turf"),
                                  TEXT("siteRoof"),TEXT("powerWire"),TEXT("beacon")})
        {
            Decor->SetStringField(TEXT("material"),Finish);
            if (FCString::Strcmp(Finish,TEXT("siteRoof"))==0 || FCString::Strcmp(Finish,TEXT("powerWire"))==0 ||
                FCString::Strcmp(Finish,TEXT("beacon"))==0)
                Decor->SetStringField(TEXT("alpha"),TEXT("Blend"));
            if (!BakeMaterial(Source,Decor,Revision)) return 2;
        }
        Character->SetStringField(TEXT("material"),TEXT("portrait2"));
        if (!BakeMaterial(Source,Character,Revision)) return 2;
        auto Weather=MakeShared<FJsonObject>();
        Weather->SetStringField(TEXT("material"),TEXT("weather"));
        Weather->SetBoolField(TEXT("twoSided"),true);
        Weather->SetStringField(TEXT("alpha"),TEXT("Blend"));
        if (!BakeMaterial(Source,Weather,Revision) || !BakeClouds() ||
            !BakeSky(KoopSurfaces::RainbowName(),KoopRainbow::Paint) ||
            !BakeSky(KoopSurfaces::StarsName(),KoopStars::Paint) ||
            !BakeSky(KoopSurfaces::MoonName(),KoopMoon::Paint)) return 2;
        auto Skyline=MakeShared<FJsonObject>();
        Skyline->SetStringField(TEXT("material"),TEXT("skyline"));
        Skyline->SetBoolField(TEXT("twoSided"),true);
        Skyline->SetStringField(TEXT("alpha"),TEXT("Blend"));
        if (!BakeMaterial(Source,Skyline,Revision)) return 2;
        auto Match=MakeShared<FJsonObject>();
        Match->SetStringField(TEXT("material"),TEXT("match"));
        Match->SetBoolField(TEXT("twoSided"),true);
        if (!BakeMaterial(Source,Match,Revision) || !BakeMaterial(Source,Match,KoopSurfaces::ClubKey()) ||
            !BakeMaterial(Source,Match,KoopSurfaces::RosterKey())) return 2;
        auto Sign=MakeShared<FJsonObject>();
        Sign->SetStringField(TEXT("material"),TEXT("sign1"));
        Sign->SetBoolField(TEXT("twoSided"),true);
        Sign->SetStringField(TEXT("alpha"),TEXT("Mask500000"));
        if (!BakeMaterial(Source,Sign,TEXT("_Mask500000")+Revision)) return 2;
        for (const auto* SkyStyle:{TEXT("nightSky"),TEXT("star")})
        {
            auto Sky=MakeShared<FJsonObject>();
            Sky->SetStringField(TEXT("material"),SkyStyle);
            Sky->SetBoolField(TEXT("twoSided"),true);
            if (FCString::Strcmp(SkyStyle,TEXT("star"))==0) Sky->SetStringField(TEXT("alpha"),TEXT("Blend"));
            if (!BakeMaterial(Source,Sky,Revision)) return 2;
        }
        for (const auto* Style:KoopSurfaces::SceneStyles)
        {
            auto Surface=MakeShared<FJsonObject>();
            Surface->SetStringField(TEXT("material"),Style);
            Surface->SetBoolField(TEXT("twoSided"),false);
            if (FCString::Strcmp(Style,TEXT("notice"))==0) Surface->SetStringField(TEXT("alpha"),TEXT("Mask450000"));
            if (FCString::Strcmp(Style,TEXT("railpane"))==0 || FCString::Strcmp(Style,TEXT("footshade"))==0)
                Surface->SetStringField(TEXT("alpha"),TEXT("Blend"));
            if (!BakeMaterial(Source,Surface,Revision)) return 2;
        }
        for (const auto* Style : KoopSurfaces::Styles)
        {
            auto Surface=MakeShared<FJsonObject>();
            Surface->SetStringField(TEXT("material"),Style);
            Surface->SetBoolField(TEXT("twoSided"),false);
            if (!BakeMaterial(Source,Surface,Revision)) return 2;
            const bool bLibrary=Library && FCString::Strcmp(Style,TEXT("water"))!=0;
            if (bLibrary)
            {
                Surface->SetObjectField(TEXT("surfaceLibrary"),*Library);
                if (!BakeMaterial(Source,Surface,Revision+LibraryRevision)) return 2;
            }
            if (FCString::Strcmp(Style,TEXT("water"))==0 && !BakeMaterial(Source,Surface,KoopSurfaces::LakeKey()))
                UE_LOG(LogTemp,Warning,TEXT("KOOP_LAKE could not save Single Layer Water. Using the standard water material."));
        }
    }
    int32 Count = 0;
    uint32 Requested=0,Originals=0,PaintedEaves=0,Paper=0,Moving=0;
    TMap<FString,bool> NeutralCorners;
    for (const auto& Group : World->GetArrayField(TEXT("groups")))
        for (const auto& Variant : Group->AsObject()->GetArrayField(TEXT("variants")))
            for (const auto& Part : Variant->AsObject()->GetArrayField(TEXT("parts")))
            {
                if (Part->AsObject()->HasField(TEXT("libraryKey")))
                {
                    if (!Library || KoopSurfaces::LibraryRevision(*Part->AsObject())!=LibraryRevision) return 2;
                    Part->AsObject()->SetObjectField(TEXT("surfaceLibrary"),*Library);
                }
                if (!BakePart(Source, Part->AsObject(), *Group->AsObject()))
                {
                    UE_LOG(LogTemp, Error, TEXT("KO-OP failed to bake %s"), *Group->AsObject()->GetStringField(TEXT("id")));
                    return 2;
                }
                const auto Finish=KoopSurfaces::Relief(*Group->AsObject(),*Variant->AsObject(),*Part->AsObject());
                if (Finish!=KoopSurfaces::EFinish::Original)
                {
                    ++Requested;
                    if (!BakeRelief(Source,Part->AsObject(),Finish,*Group->AsObject()))
                    {
                        ++Originals;
                        UE_LOG(LogTemp,Warning,TEXT("Keeping the original surface on %s"),*Group->AsObject()->GetStringField(TEXT("id")));
                    }
                }
                if (!BakeEaves(Source,Giwa,*Variant->AsObject(),*Part->AsObject()))
                {
                    ++PaintedEaves;
                    UE_LOG(LogTemp,Warning,TEXT("Keeping the painted eaves on %s"),*Group->AsObject()->GetStringField(TEXT("id")));
                }
                if (Variant->AsObject()->HasField(TEXT("yardFinish")) && !BakePaper(Source,Part->AsObject()))
                {
                    ++Paper;
                    UE_LOG(LogTemp,Warning,TEXT("Keeping the original paper lanterns on %s"),*Group->AsObject()->GetStringField(TEXT("id")));
                }
                if (Variant->AsObject()->HasField(TEXT("yardFinish")) && !BakeTurning(Source,Part->AsObject(),NeutralCorners))
                {
                    ++Moving;
                    UE_LOG(LogTemp,Warning,TEXT("Keeping the original moving part %s"),*Part->AsObject()->GetStringField(TEXT("name")));
                }
                ++Count;
                CheckBakeMemory(Count);
            }
    FAssetCompilingManager::Get().FinishAllCompilation();
    const FString Runtime = FPaths::Combine(FPaths::ProjectContentDir(), TEXT("KOOP/Runtime"));
    if (!IFileManager::Get().MakeDirectory(*Runtime, true)) return 3;
    TArray<uint8> Skips;
    if (!FFileHelper::LoadFileToArray(Skips, *FPaths::Combine(Source, TEXT("Skips.kws"))) ||
        !KoopSkips::Valid(Skips.GetData(), Skips.Num()) ||
        !FFileHelper::SaveArrayToFile(Skips, *FPaths::Combine(Runtime, TEXT("Skips.kws")))) return 3;
    if (!Count || !FFileHelper::SaveStringToFile(Text, *FPaths::Combine(Runtime, TEXT("World.json")),
        FFileHelper::EEncodingOptions::ForceUTF8WithoutBOM)) return 3;
    const auto EndMemory=FPlatformMemory::GetStats();
    UE_LOG(LogTemp,Display,TEXT("KOOP_BAKE_MEMORY meshes=%u passes=%u inputMiB=%u targetMiB=%u peakMiB=%u"),
        BakeMemory.Released,BakeMemory.Collections,uint32(BakeMemory.Total/KoopBakeMemory::MiB),
        uint32(BakeMemory.Target/KoopBakeMemory::MiB),uint32(EndMemory.PeakUsedPhysical/KoopBakeMemory::MiB));
    UE_LOG(LogTemp,Display,TEXT("KOOP_BAKE_DETAIL requested=%u originals=%u eaves=%u paper=%u moving=%u"),
        Requested,Originals,PaintedEaves,Paper,Moving);
    UE_LOG(LogTemp, Display, TEXT("KOOP_BAKE_OK parts=%d"), Count);
    return 0;
}
