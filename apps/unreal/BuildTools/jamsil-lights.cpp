#include "../Source/KOOPWorldEditor/KoopJamsilLights.h"
#include <cassert>
#include <fstream>
#include <iostream>
#include <iterator>

using namespace KoopJamsilSteel;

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

static void Check(const Source& Mesh,const Lights& Layout,const Crown& Shell)
{
    assert(Shell.Unchanged==1856 && Shell.Panes==3034 && Shell.Indices/3<110000);

    // Keep the podium, leading shaft lines, bridge and aviation lights intact.
    Id Original=0;
    for (Id I=0;I<Mesh.Indices;++I) if (!Layout.Changed[I/3])
    {
        const auto P=Mesh.At(Mesh.Index(I));
        assert(!std::memcmp(&P,&Shell.At(Shell.Index(Original++)),sizeof(P)));
    }
    assert(Original==Shell.Unchanged*3);
    double Atlas=0.,Covered=0.;
    for (const auto& S:Layout.Strips)
        Atlas+=(S.Paint.UV[0]-S.U)*(S.Paint.UV[1]-S.V);

    std::vector<std::pair<Key,Key>> Edges;
    Id Clear=0,Flat=0,Cells=0;
    for (Id I=Original;I<Shell.Indices;I+=3)
    {
        Vec P[3],N[3];
        double U[3],V[3],X[3],Y[3];
        for (Id K=0;K<3;++K)
        {
            const auto J=Shell.Index(I+K);
            assert(J<Shell.Vertices);
            const auto& A=Shell.At(J);
            P[K]=Position(A);N[K]=Normal(A);
            assert(std::abs(Length(N[K])-1.)<.00001);
            U[K]=A.UV[0];V[K]=A.UV[1];
            X[K]=A.Tags[0];Y[K]=A.Tags[1];
            assert(U[K]>=0. && U[K]<=1. && V[K]>=0. && V[K]<=1.);
            if (X[0]>=2.)
            {
                assert(X[K]>=2. && X[K]<=16. && (Y[K]==0. || Y[K]==20.));
            }
            else assert((X[K]==.5 || X[K]==1.) && X[0]==X[K] && !Y[K]);
        }
        if (X[0]>=2.)
        {
            ++Clear;
            const double GridArea=(X[1]-X[0])*(Y[2]-Y[0])-(Y[1]-Y[0])*(X[2]-X[0]);
            assert(GridArea>=140. && GridArea<=280.);
            Cells+=Id(.5*GridArea);
            const double Area=(U[1]-U[0])*(V[2]-V[0])-(V[1]-V[0])*(U[2]-U[0]);
            assert(Area>=0.);
            if (!Area)
            {
                for (Id K=0;K<3;++K) assert(std::abs(U[K]*256.-96.)<.01 && std::abs(V[K]*128.-112.)<.01);
                ++Flat;
            }
            Covered+=Area*.5;
        }
        for (int Pass=0;Pass<2;++Pass)
        {
            if (Pass)
            {
                const Key A=Grid(P[0]),B=Grid(P[1]),C=Grid(P[2]);
                Edges.emplace_back(A,B);Edges.emplace_back(B,C);Edges.emplace_back(C,A);
            }
            const auto W=Cross(Delta(P[2],P[0]),Delta(P[1],P[0]));
            assert(Length(W)>10.);
            for (const auto& Direction:N) assert(Dot(Unit(W),Direction)>.96);
        }
    }
    // The lens material compensates for the exact area of lip and seal.
    assert(Clear==2*Shell.Panes && Flat==376 && Cells==621500);
    assert(std::abs(Covered/Atlas-.924*.968)<.00001);
    const auto Ordered=[](const auto& E){return std::minmax(E.first,E.second);};
    std::sort(Edges.begin(),Edges.end(),[&](const auto& A,const auto& B){return Ordered(A)<Ordered(B);});
    assert(Edges.size()%2==0);
    for (std::size_t I=0;I<Edges.size();I+=2)
    {
        const auto& A=Edges[I];const auto& B=Edges[I+1];
        assert(A.first==B.second && A.second==B.first);
        assert(I+2==Edges.size() || Ordered(Edges[I+2])!=Ordered(A));
    }
    std::cout<<"[PASS] Jamsil lenses "<<Clear/2<<" panes, "<<Flat/2<<" edge panes, "
             <<Cells<<" optics and "<<Layout.Columns<<" continuous housings, "
             <<Shell.Indices/3<<" triangles"<<std::endl;
}

int main()
{
    auto Input=Read("crown.kwm");
    Source Mesh;
    assert(Mesh.Open(Input.data(),Input.size()));
    Lights Layout;
    assert(Layout.Find(Mesh));
    Crown Shell,Raster;
    assert(Shell.Form(Mesh) && Raster.Form(Mesh,true));
    Check(Mesh,Layout,Shell);
    Check(Mesh,Layout,Raster);
    assert(Raster.Indices/3==50664);
    Id I=0;
    for (Id J=0;J<Shell.Vertices;++J)
    {
        const auto& P=Shell.At(J);
        if (P.Tags[0]<2.f) continue;
        while (I<Raster.Vertices && Raster.At(I).Tags[0]<2.f) ++I;
        assert(I<Raster.Vertices && !std::memcmp(&P,&Raster.At(I),sizeof(P)));
        ++I;
    }
    assert(I==Raster.Vertices);
    assert(!Shell.Form({}));
    const float Offset=.03f;
    const auto Start=16+Mesh.Vertices*sizeof(Point);
    Id J=0;
    while (!Layout.Changed[J/3]) J+=3;
    const auto Byte=16+Mesh.Index(J)*sizeof(Point)+offsetof(Point,UV);
    const auto Keep=Mesh.At(Mesh.Index(J));
    std::memcpy(Input.data()+Byte,&Offset,4);
    assert(!Shell.Form(Mesh));
    std::memcpy(Input.data()+Byte,Keep.UV,4);
    std::memcpy(Input.data()+Start+J*4,Input.data()+Start+(J+3)*4,12);
    assert(!Shell.Form(Mesh));
    return 0;
}
