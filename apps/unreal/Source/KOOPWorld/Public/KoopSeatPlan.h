#pragma once

#include "CoreMinimal.h"
#include "Engine/AssetUserData.h"
#include "KoopSeatPlan.generated.h"

// Travel with the streamed chair mesh. No global seat table, loose files
// in the installed game, or disk IO during a camera move.
UCLASS()
class KOOPWORLD_API UKoopSeatPlan : public UAssetUserData
{
    GENERATED_BODY()
public:
    UPROPERTY()
    FString Digest;

    UPROPERTY()
    TArray<uint8> Bytes;
};
