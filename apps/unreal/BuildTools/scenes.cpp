// Portable test of the negotiated native scene reader, including unaligned
// scene data, invalid dimensions, invalid transforms, and asset truncation.
#include "../Source/KOOPWorld/Public/KoopLayers.h"
#include "../Source/KOOPWorld/Public/KoopTreads.h"
#include <cassert>
#include <fstream>
#include <iostream>
#include <iterator>
#include <string>
#include <unordered_set>
#include <vector>

using namespace KoopScene;
using Bytes=std::vector<Byte>;
static Bytes File(const std::string& Path)
{
    std::ifstream In(Path,std::ios::binary);
    assert(In);
    return Bytes(std::istreambuf_iterator<char>(In),{});
}
static Bytes Corrupt(const Bytes& In,std::size_t Start)
{
    Bytes Copy=In;
    for (unsigned K=0;K<4;++K) Copy.at(Start+K)=255;
    return Copy;
}
int main(int Argc,char** Argv)
{
    assert(Argc>=3 && (KoopLayers::Supported(false)&KoopLayers::SceneData));
    {
        FKoopTreads Stair;
        assert(!Stair.Valid() && Stair.Lift(0,2000,64)==0);
        assert(Stair.Append(1990,64) && !Stair.Append(1990,48) && !Stair.Append(2022,68));
        assert(Stair.Append(2022,48) && Stair.Append(2055,32) && !Stair.Valid());
        assert(Stair.Append(2088,16) && Stair.Valid());
        assert(Stair.Lift(0,2000,50)==-2 && Stair.Lift(0,2040,30)==2);
        assert(Stair.Lift(0,2055,24)==0 && Stair.Lift(0,2110,23)==-23);
        assert(Stair.Lift(0,2200,22)==0 && Stair.Lift(445,2000,50)==0 && Stair.Lift(0,2000,14)==0);
        // No backwards pops or discontinuities through a riser.
        double Last=48.;
        for (int T=20100;T<=20340;++T)
        {
            const double H=40.+Stair.Lift(0,T*.1,40.);
            assert(H<=Last+1e-8 && Last-H<.16);
            Last=H;
        }
        assert(Last==32.);
    }
    {
        Pose Poses[2]{};
        Poses[0].Style=Plate;
        Poses[1].Style=Contact;
        Poses[1].Mesh=7;
        Scene Test;
        Test.Items=reinterpret_cast<const Byte*>(Poses);
        auto Loaded=[](const Pose&){return true;};
        assert(!Test.Enclosed(Loaded));
        Test.Count=2;
        assert(!Test.Enclosed(Loaded));
        for (const auto Style : {Solid,Tunnel})
        {
            Poses[1].Style=Style;
            assert(!Test.Enclosed([](const Pose& Posed){return Posed.Mesh==8;}));
            assert(Test.Enclosed([](const Pose& Posed){return Posed.Mesh==7;}));
            Test.Options=Exterior;
            assert(!Test.Enclosed(Loaded));
            Test.Options=0;
        }
    }
    const std::string Dir=std::string(Argv[1])+"/";
    {
        const auto Raw=File(Dir+"Through.kxl");
        KoopLayers::Frame Door;
        assert(Door.Open(Raw.data(),Raw.size()) && Door.HasPassage);
        const auto Entry=Door.Entry;
        assert(Entry.Flags==45 && Entry.Intensity==38.f);
        for (int I=0;I<2;++I)
        {
            const float Yaw=Entry.Angle(I);
            assert(std::abs(Entry.Span()*std::cos(Yaw)-.6f)<1e-5f);
            assert(std::abs(Entry.Span()*std::sin(Yaw)-(I ? -.776f : .776f))<1e-5f);
        }
        for (int Offset : {4,8,12,16,20,24})
        {
            const auto Damaged=Corrupt(Raw,Raw.size()-Offset);
            assert(!Door.Open(Damaged.data(),Damaged.size()) && !Door.HasPassage);
        }
        for (U32 Flags : {4u,8u,16u,7u,64u})
        {
            auto Copy=Raw;
            std::memcpy(Copy.data()+Copy.size()-16,&Flags,4);
            assert(!Door.Open(Copy.data(),Copy.size()));
        }
    }
    std::size_t N=0,M=0,Invalid=0,Draws=0,Signs=0;
    std::unordered_set<U32> Seen,Panels;
    const auto Asset=[&](U32 Id){return File(Dir+"Scene_"+std::to_string(Id)+".ksb");};
    for (int J=2;J<Argc;++J)
    {
        const auto Raw=File(Dir+Argv[J]+".kwf");
        const auto Size=Raw.size();
        KoopLayers::Frame Frame;
        assert(Frame.Open(Raw.data(),Size));
        const auto& S=Frame.Secondary;
        assert(S.Items && S.Count>1 && !S.At(S.Count).Slot);
        const std::size_t At=S.Items-Raw.data();
        KoopLayers::Frame Broken;
        assert(!Broken.Open(nullptr,Size) && !Broken.Secondary.Count);
        assert(!Broken.Open(Raw.data(),Size-1) && !Broken.Secondary.Items);
        for (int Offset : {-16,-12,-8,-4,0,4,8,12,16,20,24,28,32,36,40,44,48,52,56,60})
        {
            auto Damaged=Corrupt(Raw,At+Offset);
            assert(!Broken.Open(Damaged.data(),Size) && !Broken.Secondary.Items);
            ++Invalid;
        }
        auto Duplicate=Raw;
        std::memcpy(Duplicate.data()+At+64,Raw.data()+At,4);
        assert(!Broken.Open(Duplicate.data(),Size));
        for (U32 I=0;I<S.Count;++I)
        {
            const auto Posed=S.At(I);
            assert(Posed.Valid());
            ++Draws;
            if (Posed.Image && Panels.insert(Posed.Image).second)
            {
                const auto Data=Asset(Posed.Image);
                Sign Image;
                assert(Image.Open(Data.data(),Data.size()));
                ++Signs;
                assert(!Image.Open(Data.data(),Data.size()-1) && !Image.Pixels);
                assert(!Image.Open(nullptr,Data.size()) && !Image.Width);
                for (const U32 Offset : {0,4,8,12})
                {
                    auto Wrong=Corrupt(Data,Offset);
                    assert(!Image.Open(Wrong.data(),Wrong.size()));
                    ++Invalid;
                }
            }
            if (!Seen.insert(Posed.Mesh).second) continue;
            const auto Data=Asset(Posed.Mesh);
            KoopGeometry::View View;
            assert(Shape(View,Data.data(),Data.size()));
            N+=View.Vertices;
            M+=View.Indices;
            assert(!Shape(View,Data.data(),Data.size()-1) && !View.Vertices);
            if (Seen.size()>7) continue;
            for (const std::size_t Offset:std::vector<std::size_t>{0,4,8,12,16,28,40,48,56,Data.size()-4})
            {
                auto Wrong=Corrupt(Data,Offset);
                assert(!Shape(View,Wrong.data(),Wrong.size()));
                ++Invalid;
            }
        }
    }
    assert(N && M && Signs);
    std::cout<<"SCN1: "<<Draws<<" draw records, "<<Seen.size()<<" meshes, "<<Signs
        <<" signs, "<<N<<" vertices, "<<M/3<<" triangles, "<<Invalid<<" damaged inputs rejected.\n";
}
