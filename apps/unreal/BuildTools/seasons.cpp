#include "../Source/KOOPWorld/Public/KoopLayers.h"
#include <cassert>
#include <fstream>
#include <iostream>
#include <iterator>
#include <string>
#include <vector>

static void Practice()
{
    using namespace KoopActivity;
    std::ifstream In("practice.bin",std::ios::binary);
    assert(In);
    std::vector<Byte> Body;
    Shape Mesh;
    U32 Id=0,Count=0;
    double Worst=0;
    for (int I=0;I<8;++I)
    {
        Byte Data[84];
        assert(In.read(reinterpret_cast<char*>(Data),sizeof(Data)));
        Batch Actors;
        assert(Actors.Open(Data,sizeof(Data)) && Actors.Count==1);
        const Group& Car=Actors.Groups[0];
        if (!Id)
        {
            Id=Car.Id;
            std::ifstream File("Activity_"+std::to_string(Id)+".kam",std::ios::binary);
            assert(File);
            Body.assign(std::istreambuf_iterator<char>(File),{});
            assert(Mesh.Open(Body.data(),Body.size()));
        }
        assert(Car.Id==Id && Car.Count==1 && Car.Bones==0 && Car.Targets==2);
        U32 N=0,M=0;
        const auto Push=[&](U32 Index,const Vertex& V)
        {
            assert(Index==N++);
            double Ref[9];
            assert(In.read(reinterpret_cast<char*>(Ref),sizeof(Ref)));
            for (U32 J=0;J<3;++J)
            {
                const double MM=10*std::abs(V.P[J]-Ref[J]);
                assert(MM<.15 && std::abs(V.N[J]-Ref[3+J])<.00001 &&
                       std::abs(V.Colour[J]-Ref[6+J])<.000001);
                if (MM>Worst) Worst=MM;
            }
        };
        const auto Face=[&](U32 A,U32 B,U32 C)
        {
            assert(A<N && B<N && C<N);
            M+=3;
        };
        assert(Mesh.Draw(Car,Push,Face) && N==Mesh.Vertices && M==Mesh.Indices);
        Count+=N;
    }
    assert(In.peek()==std::char_traits<char>::eof());
    std::cout<<"[PASS] Practice kart, one model, "<<Count<<" live vertices, worst axis "<<Worst<<" mm\n";
}

int main(int ArgCount,char** Args)
{
    if (ArgCount==2 && std::string(Args[1])=="practice")
    {
        Practice();
        return 0;
    }
    using namespace KoopSiteSeason;
    for (U32 Active:{1u,3u,12u,28u,32u})
    {
        std::ifstream File(std::to_string(Active)+".kxl",std::ios::binary);
        assert(File);
        std::vector<Byte> Raw((std::istreambuf_iterator<char>(File)),{});
        KoopLayers::Frame Packet;
        assert(Packet.Open(Raw.data(),Raw.size()) && Packet.Sites.Active==Active);
        if (Active&Trunks) assert(Packet.Sites.Colour[1]==.53f && Packet.Sites.Colour[2]==.18f);
        const auto End=Raw.size(),Start=End-((Active&Trunks)?16u:4u);
        assert(!std::memcmp(Raw.data()+Start-8,"NDS1",4));
        if (Active&Trunks)
        {
            std::memset(Raw.data()+End-4,0xff,4);
            assert(!Packet.Open(Raw.data(),Raw.size()) && !Packet.Sites.Active);
        }
        for (Byte Bad:{0,2,16,64})
        {
            Raw[Start]=Bad;
            assert(!Packet.Open(Raw.data(),Raw.size()));
        }
    }
    std::cout<<"[PASS] Seasonal coverage, tint and malformed rows\n";
}
