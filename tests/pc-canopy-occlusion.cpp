#include "KoopCanopyOcclusion.h"
#include <cassert>
#include <chrono>
#include <cstdio>
#include <cstdlib>
#include <fstream>
#include <memory>

using namespace KoopCanopy;
using Mesh=KoopGeometry::View;
using Vertex=KoopGeometry::Vertex;
using Kind=KoopLive::Surface;
using Byte=std::uint8_t;
using U32=std::uint32_t;
using Texture=std::array<Byte,PixelBytes>;
using Clock=std::chrono::steady_clock;
static double Micros(Clock::time_point Start)
{
    return std::chrono::duration<double,std::micro>(Clock::now()-Start).count();
}

static Vertex Pt(float East,float South,float H,float Tag=0)
{
    Vertex V{};
    V.P[0]=-South*100;V.P[1]=East*100;V.P[2]=H*100;
    V.Tags[0]=Tag;
    return V;
}
static void MeshOf(Field& F,Kind K,const std::vector<Vertex>& V,const std::vector<U32>& Idx)
{
    std::vector<Byte> Bytes(16+V.size()*56+Idx.size()*4);
    const U32 Values[]={U32(V.size()),U32(Idx.size()),14};
    std::memcpy(Bytes.data(),"KWM1",4);
    std::memcpy(Bytes.data()+4,Values,12);
    std::memcpy(Bytes.data()+16,V.data(),V.size()*56);
    std::memcpy(Bytes.data()+16+V.size()*56,Idx.data(),Idx.size()*4);
    Mesh M;
    assert(M.Open(Bytes.data(),Bytes.size()));
    F.Read(K,M);
}
static void Ground(Field& F,int East=0,int South=0,float Slope=0.f,bool Corrupt=false)
{
    std::vector<Vertex> V;
    std::vector<U32> Index;
    for (int Z=0;Z<=100;++Z) for (int X=0;X<=100;++X)
    {
        V.push_back(Pt(East+10*X,South+10*Z,10*X*Slope));
        if (X==100 || Z==100) continue;
        const U32 A=U32(Z*101+X),B=A+1,C=A+101,D=C+1;
        if ((X+Z)%2) Index.insert(Index.end(),{A,C,B,B,C,D});
        else Index.insert(Index.end(),{A,C,D,A,D,B});
    }
    if (Corrupt) Index[5]=70;
    MeshOf(F,Kind::Terrain,V,Index);
}
static void Deck(Field& F,float E,float S,float HalfWidth,float HalfLength,float H,
    Kind Type=Kind::Road,float Tag=0,bool Back=false)
{
    MeshOf(F,Type,{Pt(E-HalfWidth,S-HalfLength,H,Tag),Pt(E+HalfWidth,S-HalfLength,H,Tag),
        Pt(E+HalfWidth,S+HalfLength,H,Tag),Pt(E-HalfWidth,S+HalfLength,H,Tag)},
        Back?std::vector<U32>{0,2,1,0,3,2}:std::vector<U32>{0,1,2,0,2,3});
}
static void Wall(Field& F,float E,float S,float Height)
{
    MeshOf(F,Kind::Glass,{Pt(E,S-50,0),Pt(E,S+50,0),Pt(E,S+50,Height),Pt(E,S-50,Height)},
        {0,1,2,0,2,3});
}
static int Value(const Texture& T,int E=0,int S=0,int K=2)
{
    return T.at(((S+64)*128+E+64)*4+K);
}

