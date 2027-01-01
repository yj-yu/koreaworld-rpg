#include "../Source/KOOPWorldEditor/KoopPalaceFrame.h"
#include <cassert>
#include <cstring>
#include <fstream>
#include <iostream>
#include <iterator>
#include <vector>

using namespace KoopPalace;
using KoopGeometry::View;
using Bytes=std::vector<std::uint8_t>;

static Bytes Read(const char* Path,View& Input)
{
    std::ifstream File(Path,std::ios::binary);
    assert(File);
    Bytes Data((std::istreambuf_iterator<char>(File)),std::istreambuf_iterator<char>());
    assert(Input.Open(Data.data(),Data.size()));
    return Data;
}

int main()
{
    View Metal,Wood;
    auto Data=Read("Bronze_Gold.kwm",Metal);
    const auto Source=Read("Timber_Dancheong.kwm",Wood);
    Frame Trim;
    assert(Trim.Read(Metal));
    std::uint32_t Recess=0,Outside=0;
    for (std::uint32_t I=0;I<Metal.Vertices;++I)
    {
        auto A=Metal.At(I);
        const auto B=Trim.At(I);
        if (Board(A).Proxy())
        {
            A.P[0]+=17.f;
            assert(Board(B).Z<-.055f);
            Recess=I;
        }
        else Outside=I;
        assert(!std::memcmp(&A,&B,sizeof(A)));
    }
    int Strokes=0,Front=0;
    for (std::uint32_t I=0;I<Metal.Indices;I+=3)
        if (Board(Metal.At(Metal.Index(I))).Proxy()) ++Strokes;
    for (std::uint32_t I=0;I<Wood.Indices;I+=3)
    {
        int Near=0;
        for (int K=0;K<3;++K)
        {
            const Board P(Wood.At(Wood.Index(I+K)));
            if (std::abs(P.Z-.055f)<.004f && std::abs(P.X)<1.82f && std::abs(P.Y)<.62f) ++Near;
        }
        if (Near==3) ++Front;
    }
    assert(Strokes==300 && Front==2);
    const auto First=Data.size()-4*Metal.Indices;
    std::memcpy(Data.data()+First,&Recess,4);
    std::memcpy(Data.data()+First+4,&Outside,4);
    assert(!Trim.Read(Metal));
    std::cout<<"[PASS] Injeongjeon "<<Strokes<<" isolated strokes, "<<Front<<" tablet faces\n";
}
