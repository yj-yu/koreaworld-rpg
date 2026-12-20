#pragma once

#include <cmath>
#include <cstddef>
#include <cstdint>
#include <cstring>

// Editor staging format. The game loads cooked assets only. Bounds are checked
// with 64-bit offsets before reading even one vertex or allocating mesh arrays.
namespace KoopGeometry
{
struct Vertex
{
    float P[3];
    float N[3];
    float UV[2];
    float Tags[2];
    float Colour[4];
};
static_assert(sizeof(Vertex) == 56, "Unexpected vertex padding");

class View
{
    const std::uint8_t* Bytes = nullptr;
    std::size_t FirstIndex = 0;

    static std::uint32_t Read(const std::uint8_t* P)
    {
        std::uint32_t Value;
        std::memcpy(&Value, P, sizeof(Value));
        return Value;
    }

public:
    std::uint32_t Vertices = 0;
    std::uint32_t Indices = 0;

    Vertex At(std::size_t I) const
    {
        Vertex V{};
        if (Bytes && I < Vertices) std::memcpy(&V, Bytes + 16 + I * sizeof(V), sizeof(V));
        return V;
    }

    std::uint32_t Index(std::size_t I) const
    {
        return Bytes && I < Indices ? Read(Bytes + FirstIndex + I * 4) : ~std::uint32_t(0);
    }

    bool Open(const std::uint8_t* Data, std::size_t Size)
    {
        *this = View{};
        const std::uint16_t One = 1;
        if (*reinterpret_cast<const std::uint8_t*>(&One) != 1 || !Data || Size < 16 ||
            std::memcmp(Data, "KWM1", 4) || Read(Data + 12) != 14) return false;
        const auto NV = Read(Data + 4), NI = Read(Data + 8);
        const std::uint64_t Start = 16ull + std::uint64_t(NV) * sizeof(Vertex);
        if (!NV || !NI || NI % 3 || Start + 4ull * NI != Size || Size > 0x7fffffffu) return false;
        for (std::size_t I = 16; I < Start; I += 4)
        {
            float Value;
            std::memcpy(&Value, Data + I, sizeof(float));
            if (!std::isfinite(Value)) return false;
        }
        for (std::size_t I = static_cast<std::size_t>(Start); I < Size; I += 4)
            if (Read(Data + I) >= NV) return false;
        Bytes = Data;
        FirstIndex = static_cast<std::size_t>(Start);
        Vertices = NV;
        Indices = NI;
        return true;
    }
};
}
