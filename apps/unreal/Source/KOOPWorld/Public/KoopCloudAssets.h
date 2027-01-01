#pragma once
#include "CoreMinimal.h"

namespace KoopClouds
{
inline FString MaterialName()
{
    constexpr uint64 Key=KOOP_CLOUD_MATERIAL_KEY;
    return FString::Printf(TEXT("M_V4_Clouds_%08X%08X"),uint32(Key>>32u),uint32(Key));
}
inline FString VolumeName()
{
    constexpr uint64 Key=KOOP_CLOUD_VOLUME_KEY;
    return FString::Printf(TEXT("T_V4_Clouds_%08X%08X"),uint32(Key>>32u),uint32(Key));
}
}
