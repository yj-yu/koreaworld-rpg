#include "../Source/KOOPWorld/Public/KoopReliefLevels.h"
#include "../Source/KOOPWorldEditor/KoopJeongjeon.h"
#include "../Source/KOOPWorldEditor/KoopPine.h"
#include <cassert>
#include <fstream>
#include <iostream>
#include <iterator>

using namespace KoopJeongjeon;
static_assert(KoopSurfaces::HasRaster(KoopSurfaces::EFinish::JeongjeonTimber));

static void Check(const View& Wood,bool Street)
{
    Timber Cut;
    assert(Cut.Form(Wood,Street) && Cut.Columns==40);
    assert(Cut.Indices/3<(Street ? 120000u : 1750000u));
    std::vector<std::array<float,5>> Frames;
    Id Halves=0,Sections=0,Ties=0,Handles=0;
    std::vector<float> Pendants;
    Id First=0,Count=0;
    const unsigned Width=Street ? 37 : 145;
    for (const auto& Piece:Pieces(Wood))
    {
        // Independent bounds on the original door faces and the two
        // detached triangles of every stud. All other paint must survive.
        float L=1.e5f,R=-1.e5f,Bottom=1.e5f,Top=-1.e5f;
        float Near=1.e5f,Far=-1.e5f;
        bool Panel=Piece.Points.size()==4,Iron=Piece.Points.size()==3;
        for (auto Key:Piece.Points)
        {
            const auto V=Wood.At(Key);
            L=std::min(L,V.P[1]); R=std::max(R,V.P[1]);
            Bottom=std::min(Bottom,V.P[2]); Top=std::max(Top,V.P[2]);
            Near=std::min(Near,-V.P[0]); Far=std::max(Far,-V.P[0]);
            Panel&=std::abs(V.P[0]+451.2f)<.8f;
            Iron&=V.P[0]>-456.f && V.P[0]<-452.f;
        }
        if (Panel && R-L>26.f && R-L<32.f && Top-Bottom>347.f)
        {
            Frames.push_back({L,R,Bottom,Top,Wood.At(Piece.Points[0]).P[0]});
            continue;
        }
        if (Iron) {++Halves;continue;}
        // This narrow depth band in front of the doors contains all four
        // panels, the eight short binding strips and the six pull pieces
        // per bay. Classify independently of the production matcher.
        const float Span=R-L,H=Top-Bottom;
        if (Near>=452.f && Far<486.f)
        {
            if (Span>363.f && Span<369.f && Bottom>482.f && Top<535.f) {++Sections;continue;}
            if (Span<11.f && Bottom>486.f && Top<543.f && H>8.f && H<46.f) {++Ties;continue;}
            if (Span<15.f && Bottom>332.f && Bottom<361.f && H>27.f && H<166.f)
            {
                if (H>160.f) Pendants.push_back(.5f*(L+R));
                else ++Handles;
                continue;
            }
        }
        const auto A=Cut.At(First);
        if (A.Tags[0]!=1.f)
        {
            for (Id I:Piece.Points)
            {
                const auto V=Wood.At(I);
                assert(!std::memcmp(&V,&Cut.At(First++),sizeof(V)));
            }
            continue;
        }
        Profile Fit;
        assert(Fit.Read(Wood,Piece));
        ++Count;
        unsigned Rings=0;
        double High=0.;
        unsigned Sampled=0;
        for (;;)
        {
            assert(First+Width<=Cut.Vertices);
            const auto L=Cut.At(First),R=Cut.At(First+Width-1);
            assert(!std::memcmp(L.P,R.P,sizeof(L.P)) && !std::memcmp(L.N,R.N,sizeof(L.N)));
            assert(L.UV[0]==0.f && R.UV[0]==1.f);
            const bool Last=std::abs(L.P[2]-Fit.Height[3])<.01;
            const double Bias=(!Rings || Last) ? .35 : 0.;
            double Radius=0.;
            for (unsigned K=0;K<Width-1;++K)
            {
                const auto& V=Cut.At(First+K);
                const double X=V.P[0]-Fit.X,Y=V.P[1]-Fit.Y;
                Radius+=std::hypot(X,Y)/(Width-1);
                assert(V.Tags[0]==1.f && X*V.N[0]+Y*V.N[1]>9.);
                assert(std::abs(KoopGate::Length(KoopGate::Normal(V))-1.)<.00001);
                assert(V.Colour[0]>V.Colour[1]*8.f && V.Colour[3]==1.f);
            }
            for (int K=0;K<4;++K) if (std::abs(L.P[2]-Fit.Height[K])<.01)
            {
                ++Sampled;
                assert(std::abs(Fit.Radius[K]-Radius-Bias)<.002);
            }
            High=std::max(High,Radius);
            First+=Width;
            ++Rings;
            if (Last) break;
        }
        assert(Sampled==4 && std::abs(High-Fit.Radius[1])<.002);
    }
    assert(First==Cut.OriginalEnd && Count==40 && Frames.size()==228 && Halves==1368);
    assert(Cut.Doors==228 && Cut.Studs==684);
    assert(Cut.Blinds==19 && Cut.Bindings==76 && Cut.Loops==76);
    assert(Sections==76 && Ties==152 && Pendants.size()==38 && Handles==76);
    std::vector<int> Bows(Pendants.size());
    Id Across=0;
    for (Id I=First;I<Cut.Vertices;++I)
    {
        const auto& V=Cut.At(I);
        if (V.Tags[0]<4.f) continue;
        assert(std::abs(KoopGate::Length(KoopGate::Normal(V))-1.)<.00001);
        assert(V.P[2]>331.f && V.P[2]<543.f && V.P[0]>-487.f && V.P[0]<-449.f);
        if (V.Tags[0]==4.f && V.UV[1]>3.6f) ++Across;
        if (V.P[2]<362.f)
        {
            assert(V.Tags[0]==5.f || V.P[2]>357.f);
            const auto It=std::find_if(Pendants.begin(),Pendants.end(),[&](float Y){return std::abs(V.P[1]-Y)<11.6f;});
            assert(It!=Pendants.end());
            ++Bows[It-Pendants.begin()];
        }
    }
    assert(Across>=(Street ? 19u*21 : 19u*550));
    assert(std::all_of(Bows.begin(),Bows.end(),[](int N){return N>100;}));
    // Every shank reaches into the plank below the crown. None crosses
    // the neighbouring plank or the dark backing plane.
    int Pins=0;
    float Back=-1.e5f;
    std::vector<int> Bolts(Frames.size());
    for (Id I=First;I<Cut.Vertices;++I)
    {
        const auto& V=Cut.At(I);
        assert(V.Tags[0]==2.f || V.Tags[0]==3.f || V.Tags[0]==4.f || V.Tags[0]==5.f);
        if (V.Tags[0]!=3.f) continue;
        Back=std::max(Back,V.P[0]);
        if (V.Tags[1]!=.27f) continue;
        auto K=std::find_if(Frames.begin(),Frames.end(),[&](const auto& F)
        {
            return V.P[1]>F[0]+8 && V.P[1]<F[1]-8 && V.P[2]>F[2]+8 && V.P[2]<F[3]-8;
        });
        assert(K!=Frames.end() && Back>(*K)[4]+.25f && Back<(*K)[4]+.5f);
        assert(V.P[0]<(*K)[4]-2.f && V.P[0]>(*K)[4]-5.f);
        ++Bolts[K-Frames.begin()];
        Back=-1.e5f;
        ++Pins;
    }
    assert(Pins==684 && std::all_of(Bolts.begin(),Bolts.end(),[](int N){return N==3;}));
    for (Id T=0;T<Cut.Indices;T+=3)
    {
        using namespace KoopGate;
        const auto& A=Cut.At(Cut.Index(T));
        if (!A.Tags[0]) continue;
        const auto B=Delta(Position(Cut.At(Cut.Index(T+1))),Position(A));
        const auto C=Delta(Position(Cut.At(Cut.Index(T+2))),Position(A));
        assert(Dot(Cross(C,B),Normal(A))>.001);
    }
    std::cout<<"[PASS] Jeongjeon "<<(Street ? "street" : "close")<<", "<<Count
             <<" turned columns, "<<Cut.Doors<<" planks, "<<Pins<<" studs, "<<Cut.Blinds<<" blinds, "<<Cut.Loops
             <<" loops, "<<Cut.Indices/3<<" triangles\n";
}

