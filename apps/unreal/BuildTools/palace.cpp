#include "../Source/KOOPWorldEditor/KoopPalaceRelief.h"
#include <cassert>
#include <cstring>
#include <fstream>
#include <iostream>
#include <iterator>
#include <vector>

using namespace KoopPalace;
using KoopGeometry::View;
using Bytes=std::vector<std::uint8_t>;

template<class T> static Bytes Read(const char* Path,T& Input)
{
    std::ifstream File(Path,std::ios::binary);
    assert(File);
    Bytes Data((std::istreambuf_iterator<char>(File)),std::istreambuf_iterator<char>());
    assert(Input.Open(Data.data(),Data.size()));
    return Data;
}

static void Check(const View& Wood,const char* Mask)
{
    using namespace KoopGate;
    Bytes Data;
    KoopTexture::View Ink;
    if (Mask) Data=Read(Mask,Ink);
    else
    {
        // Three separate test shapes. The portable
        // check works in a checkout with no Chromium or system CJK font.
        Data.assign(4*1024*256,0);
        for (int X=0;X<1024;++X) for (int Y=0;Y<256;++Y)
        {
            const int U=(X+38)%220;
            if (X>=182 && X<842 && Y>=32 && Y<213 && (U<26 || (Y<69 && U<141)))
                Data[4*(1024*Y+X)+3]=255;
        }
        Ink={Data.data(),1024,256,1,1,1};
    }
    Relief Carved;
    auto Invalid=Ink;
    Invalid.Height=255;
    assert(!Carved.Form(Wood,Invalid));
    assert(Carved.Form(Wood,Ink));
    Id Saved=0;
    for (Id T=0;T<Wood.Indices;T+=3)
    {
        int BoardPoints=0;
        for (Id K=0;K<3;++K)
        {
            const Board P(Wood.At(Wood.Index(T+K)));
            if (std::abs(P.Z-.055f)<.004f && std::abs(P.X)<1.82f && std::abs(P.Y)<.62f) ++BoardPoints;
        }
        if (BoardPoints==3) continue;
        for (Id K=0;K<3;++K)
        {
            const auto A=Wood.At(Wood.Index(T+K));
            const auto& B=Carved.At(Carved.Index(Saved++));
            assert(!std::memcmp(&A,&B,sizeof(A)));
        }
    }
    assert(Saved+6==Wood.Indices);
    double Area=0.;
    int Gold=0,Shadow=0;
    for (Id I=Saved;I<Carved.Indices;I+=3)
    {
        Vec P[3];
        for (int K=0;K<3;++K)
        {
            const auto& V=Carved.At(Carved.Index(I+K));
            assert(std::abs(Length(Normal(V))-1.)<.00001);
            assert(V.Tags[1]==3.f && V.Tags[0]>=0.f && V.Tags[0]<=1.f);
            const Board At(V);
            assert(At.Z>.055f && At.Z<.071f);
            if (V.Tags[0]>.98f && At.Z>.068f) ++Gold;
            if (V.Tags[0]<.01f && At.Z<.057f) ++Shadow;
            P[K]=Position(V);
        }
        const auto Triangle=Cross(Delta(P[2],P[0]),Delta(P[1],P[0]));
        const double Twice=Dot(Triangle,Unit({-.989,0.,-.148}));
        assert(Twice>.001);
        Area+=.5*Twice;
    }
    assert(Area>34700 && Area<35050 && Gold>200 && Shadow>200);
    const Id Count=(Carved.Indices-Saved)/3;
    assert(Count<864*304 && Count>1000);
    std::cout<<"[PASS] Injeongjeon relief "<<Count<<" triangles on "<<Area<<" square cm\n";
}

int main(int argc,char** argv)
{
    View Metal,Wood;
    auto Data=Read("Bronze_Gold.kwm",Metal);
    const auto Source=Read("Timber_Dancheong.kwm",Wood);
    Check(Wood,argc==2 ? argv[1] : nullptr);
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
