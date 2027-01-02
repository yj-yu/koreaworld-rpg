#pragma once

#include "CoreMinimal.h"
#include "Misc/Compression.h"
#include "Misc/FileHelper.h"

// Editor staging only. Keep the original KWM1 and KWT1 validation,
// asset IDs and memory accounting on the expanded data. No runtime codec.
namespace KoopEditorInput
{
inline bool Load(TArray<uint8>& Data,const TCHAR* File,int32 Limit=MAX_int32)
{
    constexpr int32 Header=16;
    if (!FFileHelper::LoadFileToArray(Data,File) || Data.Num()<4 || Data.Num()>Limit) return false;
    const auto* Bytes=Data.GetData();
    if (FMemory::Memcmp(Bytes,"KZP1",4)) return true;
    if (Data.Num()<=Header ||
        (FMemory::Memcmp(Bytes+4,"KWM1",4) && FMemory::Memcmp(Bytes+4,"KWT1",4))) return false;
    uint32 Size=0,Packed=0;
    FMemory::Memcpy(&Size,Bytes+8,4);
    FMemory::Memcpy(&Packed,Bytes+12,4);
    if (Size<65536 || Size>256*1024*1024+24 || Size>uint32(Limit) ||
        Packed!=uint32(Data.Num()-Header) || int64(Data.Num())*10>int64(Size)*9) return false;

    TArray<uint8> Raw;
    Raw.SetNumUninitialized(int32(Size));
    if (!FCompression::UncompressMemory(NAME_Zlib,Raw.GetData(),Size,Bytes+Header,Packed) ||
        FMemory::Memcmp(Raw.GetData(),Bytes+4,4)) return false;
    Data=MoveTemp(Raw);
    return true;
}
}
