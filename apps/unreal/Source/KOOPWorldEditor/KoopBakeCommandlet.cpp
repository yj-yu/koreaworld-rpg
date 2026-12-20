#include "KoopBakeCommandlet.h"
#include "KoopMaterials.h"
#include "KoopSkips.h"
#include "KwmReader.h"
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
#include "UObject/SavePackage.h"

namespace
{
const FString ContentRoot = TEXT("/Game/KOOP/Generated/V3/");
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

UMaterial* BakeMaterial(const FString& Directory, const TSharedPtr<FJsonObject>& Part, const FString& Suffix)
{
    const FString Kind = Part->GetStringField(TEXT("material"));
    const bool DoubleSided = Part->GetBoolField(TEXT("twoSided"));
    const FString Name = TEXT("M_V3_") + Kind + (DoubleSided ? TEXT("_Both") : TEXT("_Front")) + Suffix;
    const FString Path = ContentRoot + Name;
    if (FPackageName::DoesPackageExist(Path))
        return LoadObject<UMaterial>(nullptr, *(Path + TEXT(".") + Name));
    TMap<FString, KoopMaterials::FLayer> Layers;
    if (!Suffix.IsEmpty())
    {
        const auto Maps = Part->GetObjectField(TEXT("maps"));
        for (const auto& Pair : Maps->Values)
        {
            const FString& Slot = Pair.Key;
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
    KoopMaterials::Create(Material, Kind, DoubleSided, Layers);
    return SaveGenerated(Material) ? Material : nullptr;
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
    const FString Expected = TEXT("SM_1_") + Kind + (Part->GetBoolField(TEXT("twoSided")) ?
        TEXT("_Both_") : TEXT("_Front_")) + Hash.Left(24) + Suffix;
    if (Name != Expected || Hash.Len() != 64 || Kind.IsEmpty()) return false;
    for (const TCHAR C : Hash) if (!FChar::IsHexDigit(C)) return false;
    for (const TCHAR C : Kind) if (!FChar::IsAlpha(C)) return false;

    const FString Path = ContentRoot + Name;
    if (FPackageName::DoesPackageExist(Path))
        return LoadObject<UStaticMesh>(nullptr, *(Path + TEXT(".") + Name)) != nullptr;
    TArray<uint8> Data;
    KoopGeometry::View Reader;
    if (!FFileHelper::LoadFileToArray(Data, *FPaths::Combine(Directory, TEXT("Meshes"), Name + TEXT(".kwm"))) ||
        !Reader.Open(Data.GetData(), Data.Num()) ||
        Part->GetNumberField(TEXT("vertices")) != Reader.Vertices ||
        Part->GetNumberField(TEXT("indices")) != Reader.Indices) return false;
    UMaterial* Material = BakeMaterial(Directory, Part, Suffix);
    if (!Material) return false;

    FMeshDescription Desc;
    FStaticMeshAttributes Attr(Desc);
    Attr.Register();
    auto Positions = Attr.GetVertexPositions();
    auto Normals = Attr.GetVertexInstanceNormals();
    auto Colours = Attr.GetVertexInstanceColors();
    auto UVs = Attr.GetVertexInstanceUVs();
    UVs.SetNumChannels(2);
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
            Colours[Corner] = FVector4f(V.Colour[0], V.Colour[1], V.Colour[2], V.Colour[3]);
            UVs.Set(Corner, 0, FVector2f(V.UV[0], V.UV[1]));
            UVs.Set(Corner, 1, FVector2f(V.Tags[0], V.Tags[1]));
        }
        Desc.CreateTriangle(Group, MakeArrayView(Corners), nullptr);
    }
    if (!Desc.Triangles().Num()) return false;

    UPackage* Package = CreatePackage(*Path);
    auto* Mesh = NewObject<UStaticMesh>(Package, *Name, RF_Public | RF_Standalone);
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
    int32 Count = 0;
    for (const auto& Group : World->GetArrayField(TEXT("groups")))
        for (const auto& Variant : Group->AsObject()->GetArrayField(TEXT("variants")))
            for (const auto& Part : Variant->AsObject()->GetArrayField(TEXT("parts")))
            {
                if (!BakePart(Source, Part->AsObject()))
                {
                    UE_LOG(LogTemp, Error, TEXT("KO-OP failed to bake %s"), *Group->AsObject()->GetStringField(TEXT("id")));
                    return 2;
                }
                ++Count;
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
