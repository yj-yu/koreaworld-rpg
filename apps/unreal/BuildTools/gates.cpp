// Use the web exports, including the rotated UVs at Sungnyemun.
#include "../Source/KOOPWorld/Public/KoopReliefLevels.h"
#include "../Source/KOOPWorldEditor/KoopTabletLods.h"
#include "../Source/KOOPWorldEditor/KoopGateTiles.h"
#include "../Source/KOOPWorldEditor/KoopTilePress.h"
#include "../Source/KOOPWorldEditor/KoopGateTimber.h"
#include "../Source/KOOPWorldEditor/KoopGateStone.h"
#include "../Source/KOOPWorldEditor/KoopGranite.h"
#include <cstring>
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

// Check every source half-texel, including thin painted gold leaves.
// The comparison works in the shared UV chart even on the rotated gate.
static void CheckBoard(const KoopGate::Tablet& Full,const KoopGate::StreetTablet& Low,int Width,int Border)
{
    using namespace KoopGate;
    const int Stride=Width*2+1,Last=162*2;
    auto X=[](const Point& P){return int(P.UV[0]*2048)-6;};
    auto Y=[](const Point& P){return int(P.UV[1]*2048)-518;};
    std::vector<Id> Details(Stride*(Last+1),~Id(0));
    std::vector<int> Covered(Details.size());
    for (Id K=0;K<Full.Vertices;++K)
    {
        const auto& P=Full.At(K);
        Details[Y(P)*Stride+X(P)]=K;
    }
    std::map<std::pair<Id,Id>,int> Edges;
    double Colour=0,Bevel=0,Worst=0,Stroke=0,Dark=0,NormalError=0;
    int Seen=0;
    for (Id I=0;I<Low.Indices;I+=3)
    {
        for (Id K=0;K<3;++K)
        {
            const Id A=Low.Index(I+K),B=Low.Index(I+(K+1)%3);
            ++Edges[std::minmax(A,B)];
        }
        const auto& P=Low.At(Low.Index(I));
        const auto& Q=Low.At(Low.Index(I+1));
        const auto& R=Low.At(Low.Index(I+2));
        auto Side=[&](const Point& A,const Point& B,int U,int V)
        {return (Y(B)-Y(A))*(U-X(A))-(X(B)-X(A))*(V-Y(A));};
        const int Area=Side(P,Q,X(R),Y(R));
        assert(Area>0);
        for (int V=std::min({Y(P),Y(Q),Y(R)});V<=std::max({Y(P),Y(Q),Y(R)});++V)
            for (int U=std::min({X(P),X(Q),X(R)});U<=std::max({X(P),X(Q),X(R)});++U)
            {
                const auto K=V*Stride+U;
                const Id Idx=Details[K];
                if (Idx==~Id(0) || Covered[K]) continue;
                const double A=double(Side(Q,R,U,V))/Area,B=double(Side(R,P,U,V))/Area,C=1.-A-B;
                if (A<0. || B<0. || C<0.) continue;
                ++Covered[K];
                const auto& S=Full.At(Idx);
                auto Interpolate=[&](Vec L,Vec M,Vec N){return Add(Add(Add({},L,A),M,B),N,C);};
                const Vec Where=Interpolate(Position(P),Position(Q),Position(R));
                const Vec Facing=Unit(Interpolate(Normal(P),Normal(Q),Normal(R)));
                const double Gap=Length(Delta(Position(S),Where));
                const double Ink=A*P.Tags[0]+B*Q.Tags[0]+C*R.Tags[0];
                const double Diff=std::abs(Ink-S.Tags[0]);
                Worst=std::max(Worst,Gap);
                Stroke=std::max(Stroke,Diff);
                Colour+=Diff;
                Bevel+=Gap;
                NormalError+=1.-Dot(Facing,Normal(S));
                Dark+=int((Ink>.5)!=(S.Tags[0]>.5));
                ++Seen;
            }
    }
    int Open=0;
    for (const auto& Edge:Edges)
    {
        if (Edge.second==2) continue;
        const auto& P=Low.At(Edge.first.first);
        const auto& Q=Low.At(Edge.first.second);
        assert(Edge.second==1 && ((X(P)==X(Q) && (X(P)==0 || X(P)==Stride-1)) ||
                                  (Y(P)==Y(Q) && (Y(P)==0 || Y(P)==Last))));
        ++Open;
    }
    assert(Open==Border && Id(Seen)==Full.Vertices);
    assert(Low.Indices*3<Full.Indices && Low.SourceSize()>.007f && Low.SourceSize()<.024f);
    assert(Colour/Seen<.004 && Stroke<.052 && Worst<.062 && Bevel/Seen<.0032);
    assert(Dark/Seen<.003 && NormalError/Seen<.00033);
    std::cout<<"errors: "<<Width<<" px, ink "<<Colour/Seen<<" max "<<Stroke
             <<" lift "<<Bevel/Seen*10.<<" mm max "<<Worst*10.<<" matches "<<1.-Dark/Seen
             <<" normal "<<1.-NormalError/Seen<<"\n";
}

