// Portable reader check. Unreal takes these IDs from the first vertex
// before the mesh is handed to the GPU.
#include "../Source/KOOPWorld/Public/KoopDistrict.h"
#include "../Source/KOOPWorld/Public/KoopLayers.h"
#include "../Source/KOOPWorld/Public/KoopLandmark.h"
#include "../Source/KOOPWorld/Public/KoopSkyline.h"
#include <cassert>
#include <fstream>
#include <iostream>
#include <limits>
#include <string>
#include <vector>

using Bytes=std::vector<unsigned char>;
static Bytes Load(const std::string& Path)
{
    std::ifstream In(Path,std::ios::binary);
    assert(In);
    return Bytes(std::istreambuf_iterator<char>(In),{});
}
int main(int Argc,char** Argv)
{
    assert(Argc==2);
    const std::string Dir=std::string(Argv[1])+"/";
    using KoopDistrict::Code;
    assert(Code(-1.,1.)==0 && Code(-4096.,-4096.)==0xffffff);
    assert(Code(.2,1.)<0 && Code(-3.5,3.)<0 && Code(-1.,0.)<0 && Code(-1.,-4097.)<0);
    assert(Code(std::numeric_limits<double>::quiet_NaN(),1.)<0);
    assert(Code(-2.,std::numeric_limits<double>::infinity())<0);
    std::ifstream Site(Dir+"Signs.txt");
    int Id=0,A=0,B=0,Count=0;
    while (Site>>Id>>A>>B)
    {
        assert(Id==Code(A,B) && Id==Code(A,-B));
        ++Count;
    }
    assert(Count>0);
    assert(KoopLayers::Supported(false)&KoopLayers::DistrictData);
    assert(KoopLayers::Supported(false)&KoopLayers::LandmarkData);
    KoopLandmark::Offices Offices;
    double Codes[48];
    for (int Pass=0;Pass<66;++Pass)
    {
        for (int I=0;I<48;++I)
        {
            const int K=(Pass+I)%66;
            Codes[I]=(K%33==0 ? 9 : 19+K%33)+(K>=33 ? 64 : 0);
        }
        assert(Offices.Set(Codes));
        for (int Row=0;Row<4;++Row) for (int Side=0;Side<2;++Side) for (int Bay=0;Bay<6;++Bay)
        {
            const float F=float(Offices.Words[Row][2*Side+(Bay>=3)]);
            const unsigned Value=(unsigned(F+.5f)>>(7*(Bay%3)))&127u;
            assert(Value==Codes[12*Row+6*Side+Bay]);
        }
    }
    for (double Bad:{-1.,0.,10.,19.,25.1,52.,116.,128.,std::numeric_limits<double>::quiet_NaN()})
    {
        Codes[47]=Bad;
        assert(!Offices.Set(Codes));
    }
    KoopLandmark::Schedule Clock,Extra;
    KoopLandmark::Light Light;
    const double Tint[]={.76,.72,.68},Original[]={.38,.36,.34};
    assert(!Light.Bind(Clock,Tint,.5,Original));
    assert(!Clock.Set(-1,.55,1,true,1.18));
    assert(!Clock.Set(0,.55,1,true,std::numeric_limits<double>::infinity()));
    assert(Clock.Set(0,.55,1,true,1.18));
    assert(Extra.Set(0,.55,1,false,0) && !(Extra==Clock));
    assert(Light.Bind(Extra,Tint,.5,Original));
    assert(Light.At(2).R==.38f && Light.At(1).B==float(.34*.55));
    assert(!Light.Bind(Clock,Tint,std::numeric_limits<double>::quiet_NaN(),Original));
    assert(Light.Bind(Clock,Tint,.5,Original));
    assert(Light.At(0).R==0.f && Light.At(1).G==float(.72*.55*1.18));
    assert(Light.At(2).B==float(.68*1.18) && Light.At(3).G==.36f);
    KoopLayers::Frame Frame;
    std::ifstream Rows(Dir+"Skyline.txt");
    double Values[8];
    int Total=0;
    while (Rows>>Values[0])
    {
        for (int I=1;I<8;++I) assert(Rows>>Values[I]);
        KoopSkyline::Beam Lamp;
        assert(Lamp.Open(Values));
        assert(Lamp.A.North==-100.*Values[2] && Lamp.B.North==-100.*Values[5]);
        assert(Lamp.A.East==100.*Values[0] && Lamp.B.East==100.*Values[3]);
        assert(Lamp.A.Up==100.*Values[1] && Lamp.B.Up==100.*Values[4]);
        assert(Lamp.Colour==Values[6] && Lamp.Radius==Values[7]);
        assert(std::abs(Lamp.B.East-Lamp.A.East-Lamp.Delta.East*100.)<.000001);
        assert(std::abs(Lamp.B.Up-Lamp.A.Up-Lamp.Delta.Up*100.)<.000001);
        assert(std::abs(Lamp.B.North-Lamp.A.North-Lamp.Delta.North*100.)<.000001);
        for (double& V:Values)
        {
            const double Good=V;
            V=std::numeric_limits<double>::quiet_NaN();
            assert(!Lamp.Open(Values) && Lamp.Radius==0.);
            V=Good;
        }
        ++Total;
    }
    assert(Total>0 && Rows.eof());
    KoopSkyline::Beam RejectedBeam;
    assert(!RejectedBeam.Open({0,0,0,0,0,0,1234,.5}));
    assert(!RejectedBeam.Open({0,0,0,1,1,1,1234,0}));
    assert(!RejectedBeam.Open({0,0,0,1,1,1,16777216,.1}));
    assert(!RejectedBeam.Open({0,0,0,1,1,1,1234.5,.1}));
    assert(!RejectedBeam.Open({0,0,0,1,2000,1,1234,.5}));
    std::cout<<"[PASS] "<<Total<<" roof segments in north, east and up."<<std::endl;
    const auto Legacy=Load(Dir+"Legacy.kxl");
    assert(Frame.Open(Legacy.data(),Legacy.size()));
    for (const auto* Name : {"SkyFirst.kxl","SkyLast.kxl","LandmarkFirst.kxl","LandmarkLast.kxl"})
    {
        const auto Packet=Load(Dir+Name);
        assert(Frame.Open(Packet.data(),Packet.size()) && Frame.HasAir);
        assert(Frame.LandmarkPhase==(Name[0]=='L'?1u:3u));
        const auto& Air=Frame.Atmosphere;
        assert(Air.Density==0 && Air.Opacity==.5f && Air.Film==.25f && Air.Falling==.125f);
        assert(Air.North==-1 && Air.East==2 && Frame.Rates[0]==.1f && Frame.Rates[3]==.4f);
    }
    for (int I=0;I<3;I++)
    {
        auto Lights=Load(Dir+"Lamp"+std::to_string(I)+".kxl");
        assert(Frame.Open(Lights.data(),Lights.size()));
        assert(Frame.LandmarkPhase==(I==0?0u:I==1?2u:1u));
        assert(Frame.Skyline<0);
        auto Strip=Load(Dir+"Roof"+std::to_string(I)+".kxl");
        assert(Frame.Open(Strip.data(),Strip.size()));
        assert(Frame.LandmarkPhase==(I==0?0u:I==1?2u:1u));
        assert(Frame.Skyline==(I==0?0.f:I==1?1.f:.18375f));
        for (const float Invalid:{-1.f,1.1f,std::numeric_limits<float>::quiet_NaN()})
        {
            std::memcpy(Strip.data()+Strip.size()-4,&Invalid,4);
            assert(!Frame.Open(Strip.data(),Strip.size()));
        }
        assert(Frame.Open(Legacy.data(),Legacy.size()) && Frame.LandmarkPhase==3u && Frame.Skyline<0);
        for (const auto Bad : {3u,0xffffffffu,0x7fc00000u})
        {
            std::memcpy(Lights.data()+Lights.size()-4,&Bad,4);
            assert(!Frame.Open(Lights.data(),Lights.size()));
        }
        auto Packet=Load(Dir+std::to_string(I)+".kxl");
        assert(Frame.Open(Packet.data(),Packet.size()));
        assert(Frame.LandmarkPhase==3u);
        assert(Frame.Base.State.Hour==12.f);
        assert(!Frame.HasAir && Frame.Atmosphere.Density==0 && Frame.Atmosphere.Falling==0);
        assert(Frame.Atmosphere.Opacity==0 && Frame.Atmosphere.Film==0);
        assert(std::abs(Frame.Districts[0]-(I==2?.57f:I==1?.95f:.0855f))<.00001f);
        assert(Frame.Districts[1]>0 && Frame.Districts[2]>0 && Frame.Districts[3]>0);
        for (int J=0;J<4;J++)
        {
            auto Invalid=Packet;
            const float Value=J%2?std::numeric_limits<float>::quiet_NaN():1.2f;
            std::memcpy(Invalid.data()+Invalid.size()-16+J*4,&Value,4);
            assert(!Frame.Open(Invalid.data(),Invalid.size()));
        }
    }
    std::cout<<"[PASS] "<<Count<<" district surface IDs, reflected ranges, legacy and preset lighting."<<std::endl;
}
