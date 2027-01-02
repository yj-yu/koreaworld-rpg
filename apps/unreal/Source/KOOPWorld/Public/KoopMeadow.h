#pragma once
#include <cstddef>
#include <cstdint>
#include <cstring>

// A private MEA1 reference names one bounded file by content. Coordinates
// on the wire are the original east, up, south metres, never a file path.
namespace KoopMeadow
{
using Byte=std::uint8_t;
using U32=std::uint32_t;
constexpr U32 HeaderBytes=16, RecordBytes=20, Limit=6912;
inline U32 Read32(const Byte* P)
{
    return U32(P[0]) | U32(P[1])<<8 | U32(P[2])<<16 | U32(P[3])<<24;
}
inline int Read16(const Byte* P)
{
    const int N=int(P[0])+int(P[1])*256;
    return N<32768 ? N : N-65536;
}
inline int Signed(Byte V) { return V<128 ? int(V) : int(V)-256; }
inline float Real(const Byte* P)
{
    const U32 Bits=Read32(P);
    float Value;
    static_assert(sizeof(Value)==4);
    std::memcpy(&Value,&Bits,sizeof(Value));
    return Value;
}

struct Header
{
    std::int32_t CX=0,CZ=0;
    U32 Count=0,Epoch=0;
    U32 Bytes() const { return HeaderBytes+Count*RecordBytes; }
    bool Valid() const
    {
        return CX>=-1000000 && CX<=1000000 && CZ>=-1000000 && CZ<=1000000 &&
            Count>0 && Count<=Limit && Count%12==0 && Epoch;
    }
    bool Same(const Header& B) const
    {
        return CX==B.CX && CZ==B.CZ && Count==B.Count && Epoch==B.Epoch;
    }
    bool Open(const Byte* Data,std::size_t Size)
    {
        *this={};
        if (!Data || Size!=HeaderBytes) return false;
        const Header H{std::int32_t(Read32(Data)),std::int32_t(Read32(Data+4)),Read32(Data+8),Read32(Data+12)};
        if (!H.Valid()) return false;
        *this=H;
        return true;
    }
};
static_assert(sizeof(Header)==HeaderBytes);

// CRC-32 of the camera centre, count and all records, skipping the epoch
// field itself. Keep the parser independent of engine and host endianness.
inline U32 EpochOf(const Byte* Data,std::size_t Size)
{
    if (!Data || Size<HeaderBytes || Size>HeaderBytes+Limit*RecordBytes) return 0;
    struct Table
    {
        U32 Codes[256]{};
        Table()
        {
            for (U32 I=0;I<256;++I)
            {
                U32 C=I;
                for (int J=0;J<8;++J) C=(C>>1)^((C&1u) ? 0xedb88320u : 0u);
                Codes[I]=C;
            }
        }
    };
    static const Table T;
    U32 Hash=0xffffffffu;
    for (std::size_t I=0;I<Size;++I)
        if (I<12 || I>=HeaderBytes) Hash=(Hash>>8)^T.Codes[(Hash^Data[I])&255u];
    Hash^=0xffffffffu;
    return Hash ? Hash : 1u;
}

struct Vertex
{
    double X,Y,Z;
    float R,G,B;
};
struct Tuft
{
    const Byte* Data=nullptr;
    bool Valid() const
    {
        if (!Data) return false;
        const int X=Read16(Data),Z=Read16(Data+2);
        const float H=Real(Data+4);
        if (X < -30000 || X>30000 || Z < -30000 || Z>30000 ||
            !(H>=-5001.f && H<=5000.f)) return false;
        for (int I=0;I<3;++I)
        {
            const auto* P=Data+8+I*4;
            const int U=Signed(P[0]),V=Signed(P[1]),W=U*U+V*V;
            // Original 11 mm half-width, 48..113 mm tuft, .7..1 blade.
            if (W<15800 || W>16200 || P[2]<74 || P[2]>249 || P[3]<128 || P[3]>248) return false;
        }
        return true;
    }
    // X and Z relative to the integer camera centre, Y absolute.
    Vertex At(U32 Blade,U32 Corner) const
    {
        if (!Data || Blade>=3 || Corner>=3) return {};
        const double X=Read16(Data)/5000.,Z=Read16(Data+2)/5000.,Y=Real(Data+4);
        const Byte* P=Data+8+4*Blade;
        const double U=Signed(P[0])/11500.,V=Signed(P[1])/11500.;
        if (!Corner) return {X-U,Y,Z-V,.025f,.043f,.012f};
        if (Corner==1) return {X+U,Y,Z+V,.034f,.060f,.017f};
        const float G=P[3]/800.f;
        return {X+4.*V,Y+P[2]/2200.,Z-4.*U,.68f*G,G,.27f*G};
    }
};

struct View
{
    Header Info{};
    const Byte* Records=nullptr;
    Tuft At(U32 Index) const
    {
        return {Records && Index<Info.Count ? Records+RecordBytes*Index : nullptr};
    }
    bool Open(const Header& Expected,const Byte* Data,std::size_t Size)
    {
        *this={};
        View V;
        if (!Expected.Valid() || Size!=Expected.Bytes() || !V.Info.Open(Data,HeaderBytes) ||
            !V.Info.Same(Expected) || EpochOf(Data,Size)!=Expected.Epoch) return false;
        V.Records=Data+HeaderBytes;
        for (U32 I=0;I<V.Info.Count;++I) if (!V.At(I).Valid()) return false;
        *this=V;
        return true;
    }
};
}