static void TabletTest(const std::string& Site,int Width,bool Street=false)
{
    using namespace KoopGate;
    auto Data=Read(Site+".kwm"),Paper=Read(Site+".kwt");
    KoopGeometry::View Source;
    KoopTexture::View Atlas;
    assert(Source.Open(Data.data(),Data.size()));
    assert(Atlas.Open(Paper.data(),Paper.size()));
    Tablet High;
    StreetTablet Low;
    assert(High.Form(Source,Atlas));
    assert(!Low.Form({}));
    if (Street) assert(Low.Form(High));
    const Surface& Model=Street ? static_cast<const Surface&>(Low) : High;
    assert(Model.Vertices>7000 && Model.Indices%3==0 && Model.Indices<Id(Width*162*24));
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
    assert(Ink>1000 && Flat>1000);
    if (Street)
    {
        assert(Frame>100 && Frame<=4*(Width+162));
        CheckBoard(High,Low,Width,Frame);
    }
    else assert(Frame==4*(Width+162));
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
    std::cout<<Site<<(Street ? " street tablet " : " tablet ")<<Model.Vertices<<" vertices, "<<Model.Indices/3<<" triangles, "<<Area<<" texels\n";
    const auto Other=Read((Width==506 ? "sungnyemun" : "gwanghwamun-gate")+std::string(".kwt"));
    KoopTexture::View Wrong;
    assert(Wrong.Open(Other.data(),Other.size()));
    assert(!High.Form(Source,Wrong) && !High.Vertices && !High.Indices);
    std::fill(Paper.begin()+24,Paper.end(),255);
    assert(!High.Form(Source,Atlas));
    assert(!High.Form({},Atlas));
}

static void PressTest()
{
    using namespace KoopTilePress;
    Die Tool;
    std::vector<std::uint8_t> Marks(Bytes),Again(Bytes);
    assert(!Tool.Paint(nullptr,Bytes) && !Tool.Paint(Marks.data(),Bytes-1));
    assert(Tool.Paint(Marks.data(),Bytes) && Tool.Paint(Again.data(),Bytes));
    assert(Marks==Again);
    auto At=[&](int X,int Y){return Marks.data()+4*(X+Y*Size);};
    int Scrolls=0,Wings=0,Pits=0;
    for (int Y=1;Y<Size-1;++Y) for (int X=1;X<Size-1;++X)
    {
        const auto* P=At(X,Y);
        if (Y>=256 && (X<142 || X>=370))
        {
            if (P[0]<60 && P[3]<140) ++Pits;
            continue;
        }
        if (P[0]>188 && P[3]>170) ++(Y<256 ? Scrolls : Wings);
        if (!P[3]) continue;
        // BGRA8 contains height, two slope components and pigment.
        // A flipped vertical slope inverts the light on the feathers.
        for (int K=0;K<2;++K)
        {
            const int A=K==0 ? 1 : 0,B=1-A;
            const int Slope=int(At(X-A,Y-B)[0])-int(At(X+A,Y+B)[0]);
            if (std::abs(Slope)>2) assert((int(P[2-K])*2-255)*Slope>0);
        }
    }
    assert(Scrolls>600 && Wings>320 && Pits>300);
    assert(At(256,133)[0]>200 && At(255,372)[0]>200 && At(256,247)[3]==0);
}

