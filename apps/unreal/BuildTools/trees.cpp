#include "../Source/KOOPWorld/Public/KoopTrees.h"
#include <cassert>
#include <fstream>
#include <iostream>
#include <iterator>
#include <vector>

int main(int argc,char** argv)
{
    using namespace KoopTrees;
    assert(argc>=2);
    std::size_t Total=0;
    for (int File=1;File<argc;File++)
    {
        std::ifstream Input(argv[File],std::ios::binary);
        assert(Input);
        std::vector<Byte> Data(std::istreambuf_iterator<char>(Input),{});
        assert(Data.size()>=36);
        I32 Tile[2];
        std::memcpy(Tile,Data.data()+4,sizeof(Tile));
        View Trees;
        auto Test=[&](){return Trees.Open(Data.data(),Data.size(),Tile[0],Tile[1]);};
        assert(Test() && Trees.Count>0);
        Total+=Trees.Count;
        for (U32 I=0;I<Trees.Count;++I) assert(Trees.At(I).Valid());
        assert(!Trees.At(Trees.Count).Valid());
        assert(!Trees.Open(Data.data(),Data.size(),Tile[0]+1,Tile[1]) && !Trees.Count);
        assert(!Trees.Open(Data.data(),Data.size(),Tile[0],Tile[1]+1));
        assert(!Trees.Open(Data.data(),Data.size()-1,Tile[0],Tile[1]));
        assert(!Trees.Open(nullptr,Data.size(),Tile[0],Tile[1]));
        for (std::size_t I=0;I<16;++I) assert(!Trees.Open(Data.data(),I,Tile[0],Tile[1]));
        const auto Original=Data;
        for (int I=0;I<5;++I)
        {
            Data=Original;
            const U32 Nan=0x7fc00000;
            std::memcpy(Data.data()+Data.size()-20+4*I,&Nan,4);
            assert(!Test() && !Trees.Count);
        }
        Data=Original;
        Data[3]='0';
        assert(!Test());
        Data=Original;
        Data[15]=255;
        assert(!Test());
        Data=Original;
        Data.resize(View::Budget+1);
        assert(!Test());
    }
    std::cout<<"PASS "<<Total<<" tree placements. Rejected foreign tiles, non-finite transforms and invalid lengths\n";
}
