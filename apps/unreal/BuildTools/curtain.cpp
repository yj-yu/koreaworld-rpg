#include "../Source/KOOPWorldEditor/KoopJamsilCurtain.h"
#include <cassert>
#include <fstream>
#include <iostream>
#include <iterator>

using namespace KoopJamsil;

static std::vector<std::uint8_t> Read(const char* Name)
{
    std::ifstream F(Name,std::ios::binary);
    assert(F);
    return {(std::istreambuf_iterator<char>(F)),{}};
}

using Key=std::uint64_t;
static Key Grid(Vec& P)
{
    Key Code=0;
    for (auto& X:P)
    {
        X=std::round(16.*X);
        assert(X>-1048576 && X<1048576);
        Code=(Code<<21u)|Key(X+1048576.);
        X/=16.;
    }
    return Code;
}

static void CheckWall(const Source& Mesh,const Curtain& Wall,bool Compact=false)
{
    assert(Wall.Bays==15360 && Wall.Vents==440 && Wall.Blades==(Compact?0u:8800u));
    assert(Wall.Rooms==3166 && Wall.Shades==972);
    assert(Wall.Unchanged==584 && Wall.Indices/3<1900000 && Wall.Vertices<2900000);
    if (Compact) assert(Wall.Indices/3==31304 && Wall.Vertices<63000);
    Id Original=0;
    for (Id J=0;J<Mesh.Indices;++J)
    {
        const auto P=Mesh.At(Mesh.Index(J));
        if (P.UV[1]*1024<840.95) continue;
        const auto& V=Wall.At(Wall.Index(Original++));
        assert(!std::memcmp(&P,&V,sizeof(P)));
    }
    assert(Original==Wall.Unchanged*3);

    // Weld by position across hard edges, including the split at floor 60.
    // Retain edge direction to catch doubled or inside-out seams.
    std::vector<std::pair<Key,Key>> Edges;
    Edges.reserve(Wall.Indices);
    Id Lit=0,Cloth=0,Air=0;
    double Coverage=0;
    for (Id J=Original;J<Wall.Indices;J+=3)
    {
        Vec P[3],N[3];
        int Code=-1;
        double U[3],V[3];
        for (Id K=0;K<3;++K)
        {
            const Id I=Wall.Index(J+K);
            assert(I<Wall.Vertices);
            const Point& A=Wall.At(I);
            P[K]=Position(A);N[K]=Normal(A);
            U[K]=A.UV[0]*1024.;V[K]=A.UV[1]*1024.;
            assert(U[K]>=0 && U[K]<=1024 && V[K]>=0 && V[K]<=840.02);
            assert(std::abs(Length(N[K])-1)<.00001);
            if (Compact)
            {
                const int Tag=int(std::floor((.5-A.Tags[1])/16.));
                const double X=A.Tags[0]-2.,Y=-A.Tags[1]-16.*Tag;
                assert(std::min(std::abs(X),std::abs(X-8.))<.001);
                assert(std::min(std::abs(Y),std::abs(Y-14.))<.001);
                assert(std::abs(std::remainder(U[K]-X,8.))<.01);
                assert(std::abs(std::remainder(V[K]-Y,14.))<.01);
                if (!K) Code=Tag;
                assert(Tag==Code && Tag>=-2 && Tag<=4 && Tag!=1);
                if (Tag==-1) ++Air;
                if (Tag>=0) ++Lit;
                if (Tag>0) ++Cloth;
            }
            else if (A.Tags[0]<0.f)
            {
                const float Rows=std::floor(-A.Tags[1]/16.f);
                assert(std::abs(std::fmod(U[K],8.)+A.Tags[0]+1.)<.0001);
                assert(std::abs(std::fmod(V[K],14.)+A.Tags[1]+16.*Rows)<.0001);
                assert(Rows==0.f || Rows==2.f || Rows==3.f || Rows==4.f);
                ++Lit;
                if (Rows>0.f) ++Cloth;
            }
            else assert((!A.Tags[0] && !A.Tags[1]) || (A.Tags[0]+A.Tags[1]==1.f));
        }
        const double Area=(U[2]-U[0])*(V[1]-V[0])-(U[1]-U[0])*(V[2]-V[0]);
        assert(Area>.0001);
        Coverage+=.5*Area;
        for (int Pass=0;Pass<2;++Pass)
        {
            if (Pass)
            {
                const Key A=Grid(P[0]),B=Grid(P[1]),C=Grid(P[2]);
                Edges.emplace_back(A,B);Edges.emplace_back(B,C);Edges.emplace_back(C,A);
            }
            const auto Crossed=Cross(Delta(P[2],P[0]),Delta(P[1],P[0]));
            assert(Length(Crossed)>1.);
            const auto FaceNormal=Unit(Crossed);
            for (const auto& Direction:N) assert(Dot(FaceNormal,Direction)>.7);
        }
    }
    const Id Count=Compact?6:12;
    assert(Lit==Wall.Rooms*Count && Cloth==Wall.Shades*Count);
    assert(Air==(Compact?6*Wall.Vents:0));
    assert(std::abs(Coverage-2.*1024*840)<20.);
    const auto Ordered=[](const auto& E){return std::minmax(E.first,E.second);};
    std::sort(Edges.begin(),Edges.end(),[&](const auto& A,const auto& B){return Ordered(A)<Ordered(B);});
    std::size_t Open=0;
    for (std::size_t I=0;I<Edges.size();)
    {
        const auto& E=Edges[I++];
        if (I==Edges.size() || Ordered(Edges[I])!=Ordered(E)) {++Open;continue;}
        const auto& Other=Edges[I++];
        assert(Other.first==E.second && Other.second==E.first);
        assert(I==Edges.size() || Ordered(Edges[I])!=Ordered(E));
    }
    // Two wings. Two cuts per floor at both ends and two across each
    // bay at roof and lobby. All the other edges are internal.
    assert(Open==2*(2*120+2*64)*(Compact?1:2));
    std::cout<<"[PASS] Jamsil curtain "<<Wall.Bays<<" bays, "<<Wall.Blades<<" louvre blades, "
             <<Wall.Indices/3<<" triangles, "<<Open<<" outline edges"<<std::endl;
}