static void RoofTest(const std::string& Site,int Ends,int Laps,bool Street=false)
{
    using namespace KoopGate;
    auto Data=Read(Site+"-roof.kwm"),Paper=Read(Site+".kwt");
    KoopGeometry::View Source;
    KoopTexture::View Atlas;
    assert(Source.Open(Data.data(),Data.size()));
    assert(Atlas.Open(Paper.data(),Paper.size()));
    Roof Model;
    assert(Model.Form(Source,Atlas,Street));
    assert(Model.Vertices<1200000 && Model.Indices%3==0 && Model.Indices<6000000);
    int Centre=0,Caps=0,Sides=0,Bed=0;
    std::map<Vec,int> Seams,Mouths,Disks;
    if (Street) assert(Model.Indices/3<410000);
    const double Disk=Laps==20 ? 256. : Site=="sungnyemun" ? -2. : -16.;
    int Aprons=0;
    std::array<int,7> Moulds{};
    for (Id I=0;I<Model.Vertices;++I)
    {
        const auto& P=Model.At(I);
        const double U=P.Tags[0];
        const int Band=U<0. ? int(std::round(P.Tags[1]*.25)) : 0;
        const double V=P.Tags[1]-4.*Band;
        assert(Band>=0 && Band<7);
        assert(std::abs(Length(Normal(P))-1.)<.001);
        assert(P.UV[0]>=0.f && P.UV[0]<=1.f && P.UV[1]>=0.f && P.UV[1]<=1.f);
        if (U==0.) {++Sides;continue;}
        if (U<=Disk-2 && U<0.)
        {
            assert(Laps==14 && U>=Disk-10. && V>=0. && V<=1.);
            assert(std::abs(1024.*P.UV[0]-(246.-Disk+U))<.001);
            assert(std::abs(1024.*P.UV[1]-(718.+8.*V))<.001);
            if (V==0. && U-std::floor(U)==.5) ++Aprons;
            continue;
        }
        if (U>248. || U<0.)
        {
            assert(std::abs(U-Disk)<=1.001);
            if (U==Disk && V==0.) {++Centre; ++Moulds[Band];}
            ++Disks[Position(P)];
            continue;
        }
        assert(V>=0 && V<=Laps);
        if (U>=120.)
        {
            assert(std::abs(1024.*P.UV[0]-144.)<=4.01 && std::abs(1024.*P.UV[1]-750.)<=4.01);
            if (V==0.) ++Mouths[Position(P)];
            ++Caps;
            continue;
        }
        ++Bed;
        // The two charts at every hip and the neighbouring strips in
        // each chart must use exactly the same points on their border.
        if (V>0 && V<Laps && (std::abs(1024.*P.UV[0]-(Laps==20 ? 451. : 515.))<.12 ||
            std::abs(1024.*P.UV[0]-(Laps==20 ? 701. : 1021.))<.12)) ++Seams[Position(P)];
    }
    assert(Centre==Ends && Sides>(Laps==20 ? 1000 : 100));
    assert(Aprons==(Laps==20 ? 0 : Ends+8));
    if (Laps==14) for (int Count:Moulds) assert(Count>40);
    // The rim uses the same arch including both shoulders. A vertex
    // missing from the end disk would expose daylight at a grazing angle.
    assert(int(Mouths.size())==Ends*(Street ? 7 : 13));
    for (const auto& Edge:Mouths) assert(Disks.count(Edge.first));
    assert(Bed>(Street ? 19000 : 100000) && Caps>(Street ? 35000 : 200000));
    assert(Seams.size()>(Street ? 950 : 2000));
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
        if (P.Tags[0]>0. && P.Tags[0]<248.) assert(Face[2]>=0.);
        assert(Dot(Unit(Face),Unit(Add(Add(Normal(P),Normal(Q)),Normal(R))))>.61);
    }
    std::cout<<Site<<(Street ? " street roof " : " roof ")<<Model.Vertices<<" vertices, "<<Model.Indices/3<<" triangles, "
             <<Seams.size()<<" shared points, "<<Centre<<" ends\n";
    if (Laps==14)
    {
        Paper[24+4*(716*1024+234)]^=1;
        assert(!Model.Form(Source,Atlas,Street) && !Model.Vertices && !Model.Indices);
        Paper[24+4*(716*1024+234)]^=1;
        auto* Coat=Paper.data()+24+4*(488*1024+272);
        const auto Old=Coat[1];
        Coat[1]=Coat[2];
        assert(!Model.Form(Source,Atlas,Street) && !Model.Vertices && !Model.Indices);
        Coat[1]=Old;
    }
    Paper[24+4*(744*1024+138)]^=1;
    assert(!Model.Form(Source,Atlas,Street) && !Model.Vertices && !Model.Indices);
    std::fill(Paper.begin()+24,Paper.end(),255);
    assert(!Model.Form(Source,Atlas));
    assert(!Model.Form({},Atlas));
}

