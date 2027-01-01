// Exercise the editor's own cutter on the current web plaza.
#include "../Source/KOOPWorldEditor/KoopPlazaFold.h"
#include <cassert>
#include <fstream>
#include <iostream>
#include <iterator>

static std::vector<std::uint8_t> Read(const char* Name)
{
    std::ifstream Data(Name,std::ios::binary);
    return {std::istreambuf_iterator<char>(Data),{}};
}

template<class T> static double Coverage(const T& Mesh)
{
    double Area=0;
    for (unsigned I=0;I<Mesh.Indices;I+=3)
    {
        const auto A=Mesh.At(Mesh.Index(I)),B=Mesh.At(Mesh.Index(I+1)),C=Mesh.At(Mesh.Index(I+2));
        const double Det=(double(B.UV[0])-A.UV[0])*(double(C.UV[1])-A.UV[1])-
                         (double(B.UV[1])-A.UV[1])*(double(C.UV[0])-A.UV[0]);
        assert(Det<0);
        double Normal=0;
        for (unsigned K=0;K<3;++K)
        {
            const unsigned X=(K+1)%3,Y=(K+2)%3;
            const double W=(double(B.P[X])-A.P[X])*(double(C.P[Y])-A.P[Y])-
                           (double(B.P[Y])-A.P[Y])*(double(C.P[X])-A.P[X]);
            Normal+=W*(A.N[K]+B.N[K]+C.N[K]);
        }
        assert(Normal<0);
        Area-=Det*.5;
    }
    return Area;
}

int main()
{
    auto Bytes=Read("plaza.kwm"),Colour=Read("plaza.kwt");
    KoopGeometry::View Input;
    KoopTexture::View Paint;
    KoopPlaza::Chart Chart;
    assert(Input.Open(Bytes.data(),Bytes.size()));
    assert(Paint.Open(Colour.data(),Colour.size()) && Chart.Read(Paint));
    unsigned Perforated=0;
    for (auto Row:Chart.Rows) for (int I=0;I<16;++I) Perforated+=(Row>>I)&1;
    assert(Perforated>0 && Perforated<256);
    Colour[24+1]=255; // The seam marker was removed.
    assert(!Chart.Read(Paint));
    for (auto Row:Chart.Rows) assert(!Row);

    KoopPlaza::Shell Shell;
    assert(Shell.Form(Input));
    assert(Shell.Indices>Input.Indices && Shell.Indices<=4800000);
    assert(std::abs(Coverage(Shell)-Coverage(Input))<1.e-8);
    std::vector<unsigned> Boundary(Input.Vertices);
    for (unsigned T=0;T<Input.Indices;T+=3)
        for (unsigned J=0;J<3;++J)
            Boundary[Input.Index(T+J)]^=Input.Index(T+(J+1)%3)^Input.Index(T+(J+2)%3);

    unsigned Locked=0,Pressed=0;
    for (unsigned I=0;I<Input.Vertices;++I)
    {
        const auto A=Input.At(I),B=Shell.At(I);
        const double Offset=std::hypot(A.P[0]-B.P[0],A.P[1]-B.P[1],A.P[2]-B.P[2]);
        assert(Offset<=1.655 && !std::memcmp(A.UV,B.UV,sizeof(A.UV)) &&
               !std::memcmp(A.Tags,B.Tags,sizeof(A.Tags)) && !std::memcmp(A.Colour,B.Colour,sizeof(A.Colour)));
        if (Boundary[I] || std::abs(A.Tags[1]-.01f)<.0001f)
        {
            assert(!Offset);
            ++Locked;
        }
        else if (Offset>.25) ++Pressed;
    }
    assert(Locked>0 && Pressed>0);
    std::cout<<"DDP: "<<Shell.Indices/3<<" triangles, "<<Locked<<" fixed vertices, "
             <<Perforated<<" perforated cells\n";
    const float Wrong=100.f;
    std::memcpy(Bytes.data()+16+offsetof(KoopGeometry::Vertex,UV),&Wrong,sizeof(Wrong));
    assert(!Shell.Form(Input) && !Shell.Vertices && !Shell.Indices);
}
