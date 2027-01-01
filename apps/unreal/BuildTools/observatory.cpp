// Use the same opening and projecting beam probes as regional-heritage-detail.mjs.
#include "../Source/KOOPWorld/Public/KoopReliefLevels.h"
#include "../Source/KOOPWorldEditor/KoopObservatory.h"
#include <cassert>
#include <cstring>
#include <fstream>
#include <iostream>
#include <iterator>

using namespace KoopGate;
static_assert(KoopSurfaces::HasRaster(KoopSurfaces::EFinish::Observatory));

template<class Reader>
static double Ray(const Reader& Mesh,int Axis,double Offset,double Height)
{
    double Closest=-1000.;
    const int Across=1-Axis;
    const double Sign=Axis ? 1. : -1.;
    for (Id I=0;I<Mesh.Indices;I+=3)
    {
        const auto A=Position(Mesh.At(Mesh.Index(I)));
        const auto B=Delta(Position(Mesh.At(Mesh.Index(I+1))),A);
        const auto C=Delta(Position(Mesh.At(Mesh.Index(I+2))),A);
        const double Area=B[Across]*C[2]-C[Across]*B[2];
        if (std::abs(Area)<1.e-8 || Cross(C,B)[Axis]*Sign<=0.) continue;
        const double X=Offset-A[Across],Y=Height-A[2];
        const double S=(X*C[2]-Y*C[Across])/Area,T=(Y*B[Across]-X*B[2])/Area;
        if (S>=0. && T>=0. && S+T<=1.)
            Closest=std::max(Closest,Sign*(A[Axis]+S*B[Axis]+T*C[Axis]));
    }
    return Closest;
}

template<class Reader>
static void Opening(const Reader& Mesh)
{
    const double Recess=Ray(Mesh,0,10.,450.);
    assert(Recess>50. && Recess<110.);
    assert(Ray(Mesh,0,10.,380.)>150. && Ray(Mesh,0,10.,510.)>140.);
    for (int Course:{19,25})
    {
        const double End=Ray(Mesh,1,-58.5,47.+805.*(Course-.5)/27.);
        assert(End>146. && End<169.);
    }
}

