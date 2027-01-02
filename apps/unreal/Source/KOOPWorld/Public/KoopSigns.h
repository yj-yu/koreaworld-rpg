#pragma once

// KSG2 contains the original sign quads and an R8 glyph sheet. On disk and
// on supported clients every scalar is little endian. The file is optional.
#include <cstddef>
#include <cstdint>
#include <cstring>

namespace KoopSigns
{
constexpr std::uint32_t Width=4096, HeaderBytes=32, Limit=48*1024*1024;

struct Header
{
    std::uint32_t Signs=0, Faces=0, Height=0, Bytes=0, Crc=0;
    bool Read(const std::uint8_t* Source,std::size_t Size,int East,int South)
    {
        if (!Source || Size<=HeaderBytes || Size>Limit || std::memcmp(Source,"KSG2",4)) return false;
        std::int32_t Tile[2];
        std::memcpy(Tile,Source+4,8);
        if (Tile[0]!=East || Tile[1]!=South) return false;
        std::memcpy(this,Source+12,20);
        return Signs && Signs<=20000 && Signs<=Faces && Faces<=500000 &&
            Height && Height<=Width && !(Height%64) && Bytes==16*Signs+44*Faces+Width*Height;
    }
};
static_assert(sizeof(Header)==20);

struct Board
{
    std::int32_t North,East,Up;
    std::uint32_t Count;
};
struct Quad
{
    std::int16_t Corner[4][3];
    std::int8_t Normal[3], Age;
    std::uint16_t Rect[4], Ink[4];

    bool Letter() const { return Rect[2]>=1024 || Rect[3]>=1024; }
    bool Valid(std::uint32_t Height) const
    {
        const int Length=Normal[0]*Normal[0]+Normal[1]*Normal[1]+Normal[2]*Normal[2];
        // UV coordinates are still expressed in the uncropped 4096² atlas.
        // All ink values are half floats. For emissive tags the sign matters.
        return Length>=120*120 && Length<=130*130 &&
            Rect[1]<=Height*16 && Rect[3]<=Height*16 &&
            (Ink[0]&0x7fff)<=0x4c00 && (Ink[1]&0x7fff)<=0x4c00 &&
            (Ink[2]&0x7fff)<=0x4c00 && (Ink[3]&0x7fff)<=0x4c00;
    }
};
static_assert(sizeof(Board)==16 && sizeof(Quad)==44);

// Validate the complete, decompressed file before exposing a single board.
// Keep offsets rather than pointers into a resizable backing array.
struct View
{
    const std::uint8_t* Data=nullptr;
    const std::uint8_t* Sheet=nullptr;
    std::uint32_t Count=0;

    bool Open(const Header& H,const std::uint8_t* Body,std::size_t Size,std::uint32_t Crc)
    {
        *this={};
        if (!Body || H.Bytes!=Size || Crc!=H.Crc || !H.Height || H.Height>Width || H.Height%64 ||
            H.Signs>20000 || H.Faces>500000 || !H.Signs ||
            Size!=16*H.Signs+44*H.Faces+Width*H.Height) return false;
        const auto* Pixels=Body+Size-Width*H.Height;
        if (Pixels[32*Width+32]!=255) return false;
        const auto* P=Body;
        std::uint32_t Left=H.Faces;
        for (std::uint32_t I=0;I<H.Signs;++I)
        {
            Board B;
            std::memcpy(&B,P,16);
            P+=16;
            if (!B.Count || B.Count>Left || B.Count>2048 || B.North>200000 || B.North< -1200000 ||
                B.East< -200000 || B.East>1200000 || B.Up< -1000000 || B.Up>5000000) return false;
            Left-=B.Count;
            for (std::uint32_t J=0;J<B.Count;++J)
            {
                Quad Q;
                std::memcpy(&Q,P,44);
                if (!Q.Valid(H.Height)) return false;
                P+=44;
            }
        }
        if (Left || P!=Pixels) return false;
        Data=Body;
        Sheet=Pixels;
        Count=H.Signs;
        return true;
    }

    template<class Visitor> void Each(Visitor Visit) const
    {
        std::uint32_t Offset=0;
        for (std::uint32_t I=0;I<Count;++I)
        {
            Board B;
            std::memcpy(&B,Data+Offset,16);
            Offset+=16;
            Visit(B,Offset);
            Offset+=44*B.Count;
        }
    }
};

// Average coverage instead of sampling the same corner of each stroke.
inline void Downsample(std::uint8_t* Out,const std::uint8_t* In,int W,int H)
{
    for (int Y=0;Y<H;Y+=2)
    {
        const auto* Row=In+Y*W;
        for (int X=0;X<W;X+=2)
            *Out++=std::uint8_t((Row[X]+Row[X+1]+Row[W+X]+Row[W+X+1]+2)/4);
    }
}
}
