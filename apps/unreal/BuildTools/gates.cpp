// Use the web exports, including the rotated UVs at Sungnyemun.
#include "../Source/KOOPWorldEditor/KoopGateRelief.h"
#include "../Source/KOOPWorldEditor/KoopGateTiles.h"
#include <cassert>
#include <fstream>
#include <iostream>
#include <iterator>
#include <string>

static std::vector<std::uint8_t> Read(const std::string& File)
{
    std::ifstream Bytes(File,std::ios::binary);
    return {std::istreambuf_iterator<char>(Bytes),{}};
}

static void TabletTest(const std::string& Site,int Width)
{
    using namespace KoopGate;
    auto Data=Read(Site+".kwm"),Paper=Read(Site+".kwt");
    KoopGeometry::View Source;
    KoopTexture::View Atlas;
    assert(Source.Open(Data.data(),Data.size()));
    assert(Atlas.Open(Paper.data(),Paper.size()));
    Tablet Model;
    assert(Model.Form(Source,Atlas));
    assert(Model.Vertices>40000 && Model.Indices%3==0 && Model.Indices<Id(Width*162*24));
    const Vec A=Position(Source.At(0));
    const Vec E=Delta(Position(Source.At(1)),A);
    const Vec V=Delta(Position(Source.At(3)),A);
    const Vec N=Unit(Cross(V,E));
    int Ink=0,Flat=0,Frame=0;
    for (Id I=0;I<Model.Vertices;++I)
    {
        const Point& P=Model.At(I);
        const Vec Q=Delta(Position(P),A);
        const double U=Dot(E,Q)/Dot(E,E),H=Dot(V,Q)/Dot(V,V),Lift=Dot(N,Q);
        assert(Lift>=-.001 && Lift<=1.5);
        assert(std::abs(Length(Normal(P))-1.)<1.e-5 && Dot(Normal(P),N)>.29);
        assert(P.Tags[0]>=0 && P.Tags[0]<=1);
        assert(P.Tags[1]>=(Width==506 ? 2 : 0) && P.Tags[1]<=(Width==506 ? 3 : 1));
        for (float C:P.Colour) assert(C>=0 && C<=1);
        const double X=P.UV[0]*1024.-3,Y=P.UV[1]*1024.-259;
        assert(X>=0 && X<=Width && Y>=0 && Y<=162);
        assert(std::abs(X/Width-(Width==328 ? 1.-H : U))<.00002);
        assert(std::abs(Y/162.-(Width==328 ? 1.-U : 1.-H))<.00002);
        if (X==0 || X==Width || Y==0 || Y==162)
        {
            assert(std::abs(Lift)<.001);
            ++Frame;
        }
        if (P.Tags[0]>.95 && Lift>1.) ++Ink;
        if (P.Tags[0]<.01 && Lift<.01) ++Flat;
    }
    assert(Ink>1000 && Flat>1000 && Frame==4*(Width+162));
    double Area=0;
    for (Id I=0;I<Model.Indices;I+=3)
    {
        for (int K=0;K<3;++K) assert(Model.Index(I+K)<Model.Vertices);
        const auto& P=Model.At(Model.Index(I));
        const auto& Q=Model.At(Model.Index(I+1));
        const auto& R=Model.At(Model.Index(I+2));
        const Vec Face=Cross(Delta(Position(R),Position(P)),Delta(Position(Q),Position(P)));
        assert(Dot(N,Face)>0. && Dot(Face,Add(Add(Normal(P),Normal(Q)),Normal(R)))>0.);
        const double D=(Q.UV[1]-P.UV[1])*(R.UV[0]-P.UV[0])-(Q.UV[0]-P.UV[0])*(R.UV[1]-P.UV[1]);
        assert(D>0.);
        Area+=D*524288.;
    }
    assert(Area==Width*162);
    std::cout<<Site<<": "<<Model.Vertices<<" vertices, "<<Model.Indices/3<<" triangles, "<<Area<<" texels\n";
    const auto Other=Read((Width==506 ? "sungnyemun" : "gwanghwamun-gate")+std::string(".kwt"));
    KoopTexture::View Wrong;
    assert(Wrong.Open(Other.data(),Other.size()));
    assert(!Model.Form(Source,Wrong) && !Model.Vertices && !Model.Indices);
    std::fill(Paper.begin()+24,Paper.end(),255);
    assert(!Model.Form(Source,Atlas));
    assert(!Model.Form({},Atlas));
}

