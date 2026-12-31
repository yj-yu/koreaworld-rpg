#pragma once
#include "KoopFrame.h"
#include <algorithm>
#include <array>

// Optional secondary 3D scenes. All resources are private numeric IDs and
// all poses are relative to the same kilometre cell as the base camera.
namespace KoopScene
{
using KoopLive::Byte;
using KoopLive::U32;
using P=KoopLive::Position;
inline constexpr U32 Limit=4096, MaxFile=20u*1024*1024;
enum Flags : U32 { Exterior=1, Hidden=2, Seated=4 };
// Cooked walkable hall. The browser owns entry, world placement, camera,
// collision, visibility of the avatar and all transitions. No file input.
struct Hall
{
    U32 Id=0,Options=0,Seats=0;
    float Ambient=0;
    P Origin{};
    bool Valid(const KoopLive::Frame& F) const
    {
        return Id==1 && !(Options&~U32(Hidden|Seated)) && Seats>0 && Seats<=131072 &&
            Ambient>=0 && Ambient<=12 && F.Mode==1 && !F.Inside && KoopLive::Valid(Origin) &&
            std::abs(Origin.X-F.Player.X)<=20000 && std::abs(Origin.Y-F.Player.Y)<=20000 &&
            std::abs(Origin.Z-F.Player.Z)<=5000;
    }
};
static_assert(sizeof(Hall)==28);
enum Kind : U32 { Solid, Pane, Lamp, Plate, Tunnel, Contact, StyleCount };
inline bool Id(U32 Value) { return Value && Value<=0x7fffffffu; }
struct Pose
{
    U32 Slot,Mesh,Image,Style;
    P At;
    float X,Y,Z,W;
    P Scale;
    float Gain,Roughness;
    bool Valid() const
    {
        const float Unit=X*X+Y*Y+Z*Z+W*W;
        return Id(Slot) && Id(Mesh) && Style<StyleCount &&
            (Style==Plate ? Id(Image) && Mesh!=Image : Image==0) &&
            std::abs(At.X)<=1.e8f && std::abs(At.Y)<=1.e8f && std::abs(At.Z)<=1.e8f &&
            std::abs(Unit-1.f)<.00021f && Scale.X>0 && Scale.Y>0 && Scale.Z>0 &&
            Scale.X<=1000 && Scale.Y<=1000 && Scale.Z<=1000 &&
            Gain>=1 && Gain<=16 && Roughness>=0 && Roughness<=1;
    }
};
static_assert(sizeof(Pose)==64);
struct Scene
{
    U32 Options=0,Count=0;
    float Ambient=0,Key=0;
    const Byte* Items=nullptr;
    // A descriptor can arrive before its geometry. Signs, lights and
    // passenger shadows cannot close the world around the camera.
    template<class IsReady> bool Enclosed(IsReady Ready) const
    {
        if (!Items || (Options&Exterior)) return false;
        for (U32 I=0;I<Count;++I)
        {
            const auto Row=At(I);
            if ((Row.Style==Solid || Row.Style==Tunnel) && Ready(Row)) return true;
        }
        return false;
    }
    Pose At(U32 Index) const
    {
        Pose Row{};
        if (Index<Count && Items) std::memcpy(&Row,Items+sizeof(Pose)*Index,sizeof(Row));
        return Row;
    }
    bool Open(const Byte* Bytes,std::size_t Size)
    {
        *this=Scene{};
        if (!Bytes || Size<16) return false;
        Scene Test;
        std::memcpy(&Test.Options,Bytes,4);
        std::memcpy(&Test.Count,Bytes+4,4);
        std::memcpy(&Test.Ambient,Bytes+8,4);
        std::memcpy(&Test.Key,Bytes+12,4);
        if (Test.Options>7 || Test.Count>Limit || Size!=16+Test.Count*sizeof(Pose) ||
            !(Test.Ambient>=0 && Test.Ambient<=12 && Test.Key>=0 && Test.Key<=12)) return false;
        Test.Items=Bytes+16;
        std::array<U32,Limit> Slots;
        for (U32 I=0;I<Test.Count;++I)
        {
            const Pose Row=Test.At(I);
            if (!Row.Valid()) return false;
            Slots[I]=Row.Slot;
        }
        const auto End=Slots.begin()+Test.Count;
        std::sort(Slots.begin(),End);
        if (std::adjacent_find(Slots.begin(),End)!=End) return false;
        *this=Test;
        return true;
    }
};
struct Sign
{
    U32 Width=0,Height=0;
    const Byte* Pixels=nullptr;
    bool Open(const Byte* Bytes,std::size_t Size)
    {
        *this=Sign{};
        if (!Bytes || Size<16 || std::memcmp(Bytes,"KSG1",4)) return false;
        U32 Header[3];
        std::memcpy(Header,Bytes+4,sizeof(Header));
        const auto W=Header[0],H=Header[1];
        if (!W || W>4096 || !H || H>2048 || W*H>2097152 || Header[2]!=4 || Size!=16+4*W*H)
            return false;
        Width=W; Height=H; Pixels=Bytes+16;
        return true;
    }
};
inline bool Shape(KoopGeometry::View& Out,const Byte* Bytes,std::size_t Size)
{
    Out=KoopGeometry::View{};
    KoopGeometry::View Test;
    if (Size>MaxFile || !Test.Open(Bytes,Size) || Test.Vertices>240000 || Test.Indices>2880000)
        return false;
    for (U32 I=0;I<Test.Vertices;++I)
    {
        const auto V=Test.At(I);
        for (const auto A:V.P) if (std::abs(A)>1.e8f) return false;
        for (const auto A:V.N) if (std::abs(A)>1.001f) return false;
        for (const auto A:V.UV) if (std::abs(A)>100000.f) return false;
        for (const auto A:V.Colour) if (A<0 || A>1.001f) return false;
        for (const auto A:V.Tags) if (std::abs(A)>100000.f) return false;
    }
    Out=Test;
    return true;
}
}