static void Pine()
{
    using namespace KoopPine;
    std::vector<std::uint8_t> Map(Bytes),Other(Bytes);
    assert(!Paint(nullptr,Bytes) && !Paint(Map.data(),Bytes-1));
    assert(Paint(Map.data(),Bytes) && Paint(Other.data(),Bytes) && Map==Other);
    int Fibre=0,Along=0,Checks=0,Slope=0;
    for (int J=0;J<Edge;++J) for (int I=0;I<Edge;++I)
    {
        const int K=4*(J*Edge+I);
        const int Across=4*(J*Edge+(I+1)%Edge);
        const int Up=4*(((J+1)%Edge)*Edge+I);
        Fibre+=std::abs(int(Map[K])-int(Map[Across]));
        Along+=std::abs(int(Map[K])-int(Map[Up]));
        Slope+=int(Map[K+2])-128;
        if (Map[K+3]>128) ++Checks;
    }
    assert(Fibre>6*Along && Checks>1000 && Checks<9000 && std::abs(Slope)<10000);
    for (int I=0;I<128;++I)
    {
        const double U=I/128.,V=I/64.-.5;
        const auto A=Sample(U,V),B=Sample(U+1.,V),C=Sample(U,V+1.);
        for (const auto& Q:{B,C})
            assert(std::abs(A.Height-Q.Height)+std::abs(A.Crack-Q.Crack)+std::abs(A.Stain-Q.Stain)<1.e-8);
    }
    std::cout<<"[PASS] Periodic pine "<<Bytes<<" bytes shared across 40 shafts\n";
}

int main()
{
    Pine();
    std::ifstream In("jeongjeon-timber.kwm",std::ios::binary);
    assert(In);
    std::vector<std::uint8_t> Bytes((std::istreambuf_iterator<char>(In)),std::istreambuf_iterator<char>());
    View Wood;
    assert(Wood.Open(Bytes.data(),Bytes.size()));
    Check(Wood,false);
    Check(Wood,true);
}
