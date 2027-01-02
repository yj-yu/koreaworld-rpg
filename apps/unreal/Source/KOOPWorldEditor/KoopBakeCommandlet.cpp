#include "KoopBakeCommandlet.h"
#include "KoopMaterials.h"
#include "KoopSurfaces.h"
#include "KoopSkips.h"
#include "KoopMesh.h"
#include "KoopRoad.h"
#include "KwtReader.h"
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
    return UPackage::SavePackage(Package, Asset, *Filename, Opt);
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
    if (!FFileHelper::LoadFileToArray(Bytes, *FPaths::Combine(Directory, TEXT("Textures"), Name + TEXT(".kwt"))) ||
        !Image.Open(Bytes.GetData(), Bytes.Num()) || Image.Mode != Mode) return nullptr;

    UPackage* Package = CreatePackage(*Path);
    UTexture2D* Texture = NewObject<UTexture2D>(Package, *Name, RF_Public | RF_Standalone);
    Texture->PreEditChange(nullptr);
    Texture->Source.Init(Image.Width, Image.Height, 1, 1, TSF_BGRA8, Image.Pixels);
    Texture->SRGB = Mode == 0;
    Texture->CompressionSettings = Mode == 2 ? TC_Normalmap : Mode == 1 ? TC_Masks : TC_Default;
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

UMaterial* BakeMaterial(const FString& Directory, const TSharedPtr<FJsonObject>& Part, const FString& Suffix)
{
    const FString Kind = Part->GetStringField(TEXT("material"));
    const bool DoubleSided = Part->GetBoolField(TEXT("twoSided"));
    const FString Name = TEXT("M_V4_") + Kind + (DoubleSided ? TEXT("_Both") : TEXT("_Front")) + Suffix;
    const FString Path = ContentRoot + Name;
    if (FPackageName::DoesPackageExist(Path))
        return LoadObject<UMaterial>(nullptr, *(Path + TEXT(".") + Name));
    TMap<FString, KoopMaterials::FLayer> Layers;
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
            auto* Texture = BakeTexture(Directory, Map, bNormal ? 2 : bColour ? 0 : 1);
            if (!Texture) return nullptr;
            Layers.Add(Slot, KoopMaterials::FLayer{Texture, Channel,
                bNormal ? SAMPLERTYPE_Normal : bColour ? SAMPLERTYPE_Color : SAMPLERTYPE_Masks});
        }
    }
    UPackage* Pkg = CreatePackage(*Path);
    UMaterial* Material = NewObject<UMaterial>(Pkg, *Name, RF_Public | RF_Standalone);
    FString Alpha;
    Part->TryGetStringField(TEXT("alpha"),Alpha);
    KoopMaterials::Create(Material, Kind, DoubleSided, Layers, Alpha, KoopSurfaces::IsWindTree(*Part),
        Kind==TEXT("prop") && Part->HasField(TEXT("fixtureTint")));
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

