#include "../Source/KOOPWorld/Public/KoopLayers.h"
#include "../Source/KOOPWorld/Public/KoopVehicleTint.h"
#include <algorithm>
#include <cassert>
#include <fstream>
#include <iostream>
#include <iterator>
#include <vector>

using KoopLive::Byte;
using KoopLive::U32;
using Bytes=std::vector<Byte>;

static Bytes Read(const std::string& Path)
{
    std::ifstream Input(Path,std::ios::binary);
    assert(Input);
    return Bytes(std::istreambuf_iterator<char>(Input),std::istreambuf_iterator<char>());
}

static U32 Word(const Bytes& B,std::size_t Offset)
{
    U32 Value;
    assert(Offset+4<=B.size());
    std::memcpy(&Value,B.data()+Offset,4);
    return Value;
}

#ifdef KOOP_TEST_BODY_PAINT
struct float3
{
    float r,g,b;
    float3(float R,float G,float B):r(R),g(G),b(B) {}
    float3 operator*(float3 Other) const { return {r*Other.r,g*Other.g,b*Other.b}; }
    bool operator==(float3 Other) const { return r==Other.r && g==Other.g && b==Other.b; }
};
static float3 TrafficPaint(float3 Tint,float3 Paint)
{
    using std::min;
    const float PaintR=Paint.r,PaintG=Paint.g,PaintB=Paint.b;
#include "TrafficPaint.inl"
}
static float3 Triple(const Bytes& B,std::size_t I)
{
    float Value[3];
    assert(I+sizeof(Value)<=B.size());
    std::memcpy(Value,B.data()+I,sizeof(Value));
    return {Value[0],Value[1],Value[2]};
}
static void CheckArt()
{
    const auto Geometry=Read("TrafficGeometry.bin"),Palette=Read("TrafficPalette.bin");
    assert(Geometry.size()%12==0 && Palette.size()%12==0 && Palette.size()>=24);
    const auto ByteChannel=[](float V){return std::round(std::clamp(V,0.f,1.f)*255.f)/255.f;};
    U32 Body=0,Kept=0;
    for (std::size_t I=0;I<Geometry.size();I+=12)
    {
        const auto C=Triple(Geometry,I);
        // src/traffic/index.js on the original vertices. Compare with
        // the baked byte representation that reaches the UE material.
        const bool Painted=C.r>.4f && C.g>.4f && C.b>.4f;
        const float3 Tint(ByteChannel(C.r),ByteChannel(C.g),ByteChannel(C.b));
        for (std::size_t J=0;J<Palette.size();J+=12)
        {
            const auto Paint=Triple(Palette,J);
            const auto Expected=Painted ? Tint*Paint : Tint;
            assert(TrafficPaint(Tint,Paint)==Expected);
        }
        if (Painted) ++Body;
        else ++Kept;
    }
    assert(Body && Kept);
    std::cout<<"[PASS] "<<Body<<" paintable vertices, "<<Kept<<" protected accents, "
             <<Palette.size()/12<<" colour probes per vertex\n";
}
#endif

int main(int Argc,char** Argv)
{
#ifdef KOOP_TEST_BODY_PAINT
    CheckArt();
#endif
    assert(Argc>=3);
    KoopLayers::Frame Frame;
    U32 Vehicles=0,Painted=0,Parked=0;
    for (int J=1;J<Argc;++J)
    {
        const std::string Path(Argv[J]);
        const auto Expected=Read(Path+".rgb"), Data=Read(Path+".kwf");
        assert(Frame.Open(Data.data(),Data.size()));
        const auto& Tints=Frame.VehicleTint;
        const U32 Count=Frame.Base.State.Count;
        assert(Expected.size()==Count*4);
        U32 Cursor=0,Rows=0;
        for (U32 I=0;I<Count;++I)
        {
            const auto A=Frame.Base.At(I);
            if (A.Type==2) ++Vehicles;
            const U32 Colour=Word(Expected,I*4);
            assert(Tints.Colour(I,Cursor)==Colour);
            if (Colour!=KoopVehicleTint::White)
            {
                assert(A.Type==2);
                if (KoopLive::ParkedSignal(A.Signal)) ++Parked;
                ++Rows;
            }
        }
        assert(Tints.Count==Rows);
        Painted+=Rows;
        for (U32 I=Count;I>0;--I) assert(Tints.Colour(I-1)==Word(Expected,(I-1)*4));
        assert(Tints.Colour(Count)==KoopVehicleTint::White);
        if (J!=1) continue;

        // First sample ends with VTC1 after a three-byte unknown block.
        // Rejection must also clear any previous frame's data.
        const auto Start=Data.size()-Rows*8;
        assert(Start%4 && Rows>=3 && !std::memcmp(Data.data()+Start-8,"VTC1",4));
        assert(Frame.Base.At(Count-1).Type==1);
        auto Reject=[&](std::size_t Offset,U32 Value)
        {
            auto Bad=Data;
            std::memcpy(Bad.data()+Start+Offset,&Value,4);
            assert(!Frame.Open(Bad.data(),Bad.size()));
            assert(!Frame.VehicleTint.Count && Frame.VehicleTint.Colour(0)==KoopVehicleTint::White);
        };
        Reject(0,Count);
        Reject(8,Word(Data,Start));
        Reject(4,0x1000000u);
        Reject(8*(Rows-1),Count-1);
        auto Wrong=Data;
        Wrong.pop_back();
        const U32 Short=Rows*8-1;
        std::memcpy(Wrong.data()+Start-4,&Short,4);
        assert(!Frame.Open(Wrong.data(),Wrong.size()));
        KoopVehicleTint::Batch Block;
        assert(Frame.Open(Data.data(),Data.size()));
        assert(!Block.Open(nullptr,Rows*8,Frame.Base));
        assert(!Block.Open(Data.data()+Start,0,Frame.Base));
        assert(!Block.Open(Data.data()+Start,524296,Frame.Base));
        Frame.Base.State.Inside=1;
        assert(!Block.Open(Data.data()+Start,Rows*8,Frame.Base));
    }
    assert(Vehicles && Painted && Parked && Painted<Vehicles);
    std::cout<<"[PASS] "<<Vehicles<<" traffic rows, "<<Painted<<" body colours including "
             <<Parked<<" parked. Legacy, unaligned and invalid VTC1 checks passed.\n";
}
