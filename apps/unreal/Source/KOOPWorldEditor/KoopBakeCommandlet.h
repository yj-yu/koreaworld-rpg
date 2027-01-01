#pragma once

#include "CoreMinimal.h"
#include "Commandlets/Commandlet.h"
#include "KoopBakeCommandlet.generated.h"

UCLASS()
class UKoopBakeCommandlet final : public UCommandlet
{
    GENERATED_BODY()

public:
    UKoopBakeCommandlet();
    virtual int32 Main(const FString& Params) override;
};
