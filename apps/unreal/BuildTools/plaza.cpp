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

// A missed cut on a transition edge creates new open edges. Compare the
// oriented boundary and the Euler characteristic against the original.
template<class T> static std::pair<int,double> Topology(const T& Mesh)
{
    std::unordered_map<std::uint64_t,int> Edges;
    for (unsigned T0=0;T0<Mesh.Indices;T0+=3)
        for (unsigned J=0;J<3;++J)
        {
            const auto A=Mesh.Index(T0+J),B=Mesh.Index(T0+(J+1)%3);
            const auto Key=(std::uint64_t(std::min(A,B))<<32) | std::max(A,B);
            const int Direction=A<B ? 1 : -1;
            const auto Entry=Edges.emplace(Key,Direction);
            if (!Entry.second)
            {
                assert(Entry.first->second==-Direction);
                Entry.first->second=0;
            }
        }
    double Length=0;
    for (const auto& Edge:Edges) if (Edge.second)
    {
        const auto A=Mesh.At(unsigned(Edge.first>>32)),B=Mesh.At(unsigned(Edge.first));
        Length+=std::hypot(double(B.P[0])-A.P[0],double(B.P[1])-A.P[1],double(B.P[2])-A.P[2]);
    }
    return {int(Mesh.Vertices)-int(Edges.size())+int(Mesh.Indices/3),Length};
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
    KoopPlaza::Shell Compact;
    assert(Compact.Form(Input,true));
    assert(Compact.Indices>Input.Indices && Compact.Indices*4<Shell.Indices);
    assert(std::abs(Coverage(Compact)-Coverage(Input))<1.e-8);
    const auto Before=Topology(Input),After=Topology(Compact);
    assert(Before.first==After.first && std::abs(Before.second-After.second)<.1);
    // Allow for 1.65 cm of inward movement across the start of the fade.
    auto Street=[&](const auto& Mesh)
    {
        std::vector<std::array<float,10>> Points;
        for (unsigned I=Input.Vertices;I<Mesh.Vertices;++I)
        {
            const auto V=Mesh.At(I);
            if (V.P[2]<498.f)
                Points.push_back({V.P[0],V.P[1],V.P[2],V.N[0],V.N[1],V.N[2],V.UV[0],V.UV[1],V.Tags[0],V.Tags[1]});
        }
        std::sort(Points.begin(),Points.end());
        return Points;
    };
    const auto Low=Street(Compact);
    assert(!Low.empty() && Low==Street(Shell));
    unsigned High=0;
    for (unsigned I=0;I<Input.Vertices;++I)
    {
        const auto A=Input.At(I),B=Compact.At(I),C=Shell.At(I);
        assert(!std::memcmp(A.UV,B.UV,sizeof(A.UV)) && !std::memcmp(A.Tags,B.Tags,sizeof(A.Tags)));
        if (A.P[2]>=700.f)
        {
            assert(!std::memcmp(A.P,B.P,sizeof(A.P)));
            if (std::memcmp(C.P,B.P,sizeof(C.P))) ++High;
        }
    }
    assert(High);
    std::cout<<"DDP street: "<<Compact.Indices/3<<" triangles, "<<Low.size()<<" matching street cuts, "<<High<<" canopy folds retired\n";
    const float Wrong=100.f;
    std::memcpy(Bytes.data()+16+offsetof(KoopGeometry::Vertex,UV),&Wrong,sizeof(Wrong));
    assert(!Compact.Form(Input,true) && !Compact.Vertices && !Compact.Indices);
    assert(!Shell.Form(Input) && !Shell.Vertices && !Shell.Indices);
}