bool BakePart(const FString& Directory, const TSharedPtr<FJsonObject>& Part)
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

    const FString Revision = KoopSurfaces::PartRevision(*Part);
    const FString PackageName = Name + KoopSurfaces::StaticRevision + Revision;
    const FString Path = ContentRoot + PackageName;
    if (FPackageName::DoesPackageExist(Path))
        return LoadObject<UStaticMesh>(nullptr, *(Path + TEXT(".") + PackageName)) != nullptr;
    TArray<uint8> Data;
    KoopGeometry::View Reader;
    if (!FFileHelper::LoadFileToArray(Data, *FPaths::Combine(Directory, TEXT("Meshes"), Name + TEXT(".kwm"))) ||
        !Reader.Open(Data.GetData(), Data.Num()) ||
        Part->GetNumberField(TEXT("vertices")) != Reader.Vertices ||
        Part->GetNumberField(TEXT("indices")) != Reader.Indices) return false;
    UMaterial* Material = BakeMaterial(Directory, Part, Suffix + Revision);
    if (!Material) return false;

    FMeshDescription Desc;
    FStaticMeshAttributes Attr(Desc);
    Attr.Register();
    auto Positions = Attr.GetVertexPositions();
    auto Normals = Attr.GetVertexInstanceNormals();
    auto Colours = Attr.GetVertexInstanceColors();
    auto UVs = Attr.GetVertexInstanceUVs();
    const bool bStreet=Kind==TEXT("road");
    UVs.SetNumChannels(bStreet ? 4 : 2);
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
            UVs.Set(Corner, 0, FVector2f(V.UV[0], V.UV[1]));
            UVs.Set(Corner, 1, FVector2f(V.Tags[0], V.Tags[1]));
            if (bStreet)
            {
                const KoopRoad::Survey Lane(V);
                if (KoopRoad::IsWaterWalk(V.Tags[0]))
                    UVs.Set(Corner,0,FVector2f(V.UV[0],KoopRoad::WalkHigh(V.UV[1])));
                Tint=FLinearColor(Lane.R,Lane.G,Lane.B,1.f);
                UVs.Set(Corner,2,FVector2f(Lane.LineX,Lane.LineY));
                UVs.Set(Corner,3,FVector2f(Lane.MarkX,Lane.MarkY));
            }
            Colours[Corner]=StaticTint(Tint);
        }
        Desc.CreateTriangle(Group, MakeArrayView(Corners), nullptr);
    }
    if (!Desc.Triangles().Num()) return false;

    UPackage* Package = CreatePackage(*Path);
    auto* Mesh = NewObject<UStaticMesh>(Package, *PackageName, RF_Public | RF_Standalone);
    Mesh->GetStaticMaterials().Add(FStaticMaterial(Material, SlotName, SlotName));
    auto& Build = Mesh->AddSourceModel().BuildSettings;
    Build.bRecomputeNormals = Part->GetBoolField(TEXT("recalcNormals"));
    Build.bRecomputeTangents = true;
    Build.bUseMikkTSpace = !Suffix.IsEmpty();
    Build.bRemoveDegenerates = true;
    Build.bGenerateLightmapUVs = false;
    Build.bUseFullPrecisionUVs = true;
    FMeshNaniteSettings Nanite;
    Nanite.bEnabled = Part->GetBoolField(TEXT("nanite"));
    Mesh->SetNaniteSettings(Nanite);
    Mesh->CreateMeshDescription(0, MoveTemp(Desc));
    Mesh->CommitMeshDescription(0);
    TArray<FText> Errors;
    Mesh->Build(true, &Errors);
    FAssetCompilingManager::Get().FinishAllCompilation();
    for (const FText& Error : Errors) UE_LOG(LogTemp, Warning, TEXT("%s: %s"), *Name, *Error.ToString());
    if (!Mesh->GetRenderData() || !Mesh->GetNumLODs()) return false;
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
        if (!BakeMaterial(Source,Weather,Revision)) return 2;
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
            const bool bLibrary=Library && FCString::Strcmp(Style,TEXT("water"))!=0;
            if (bLibrary) Surface->SetObjectField(TEXT("surfaceLibrary"),*Library);
            if (!BakeMaterial(Source,Surface,bLibrary ? Revision+LibraryRevision : Revision)) return 2;
        }
    }
    int32 Count = 0;
    for (const auto& Group : World->GetArrayField(TEXT("groups")))
        for (const auto& Variant : Group->AsObject()->GetArrayField(TEXT("variants")))
            for (const auto& Part : Variant->AsObject()->GetArrayField(TEXT("parts")))
            {
                if (Part->AsObject()->HasField(TEXT("libraryKey")))
                {
                    if (!Library || KoopSurfaces::LibraryRevision(*Part->AsObject())!=LibraryRevision) return 2;
                    Part->AsObject()->SetObjectField(TEXT("surfaceLibrary"),*Library);
                }
                if (!BakePart(Source, Part->AsObject()))
                {
                    UE_LOG(LogTemp, Error, TEXT("KO-OP failed to bake %s"), *Group->AsObject()->GetStringField(TEXT("id")));
                    return 2;
                }
                ++Count;
                // Thousands of atlas parts reference large source textures.
                // A commandlet has no normal world tick to collect finished
                // packages. Each completed part has already been saved, so
                // later variants can resolve it by its original package name.
                if (Count%256==0)
                {
                    FAssetCompilingManager::Get().FinishAllCompilation();
                    CollectGarbage(RF_NoFlags,true);
                    UE_LOG(LogTemp,Display,TEXT("KOOP_BAKE_PROGRESS parts=%d"),Count);
                }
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
    UE_LOG(LogTemp, Display, TEXT("KOOP_BAKE_OK parts=%d"), Count);
    return 0;
}