static void Safety()
{
    auto T=std::make_unique<Texture>();
    auto& Out=*T;
    auto Floor=std::make_unique<Field>();
    auto& F=*Floor;
    Source S{&F,0,0};
    Out.fill(255);
    assert(!Build(&S,1,500,500,300,Out.data()));
    assert(std::all_of(Out.begin(),Out.end(),[](Byte B){return B==0;}));
    assert(!Build(&S,1,500,500,300,nullptr));
    assert(!Build(nullptr,1,500,500,300,Out.data()));
    assert(!Build(&S,10,500,500,300,Out.data()));
    assert(!Build(&S,1,500,500,2147483647,Out.data()));
    Ground(F,-1000,0);
    Ground(F,0,0,0,true);
    Deck(F,500,500,50,50,8.f);
    F.Finish();
    assert(!F.Ready() && !Build(&S,1,500,500,300,Out.data()));
}
static void OpenCountry()
{
    for (float Slope:{0.f,.35f})
    {
        Field F;
        Ground(F,0,0,Slope);
        const auto Begin=Clock::now();
        Deck(F,500,500,50,50,180,Kind::Water);
        for (float Tag:{35.f,39.f,41.f,60.f,61.f,62.f,63.f})
            Deck(F,500,500,50,50,190,Kind::Model,Tag);
        if (Slope==0.f) Deck(F,500,500,235,230,.3f);
        F.Finish();
        const double Read=Micros(Begin);
        assert(F.Ready() && F.Bytes()<30000);
        Texture Out;
        const Source S{&F,0,0};
        const auto Start=Clock::now();
        for (int I=0;I<300;++I)
        {
            const int E=500+8*(I%3);
            assert(!Build(&S,1,E,500,int(E*Slope*100+300),Out.data()));
        }
        std::printf("[PASS] open slope %.2f, retained %zu B, obstructions %.3f ms, %.3f us per move\n",
            Slope,F.Bytes(),Read*.001,Micros(Start)/300);
    }
}
static void Shadows()
{
    Field F;
    Ground(F);
    Deck(F,500,500,14,10,6.f);
    Deck(F,500,500,25,20,.2f);
    F.Finish();
    const Source S{&F,0,0};
    Texture A,B;
    assert(Build(&S,1,500,500,300,A.data()));
    assert(Value(A)>145 && Value(A)<235);
    assert(Value(A,30)<30 && Value(A,56)==0);
    assert(Value(A,0,0,0)==48 && Value(A,0,0,1)==108 && Value(A,0,0,3)==255);
    Field Duplicate;
    Ground(Duplicate);
    Deck(Duplicate,500,500,14,10,6.f,Kind::Model,59.f);
    Deck(Duplicate,500,500,14,10,6.f,Kind::Model,59.f,true);
    Duplicate.Finish();
    const Source T{&Duplicate,0,0};
    assert(Build(&T,1,500,500,300,B.data()) && A==B);
    assert(Build(&T,1,508,500,300,B.data()));
    for (int I=0;I<128;++I)
        assert(std::memcmp(A.data()+I*512+32,B.data()+I*512,480)==0);
    assert(Build(&S,1,500,500,1350,B.data()) && Value(B,0,0,3)==128);
    assert(!Build(&S,1,500,500,1500,B.data()) && Value(B,0,0,3)==0);
    assert(!Build(&S,1,500,500,-2000,B.data()));
    assert(!Build(&S,1,100,100,300,B.data()));
    Field Front;
    Ground(Front);Wall(Front,504,500,22);
    Front.Finish();
    const Source U{&Front,0,0};
    assert(Build(&U,1,500,500,300,B.data()));
    assert(Value(B)>=85 && Value(B)<140 && Value(B)>Value(B,-21));
    std::printf("[PASS] deck %.3f, wall %.3f, opposite faces, BGRA, shift and altitude\n",Value(A)/255.,Value(B)/255.);
}
static void Neighbours()
{
    Field West,East;
    Ground(West);Ground(East);
    Deck(West,1006,500,12,17,6.f);
    Wall(East,9,500,15.f);
    West.Finish();East.Finish();
    const Source A[]={{&West,0,0},{&East,1,0}},B[]={{&East,0,0},{&West,-1,0}};
    Texture L,R;
    assert(Build(A,2,1000,500,300,L.data()));
    assert(Build(B,2,0,500,300,R.data()) && L==R);
    assert(Value(L,-1)>128 && Value(L)>128);
    assert(Value(L,-1,0,3)==255 && Value(L,0,0,3)==255);
    assert(Build(A,1,1000,500,300,R.data()));
    assert(Value(R,0,0,3)==0 && Value(R,-1,0,3)<8 && Value(R,-9,0,3)==255);
    assert(!Build(A,1,1400,500,300,R.data()));
    assert(Build(A,2,1000,500,300,R.data()) && L==R);
    const Source Bad[]={{&West,0,0},{&East,0,0}};
    assert(!Build(Bad,2,1000,500,300,R.data()));
    std::puts("[PASS] adjoining owners, long crossing, missing tile, return, stale duplicate");
}

static void Crossings()
{
    Field NW,NE,SW,SE,Sorted;
    // A northbound road and a footway from an adjacent KWR may be
    // emitted ahead of the local DEM in a merged inspection sample.
    Deck(NW,1000,1000,16,55,.22f);
    Deck(NW,1000,1000,16,55,6.5f);
    Ground(NW); Ground(NE); Ground(SW); Ground(SE); Ground(Sorted);
    Deck(Sorted,1000,1000,16,55,6.5f);
    Deck(Sorted,1000,1000,16,55,.22f);
    NW.Finish(); NE.Finish(); SW.Finish(); SE.Finish(); Sorted.Finish();
    const Source A[]={{&NW,0,0},{&NE,1,0},{&SW,0,1},{&SE,1,1}};
    const Source B[]={{&SE,0,0},{&SW,-1,0},{&NE,0,-1},{&Sorted,-1,-1}};
    Texture First,Second;
    assert(Build(A,4,1000,1000,200,First.data()));
    assert(Build(B,4,0,0,200,Second.data()) && First==Second);
    assert(Value(First,-1,-1,0)==52 && Value(First,-1,-1,3)==255);
    assert(Value(First,0,0,3)==255 && Value(First,0,0,0)==52);
    assert(Value(First,-1,0,0)==52 && Value(First,0,-1,0)==52);
    assert(Build(A,3,1000,1000,200,Second.data()));
    assert(Value(Second,0,0,3)==0 && Value(Second,-1,-1,3)<8);
    assert(Value(Second,-3,-3,3)>Value(Second,-1,-1,3));
    assert(Value(Second,-9,-1,3)==255 && Value(Second,-1,-9,3)==255);
    std::puts("[PASS] early neighbour triangles, four-tile crossing and missing diagonal");
}

