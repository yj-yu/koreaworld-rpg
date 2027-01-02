#include "KoopBlocks.h"
#include <array>
#include <cassert>
#include <cstdio>
#include <cstdlib>
#include <fstream>
#include <iterator>

using U=std::uint32_t;
using B=std::uint8_t;
using V=KoopGeometry::Vertex;
using Mesh=KoopGeometry::View;
using Kind=KoopLive::Surface;
using Face=std::array<U,3>;

static std::vector<B> Quads()
{
    std::vector<V> Vertices;
    std::vector<U> Indices;
    for (int Y=-4;Y<4;Y++)
        for (int X=-4;X<4;X++)
            for (int J=0;J<50;J++)
            {
                const U Base=U(Vertices.size());
                for (U K=0;K<4;K++)
                {
                    V P{};
                    P.P[0]=float(X*12500+int(K%2)*12+J*180);
                    P.P[1]=float(Y*12500+int(K/2)*15+10);
                    P.P[2]=float(J*2);
                    P.UV[0]=float(Base);
                    P.Tags[0]=32.f;
                    P.Colour[K]=1.f;
                    Vertices.push_back(P);
                }
                for (U ID:{0,1,2,2,1,3}) Indices.push_back(Base+ID);
            }
    const U Header[]={0x314D574Bu,U(Vertices.size()),U(Indices.size()),14};
    std::vector<B> Data(16+sizeof(V)*Vertices.size()+4*Indices.size());
    std::memcpy(Data.data(),Header,16);
    std::memcpy(Data.data()+16,Vertices.data(),Vertices.size()*sizeof(V));
    std::memcpy(Data.data()+16+Vertices.size()*sizeof(V),Indices.data(),Indices.size()*4);
    return Data;
}

static U Made=0,Triangles=0,Original=0,Copies=0;
static std::size_t Compare(const Mesh& M,int Size)
{
    const auto Cells=KoopBlocks::Partition(M,Size);
    if (Cells.empty()) return 0;
    std::vector<Face> A,Built;
    for (U I=0;I<M.Indices;I+=3) A.push_back({M.Index(I),M.Index(I+1),M.Index(I+2)});
    U NV=0;
    for (const auto& Cell:Cells)
    {
        NV+=U(Cell.Source.size());
        assert(!Cell.Source.empty() && !Cell.Indices.empty() && Cell.Indices.size()%3==0);
        for (U I=0;I<Cell.Indices.size();I+=3)
        {
            double X=0,Y=0;
            Face T{};
            for (int J=0;J<3;J++)
            {
                const U Index=Cell.Indices[I+J];
                assert(Index<Cell.Source.size());
                const U P=Cell.Source[Index];
                assert(P<M.Vertices);
                T[J]=P;
                const V Point=M.At(P);
                X+=Point.P[0]; Y+=Point.P[1];
            }
            assert(std::floor(X/(300*Size))==Cell.North && std::floor(Y/(300*Size))==Cell.East);
            Built.push_back(T);
        }
    }
    std::sort(A.begin(),A.end()); std::sort(Built.begin(),Built.end());
    assert(A==Built);
    assert(NV<=M.Vertices+M.Vertices/10);
    Made++; Triangles+=M.Indices/3; Original+=M.Vertices; Copies+=NV;
    return Cells.size();
}

int main(int argc,char** argv)
{
    auto Data=Quads();
    Mesh M;
    assert(M.Open(Data.data(),Data.size()));
    assert(KoopBlocks::Eligible(Kind::Road,M) && KoopBlocks::Eligible(Kind::Model,M));
    assert(!KoopBlocks::Eligible(Kind::Terrain,M) && !KoopBlocks::Eligible(Kind::Water,M));
    assert(Compare(M,125)==64 && Compare(M,250)==16 && Compare(M,1)==0);
    const float Wire=61.f;
    std::memcpy(Data.data()+16+sizeof(V)+offsetof(V,Tags),&Wire,4);
    assert(!KoopBlocks::Eligible(Kind::Model,M));
    const float Outside=1.e30f;
    std::memcpy(Data.data()+16,&Outside,4);
    assert(Compare(M,125)==0);
    assert(!M.Open(Data.data(),Data.size()-1));
    assert(Compare(M,125)==0);
    Made=Triangles=Original=Copies=0;
    assert((argc-1)%3==0);
    for (int I=1;I<argc;I+=3)
    {
        std::ifstream F(argv[I],std::ios::binary);
        assert(F);
        const std::vector<B> Bytes{std::istreambuf_iterator<char>(F),std::istreambuf_iterator<char>()};
        KoopLive::Tile Tile;
        assert(Tile.Open(Bytes.data(),Bytes.size(),std::atoi(argv[I+1]),std::atoi(argv[I+2])));
        Tile.Each([](Kind Type,const Mesh& Surface)
        {
            if (!KoopBlocks::Eligible(Type,Surface)) return;
            Compare(Surface,125);
            Compare(Surface,250);
        });
    }
    if (argc>1) assert(Made && Triangles && Copies && Original);
    std::printf("Sections %u triangles %u vertices %u -> %u across both sizes\n",Made,Triangles,Original,Copies);
}
