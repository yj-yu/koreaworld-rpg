#pragma once

#include <cstdint>
#include <cstddef>
#include <cstring>

// Fixed byte layout shared by the standalone validation tool and editor.
// One top mip of BGRA8. Only an explicit street coverage reader accepts
// a G8 page. Existing callers can always address four bytes per texel.
namespace KoopTexture
{
struct View
{
    const std::uint8_t* Pixels = nullptr;
    std::uint32_t Width = 0, Height = 0, Mode = 0, WrapS = 0, WrapT = 0;

    bool Open(const std::uint8_t* Data, std::size_t Size, bool AllowCoverage=false)
    {
        *this = View{};
        if (!Data || Size < 24 || std::memcmp(Data, "KWT1", 4)) return false;
        auto Read = [Data](unsigned I)
        {
            const auto* P = Data + I * 4;
            return std::uint32_t(P[0]) | (std::uint32_t(P[1]) << 8) |
                (std::uint32_t(P[2]) << 16) | (std::uint32_t(P[3]) << 24);
        };
        const bool Coverage=Read(3)==3;
        if (Coverage && (!AllowCoverage || Read(1)!=4096 || (Read(2)!=4096 && Read(2)!=8192) ||
                         Read(4)!=1 || Read(5)!=1)) return false;
        if (!Read(1) || !Read(2) || Read(1) > 8192 || Read(2) > 8192 ||
            Read(3) > 3 || Read(4) > 2 || Read(5) > 2 ||
            24 + (Coverage ? 1ull : 4ull) * Read(1) * Read(2) != Size) return false;
        Width = Read(1);
        Height = Read(2);
        Mode = Read(3);
        WrapS = Read(4);
        WrapT = Read(5);
        Pixels = Data + 24;
        return true;
    }
};
}
