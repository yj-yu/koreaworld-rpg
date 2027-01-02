#include "../Source/KOOPWorld/Public/KoopFrame.h"
#include <fstream>
#include <iostream>
#include <iterator>
#include <limits>
#include <vector>

namespace
{
using Bytes = std::vector<KoopLive::Byte>;
Bytes Read(const char* Name)
{
    std::ifstream Stream(Name, std::ios::binary);
    if (!Stream) return {};
    return Bytes(std::istreambuf_iterator<char>(Stream), {});
}
}

int main(int Argc, char** Argv)
{
    using namespace KoopLive;
    for (U32 Bits = 0; Bits <= 31; ++Bits)
    {
        const auto Left = RoadBeam(1,0,0,Bits,1);
        const auto Right = RoadBeam(1,0,0,Bits,-1);
        if (Bits == 24)
        {
            const auto Rain = RoadBeam(0,2,1,Bits,0);
            if (Left.Low || Left.Tail || Left.Amber || Right.Low || Right.Tail || Right.Amber ||
                Rain.Low || Rain.Tail || Rain.Amber) return 63;
            continue;
        }
        if (Left.Amber != float(Bits%2) || Right.Amber != float((Bits/2)%2) ||
            Left.Low != 1 || Left.Tail != Right.Tail || ((Left.Tail>.9f) != bool(Bits&4))) return 61;
    }
    if (RoadBeam(0,0,0,0,0).Low != 0 || RoadBeam(0,2,0,0,0).Low <= 0 ||
        RoadBeam(0,0,1,0,0).Tail < .8f) return 62;
    if (Argc != 3) return 2;
    auto Live = Read(Argv[1]), Map = Read(Argv[2]);
    Packet View;
    if (!View.Open(Live.data(), Live.size())) return 3;
    const Frame F = View.State;
    Tile Loaded;
    if (!Loaded.Open(Map.data(), Map.size(), F.East, F.South)) return 4;
    std::uint64_t Faces = 0, Traffic = 0, People = 0;
    bool Ground = false, Furniture = false;
    Loaded.Each([&](Surface Type, const KoopGeometry::View& Part) {
        Faces += Part.Indices / 3;
        Ground |= Type == Surface::Terrain;
        Furniture |= Type == Surface::Model;
    });
    if ((F.Inside ? (!Furniture || Ground || !View.Room.Serial) : !Ground) ||
        !Faces || View.At(F.Count).Id || View.Light(View.Room.Count).Radius) return 5;
    const U32 Lamps = View.Room.Count;
    for (U32 I = 0; I < Lamps; ++I) if (!(View.Light(I).Radius > 0)) return 11;
    for (U32 I = 0; I < F.Count; I++)
    {
        if (View.At(I).Type == 1) People++;
        else Traffic++;
    }
    if (Loaded.Open(Map.data(), Map.size(), F.East == 1 ? 0 : 1, F.South) ||
        Loaded.Open(Map.data(), Map.size()-1, F.East, F.South) ||
        View.Open(Live.data(), Live.size()-1) || View.State.Session || View.At(0).Id) return 6;
    auto Bad = F;
    Bad.View.VerticalFov = std::numeric_limits<float>::quiet_NaN();
    std::memcpy(Live.data(), &Bad, sizeof(Bad));
    if (View.Open(Live.data(), Live.size())) return 7;
    Bad = F;
    Bad.Count = 0xffffffffu;
    std::memcpy(Live.data(), &Bad, sizeof(Bad));
    if (View.Open(Live.data(), Live.size())) return 8;
    Bad = F;
    Bad.View.Ahead = Bad.View.Up;
    std::memcpy(Live.data(), &Bad, sizeof(Bad));
    if (View.Open(Live.data(), Live.size())) return 9;
    Bad = F;
    Bad.Model[0] = '/';
    std::memcpy(Live.data(), &Bad, sizeof(Bad));
    if (View.Open(Live.data(), Live.size())) return 10;
    if (F.HasWheels)
    {
        const auto R = DrivenMesh(F);
        if (R.Pitch != -F.Pitch || R.Roll != -F.Roll || R.Yaw != F.Yaw+180.f) return 12;
    }
    std::cout << "tile " << F.East << ',' << F.South << " faces " << Faces
              << " traffic " << Traffic << " people " << People << " camera "
              << F.View.Eye.X << ',' << F.View.Eye.Y << ',' << F.View.Eye.Z
              << " indoor " << F.Inside << " lamps " << Lamps;
    if (F.Mode == 3)
    {
        const auto Left = Jet(F.Thrust,double(F.Simulation)/60.,-12.2);
        const auto Right = Jet(F.Thrust,double(F.Simulation)/60.,12.2);
        std::cout << " flight " << Left.Width << ',' << Left.Length << ',' << Right.Length;
    }
    if (F.HasWheels)
    {
        const auto Q = Wheel(F.Steer,F.Spin);
        std::cout << " wheel " << Q.X << ',' << Q.Y << ',' << Q.Z << ',' << Q.W;
    }
    std::cout << '\n';
    return 0;
}