static void TimberTest(const std::string& Site,int Rafters,int Flowers,int Windows,bool Street=false)
{
    using namespace KoopGate;
    auto Data=Read(Site+"-wood.kwm"),Paper=Read(Site+".kwt");
    KoopGeometry::View Source;
    KoopTexture::View Atlas;
    assert(Source.Open(Data.data(),Data.size()));
    assert(Atlas.Open(Paper.data(),Paper.size()));
    Timber Model;
    assert(Model.Form(Source,Atlas,Street));
    assert(Model.Vertices<1200000 && Model.Indices%3==0 && Model.Indices<6000000);
    const bool Palace=Site=="gwanghwamun-gate";
    const int Ends=Palace ? Rafters/2 : 0;
    const int Lattice=Palace ? (Street ? 6 : 4) : 5;
    int FaceCount[7]{};
    double Low[7]={1.,1.,1.,1.,1.,1.,1.},High[7]{};
    double Charts=0.;
    std::map<Vec,int> Edges;
    for (Id I=0;I<Model.Vertices;++I)
    {
        const auto& P=Model.At(I);
        const double U=1024.*P.UV[0],V=1024.*P.UV[1];
        assert(std::abs(Length(Normal(P))-1.)<.001);
        const int K=int(P.Tags[0]);
        assert(K>=0 && K<=6 && K==P.Tags[0] && P.Tags[1]>=0 && P.Tags[1]<=1);
        if (!K) continue;
        Low[K]=std::min(Low[K],double(P.Tags[1]));
        High[K]=std::max(High[K],double(P.Tags[1]));
        if (K==1)
        {
            assert(U>=515 && U<=1021 && V>=427 && V<=549);
            if ((U==515. || U==1021.) && V>427. && V<549.) ++Edges[Position(P)];
        }
        if (K==2) assert(Palace && U>=451. && U<=701. && V>=947. && V<=1005.);
        if (K==3) assert(U>=3. && U<=125. && V>=555. && V<=677.);
        if (K>=4) assert(K==Lattice && U>=259. && U<=509. && V>=427. && V<=549.);
    }
    assert(Edges.size()>=std::size_t(6*Rafters));
    for (const auto& Edge:Edges) assert(Edge.second%2==0);
    Id Original=0;
    auto Same=[&](Id I)
    {
        for (Id J=0;J<3;++J)
        {
            const auto P=Source.At(Source.Index(Original+J));
            if (std::memcmp(&P,&Model.At(Model.Index(I+J)),sizeof(P))) return false;
        }
        return true;
    };
    for (Id I=0;I<Model.Indices;I+=3)
    {
        for (Id K=0;K<3;++K) assert(Model.Index(I+K)<Model.Vertices);
        const auto& P=Model.At(Model.Index(I));
        const auto& Q=Model.At(Model.Index(I+1));
        const auto& R=Model.At(Model.Index(I+2));
        const int K=int(P.Tags[0]);
        if (K==Lattice)
        {
            const double U=Q.UV[0]-P.UV[0],V=Q.UV[1]-P.UV[1];
            const double Area=.5*1024.*1024.*std::abs(U*(R.UV[1]-P.UV[1])-V*(R.UV[0]-P.UV[0]));
            assert(Area>.25);
            Charts+=Area;
        }
        assert(K==Q.Tags[0] && K==R.Tags[0]);
        ++FaceCount[K];
        if (K==0)
        {
            while (Original<Source.Indices && !Same(I)) Original+=3;
            assert(Original<Source.Indices);
            Original+=3;
            continue;
        }
        const Vec Face=Cross(Delta(Position(R),Position(P)),Delta(Position(Q),Position(P)));
        assert(Length(Face)>.00001);
        assert(Dot(Unit(Face),Unit(Add(Add(Normal(P),Normal(Q)),Normal(R))))>.61);
    }
    assert(std::abs(Charts-250.*122.*Windows)<.01);
    assert(FaceCount[0]+2*(Rafters+Flowers+Windows+Ends)==int(Source.Indices/3));
    if (Street)
    {
        assert(Model.Indices/3<325000);
        assert(FaceCount[1]==1022*Rafters && FaceCount[2]==144*8*Ends && FaceCount[3]==144*Flowers);
        if (Palace) assert(FaceCount[Lattice]==450*Windows);
        else assert(FaceCount[Lattice]>3000*Windows && FaceCount[Lattice]<6500*Windows);
    }
    else
    {
        assert(FaceCount[1]>800*Rafters && FaceCount[2]>=800*Ends && FaceCount[3]>=250*Flowers);
        assert(FaceCount[Lattice]>10000*Windows);
    }
    for (int K=1;K<7;++K) if (FaceCount[K]) assert(High[K]-Low[K]>.45);
    std::cout<<Site<<(Street ? " street timber " : " timber ")<<Model.Vertices<<" vertices, "<<Model.Indices/3<<" triangles, "
             <<Edges.size()<<" shared points, "<<FaceCount[0]<<" unmodified triangles\n";
    Paper[24+4*(488*1024+320)+1]=Paper[24+4*(522*1024+320)+1];
    assert(!Model.Form(Source,Atlas,Street) && !Model.Vertices && !Model.Indices);
    assert(!Model.Form(Source,{}));
}

