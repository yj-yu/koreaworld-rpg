#include "../Source/KOOPWorld/Public/KoopWeather.h"

#include <algorithm>
#include <cassert>
#include <iterator>
#include <limits>
#include <fstream>
#include <iostream>
#include <vector>

using namespace KoopWeather;
using Bytes=std::vector<KoopLive::Byte>;

static Bytes Read(const std::string& Name)
{
    std::ifstream In(Name,std::ios::binary);
    assert(In);
    return Bytes(std::istreambuf_iterator<char>(In),{});
}

static bool Near(float A,float B)
{
    return std::abs(A-B)<1.e-5f;
}

static void Match(Position A,Position B)
{
    assert(Near(A.X,B.X) && Near(A.Y,B.Y) && Near(A.Z,B.Z));
}

int main(int Argc,char** Argv)
{
    assert(Argc==2);
    const std::string Home=Argv[1];
    const auto Support=Read(Home+"/Support.bin");
    assert(Support.size()==256*sizeof(KoopLive::U32));
    for (int I=0;I<256;++I)
    {
        KoopLive::U32 Expected;
        std::memcpy(&Expected,Support.data()+I*sizeof(Expected),sizeof(Expected));
        constexpr auto Required=KoopLayers::LightSchedules|KoopLayers::WeatherData|KoopLayers::TransportData|KoopLayers::PaintData;
        assert((Expected&Required)==Required);
        const bool Rig=(I&2)!=0,Faces=(I&1)!=0,Phone=(I&4)!=0,Flyer=(I&8)!=0;
        const bool Skewer=(I&16)!=0,Umbrella=(I&32)!=0,Cups=(I&64)!=0;
        if (I<4) assert(KoopLayers::Supported(Rig,Faces)==Expected);
        if (I<8) assert(KoopLayers::Supported(Rig,Faces,Phone)==Expected);
        if (I<16) assert(KoopLayers::Supported(Rig,Faces,Phone,Flyer)==Expected);
        if (I<32) assert(KoopLayers::Supported(Rig,Faces,Phone,Flyer,Skewer)==Expected);
        if (I<64) assert(KoopLayers::Supported(Rig,Faces,Phone,Flyer,Skewer,Umbrella)==Expected);
        if (I<128) assert(KoopLayers::Supported(Rig,Faces,Phone,Flyer,Skewer,Umbrella,Cups)==Expected);
        assert(KoopLayers::Supported(Rig,Faces,Phone,Flyer,Skewer,Umbrella,Cups,(I&128)!=0)==Expected);
    }
    const auto Extra=Read(Home+"/Support2.bin");
    assert(Extra.size()==16*sizeof(KoopLive::U32));
    for (int I=0;I<16;++I)
    {
        KoopLive::U32 Expected;
        std::memcpy(&Expected,Extra.data()+I*sizeof(Expected),sizeof(Expected));
        assert(!(Expected&0xffffu));
        const auto Features=KoopLayers::SupportedExt((I&2)!=0,(I&1)!=0,(I&4)!=0,(I&8)!=0);
        assert((Features<<KoopLayers::ExtensionShift)==Expected);
        if (I<4) assert(KoopLayers::SupportedExt(I>=2,(I&1)!=0)==Features);
    }
    KoopLayers::Frame Layers;
    auto Parse=[&](const Bytes& Data){return Layers.Open(Data.data(),Data.size());};
    {
        const auto Clear=Read(Home+"/Horizon.kxl");
        assert(Parse(Clear) && Layers.HasAir && !Layers.HasGround && Layers.Rainbow.Amount>0);
        const auto Sight=Layers.Horizon;
        assert(Sight.Valid() && Sight.Start==310 && Sight.End==5600 && Sight.R<Sight.G && Sight.G<Sight.B);
        const auto Noon=KoopVisibility::Fit(Sight,0.f,1.f);
        assert(Noon.StartCm==5500.f && Noon.Sun>0.f && Noon.R==Sight.R);
        const float MidpointCm=50.f*(Sight.Start+Sight.End);
        assert(Near(std::exp2(-.001f*Noon.Density*(MidpointCm-Noon.StartCm)),.5f));
        assert(Noon.Similar(KoopVisibility::Fit(Sight,12.f,1.f)));
        assert(!Noon.Similar(KoopVisibility::Fit(Sight,1000.f,1.f)));
        assert(KoopVisibility::Fit(Sight,0.f,0.f).Sun==0);
        const auto Hill=KoopVisibility::Fit(Sight,33000.f,1.f);
        assert(Near(Hill.Density,2.f*Noon.Density));
        assert(Near(KoopVisibility::Fit(Sight,1000000.f,1.f).Density,4.f*Noon.Density));
        assert(Near(KoopVisibility::Fit(Sight,-1000000.f,1.f).Density,.5f*Noon.Density));
        assert(Parse(Read(Home+"/HorizonIce.kxl")) && Layers.HasGround && Layers.Horizon.End==Sight.End);
        assert(!Parse(Read(Home+"/DoubleAir.kxl")));
        assert(!Layers.Horizon.End);
        auto Rain=Read(Home+"/RainAir.kxl");
        assert(Parse(Rain) && Layers.Horizon.Start<0 && Layers.HasAir);
        const float Length=-Layers.Horizon.Start;
        const auto Storm=KoopVisibility::Fit(Layers.Horizon,0.f,1.f);
        assert(Storm.StartCm==0 && Storm.Sun==0 && Storm.Density>Noon.Density);
        if (Storm.Density<.25f)
            assert(Near(std::exp2(-.1f*Storm.Density*Length),std::exp(-1.f)));
        const auto Original=Rain;
        for (int I=0;I<5;++I)
        {
            const float Bad=std::numeric_limits<float>::quiet_NaN();
            std::memcpy(Rain.data()+Rain.size()-20+4*I,&Bad,4);
            assert(!Parse(Rain));
            Rain=Original;
        }
        const auto Tag=Rain.size()-68;
        assert(!std::memcmp(Rain.data()+Tag,"ATM3",4));
        Rain[Tag+3]='4';
        assert(!Parse(Rain));
        assert(Parse(Read(Home+"/Ground.kxl")) && !Layers.Horizon.Valid());
        std::cout<<"Visibility follows the active sky, rain and local pavement\n";
    }
    {
        const auto Frame=Read(Home+"/Night.kxl");
        const auto Table=Read(Home+"/Stars.bsc");
        const auto Samples=Read(Home+"/StarSamples.bin");
        assert(Parse(Frame));
        const auto Session=Layers.Base.State.Session;
        const auto Stars=Layers.Stars;
        assert(Stars.Valid() && Stars.Matches(Table.data(),Table.size(),Session));
        assert(!Stars.Matches(Table.data(),Table.size(),Session+1));
        assert(!Stars.Matches(Table.data(),Table.size()-1,Session));
        for (unsigned I : {0,4,8,12,16,28,32})
        {
            auto Bad=Table;
            std::memset(Bad.data()+I,255,4);
            assert(!Stars.Matches(Bad.data(),Bad.size(),Session));
        }
        for (unsigned I : {0,4,8,12,16,20,24,28,64,76,80,200})
        {
            auto Bad=Frame;
            std::memset(Bad.data()+Bad.size()-sizeof(Stars)+I,I==0 ? 0 : 255,4);
            assert(!Parse(Bad) && !Layers.Stars.Revision);
        }
        std::size_t Offset=0;
        const auto Take=[&](void* Out,std::size_t Size)
        {
            assert(Offset+Size<=Samples.size());
            std::memcpy(Out,Samples.data()+Offset,Size);
            Offset+=Size;
        };
        unsigned Visible=0,Min=Stars.Count,Max=0;
        for (int K=0;K<30;++K)
        {
            KoopStars::View Sky;
            Take(&Sky,sizeof(Sky));
            assert(Sky.Matches(Table.data(),Table.size(),Session));
            auto Test=Sky;
            Test.Seconds+=.5f;
            Test.Clear*=.5f;
            assert(Sky.SameLayout(Test));
            Test.Planets[2].Magnitude=11.f;
            assert(!Sky.SameLayout(Test));
            unsigned Expected=0,Actual=0;
            Take(&Expected,sizeof(Expected));
            for (unsigned I=0;I<Sky.Count+5;++I)
            {
                KoopStars::Point Body;
                if (I<Sky.Count) std::memcpy(&Body,Table.data()+16+I*sizeof(Body),sizeof(Body));
                else Body=Sky.Planets[I-Sky.Count];
                KoopStars::Light Lamp;
                if (!Sky.Project(Body,Lamp)) continue;
                float Values[7];
                Take(Values,sizeof(Values));
                assert(Values[0]==float(I));
                assert(Near(Lamp.North,Values[1]) && Near(Lamp.East,Values[2]) && Near(Lamp.Up,Values[3]));
                assert(Near(Lamp.Diameter,Values[4]) && Near(Lamp.Strength,Values[5]) && Near(Lamp.Variation,Values[6]));
                assert(Lamp.Frequency>=9.f && Lamp.Frequency<=16.f && std::abs(Lamp.Phase)<3.142f);
                ++Actual;
            }
            assert(Actual==Expected);
            Min=std::min(Min,Actual);
            Max=std::max(Max,Actual);
            Visible+=Actual;
        }
        assert(Offset==Samples.size() && Max>10*Min && Visible>0);
        std::cout<<"PASS star field and planets in 30 skies, "<<Visible<<" projections, "<<Min<<" to "<<Max<<" points\n";
    }
    {
        const auto Data=Read(Home+"/Full.kxl");
        const auto Map=Read(Home+"/Full.kml");
        assert(Parse(Read(Home+"/PlainMoon.kxl")) && Layers.Moon.Distance>0 && !Layers.Moon.Revision);
        assert(Parse(Data) && Layers.HasAir && Layers.Moon.Valid(Layers.Base.State));
        const auto D=Layers.Moon;
        const auto Session=Layers.Base.State.Session;
        assert(D.Z>.98f && D.Opacity==1.f && D.Revision);
        const auto Match=[&](const Bytes& Sheet){
            return KoopMoon::Matches(Sheet.data(),Sheet.size(),Session,D.Revision);
        };
        assert(Match(Map) && !Match(Read(Home+"/Moon.kml")));
        assert(!KoopMoon::Matches(Map.data(),Map.size(),Session+1,D.Revision));
        assert(!KoopMoon::Matches(Map.data(),Map.size()-1,Session,D.Revision));
        for (unsigned Offset : {0,4,8,12})
        {
            auto Bad=Map;
            Bad[Offset]^=1;
            assert(!Match(Bad));
        }
        for (unsigned Offset : {4,8,12,16,20,24,28,32})
        {
            auto Bad=Data;
            const float Unavailable=std::numeric_limits<float>::quiet_NaN();
            std::memcpy(Bad.data()+Bad.size()-sizeof(D)+Offset,&Unavailable,sizeof(float));
            assert(!Parse(Bad) && !Layers.Moon.Distance);
        }
        assert(Parse(Read(Home+"/Arc.kxl")) && !Layers.Moon.Distance);
        std::cout<<"PASS lunar phase, matching texture, date jump, stale file and invalid transforms\n";
    }
    {
        const auto Data=Read(Home+"/Arc.kxl");
        assert(Parse(Data) && Layers.HasAir);
        const auto Pair=Layers.Rainbow;
        assert(Pair.Valid() && Pair.Amount>.31f && Near(Pair.Secondary,.43f));
        assert(Near(Pair.Centre[0],3.f) && Near(Pair.Axis[0],0.f));
        assert(Near(Pair.Axis[1],-.9396926f) && Near(Pair.Axis[2],.3420201f));
        assert(std::abs(Pair.Centre[1]+1200.f*Pair.Axis[1])<.001f);
        assert(Near(Pair.Height,Pair.Centre[2]+4.f));
        constexpr double Degrees=57.29577951308232;
        const double Angles[]={40.6,42.4,50.1,53.6};
        for (int I=0;I<4;++I)
            assert(std::abs(Degrees*std::atan(Pair.Radius[I]/1200.)-Angles[I])<.001);

        struct XY {double X,Y;};
        std::vector<XY> Points;
        int Count=0;
        double Area[2]{};
        Pair.Rings([&](double X,double Y) {Points.push_back({X,Y});},[&](int I,int J,int K)
        {
            const int Half=2*Pair.Sides;
            const int Ring=I/Half;
            assert(Ring==J/Half && Ring==K/Half && Ring<2);
            const auto A=Points.at(I),B=Points.at(J),C=Points.at(K);
            const double Twice=(B.X-A.X)*(C.Y-A.Y)-(C.X-A.X)*(B.Y-A.Y);
            assert(Twice>0.);
            Area[Ring]+=.5*Twice;
            ++Count;
        });
        assert(Points.size()==4*Pair.Sides && Count==4*Pair.Sides);
        for (int I=0;I<2;++I)
        {
            const double A=Pair.Radius[2*I],B=Pair.Radius[2*I+1];
            const double Coverage=Area[I]/(3.141592653589793*(B*B-A*A));
            assert(Coverage>=1. && Coverage<1.02);
        }
        assert(Parse(Read(Home+"/ArcFirst.kxl")) && Pair.SameSheet(Layers.Rainbow));
        assert(!Parse(Read(Home+"/NoAir.kxl")));
        assert(!Parse(Bytes(Data.begin(),Data.end()-1)));
        for (int I=0;I<13;++I)
        {
            auto Bad=Data;
            const float Value=I==3 ? 9.f : std::numeric_limits<float>::quiet_NaN();
            std::memcpy(Bad.data()+Bad.size()-sizeof(Pair)+4*I,&Value,4);
            assert(!Parse(Bad) && !Layers.Rainbow.Amount);
        }
        std::cout<<"PASS primary and secondary directions, 384 triangles, session opt-in and malformed rainbow fields\n";
    }
    assert(!Parse(Read(Home+"/Duplicate.kxl")));
    {
        auto Data=Read(Home+"/River.kxl");
        assert(Parse(Data) && Layers.HasAir && Layers.HasRiver && Layers.Han.Jets==1u);
        assert(Near(Layers.Han.Wave,1.674f) && Near(Layers.Han.Rain,.2f));
        assert(Near(Layers.Han.Cloud,.45f) && Near(Layers.Han.Shade,.3f));
        const auto Begin=Data.size()-sizeof(KoopLayers::River);
        assert(!std::memcmp(Data.data()+Begin-8,"HAN1",4));
        for (int I=0;I<5;++I)
        {
            auto Invalid=Data;
            std::memset(Invalid.data()+Begin+4*I,255,4);
            assert(!Parse(Invalid) && !Layers.HasRiver);
        }
        auto Dry=Data;
        std::memset(Dry.data()+Begin+8,0,4);
        assert(!Parse(Dry));
        Data.pop_back();
        assert(!Parse(Data));
    }
    {
        auto Data=Read(Home+"/Pools.kxl");
        assert(Parse(Data) && Layers.HasRiver && Layers.Pools.Valid());
        const auto Plan=Layers.Pools.Revision;
        unsigned Count=0;
        for (unsigned I=0;I<32;++I)
        {
            Count+=Layers.Pools.Wet(Plan,I);
            assert(!Layers.Pools.Wet(Plan+1,I));
        }
        assert(Count==14 && !Layers.Pools.Wet(Plan,32));
        const auto Begin=Data.size()-sizeof(KoopLayers::River)-sizeof(KoopLayers::PoolState);
        assert(!std::memcmp(Data.data()+Begin-8,"HAN2",4));
        auto Wrong=Data;
        Wrong.back()|=128;
        assert(!Parse(Wrong) && !Layers.Pools.Revision);
        Wrong=Data;
        std::memset(Wrong.data()+Data.size()-8,0,4);
        assert(!Parse(Wrong));
        Wrong=Data;
        Wrong[Begin-5]='1';
        assert(!Parse(Wrong));
        Data.pop_back();
        assert(!Parse(Data));
        assert(Parse(Read(Home+"/River.kxl")) && !Layers.Pools.Revision);
    }
    for (const auto* Sample:{"Ground","Rebased"})
    {
        auto Packet=Read(Home+"/"+Sample+".kxl");
        assert(Parse(Packet) && Layers.HasAir && Layers.HasGround);
        assert(!Layers.HasRiver && !Layers.Han.Jets);
        const auto& G=Layers.Ground;
        const bool Moved=std::string(Sample)=="Rebased";
        Match(G.Origin,Moved ? Position{0,0,2000} : Position{-100000,100000,2000});
        KoopLive::Byte Pix[256]{};
        G.Pixels(Pix);
        for (unsigned K=0;K<64;++K)
        {
            assert(Pix[4*K]==(K%32)*8 && Pix[4*K+1]==((5*K+3)%32)*8);
            assert(Pix[4*K+2]==(K>=32?255:0) && Pix[4*K+3]==255);
        }
        Packet.back()|=128;
        assert(!Parse(Packet) && !Layers.HasGround);
        Packet.pop_back();
        assert(!Parse(Packet));
    }
    assert(Parse(Read(Home+"/Rain.kxl")) && Layers.HasAir && !Layers.HasGround);
    std::cout<<"Same packed pavement in two adjacent tiles, ATM1 fallback and ATM2 checks passed.\n";
    Field Motion;
    for (const auto* Case:{"Drizzle","Rain","Storm","Snow","Blizzard","Clear","Wind","Frost"})
    {
        const std::string File=Home+"/"+Case;
        const auto Base=Read(File+".kwf"),Plus=Read(File+".kxl");
        assert(Parse(Base) && !Layers.HasAir && !Motion.Advance(Layers,.1,.001f));
        const auto Original=World(Layers);
        assert(Original.Wet==Layers.Base.State.Wet && Original.Snow==Layers.Base.State.Snow);
        assert(Parse(Plus) && Layers.HasAir);
        auto& F=Layers.Base.State;
        auto& A=Layers.Atmosphere;
        const auto Air=World(Layers);
        assert(Air.Wet==std::max(F.Wet,A.Film));
        assert(Air.Snow==std::max(F.Snow,A.Frost));
        assert(Near(Air.Cloud,std::max(F.Cloud,std::max(F.Wet,.95f*A.Falling))));
        if (std::string(Case)=="Frost") assert(Near(Air.Snow,.89f) && Near(Air.Wet,.71f));
        const bool Active=Motion.Advance(Layers,.016,.001f);
        assert(Active==(F.Weather==2 || F.Weather==3));
        if (Active)
        {
            // Rebase the same camera to another km tile at zero elapsed time.
            const auto Near0=Motion.NearPhase,Far0=Motion.FarPhase;
            F.South-=1; F.East+=1;
            F.View.Eye.X-=100000.f; F.View.Eye.Y-=100000.f;
            assert(Motion.Advance(Layers,0,.001f));
            Match(Motion.NearPhase,Near0);
            Match(Motion.FarPhase,Far0);
            const auto Before=Motion.North;
            const double Carry=F.Weather==3 ? .45 : .72;
            assert(Motion.Advance(Layers,.25,.001f));
            assert(std::abs(Motion.North-Before-A.North*Carry*.25)<1.e-8);
            // A stalled session never winds the field forward.
            const auto Age=Motion.Age;
            assert(Motion.Advance(Layers,5,.001f) && Motion.Age==Age);
            F.Inside=1;
            assert(!Motion.Advance(Layers,.25,.001f));
        }
        // All ten fields are bounded on the wire. Corrupt data must not
        // leak a previous layer, even when the first frame was valid.
        assert(Plus.size()>=44); // length field and ten weather values
        for (unsigned Offset=0;Offset<40;Offset+=4)
        {
            auto Bad=Plus;
            const U32 Nan=0x7fc00000;
            std::memcpy(&Bad.at(Bad.size()-40+Offset),&Nan,4);
            assert(!Parse(Bad) && !Layers.HasAir);
        }
        for (std::size_t N=0;N<Plus.size();++N) assert(!Layers.Open(Plus.data(),N));
        auto Invalid=Plus;
        Invalid.at(Invalid.size()-44)=39;
        assert(!Parse(Invalid));
    }
    std::cout<<"PASS 8 weather states, km rebasing, field drift, legacy input and malformed layers\n";
}
