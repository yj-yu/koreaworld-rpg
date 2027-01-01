#include "../Source/KOOPWorld/Public/KoopLayers.h"
#include <cassert>
#include <fstream>
#include <iostream>
#include <iterator>
#include <string>
#include <vector>

int main()
{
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
