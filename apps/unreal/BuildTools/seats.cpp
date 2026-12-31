// Exercise the shipping camera window on the browser generator's real data.
#include "../Source/KOOPWorld/Public/KoopSeats.h"
#include <cassert>
#include <cstdio>
#include <fstream>
#include <iterator>
#include <unordered_set>

using namespace KoopSeats;

static std::uint64_t Key(Point P)
{
    // Each component lies on the attachment's 1/4096 m lattice.
    const auto Axis=[](float A){ return std::uint64_t(int(A*4096.f)+1048576); };
    return (Axis(P.X)<<42)|(Axis(P.Y)<<21)|Axis(P.Z);
}

static void Sangam()
{
    std::ifstream File("sangam.kst",std::ios::binary);
    std::vector<Byte> Bytes((std::istreambuf_iterator<char>(File)),{});
    Stand View;
    assert(View.Open(Bytes.data(),Bytes.size()) && View.HasLods());
    assert(View.Count()==66704u && !View.Visible());
    assert(View.Lod(0).Indices==66 && View.Lod(1).Indices==12);
    const auto TableEnd=16u+8u*(U32(Bytes[8])+256u*Bytes[9]);
    const auto LodAt=TableEnd+18u*View.Count();
    assert(!View.Open(Bytes.data(),Bytes.size()-1));
    for (const std::size_t At:{3u,12u,TableEnd+15,TableEnd+17,LodAt+2,LodAt+4,unsigned(Bytes.size()-1)})
    {
        Bytes[At]^=128;
        assert(!View.Open(Bytes.data(),Bytes.size()) && !View.Count());
        Bytes[At]^=128;
    }
    assert(View.Open(Bytes.data(),Bytes.size()));
    const Point Eye{68.f,0.f,7.f};
    std::unordered_set<std::uint64_t> Seen;
    U32 Writes=0, Slices=0;
    float Narrow=1.f, Wide=1.f;
    auto Add=[&](U32 I,Seat S)
    {
        assert(I==Writes++);
        assert(Seen.insert(Key(S.Location)).second);
        if (!I) assert(S.Location.Distance2(Eye)<60.f*60.f);
        assert(S.Label<64 && S.Red>0.f && S.Green>0.f && S.Blue>0.f);
        Narrow=std::min(Narrow,S.Width);
        Wide=std::max(Wide,S.Width);
    };
    View.Visit({Enter+1.f,0,0},Add);
    assert(!Writes);
    View.Visit(Eye,Add);
    assert(Writes==Upload);
    // Departure during upload, then a fresh approach.
    View.Visit({Leave+1.f,0,0},Add);
    assert(!View.Visible());
    Writes=0;
    Seen.clear();
    while (View.Visible()<View.Count())
    {
        const U32 Last=Writes;
        View.Visit(Eye,Add);
        assert(Writes>Last && Writes-Last<=Upload && View.Visible()==Writes);
        ++Slices;
    }
    assert(Narrow<.9f && Wide>1.f && Seen.size()==View.Count());
    for (int I=0;I<300;++I) View.Visit({float(I),-44.f,15.f},Add);
    View.Visit({Leave-1.f,0,0},Add);
    assert(Writes==View.Count() && View.Visible()==Writes);
    View.Visit({Leave+1.f,0,0},Add);
    assert(!View.Visible());
    std::printf("Sangam %u distinct chairs in %u slices, three screen sizes, no repeat uploads\n",Writes,Slices);
}

int main()
{
    Sangam();
    std::ifstream File("seats.kst",std::ios::binary);
    std::vector<Byte> Bytes((std::istreambuf_iterator<char>(File)),{});
    Stand View;
    assert(View.Open(Bytes.data(),Bytes.size()));
    assert(View.Count()==65599u);
    assert(!View.Open(Bytes.data(),Bytes.size()-1) && View.Visible()==0 && !View.Count());
    for (const std::size_t At:{0u,6u,10u,12u,16u,23u,unsigned(Bytes.size()-1)})
    {
        Bytes[At]^=128;
        assert(!View.Open(Bytes.data(),Bytes.size()));
        Bytes[At]^=128;
    }
    assert(View.Open(Bytes.data(),Bytes.size()));
    std::vector<Seat> Slots;
    std::unordered_set<std::uint64_t> Visited,Local;
    unsigned Writes=0, Peak=0, Full=0;
    auto Change=[&](U32 I,Seat S)
    {
        assert(I<=Slots.size());
        if (I==Slots.size()) Slots.push_back(S);
        else Slots[I]=S;
        ++Writes;
    };
    // Walk both rings, including across cell boundaries and a full return.
    for (int StepIndex=0;StepIndex<=640;++StepIndex)
    {
        const double A=StepIndex*6.283185307179586/320;
        const bool Upper=StepIndex>=320;
        const Point Eye{float(-(Upper ? 120. : 110.)*std::sin(A)-2.5),
                        float((Upper ? 95. : 72.)*std::cos(A)+.5),Upper ? 25.f : 8.f};
        View.Visit(Eye,Change);
        Slots.resize(View.Visible());
        assert(Slots.size()<=Limit && Slots.size()>200);
        Peak=std::max(Peak,View.Visible());
        Full+=View.Visible();
        Local.clear();
        for (auto& S:Slots)
        {
            const Point P=S.Location;
            const double T=S.Yaw*3.141592653589793/180.;
            assert(P.X*std::cos(T)+P.Y*std::sin(T)>45.);
            assert(S.Label<64 && S.Red>0 && S.Blue>0 && S.Green>0);
            assert(P.Distance2(Eye)<=(Reach+Step)*(Reach+Step));
            assert(Local.insert(Key(P)).second);
            Visited.insert(Key(P));
        }
        // A stationary camera, including orbiting, must upload nothing.
        const unsigned Was=Writes;
        View.Visit(Eye,Change);
        assert(Was==Writes);
        Stand Fresh;
        assert(Fresh.Open(Bytes.data(),Bytes.size()));
        Fresh.Visit(Eye,[&](U32,Seat S)
        {
            if (S.Location.Distance2(Eye)<400.f)
                assert(Local.count(Key(S.Location)));
        });
    }
    View.Visit({0.f,2.f,0.f},Change);
    assert(!View.Visible());
    assert(Visited.size()==View.Count());
    assert(Writes*2<Full);
    std::printf("Jamsil %u seats, peak %u shells, %u of %u writes in 641 views\n",View.Count(),Peak,Writes,Full);
}