static void Overpass()
{
    Field Bridge,Reverse;
    Ground(Bridge);
    Ground(Reverse);
    // A lower beam and upper deck from separate mesh sections. Seen
    // under a station, the first ceiling matters to both the rays and
    // the material height guard. Drawing the footway last cannot seal it.
    Deck(Bridge,500,500,9,200,8.f);
    Deck(Bridge,500,500,3,5,4.1f,Kind::Model,59.f);
    Deck(Bridge,500,500,8,40,.25f);
    Deck(Reverse,500,500,8,40,.25f);
    Deck(Reverse,500,500,3,5,4.1f,Kind::Model,59.f,true);
    Deck(Reverse,500,500,9,200,8.f,Kind::Road,0,true);
    Bridge.Finish();Reverse.Finish();
    const Source Left{&Bridge,0,0},Right{&Reverse,0,0};
    Texture A,B;
    assert(Build(&Left,1,500,500,400,A.data()));
    assert(Build(&Right,1,500,500,400,B.data()) && A==B);
    assert(Value(A,0,0,2)>175 && Value(A,0,0,0)==33);
    assert(Value(A,6,0,0)==64 && Value(A,17,0,0)==255);
    assert(Value(A,0,0,2)>Value(A,20,0,2));
    assert(Build(&Left,1,500,500,1000,B.data()));
    for (int I=0;I<PixelBytes;I+=4)
    {
        // Camera height affects G, leaving the static sky unchanged.
        assert(A[I]==B[I] && A[I+2]==B[I+2] && A[I+3]==B[I+3]);
        assert(std::abs((B[I+1]/255.-.5)*40.+10.)<.08);
    }
    std::puts("[PASS] station beam below upper deck, source order, height and clearance");
}

static void Pier()
{
    Field F;
    Ground(F);
    Deck(F,500,500,7,40,7.7f,Kind::Model,59.f);
    MeshOf(F,Kind::Model,{Pt(500.3f,480,0,59),Pt(500.3f,520,0,59),
        Pt(500.3f,520,2.35f,59),Pt(500.3f,480,2.35f,59)},{0,1,2,0,2,3});
    F.Finish();
    Texture T;
    const Source S{&F,0,0};
    assert(Build(&S,1,500,500,300,T.data()));
    assert(Value(T)>196 && Value(T)>Value(T,0,23));
    assert(Value(T,-1,0,0)==61 && Value(T,1,0,0)==61);
    std::puts("[PASS] low pier with a confirmed adjacent deck");
}

int main(int Argc,char** Argv)
{
    if (Argc==1) {Safety();OpenCountry();Shadows();Neighbours();Crossings();Overpass();Pier();return 0;}
    if (Argc!=8) return 2;
    std::ifstream Stream(Argv[1],std::ios::binary|std::ios::ate);
    const auto Len=Stream.tellg();
    if (Len<=0 || Len>512LL*1024*1024) return 3;
    Stream.seekg(0);
    std::vector<Byte> Raw(static_cast<std::size_t>(Len));
    if (!Stream.read(reinterpret_cast<char*>(Raw.data()),Len)) return 4;
    KoopLive::Tile Tile;
    if (!Tile.Open(Raw.data(),Raw.size(),std::atoi(Argv[2]),std::atoi(Argv[3]))) return 5;
    Field F;
    double Read=0;
    Tile.Each([&](Kind K,const Mesh& M)
    {
        const auto Begin=Clock::now();F.Read(K,M);Read+=Micros(Begin);
    });
    const auto End=Clock::now();
    F.Finish();Read+=Micros(End);
    if (!F.Ready()) return 6;
    const Source S{&F,0,0};
    const int X=std::atoi(Argv[4]),Z=std::atoi(Argv[5]),Y=std::atoi(Argv[6]);
    Texture Out;
    int Active=0;
    constexpr int Trials=16;
    const auto Begin=Clock::now();
    for (int I=0;I<Trials;++I)
    {
        if (Build(&S,1,X+8*((Trials-1-I)%4),Z,Y,Out.data())) ++Active;
    }
    std::printf("%.3f %zu %.3f %d\n",Read,F.Bytes(),Micros(Begin)/Trials,Active);
    std::ofstream File(Argv[7],std::ios::binary);
    return File.write(reinterpret_cast<const char*>(Out.data()),Out.size())?0:7;
}