static void RoofTest(const std::string& Site,int Ends,int Laps)
{
    using namespace KoopGate;
    auto Data=Read(Site+"-roof.kwm"),Paper=Read(Site+".kwt");
    KoopGeometry::View Source;
    KoopTexture::View Atlas;
    assert(Source.Open(Data.data(),Data.size()));
    assert(Atlas.Open(Paper.data(),Paper.size()));
    Roof Model;
    assert(Model.Form(Source,Atlas));
    assert(Model.Vertices<1200000 && Model.Indices%3==0 && Model.Indices<6000000);
    int Centre=0,Caps=0,Sides=0,Bed=0;
    std::map<Vec,int> Seams;
    for (Id I=0;I<Model.Vertices;++I)
    {
        const auto& P=Model.At(I);
        const double U=P.Tags[0],V=P.Tags[1];
        assert(std::abs(Length(Normal(P))-1.)<.001);
        assert(P.UV[0]>=0.f && P.UV[0]<=1.f && P.UV[1]>=0.f && P.UV[1]<=1.f);
        if (U==0.) {++Sides;continue;}
        if (U>248.)
        {
            if (U==256. && V==0.) ++Centre;
            continue;
        }
        assert(V>=0 && V<=Laps);
        if (U>=120.)
        {
            assert(std::abs(1024.*P.UV[0]-144.)<=4.01 && std::abs(1024.*P.UV[1]-750.)<=4.01);
            ++Caps;
            continue;
        }
        ++Bed;
        // The two charts at every hip and the neighbouring strips in
        // each chart must use exactly the same points on their border.
        if (V>0 && V<Laps && (std::abs(1024.*P.UV[0]-(Laps==20 ? 451. : 515.))<.12 ||
            std::abs(1024.*P.UV[0]-(Laps==20 ? 701. : 1021.))<.12)) ++Seams[Position(P)];
    }
    assert(Centre==Ends && Bed>100000 && Caps>200000 && Sides>1000);
    assert(Seams.size()>2000);
    for (const auto& Edge:Seams) assert(Edge.second%2==0);
    for (Id I=0;I<Model.Indices;I+=3)
    {
        for (Id K=0;K<3;++K) assert(Model.Index(I+K)<Model.Vertices);
        const auto& P=Model.At(Model.Index(I));
        if (P.Tags[0]==0) continue;
        const auto& Q=Model.At(Model.Index(I+1));
        const auto& R=Model.At(Model.Index(I+2));
        const Vec Face=Cross(Delta(Position(R),Position(P)),Delta(Position(Q),Position(P)));
        assert(Length(Face)>.00001);
        if (P.Tags[0]<248.) assert(Face[2]>=0.);
        assert(Dot(Unit(Face),Unit(Add(Add(Normal(P),Normal(Q)),Normal(R))))>.61);
    }
    std::cout<<Site<<" roof "<<Model.Vertices<<" vertices, "<<Model.Indices/3<<" triangles, "
             <<Seams.size()<<" shared points, "<<Centre<<" ends\n";
    Paper[24+4*(744*1024+138)]^=1;
    assert(!Model.Form(Source,Atlas) && !Model.Vertices && !Model.Indices);
    std::fill(Paper.begin()+24,Paper.end(),255);
    assert(!Model.Form(Source,Atlas));
    assert(!Model.Form({},Atlas));
}

int main()
{
    TabletTest("gwanghwamun-gate",506);
    TabletTest("sungnyemun",328);
    TabletTest("heunginjimun",162);
    RoofTest("gwanghwamun-gate",520,20);
    RoofTest("sungnyemun",456,14);
    RoofTest("heunginjimun",456,14);
}