static void TestGranite()
{
    using namespace KoopGranite;
    std::vector<std::uint8_t> Tile(Bytes),Repeat(Bytes);
    assert(!Paint(nullptr,Bytes) && !Paint(Tile.data(),Bytes-1));
    assert(Paint(Tile.data(),Bytes) && Paint(Repeat.data(),Bytes) && Tile==Repeat);
    // The visible join is between the centres of adjacent texels,
    // one on each side of the wrap. Check both axes including corners.
    for (int X=-2;X<=Edge;X+=4) for (int Y=-2;Y<=Edge;Y+=4)
    {
        const double U=(X+.5)/Edge,V=(Y+.5)/Edge;
        const auto A=Sample(U,V);
        for (const auto& B:{Sample(U+1.,V),Sample(U,V-1.)})
        {
            assert(std::abs(A.Height-B.Height)<1.e-10);
            assert(std::abs(A.Pore-B.Pore)<1.e-10);
            assert(std::abs(A.Reflectance-B.Reflectance)<1.e-10);
        }
    }
    double Mean[4]{},Energy[4]{},Relation=0.;
    for (int K=0;K<Bytes;K+=4)
    {
        for (int I=0;I<4;++I)
        {
            const double V=Tile[K+I]-128.;
            Mean[I]+=V;
            Energy[I]+=V*V;
        }
        Relation+=(Tile[K]-128.)*(Tile[K+3]-128.);
    }
    // Preserve a neutral normal at distance. The dark inclusions
    // and pits should absorb more water than the pale crystals.
    const double Count=Edge*Edge;
    for (int I=1;I<=2;++I)
    {
        assert(std::abs(Mean[I]/Count)<.05);
        assert(Energy[I]/Count>280. && Energy[I]/Count<750.);
    }
    assert(std::abs(Mean[0]/Count)<4. && std::abs(Mean[3]/Count+15.)<3.);
    assert(Relation/Count<-630.);
    std::cout<<"Granite "<<Edge<<"px, neutral wrapped normals, "<<Tile.size()<<" bytes\n";
}