int main()
{
    auto Input=Read("curtain.kwm"),Atlas=Read("curtain.kwt");
    Source Mesh;
    const auto Lights=Read("curtainglow.kwt");
    KoopTexture::View Day,Night;
    assert(Night.Open(Lights.data(),Lights.size()));
    assert(Mesh.Open(Input.data(),Input.size()) && Day.Open(Atlas.data(),Atlas.size()));
    Curtain Wall;
    assert(Wall.Form(Mesh,Day,Night));
    CheckWall(Mesh,Wall);
    Curtain Raster;
    assert(Raster.Form(Mesh,Day,Night,true));
    CheckWall(Mesh,Raster,true);

    // Reject a moved UV, duplicate triangle, incompatible map or missing input.
    Curtain Bad;
    assert(!Bad.Form({},Day,Night) && !Bad.Form(Mesh,{},Night));
    assert(!Bad.Form(Mesh,Day,{}));
    auto Changed=Day;Changed.WrapT=1;
    assert(!Bad.Form(Mesh,Changed,Night));
    const auto At=16+sizeof(Point)*Mesh.Index(0)+offsetof(Point,UV);
    float Offset=.003f;
    const auto Keep=Mesh.At(Mesh.Index(0));
    std::memcpy(Input.data()+At,&Offset,4);
    assert(!Bad.Form(Mesh,Day,Night));
    std::memcpy(Input.data()+At,Keep.UV,4);
    const auto Start=16+Mesh.Vertices*sizeof(Point);
    std::memcpy(Input.data()+Start+12,Input.data()+Start,12);
    assert(!Bad.Form(Mesh,Day,Night));
    return 0;
}
