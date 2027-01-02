#pragma once
#include "KoopFrame.h"
#include <cstddef>
#include <cstdint>
#include <cstring>

namespace KoopFrameReader
{
// Both accepted formats carry the same KWF4 tag, session and serial.
// The producer atomically replaces Latest.kwf. Read from one open handle
// so a new publication can never supply the tail of an earlier frame.
constexpr std::size_t Envelope=16;
constexpr std::size_t Prefix=Envelope+offsetof(KoopLive::Frame,East);
constexpr std::int64_t Limit=8*1024*1024;
static_assert(Prefix==28);

enum class Result { Failed, Repeated, Copied };

// Only a rejection filter. Copied bytes must still pass the full layer
// validator before the caller advances its last accepted sequence.
template<class Fetch,class Reserve>
Result Copy(std::int64_t Size, KoopLive::U32 Session, KoopLive::U32 Last, Fetch Read, Reserve Storage)
{
    using namespace KoopLive;
    if (Size<std::int64_t(sizeof(Frame)) || Size>Limit) return Result::Failed;
    Byte Header[Prefix]{};
    if (!Read(Header,Prefix)) return Result::Failed;
    const std::size_t Offset=std::memcmp(Header,"KXL1",4)==0 ? Envelope : 0;
    if (std::memcmp(Header+Offset,"KWF4",4)!=0) return Result::Failed;
    U32 Id,Serial;
    std::memcpy(&Id,Header+Offset+offsetof(Frame,Session),sizeof(Id));
    std::memcpy(&Serial,Header+Offset+offsetof(Frame,Serial),sizeof(Serial));
    if (!Id || !Serial) return Result::Failed;
    if (Id==Session && Serial<=Last) return Result::Repeated;

    const auto Count=std::size_t(Size);
    Byte* Data=Storage(Count);
    if (!Data) return Result::Failed;
    std::memcpy(Data,Header,Prefix);
    return Read(Data+Prefix,Count-Prefix) ? Result::Copied : Result::Failed;
}
}
