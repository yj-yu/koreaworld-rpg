#pragma once
#include "CoreMinimal.h"
#include "Async/Async.h"
#include "HAL/FileManager.h"
#include "Misc/Paths.h"
#include "Serialization/Archive.h"

// At most one bounded read per sky layer. A completed result must still
// pass the layer's size, format, session and revision checks on return.
class FKoopSkyFile
{
    TFuture<TArray<uint8>> Reading;
    double Retry=0.;
public:
    template<typename Apply>
    bool Resolve(const FString& Folder,const TCHAR* Name,uint32 Bytes,double Now,Apply&& Use)
    {
        if (Reading.IsValid())
        {
            if (!Reading.IsReady()) return false;
            auto Data=Reading.Get();
            Reading=TFuture<TArray<uint8>>();
            if (Use(Data)) return true;
        }
        if (Now>=Retry)
        {
            Retry=Now+.15;
            Reading=Async(EAsyncExecution::ThreadPool,[Path=FPaths::Combine(Folder,Name),Bytes]()
            {
                TArray<uint8> Data;
                TUniquePtr<FArchive> File(IFileManager::Get().CreateFileReader(*Path));
                if (File && File->TotalSize()==Bytes)
                {
                    Data.SetNumUninitialized(Bytes);
                    File->Serialize(Data.GetData(),Bytes);
                    if (File->IsError()) Data.Reset();
                }
                return Data;
            });
        }
        return false;
    }
};
