#pragma once

#include "CoreMinimal.h"
#include "Engine/AssetUserData.h"
#include "KoopLanternPlan.generated.h"

class UStaticMesh;

USTRUCT()
struct FKoopLanternString
{
    GENERATED_BODY()

    UPROPERTY()
    TObjectPtr<UStaticMesh> Shell;

    UPROPERTY()
    TArray<FTransform> Local;
};

// Owned by the optional mesh carrying the original wish slips and posts.
// Its hard references are streamed with the tile, before it is published.
UCLASS()
class KOOPWORLD_API UKoopLanternPlan final : public UAssetUserData
{
    GENERATED_BODY()
public:
    UPROPERTY()
    TArray<FKoopLanternString> Strings;
};