static void Inspect(const KoopGeometry::View& Source,bool Street)
{
    Observatory Model;
    assert(Model.Form(Source,Street));
    assert(Model.Retained==222u*3 && Model.EndOfCourses==(Street ? 97238u : 860334u)*3);
    assert(Model.Indices==(Street ? 135806u : 1143710u)*3);
    for (Id I=0;I<Model.Indices;++I) assert(Model.Index(I)<Model.Vertices);
    Opening(Model);
    // Coverage is baked into the existing spare UV pair, including at
    // the coarser sampling density. No second texture or ambient clock.
    double Film=0.,Iron=0.,Base=0.,Crown=0.;
    Id Marked=0,Low=0,High=0,Patches=0,Streaks=0;
    for (Id I=0;I<Model.Vertices;++I)
    {
        const auto& P=Model.At(I);
        const double A=P.Tags[0],B=P.Tags[1];
        if (P.UV[0]==0.)
        {
            assert(A==0. && B==0.);
            continue;
        }
        assert(A>0. && A<=1. && B>=0. && B<=1.);
        ++Marked;
        Film+=A;
        Iron+=B;
        if (A>.67) ++Patches;
        if (B>.71) ++Streaks;
        if (P.P[2]<22.f) {++Low; Base+=A;}
        if (P.P[2]>400.f) {++High; Crown+=A;}
    }
    assert(Marked==Model.Vertices-444u && Low && High);
    assert(std::abs(Film/Marked-.505)<.008 && std::abs(Iron/Marked-.5)<.008);
    assert(Patches>Marked/20 && Patches<Marked/9 && Streaks>Marked/40 && Streaks<Marked/10);
    assert(Base/Low>Crown/High+.1);


    // Preserve the order and colour of every untouched triangle.
    Id Original=0;
    for (Id I=0;I<Model.Retained;I+=3)
    {
        for (;;)
        {
            assert(Original<Source.Indices);
            Id J=0;
            for (;J<3;++J)
            {
                const auto P=Source.At(Source.Index(Original+J));
                if (std::memcmp(&P,&Model.At(Model.Index(I+J)),sizeof(P))) break;
            }
            Original+=3;
            if (J==3) break;
        }
    }

    // Every interior edge is met in reverse order, including the lateral
    // joints around the axis. Only the window interrupts a circular band.
    std::map<std::pair<Vec,Vec>,bool> Borders;
    // All 34 dressed pieces are closed. Each rounded corner has the
    // same normal on both sides of a UV seam, even on the street model.
    std::map<Vec,Vec> Smooth;
    std::map<std::pair<Vec,Vec>,bool> Shell;
    for (Id I=Model.Retained;I<Model.Indices;I+=3)
    {
        auto At=[&](Id J)->const Point& {return Model.At(Model.Index(I+J));};
        const Vec A=Position(At(0)),B=Position(At(1)),C=Position(At(2));
        const Vec Face=Cross(Delta(C,A),Delta(B,A));
        const bool Dressed=I>=Model.EndOfCourses;
        auto& Pairs=Dressed ? Shell : Borders;
        assert(Length(Face)>(Dressed ? .07 : .13));
        assert(Dot(Unit(Face),Unit(Add(Add(Normal(At(0)),Normal(At(1))),Normal(At(2)))))>(Dressed ? .81 : .97));
        auto UV=[&](Id J){return Vec{At(J).UV[0],At(J).UV[1],0.};};
        assert(Length(Cross(Delta(UV(1),UV(0)),Delta(UV(2),UV(0))))>.22);
        for (Id J=0;J<3;++J)
        {
            const auto& P=At(J);
            assert(std::abs(Length(Normal(P))-1.)<.001);
            assert(P.UV[0]>1 && P.UV[1]>1 && P.Tags[0]>0 && P.Tags[0]<=1);
            const Vec Start=Position(P),End=Position(At((J+1)%3));
            if (Dressed)
            {
                assert(Start[2]>=0. && Start[2]<=917.);
                assert(std::max(std::abs(Start[0]),std::abs(Start[1]))<=272.);
                assert(Smooth.emplace(Start,Normal(P)).first->second==Normal(P));
            }
            const auto Edge=Pairs.emplace(std::minmax(Start,End),Start<End);
            if (!Edge.second)
            {
                assert(Edge.first->second!=(Start<End));
                Pairs.erase(Edge.first);
            }
        }
    }
    assert(Shell.empty());
    assert(Smooth.size()==(Model.Indices-Model.EndOfCourses)/6+34*2);
    Id Left=0,Right=0;
    for (const auto& Item:Borders)
    {
        const auto& Ends=Item.first;
        if (Ends.first[2]==Ends.second[2]) continue;
        for (Vec P:{Ends.first,Ends.second})
        {
            assert(P[2]>404.7 && P[2]<494.3 && P[0]<-154. && P[0]>-165.);
            assert(std::abs(P[1])>35. && std::abs(P[1])<38.);
        }
        if (Ends.first[1]<0) ++Left;
        else ++Right;
    }
    assert(Left==Right && Left==3u*(Street ? 6u : 18u));
    assert(Borders.size()-Left-Right==2u*362u*(Street ? 11u : 36u));
    std::cout<<"Cheomseongdae "<<(Street ? "street " : "near ")<<Model.Indices/3<<" triangles\n";
}

int main()
{
    std::ifstream Input("gyeongju-cheomseongdae.kwm",std::ios::binary);
    std::vector<unsigned char> Bytes{std::istreambuf_iterator<char>(Input),std::istreambuf_iterator<char>()};
    KoopGeometry::View Source;
    assert(Source.Open(Bytes.data(),Bytes.size()));
    Opening(Source);
    Inspect(Source,false);
    Inspect(Source,true);

    // Refuse to reuse a channel occupied by future artwork or a broken joint.
    Observatory Model;
    auto P=Source.At(0);
    P.UV[0]=1;
    std::memcpy(Bytes.data()+16,&P,sizeof(P));
    assert(!Model.Form(Source,true) && !Model.Vertices && !Model.Indices);
    P.UV[0]=0;
    P.Tags[0]=.5f;
    std::memcpy(Bytes.data()+16,&P,sizeof(P));
    assert(!Model.Form(Source) && !Model.Indices);
    P.Tags[0]=0;
    std::memcpy(Bytes.data()+16,&P,sizeof(P));
    Id Changed=0;
    for (Id I=0;I<Source.Vertices;++I)
    {
        P=Source.At(I);
        if (P.P[2]<180 || P.P[2]>198) continue;
        P.P[1]+=1.f;
        std::memcpy(Bytes.data()+16+I*sizeof(P),&P,sizeof(P));
        ++Changed;
        break;
    }
    assert(Changed && !Model.Form(Source) && !Model.Vertices && !Model.Indices);
}
