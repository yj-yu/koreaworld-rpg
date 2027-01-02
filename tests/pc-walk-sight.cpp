// Check the shipping CPU query without an engine or a physics scene.
// Optionally replay an actual walk frame against the matching KWR1.
#include "../apps/unreal/Source/KOOPWorld/Public/KoopWalkSight.h"
#include "../apps/unreal/Source/KOOPWorld/Public/KoopFrame.h"
#include <array>
#include <cassert>
#include <chrono>
#include <cstdio>
#include <fstream>
#include <iterator>
#include <vector>

using namespace KoopWalkSight;
using Clock=std::chrono::steady_clock;

static void Synthetic()
{
    std::array<Point,Span::Indices+3> Roof;
    for (auto& V:Roof) V={0.,1000.,120.};
    Roof[96]={-200.,-200.,120.};
    Roof[97]={600.,-200.,120.};
    Roof[98]={300.,250.,120.};
    const auto At=[&](int I){return Roof.at(I);};
    Span Index[2]{};
    Index[0].Measure(0,96,At);
    Index[1].Measure(96,99,At);
    const Point Pivot{},Eye{600.,0.,240.};
    Segment Ray(Pivot,Eye);
    assert(!Ray.MayHit(Index[0]) && Ray.MayHit(Index[1]));
    Ray.Scan(Index,99,At);
    assert(std::abs(Ray.Limit-Eye.Length()*.5+24.)<1e-6);
    std::swap(Roof[97],Roof[98]);
    Segment Back(Pivot,Eye);
    Back.Scan(Index,99,At);
    assert(Back.Limit==Ray.Limit);
    Segment Empty(Pivot,{0.,600.,0.});
    Empty.Scan(Index,99,At);
    assert(Empty.Limit==600.);
    Segment Short(Pivot,{600.,0.,0.});
    Short.Check({15.,-200.,-200.},{15.,200.,-200.},{15.,0.,200.});
    assert(Short.Limit==40.);
    Segment Far(Pivot,{600.,0.,0.});
    Far.Check({615.,-200.,-200.},{615.,200.,-200.},{615.,0.,200.});
    assert(Far.Limit==600.);
    Return Spring;
    assert(Spring.Fit(Pivot,640.,140.,1.)==140. && Spring.Hidden);
    double R=Spring.Fit(Pivot,640.,640.,1.+1./60.);
    assert(R>140. && R<220. && !Spring.Hidden);
    assert(Spring.Fit(Pivot,640.,100.,1.04)==100. && Spring.Hidden);
    assert(Spring.Fit({500.,0.,0.},640.,640.,1.05)==640. && !Spring.Hidden);
    assert(Spring.Fit(Pivot,640.,165.,1.09)==165. && !Spring.Hidden);
    assert(Spring.Fit(Pivot,640.,100.,1.10)==100. && Spring.Hidden);
    assert(Spring.Fit(Pivot,640.,170.,1.35)<170. && Spring.Hidden);
    assert(Spring.Fit(Pivot,640.,640.,2.)==640. && !Spring.Hidden);
    Chase Car;
    assert(Car.Fit(Pivot,1084.,1084.,230.,2.)==1084. && !Car.Active);
    assert(Car.Fit(Pivot,1084.,850.,230.,2.02)==812. && Car.Active);
    const auto Releasing=Car.Fit(Pivot,1084.,1084.,230.,2.04);
    assert(Releasing>812. && Releasing<900. && Car.Active);
    assert(Car.Fit(Pivot,1084.,730.,230.,2.06)==692.);
    assert(Car.Fit(Pivot,1084.,420.,230.,2.08)==1084. && !Car.Active);
    assert(Car.Fit(Pivot,1084.,730.,540.,2.10)==1084. && !Car.Active);
    assert(Car.Fit(Pivot,1084.,730.,230.,2.12)==692.);
    assert(Car.Fit({500.,0.,0.},1084.,1084.,230.,2.14)==1084. && !Car.Active);
    assert(Car.Fit(Pivot,330.,140.,120.,2.16)==330. && !Car.Active);
    assert(Car.Fit(Pivot,820.,610.,120.,2.18)==572. && Car.Active);
    assert(Car.Fit(Pivot,820.,820.,120.,3.)==820. && !Car.Active);
}

