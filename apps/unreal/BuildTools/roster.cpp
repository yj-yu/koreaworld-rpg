// Read the negotiated extension from real match packets. The reference
// points are made on the sender in Three's original coordinate axes.
#include "../Source/KOOPWorld/Public/KoopLayers.h"
#include <algorithm>
#include <cassert>
#include <fstream>
#include <iostream>
#include <iterator>
#include <string>
#include <vector>

namespace R=KoopRoster;
using Bytes=std::vector<R::Byte>;

static Bytes Load(const std::string& Path)
{
    std::ifstream In(Path,std::ios::binary);
    assert(In);
    return Bytes(std::istreambuf_iterator<char>(In),{});
}

int main(int Argc,char** Argv)
{
    assert(Argc>=3);
    const std::string Path=std::string(Argv[1])+"/";
    double Worst=0;
    std::size_t Vertices=0,Fitted=0,Blended=0;
    for (int I=2; I<Argc; ++I)
    {
        auto Packet=Load(Path+Argv[I]);
        const auto Ref=Load(Path+Argv[I]+".ref");
        KoopLayers::Frame Frame;
        assert(Frame.Open(Packet.data(),Packet.size()));
        const auto& Live=Frame.Roster;
        assert(Live.Field && Live.Field==Frame.Match.Info.Mesh && Live.Count);
        const auto* Begin=Live.Rows-4;
        const auto Size=4+Live.Count*R::Stride;
        R::View Check;
        assert(Check.Open(Begin,Size));
        assert(!Check.Open(Begin,Size-1) && !Check.Count);
        assert(!Check.Open(nullptr,Size) && !Check.Open(Begin,4));
        Bytes Bad(Begin,Begin+Size);
        if (Live.Count>1)
        {
            std::memcpy(Bad.data()+4+R::Stride,Bad.data()+4,4);
            assert(!Check.Open(Bad.data(),Bad.size()));
            Bad.assign(Begin,Begin+Size);
        }
        std::memset(Bad.data()+8,0xff,4);
        assert(!Check.Open(Bad.data(),Bad.size()));
        std::size_t Offset=0;
        for (R::U32 J=0; J<Live.Count; ++J)
        {
            const auto Body=Live.At(J);
            auto Raw=Load(Path+"Roster_"+std::to_string(Body.Id)+".kam");
            R::Uniform Kit;
            assert(!Kit.Open(Raw.data(),Raw.size()-1));
            assert(Kit.Open(Raw.data(),Raw.size()));
            const R::U32 Slot=R::CountLimit-1-J;
            for (R::U32 V=0; V<Kit.Shape.Vertices; ++V)
            {
                const auto Point=Kit.At(V,Slot);
                double P[3]{};
                for (const auto* Pair:{Point.UV,Point.Tags})
                {
                    const auto Joint=R::U32(Pair[0])-Slot*R::Bones;
                    assert(Joint<R::Bones);
                    const auto Row=Body.At(Joint);
                    for (int K=0;K<3; ++K)
                    {
                        double At=Row.A[K][3];
                        for (int D=0;D<3;++D) At+=double(Point.P[D])*Row.A[K][D];
                        P[K]+=Pair[1]*At;
                    }
                }
                for (int D=0;D<3;++D)
                {
                    assert(Offset+8<=Ref.size());
                    const double Expected=R::Read<double>(Ref.data()+Offset);
                    assert(std::isfinite(Expected) && std::isfinite(P[D]));
                    Worst=std::max(Worst,10.*std::abs(Expected-P[D]));
                    Offset+=8;
                }
                ++Vertices;
            }
            Raw[32+36]=27;
            assert(!Kit.Open(Raw.data(),Raw.size()));
        }
        assert(Offset==Ref.size());
        const auto Near=Load(Path+Argv[I]+".fine");
        const auto& Close=Frame.FineRoster;
        Offset=0;
        for (R::U32 J=0; J<Close.Count; ++J)
        {
            const auto Actor=Close.At(J);
            const auto Slot=R::SlotsTotal-1-J;
            auto Raw=Load(Path+"Roster_"+std::to_string(Actor.Id)+".kfa");
            R::Uniform Kit;
            assert(!Kit.Open(Raw.data(),Raw.size()));
            assert(!Kit.Open(Raw.data(),Raw.size()-1,true));
            assert(Kit.Open(Raw.data(),Raw.size(),true));
            assert(Kit.Shape.Bones==66 && Kit.Shape.Vertices>10000);
            bool Eyes=false,Cloth=false;
            for (R::U32 V=0; V<Kit.Shape.Vertices; ++V)
            {
                R::Influence More[2]{};
                const auto Point=Kit.At(V,Slot,More);
                Eyes|=Point.Colour[3]<.2f;
                Cloth|=Point.Colour[3]>.6f;
                double P[3]{};
                if (More[1].Weight>0) ++Blended;
                for (auto Link:{R::Influence{Point.UV[0],Point.UV[1]},
                                R::Influence{Point.Tags[0],Point.Tags[1]},More[0],More[1]})
                {
                    const auto Joint=R::U32(Link.Joint)-R::BaseJoint(Slot);
                    assert(Joint<66 && Link.Joint<R::PaletteSize);
                    const auto Row=Actor.At(Joint);
                    for (int K=0;K<3;++K)
                    {
                        double At=Row.A[K][3];
                        for (int D=0;D<3;++D) At+=double(Point.P[D])*Row.A[K][D];
                        P[K]+=Link.Weight*At;
                    }
                }
                for (double Actual:P)
                {
                    assert(Offset+8<=Near.size());
                    const double Expected=R::Read<double>(Near.data()+Offset);
                    assert(std::isfinite(Expected) && std::isfinite(Actual));
                    Worst=std::max(Worst,10.*std::abs(Expected-Actual));
                    Offset+=8;
                }
                ++Fitted;
            }
            assert(Eyes && Cloth);
            Raw[40+36]=66;
            assert(!Kit.Open(Raw.data(),Raw.size(),true));
        }
        assert(Offset==Near.size());
        if (Close.Rows)
        {
            const auto First=Close.Rows-Packet.data();
            auto Invalid=Packet;
            std::memset(Invalid.data()+First,0x37,4);
            KoopLayers::Frame Other;
            assert(!Other.Open(Invalid.data(),Invalid.size()));
            std::memset(Packet.data()+First-4,0x2c,4);
            assert(!Other.Open(Packet.data(),Packet.size()));
            Packet=Load(Path+Argv[I]);
            assert(Frame.Open(Packet.data(),Packet.size()));
        }
        const auto Start=Frame.Roster.Rows-4-Packet.data();
        Packet[Start]^=1;
        KoopLayers::Frame Stale;
        assert(!Stale.Open(Packet.data(),Packet.size()));
    }
    std::cout<<"Shared athletes "<<Vertices<<" vertices, worst "<<Worst<<" mm\n";
    std::cout<<"Close athletes "<<Fitted<<" vertices, "<<Blended<<" using all four weights\n";
    assert(Vertices>0 && Fitted>100000 && Blended>1000 && Worst<.1);
}
