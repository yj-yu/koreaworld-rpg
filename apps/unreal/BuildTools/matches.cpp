// Consume exact KXL1 packets, the corresponding cached KWM1 and positions
// evaluated independently by THREE.SkinnedMesh.applyBoneTransform.
#include "../Source/KOOPWorld/Public/KoopLayers.h"
#include "../Source/KOOPWorld/Public/KoopSupporters.h"
#include <cassert>
#include <fstream>
#include <iostream>
#include <iterator>
#include <string>
#include <vector>

using namespace KoopMatch;
using Bytes=std::vector<Byte>;

static Bytes Read(const std::string& Path)
{
    std::ifstream In(Path,std::ios::binary);
    assert(In);
    return Bytes(std::istreambuf_iterator<char>(In),{});
}

int main(int Argc,char** Argv)
{
    assert(Argc>=3);
    History Track;
    const Rigid Rest{{{1,0,0,2},{0,1,0,5},{0,0,1,7}}};
    assert(Track.Advance(Rest,true) && Track.Previous.A[0][3]==2.f);
    auto Other=Rest;
    Other.A[0][3]=3.f;
    assert(Track.Advance(Other,false) && Track.Previous.A[0][3]==2.f);
    assert(Track.Advance(Other,false) && Track.Previous.A[0][3]==3.f);
    assert(!Track.Advance(Other,false));
    assert(Track.Advance({},false) && Track.Previous.A[0][0]==0.f);
    assert(Track.Advance(Rest,false) && Track.Previous.A[0][0]==1.f);
    assert(Track.Advance(Other,true) && Track.Previous.A[0][3]==3.f);
    const auto Dir=std::string(Argv[1])+"/";
    auto Seats=Read(Dir+"stand.bin");
    assert(FanPlan::Check(Seats.data(),Seats.size()));
    assert(!FanPlan::Check(Seats.data(),Seats.size()-1));
    assert(!FanPlan::Check(nullptr,0));
    for (const U32 Offset:{14,16,18})
    {
        auto Broken=Seats;
        std::memset(Broken.data()+Offset,0xff,2);
        assert(!FanPlan::Check(Broken.data(),Broken.size()));
    }
    std::memset(Seats.data(),0xff,4);
    assert(!FanPlan::Check(Seats.data(),Seats.size()));
    const U32 Groups=U32(Seats.size()/sizeof(StandRow));
    assert(Groups==9500);
    assert(FanPlan::Draw(0,Groups,Groups)==FanPlan::Slice);
    assert(FanPlan::Draw(Groups,Groups,Groups)==Groups);
    assert(FanPlan::Draw(Groups,Groups+1,Groups)==0);
    assert(FanPlan::Draw(Groups,Groups-1,Groups)==FanPlan::Slice);
    for (U32 Count=0;Count<=Groups;++Count)
    {
        U32 Prefix=0;
        for (U32 I=0;I<FanPlan::Casts;++I)
        {
            const U32 C=FanPlan::Count(Count,I);
            assert(!C || (C-1)*FanPlan::Casts+I<Count);
            assert(C*FanPlan::Casts+I>=Count);
            Prefix+=C;
        }
        assert(Prefix==Count);
    }
    std::cout<<"Jamsil occupied seats "<<Groups<<"\n";
    std::size_t Total=0,Hidden=0;
    double Worst=0.;
    for (int K=2; K<Argc; ++K)
    {
        const auto Name=Dir+Argv[K];
        auto Wire=Read(Name+".kwf");
        const auto Ref=Read(Name+".ref");
        KoopLayers::Frame Packet;
        assert(Packet.Open(Wire.data(),Wire.size()));
        const auto& Match=Packet.Match;
        assert(Match.Rows && Match.Info.Joints);
        const auto Data=Read(Dir+"Scene_"+std::to_string(Match.Info.Mesh)+".ksb");
        KoopGeometry::View Mesh;
        assert(KoopScene::Shape(Mesh,Data.data(),Data.size()));
        assert(Ref.size()==Mesh.Vertices*12u);
        for (U32 I=0; I<Mesh.Vertices; ++I)
        {
            const auto V=Mesh.At(I);
            assert(Vertex(V,Match.Info.Joints));
            const auto Joint=Match.At(U32(V.UV[0]));
            double Error=0.;
            bool Visible=Joint.Dot(0,0)!=0.f;
            Hidden+=!Visible;
            for (int Axis=0; Axis<3; ++Axis)
            {
                float Expected;
                std::memcpy(&Expected,Ref.data()+12*I+4*Axis,4);
                float X=Joint.A[Axis][3];
                for (int J=0; J<3; ++J) X+=V.P[J]*Joint.A[Axis][J];
                X+=Match.Info.Centre[Axis];
                assert(std::isfinite(X) && std::isfinite(Expected));
                Error+=double(X-Expected)*(X-Expected);
            }
            Worst=std::max(Worst,std::sqrt(Error));
            ++Total;
        }
        auto Invalid=Mesh.At(0);
        Invalid.UV[0]=float(Match.Info.Joints);
        assert(!Vertex(Invalid,Match.Info.Joints));
        Invalid.UV[0]=.5f;
        assert(!Vertex(Invalid,Match.Info.Joints));
        const auto Start=std::size_t(Match.Rows-Wire.data())-sizeof(Header);
        const auto Size=sizeof(Header)+sizeof(Rigid)*Match.Info.Joints;
        if (Match.Info.Kind==Football)
        {
            assert(Match.Fans.Count && Match.Fans.Count<=Groups && !Match.Print);
            View Stand;
            assert(Stand.Open(Wire.data()+Start,Size+sizeof(Supporters)));
            assert(Stand.Open(Wire.data()+Start,Size) && !Stand.Fans.Count);
            auto Wrong=Wire;
            std::memset(Wrong.data()+Start+Size,0xff,4);
            assert(!Stand.Open(Wrong.data()+Start,Size+sizeof(Supporters)));
        }
        else
        {
            assert(!Match.Fans.Count && Match.Print);
            const auto Sheet=Read(Dir+"Scene_"+std::to_string(Match.Print)+".ksb");
            KoopScene::Sign Page;
            assert(Page.Open(Sheet.data(),Sheet.size()) && Page.Width==256 && Page.Height==192);
            assert(Page.Pixels[3]==255 && Page.Pixels[7]==0);
            View Strip;
            assert(Strip.Open(Wire.data()+Start,Size) && !Strip.Print);
            for (const U32 Bad:{0u,Match.Info.Mesh,0xffffffffu})
            {
                auto Wrong=Wire;
                std::memcpy(Wrong.data()+Start+Size,&Bad,4);
                assert(!Strip.Open(Wrong.data()+Start,Size+4));
            }
            U32 Ink=0;
            for (U32 J=0;J<Mesh.Vertices;++J)
            {
                const auto V=Mesh.At(J);
                if (V.Tags[0]>=0.f) ++Ink;
            }
            assert(Ink && Ink<Mesh.Vertices);
            auto UV=Mesh.At(0);
            UV.Tags[0]=-1;UV.Tags[1]=.2f;
            assert(!Printed(UV));
            UV.Tags[0]=1.1f;
            assert(!Printed(UV));
        }
        View Truncated;
        assert(!Truncated.Open(Wire.data()+Start,Size-1));
        assert(!Truncated.Open(Wire.data()+Start,Size+1));
        assert(!Truncated.Open(nullptr,Size));
        for (const auto Offset:{0,4,8,12,16,20,24,28,32,44,48,64})
        {
            auto Bad=Wire;
            std::memset(Bad.data()+Start+Offset,0xff,4);
            KoopLayers::Frame Broken;
            assert(!Broken.Open(Bad.data(),Bad.size()) && !Broken.Match.Rows);
        }
        auto Bad=Wire;
        const U32 Kind=Match.Info.Kind==Dome ? U32(Diamond) : U32(Dome);
        std::memcpy(Bad.data()+Start+4,&Kind,4);
        assert(!Packet.Open(Bad.data(),Bad.size()) && !Packet.Match.Rows);
    }
    std::cout<<"Sports: "<<Total<<" corners, "<<Hidden<<" collapsed, worst "<<10.*Worst<<" mm\n";
    assert(Total && Hidden && Worst<.1);
}
