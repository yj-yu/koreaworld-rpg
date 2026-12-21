// Portable reader check. Unreal takes these IDs from the first vertex
// before the mesh is handed to the GPU.
#include "../Source/KOOPWorld/Public/KoopDistrict.h"
#include "../Source/KOOPWorld/Public/KoopLayers.h"
#include <cassert>
#include <fstream>
#include <iostream>
#include <limits>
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
    KoopLayers::Frame Frame;
    const auto Legacy=Load(Dir+"Legacy.kxl");
    assert(Frame.Open(Legacy.data(),Legacy.size()));
    for (const auto* Name : {"SkyFirst.kxl","SkyLast.kxl"})
    {
        const auto Packet=Load(Dir+Name);
        assert(Frame.Open(Packet.data(),Packet.size()) && Frame.HasAir);
        const auto& Air=Frame.Atmosphere;
        assert(Air.Density==0 && Air.Opacity==.5f && Air.Film==.25f && Air.Falling==.125f);
        assert(Air.North==-1 && Air.East==2 && Frame.Rates[0]==.1f && Frame.Rates[3]==.4f);
    }
    for (int I=0;I<3;I++)
    {
        auto Packet=Load(Dir+std::to_string(I)+".kxl");
        assert(Frame.Open(Packet.data(),Packet.size()));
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
