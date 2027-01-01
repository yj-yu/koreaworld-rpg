#pragma once
#include <cmath>
#include <cstddef>
#include <cstdint>
#include <cstring>

// KWS1 is the result of cooking the web rule at integer milliseconds. Both
// the pack and supported desktop targets use little-endian IEEE doubles.
namespace KoopSkips
{
    using Byte = std::uint8_t;
    constexpr int Samples = 6001, Rolls = 1000000, Limit = 12, Stride = 520;
    constexpr int Header = 208, Rows = Header + Samples * 2;
    struct Point { double Time, East, Up, South; };
    struct Result
    {
        int Count, Best, Throws;
        double Power, Gravity;
        Point Points[Limit + 2];
    };

    template<class T> inline T Read(const Byte* P)
    {
        T Value;
        std::memcpy(&Value, P, sizeof(Value));
        return Value;
    }

    inline bool Valid(const Byte* Data, std::size_t Size)
    {
        if (!Data || Size < Rows || std::memcmp(Data, "KWS1", 4) != 0 ||
            Read<std::uint32_t>(Data+4) != Samples || Read<std::uint32_t>(Data+8) != Rolls ||
            Read<std::uint32_t>(Data+12) != Limit || Read<std::uint32_t>(Data+24) != Stride) return false;
        const auto Count = Read<std::uint32_t>(Data+28);
        return Count && Count <= Samples && Size == Rows + Count*Stride;
    }

    inline bool Resolve(const Byte* Data, std::size_t Size, int Ms, int Draw, bool Rough,
                        int Previous, int Throws, Result& Out)
    {
        if (!Valid(Data, Size) || Ms < 0 || Ms >= Samples || Draw < 0 || Draw >= Rolls ||
            Previous < 0 || Previous > Limit || Throws < 0 || Throws == INT32_MAX) return false;
        const auto Index = Read<std::uint16_t>(Data+Header+Ms*2);
        if (Index >= Read<std::uint32_t>(Data+28)) return false;
        const auto* Row = Data + Rows + Index*Stride;
        const auto* Intervals = Row + (Rough ? 40 : 8);
        std::uint32_t Start = 0;
        int Score = -1;
        for (int I = 0; I < 4 && Start < Rolls; ++I)
        {
            const auto End = Read<std::uint32_t>(Intervals+I*8);
            const auto N = Read<std::uint32_t>(Intervals+I*8+4);
            if (End <= Start || End > Rolls || N > Limit) return false;
            if (std::uint32_t(Draw) >= Start && std::uint32_t(Draw) < End) Score = int(N);
            Start = End;
        }
        if (Start != Rolls || Score < 0) return false;
        Result Next{};
        Next.Count = Score;
        Next.Throws = Throws + 1;
        Next.Best = Data[32 + Score*(Limit+1) + Previous];
        Next.Gravity = Read<double>(Data+16);
        Next.Power = Read<double>(Row);
        if (Next.Best > Limit || Next.Best < Previous || Next.Best < Score ||
            !(Next.Gravity > 0 && Next.Gravity <= 100) || !(Next.Power >= 0 && Next.Power <= 1)) return false;
        for (int I = 0; I < Score + 2; ++I)
        {
            const auto* Values = Row + 72 + I * 32;
            auto& P = Next.Points[I];
            P = {Read<double>(Values), Read<double>(Values+8), Read<double>(Values+16), Read<double>(Values+24)};
            if (!(I == 0 ? P.Time == 0 : (P.Time > Next.Points[I-1].Time && P.Time < 60)) ||
                !(std::abs(P.East) < 100000 && std::abs(P.Up) < 100000 && std::abs(P.South) < 100000)) return false;
        }
        Out = Next;
        return true;
    }
}
