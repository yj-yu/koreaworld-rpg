#pragma once
#include <algorithm>
#include <cstdint>

// A commandlet can bake thousands of packages without ticking a world.
// Schedule cleanup only at a boundary where no mesh is under construction.
// Count the positions, colours, normals and first two UVs offered to
// MeshDescription. This is work volume, never a measurement of process RSS.
namespace KoopBakeMemory
{
using Bytes=std::uint64_t;
inline constexpr Bytes MiB=1024*1024;
struct Window
{
    Bytes Target=0,Baseline=0,Pending=0,Total=0;
    unsigned Poll=0,Collections=0,Released=0;
    void Begin(Bytes Physical,Bytes Used)
    {
        *this=Window{};
        Target=std::clamp<Bytes>(Physical/32,384*MiB,1024*MiB);
        Baseline=Used;
    }
    void Level(std::uint32_t Points,std::uint32_t Corners)
    {
        const Bytes Work=12*Bytes(Points)+44*Bytes(Corners);
        Pending+=Work;
        Total+=Work;
    }
    bool Sample()
    {
        if (++Poll<32 && Pending<Target) return false;
        Poll=0;
        return true;
    }
    bool Due(Bytes Used,Bytes Available) const
    {
        const Bytes Growth=Used>Baseline ? Used-Baseline : 0;
        if (Pending>=Target || Growth>=Target) return true;
        // A machine reporting no availability counter is not permanently
        // under pressure. Nor should a cache hit force another collection.
        return Available && Available<1024*MiB && (Pending>=Target/4 || Growth>=128*MiB);
    }
    void Resume(Bytes Used)
    {
        Baseline=Used;
        Pending=0;
        Poll=0;
        ++Collections;
    }
};
}