static void CheckCourses(const KoopGeometry::View& Source,const KoopTexture::View& Atlas,
                         const KoopGate::Arch& Model,const std::string& Site,bool Street)
{
    using namespace KoopGate;
    const bool Palace=Site=="gwanghwamun-gate";
    Bond Pattern;
    assert(Pattern.Read(Atlas,Palace) && Pattern.Rows.size()==(Palace ? 15 : 8));
    int Joints=0;
    for (const auto& Row:Pattern.Rows)
    {
        Joints+=int(Row.Ends.size());
        const double Y=.5*(Row.Top+Row.Bottom);
        for (double X:Row.Ends)
        {
            assert(Pattern.Lift(X,Y)<.001 && Pattern.Lift(X+3.,Y)>.45);
            assert(Pattern.Lift(X-3.,Row.Top)<.001);
        }
    }
    assert(Joints==(Palace ? 119 : Site=="sungnyemun" ? 47 : 48));
    struct Outline
    {
        std::map<std::pair<Vec,Vec>,bool> Edges;
        double Day=0.,Light=0.;
        Id Triangles=0;
        void Take(const Point& A,const Point& B,const Point& C)
        {
            auto Area=[](const float* P,const float* Q,const float* R)
            {
                return std::abs((double(Q[0])-P[0])*(double(R[1])-P[1])-
                    (double(Q[1])-P[1])*(double(R[0])-P[0]));
            };
            Day+=Area(A.UV,B.UV,C.UV);
            Light+=Area(A.Tags,B.Tags,C.Tags);
            const Vec Loop[]={Position(A),Position(B),Position(C),Position(A)};
            for (int I=0;I<3;++I)
            {
                const bool Forward=Loop[I]<Loop[I+1];
                const auto Item=Edges.emplace(std::minmax(Loop[I],Loop[I+1]),Forward);
                if (!Item.second)
                {
                    assert(Item.first->second!=Forward);
                    Edges.erase(Item.first);
                }
            }
            ++Triangles;
        }
        double Perimeter() const
        {
            double Total=0.;
            for (const auto& Edge:Edges) Total+=Length(Delta(Edge.first.first,Edge.first.second));
            return Total;
        }
    };
    Outline Before,After;
    for (Id I=0;I<Source.Indices;I+=3)
    {
        auto A=Source.At(Source.Index(I));
        if (A.UV[0]>.5f || A.UV[1]>.25f || A.Tags[1]<.75f) continue;
        Before.Take(A,Source.At(Source.Index(I+1)),Source.At(Source.Index(I+2)));
    }
    assert(Before.Triangles==(Palace ? 288u : 124u));
    for (Id I=Model.Retained;I<Model.ArchStart;I+=3)
    {
        const auto& A=Model.At(Model.Index(I));
        const auto& B=Model.At(Model.Index(I+1));
        const auto& C=Model.At(Model.Index(I+2));
        After.Take(A,B,C);
        const Vec N=Cross(Delta(Position(C),Position(A)),Delta(Position(B),Position(A)));
        assert(Length(N)>.05 && Dot(Unit(N),Unit(Add(Add(Normal(A),Normal(B)),Normal(C))))>.89);
        for (Id J=0;J<3;++J)
        {
            const auto K=Model.Index(I+J),L=Model.Index(I+(J+1)%3);
            const auto& P=Model.Grain[K];
            const auto& Q=Model.Grain[L];
            const double Size=Length(Delta(Position(Model.At(K)),Position(Model.At(L))));
            const double Ratio=std::hypot(P[0]-Q[0],P[1]-Q[1])/Size;
            assert(Ratio>.72 && Ratio<1.02 && P[0]>1.f && std::abs(Length(Normal(Model.At(K)))-1.)<.001);
        }
    }
    assert(After.Triangles>10000 && After.Triangles<(Street ? 42000u : 460000u));
    assert(std::abs(After.Day/Before.Day-1.)<.000001 && std::abs(After.Light/Before.Light-1.)<.000001);
    assert(std::abs(After.Perimeter()-Before.Perimeter())<.04);
    for (const auto& Edge:After.Edges)
    {
        const auto Mid=Add({},Add(Edge.first.first,Edge.first.second),.5);
        bool Found=false;
        for (const auto& Original:Before.Edges)
        {
            const auto D=Delta(Original.first.second,Original.first.first);
            const auto R=Delta(Mid,Original.first.first);
            const auto Error=Add(R,D,-std::clamp(Dot(D,R)/Dot(D,D),0.,1.));
            if (Dot(Error,Error)<.000001) {Found=true;break;}
        }
        assert(Found);
    }
}

