// Exercise the shipping camera window on the browser generator's real data.
#include "../Source/KOOPWorld/Public/KoopSeats.h"
#include "../Source/KOOPWorld/Public/KoopLayers.h"
#include "../Source/KOOPWorld/Public/KoopPitch.h"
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

static void Tiers(const char* Path,const char* Name,U32 Expected,bool Dome,float Small,float Large)
{
    std::ifstream File(Path,std::ios::binary);
    std::vector<Byte> Bytes((std::istreambuf_iterator<char>(File)),{});
    Stand View;
    assert(View.Open(Bytes.data(),Bytes.size()) && View.HasLods());
    assert(View.Count()==Expected && !View.Visible());
    assert(View.Lod(0).Indices==(Dome?1074u:66u) && View.Lod(1).Indices==(Dome?84u:12u));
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
    const Point Eye{Dome?36.f:68.f,0.f,7.f};
    std::unordered_set<std::uint64_t> Seen;
    U32 Writes=0, Slices=0;
    float Narrow=2.f, Wide=0.f;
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
    assert(std::abs(Narrow-Small)<.001f && std::abs(Wide-Large)<.001f && Seen.size()==View.Count());
    for (int I=0;I<300;++I) View.Visit({float(I),-44.f,15.f},Add);
    View.Visit({Leave-1.f,0,0},Add);
    assert(Writes==View.Count() && View.Visible()==Writes);
    View.Visit({Leave+1.f,0,0},Add);
    assert(!View.Visible());
    std::printf("%s %u distinct chairs in %u slices, three screen sizes, no repeat uploads\n",
                Name,Writes,Slices);
}

static void Hall()
{
    assert(KoopLayers::Supported(false)&KoopLayers::HallData);
    using Bytes=std::vector<Byte>;
    const auto Read=[](const char* Path)
    {
        std::ifstream File(Path,std::ios::binary);
        return Bytes(std::istreambuf_iterator<char>(File),{});
    };
    KoopLayers::Frame Frame;
    const auto Open=[&](const Bytes& B){ return Frame.Open(B.data(),B.size()); };
    const auto Enter=Read("hall.kwf"),Walk=Read("walk.kwf");
    assert(!Open(Read("duplicate.kwf")));
    const auto Chair=Read("seated.kwf"),Eye=Read("view.kwf");
    const auto Garden=Read("outside.kwf");
    assert(Open(Garden) && Frame.Viewer && Frame.Yard.Park() && Frame.Yard.Flow==.375f);
    assert(Frame.Yard.Mats==0x8121u && Frame.Yard.Visible(0) && Frame.Yard.Visible(1) &&
           !Frame.Yard.Visible(2) && Frame.Yard.Visible(3));
    const auto Bell=Frame.Yard.Piece[3];
    assert(Bell.At.X==1100 && Bell.At.Y==500 && Bell.At.Z==700 && Bell.Z==-.6f && Bell.W==.8f);
    for (int I=0;I<96;++I) assert(!Frame.Open(Garden.data(),Garden.size()-96+I));
    const auto Corrupt=[&](unsigned Offset, unsigned Value)
    {
        auto Bad=Garden;
        std::memcpy(Bad.data()+Bad.size()-96+Offset,&Value,4);
        assert(!Open(Bad) && !Frame.Yard.Flags);
    };
    Corrupt(0,32);
    Corrupt(0,1); // trailing poses
    Corrupt(4,65536);
    Corrupt(8,0x7fc00000u);
    Corrupt(12,0x7f800000u);
    Corrupt(92,0);
    assert(!Open(Read("inside.kwf")) && !Frame.Yard.Flags);
    assert(Open(Garden) && Frame.Yard.Flags);
    assert(Open(Chair) && Frame.Viewer==(KoopLayers::CycleCamera | KoopScene::Seated));
    assert(!Frame.Yard.Flags);
    assert(Open(Eye) && (Frame.Viewer&KoopScene::Hidden) && !Frame.Tour.Id && !Frame.Secondary.Items);
    assert(!Open(Read("conflict.kwf")) && !Frame.Viewer);
    for (unsigned I=0;I<32;I++)
    {
        Bytes Bad=Chair;
        Bad[Bad.size()-4]=I;
        assert(Open(Bad)==(I==4 || I==8 || I==10 || I==12 || I==14));
    }
    assert(Open(Enter) && Frame.Tour.Id==1 && Frame.Tour.Seats==16601 && Frame.Secondary.Options==6);
    assert(Frame.Tour.Origin.X==-100000 && Frame.Tour.Origin.Y==100000 && Frame.Tour.Origin.Z==2000);
    assert(Frame.Secondary.Ambient==2.6f);
    assert(Open(Walk) && Frame.Tour.Id==1 && !Frame.Secondary.Options && !Frame.Viewer);
    assert(Frame.Tour.Origin.X==0 && Frame.Tour.Origin.Y==0 && Frame.Tour.Origin.Z==2000);
    for (unsigned I=0;I<7;I++)
    {
        Bytes Bad=Walk;
        std::memset(Bad.data()+Bad.size()-28+4*I,255,4);
        assert(!Open(Bad) && !Frame.Tour.Id);
    }
    Bytes Short=Walk;
    Short.pop_back();
    assert(!Open(Short));
}

static void Pitch()
{
    namespace P=KoopPitch;
    std::ifstream Read("pitch.txt");
    assert(Read);
    unsigned Count=0;
    double Area,Height,Down,R,G,B,Total=0.;
    while (Read>>Area>>Height>>Down>>R>>G>>B)
    {
        const double Response=P::Response(Area,Height,Down,.2126*R+.7152*G+.0722*B);
        assert(Response>0.);
        Total+=Response;
        if (++Count%6) continue;
        float Last=1001.f;
        // The field does not jump at either edge of the fade. Both the
        // painted bounce and the inverse-square spot use the same colour.
        for (int D=0;D<=26000;++D)
        {
            const float A=P::Blend(D);
            const float Drive=P::Drive(Total,.66f,A);
            const float Emission=.66f*(P::MinimumLens+(1.f-P::MinimumLens)*P::FieldNight(1.f,A));
            assert(std::abs(Drive*Total+Emission-.66)<.00001);
            assert(Drive<=Last && (D==0 || Last-Drive<.25f));
            if (D<=P::Inner) assert(A==1 && Drive>0);
            if (D>=P::Outer) assert(A==0 && Drive==0);
            Last=Drive;
        }
        assert(std::abs(P::Drive(Total,.363f,1.f)/P::Drive(Total,.66f,1.f)-.55f)<.0001f);
        assert(P::Drive(Total,0.f,1.f)==0);
        Total=0.;
    }
    assert(Read.eof() && Count>=48 && Count%6==0);
    assert(P::Warm(P::Wake-1.,false) && !P::Warm(P::Wake,false));
    assert(P::Warm(P::Sleep-1.,true) && !P::Warm(P::Sleep,true));
    assert(P::Response(20.,4500.,-.42,.9)==0. && P::Response(1.,8000.,.3,.9)==0.);
    assert(P::Drive(0.,1.f,1.f)==0.f);
    std::printf("Pitch: %u real banks, centre response through %u distance samples\n",Count,26001*(Count/6));
}

int main()
{
    Hall();
    Pitch();
    Tiers("dome.kst","Gocheok",16601,true,1.012f,1.390f);
    Tiers("sangam.kst","Sangam",66704,false,.568f,1.080f);
    Tiers("park.kst","Jamsil baseball",23750,false,1.008f,1.090f);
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