static void Replay(const char* Packet,const char* File)
{
    KoopLive::Frame Frame{};
    std::ifstream Stream(Packet,std::ios::binary);
    assert(Stream.read(reinterpret_cast<char*>(&Frame),sizeof(Frame)));
    assert(std::memcmp(Frame.Tag,"KWF4",4)==0 && Frame.Mode==1 && !Frame.Inside);
    std::ifstream Region(File,std::ios::binary|std::ios::ate);
    assert(Region.good() && Region.tellg()>0);
    std::vector<KoopLive::Byte> Bytes(std::size_t(Region.tellg()));
    Region.seekg(0);
    assert(Region.read(reinterpret_cast<char*>(Bytes.data()),Bytes.size()));
    KoopLive::Tile Tile;
    assert(Tile.Open(Bytes.data(),Bytes.size(),Frame.East,Frame.South));
    struct Section
    {
        KoopGeometry::View Mesh;
        std::vector<Span> Bins;
        Point At(int I) const
        {
            const auto V=Mesh.At(Mesh.Index(I));
            return {V.P[0],V.P[1],V.P[2]};
        }
    };
    std::vector<Section> All;
    using Surface=KoopLive::Surface;
    int Triangles=0,Bins=0;
    Tile.Each([&](Surface Type,const KoopGeometry::View& Mesh){
        if (Type!=Surface::Model && Type!=Surface::Shop && Type!=Surface::Wall && Type!=Surface::Glass) return;
        const float Tag=Type==Surface::Model ? Mesh.At(0).Tags[0] : 0.f;
        if (Tag==35 || Tag==39 || Tag==41 || Tag==60 || Tag==61 || Tag==63) return;
        auto& Part=All.emplace_back();
        Part.Mesh=Mesh;
        const int N=int(Mesh.Indices);
        Triangles+=N/3;
        for (int I=0;I<N;I+=Span::Indices)
        {
            Part.Bins.emplace_back().Measure(I,std::min(N,I+Span::Indices),[&](int J){return Part.At(J);});
            ++Bins;
        }
    });
    const Point Pivot{Frame.Player.X,Frame.Player.Y,Frame.Player.Z+146.};
    const Point Base{Frame.View.Eye.X-Pivot.X,Frame.View.Eye.Y-Pivot.Y,Frame.View.Eye.Z-Pivot.Z};
    constexpr int Directions=64;
    double Seconds=0.;
    int Hits=0;
    for (int I=0;I<Directions;++I)
    {
        const double Theta=I*6.283185307179586/Directions,C=std::cos(Theta),S=std::sin(Theta);
        const Point End{Pivot.X+Base.X*C-Base.Y*S,Pivot.Y+Base.X*S+Base.Y*C,Pivot.Z+Base.Z};
        Segment Query(Pivot,End),Truth(Pivot,End);
        const auto Start=Clock::now();
        for (const Section& Part:All)
            Query.Scan(Part.Bins.data(),int(Part.Mesh.Indices),[&](int J){return Part.At(J);});
        Seconds+=std::chrono::duration<double>(Clock::now()-Start).count();
        for (const Section& Part:All)
            for (int J=0;J<int(Part.Mesh.Indices);J+=3) Truth.Check(Part.At(J),Part.At(J+1),Part.At(J+2));
        assert(std::abs(Truth.Limit-Query.Limit)<1e-5);
        if (Query.Limit<Query.Length) ++Hits;
    }
    std::printf("tile %d_%d triangles %d bins %d extra %zu bytes hits %d/%d query %.2f us\n",
        Frame.East,Frame.South,Triangles,Bins,sizeof(Span)*Bins,Hits,Directions,Seconds*1e6/Directions);
}

int main(int Argc,char** Argv)
{
    Synthetic();
    assert(Argc%2==1);
    for (int I=1;I<Argc;I+=2) Replay(Argv[I],Argv[I+1]);
    std::puts("[PASS] Opaque platform, back face, return spring, camera clipping and teleport");
}