static void ArchTest(const std::string& Site,KoopGate::Id Count,KoopGate::Id Crowns,bool Street)
{
    using namespace KoopGate;
    auto Data=Read(Site+"-stone.kwm"),Paper=Read(Site+".kwt");
    KoopGeometry::View Source;
    KoopTexture::View Atlas;
    assert(Source.Open(Data.data(),Data.size()) && Atlas.Open(Paper.data(),Paper.size()));
    Arch Model;
    assert(Model.Form(Source,Atlas,Street));
    assert(Model.Retained==Source.Indices-18*Count-(Site=="gwanghwamun-gate" ? 864 : 372));
    assert(Model.Grain.size()==Model.Vertices);
    assert(Model.Indices==Model.ArchStart+3*Count*(Street ? 358 : 3392));
    for (Id I=0;I<Model.Indices;++I) assert(Model.Index(I)<Model.Vertices);

    // Preserve the order and both paint charts of every untouched triangle.
    Id Original=0;
    for (Id I=0;I<Model.Retained;I+=3)
    {
        for (Id J=0;J<3;++J)
        {
            const auto& Blank=Model.Grain[Model.Index(I+J)];
            assert(Blank[0]==0.f && Blank[1]==0.f);
        }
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

    CheckCourses(Source,Atlas,Model,Site,Street);
    // Every front seam closes in reverse order. Only the inner and
    // outer rear arcs and the two spring lines meet the existing wall.
    std::map<std::pair<Vec,Vec>,bool> Borders;
    for (Id I=Model.ArchStart;I<Model.Indices;I+=3)
    {
        auto At=[&](Id J)->const Point& {return Model.At(Model.Index(I+J));};
        const Vec A=Position(At(0)),B=Position(At(1)),C=Position(At(2));
        const Vec Face=Cross(Delta(C,A),Delta(B,A));
        assert(Length(Face)>.1);
        assert(Dot(Unit(Face),Unit(Add(Add(Normal(At(0)),Normal(At(1))),Normal(At(2)))))>.90);
        for (Id J=0;J<3;++J)
        {
            const auto& P=At(J);
            assert(std::abs(Length(Normal(P))-1.)<.001);
            assert(P.UV[0]==P.Tags[0] && P.UV[1]==P.Tags[1]);
            const Vec Start=Position(P),End=Position(At((J+1)%3));
            const auto& U=Model.Grain[Model.Index(I+J)];
            const auto& V=Model.Grain[Model.Index(I+(J+1)%3)];
            assert(U[0]>10.f && U[0]<220.f && U[1]>10.f && U[1]<220.f);
            const double Ratio=std::hypot(U[0]-V[0],U[1]-V[1])/Length(Delta(End,Start));
            assert(Ratio>.62 && Ratio<1.45);
            const auto Edge=Borders.emplace(std::minmax(Start,End),Start<End);
            if (!Edge.second)
            {
                assert(Edge.first->second!=(Start<End));
                Borders.erase(Edge.first);
            }
        }
    }
    assert(Borders.size()==2*Count*(Street ? 9 : 28)+2*Crowns*(Street ? 11 : 34));
    std::cout<<Site<<(Street ? " street arch " : " arch ")<<Count<<" stones, "<<Model.Indices/3
             <<" triangles, "<<Model.Retained/3<<" unmodified triangles\n";

    auto Other=Read(Site=="gwanghwamun-gate" ? "sungnyemun.kwt" : "gwanghwamun-gate.kwt");
    KoopTexture::View Wrong;
    assert(Wrong.Open(Other.data(),Other.size()) && !Model.Form(Source,Wrong,Street));
    auto& Pixel=Paper[24+4*(694*1024+236)+1];
    Pixel^=1;
    assert(!Model.Form(Source,Atlas,Street) && !Model.Vertices && !Model.Indices);
    Pixel^=1;
    auto Damaged=Paper;
    for (int Y=10;Y<240;++Y)
        std::memset(Damaged.data()+24+4*(Y*1024+4),143,4*504);
    assert(Wrong.Open(Damaged.data(),Damaged.size()) && !Model.Form(Source,Wrong,Street));
    // A changed return is no longer safe to replace.
    for (Id I=0;I<Source.Vertices;++I)
    {
        auto P=Source.At(I);
        if (std::abs(P.UV[0]*1024.-240.)>.12 || std::abs(P.UV[1]*1024.-694.)>.12) continue;
        P.Tags[0]=0;
        std::memcpy(Data.data()+16+I*sizeof(P),&P,sizeof(P));
    }
    assert(!Model.Form(Source,Atlas,Street) && !Model.Vertices && !Model.Indices);
}

int main()
{
    using namespace KoopSurfaces;
    static_assert(HasRaster(EFinish::GateTimber) && HasRaster(EFinish::GateTiles));
    static_assert(!HasRaster(EFinish::Original) && HasRaster(EFinish::Tablet));
    static_assert(HasRaster(EFinish::GateStone));
    TestGranite();
    for (bool Street:{false,true})
    {
        ArchTest("gwanghwamun-gate",110,6,Street);
        ArchTest("sungnyemun",42,2,Street);
        ArchTest("heunginjimun",42,2,Street);
    }
    PressTest();
    TabletTest("gwanghwamun-gate",506);
    TabletTest("sungnyemun",328);
    TabletTest("heunginjimun",162);
    TabletTest("gwanghwamun-gate",506,true);
    TabletTest("sungnyemun",328,true);
    TabletTest("heunginjimun",162,true);
    RoofTest("gwanghwamun-gate",520,20);
    RoofTest("sungnyemun",456,14);
    RoofTest("heunginjimun",456,14);
    RoofTest("gwanghwamun-gate",520,20,true);
    RoofTest("sungnyemun",456,14,true);
    RoofTest("heunginjimun",456,14,true);
    TimberTest("gwanghwamun-gate",132,276,64);
    TimberTest("sungnyemun",58,464,28);
    TimberTest("heunginjimun",58,464,28);
    TimberTest("gwanghwamun-gate",132,276,64,true);
    TimberTest("sungnyemun",58,464,28,true);
    TimberTest("heunginjimun",58,464,28,true);
}
