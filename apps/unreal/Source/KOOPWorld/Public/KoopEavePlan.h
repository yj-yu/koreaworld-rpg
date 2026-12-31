#pragma once

#include "CoreMinimal.h"
#include "Engine/DataAsset.h"
#include "KoopEavePlan.generated.h"

class UStaticMesh;

// Optional cooked companion to a single existing atlas mesh. Streaming
// the plan pulls in its shared cap, but never a second copy of the roof.
UCLASS()
class KOOPWORLD_API UKoopEavePlan final : public UDataAsset
{
    GENERATED_BODY()
public:
    UPROPERTY()
    TObjectPtr<UStaticMesh> Cap;

    UPROPERTY()
    TArray<uint8> Rows;
};
