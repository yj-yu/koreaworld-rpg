#include "../Source/KOOPWorld/Public/KoopTrees.h"
#include <cassert>
#include <fstream>
#include <iostream>
#include <iterator>
#include <vector>
#include <limits>

int main(int argc,char** argv)
{
    using namespace KoopTrees;
    assert(argc>=2);
    const auto Check=[](const double* Input,std::size_t N,U32 Pine,U32 Zelkova,U32 Ginkgo)
    {
        const auto G=Groups::Read(9,Input,N);
        assert(G.Counts[0]==Pine && G.Counts[1]==Zelkova && G.Counts[2]==Ginkgo);
    };
    const double Mixed[]={2,4,3},Sparse[]={0,9,0},Fraction[]={1.5,1.5,6};
    const double Short[]={2,1,4},Long[]={2,5,3},Negative[]={3,-1,7};
    const double Invalid[]={3,std::numeric_limits<double>::quiet_NaN(),6};
    Check(Mixed,3,2,4,3);
    Check(Sparse,3,0,9,0);
    Check(nullptr,0,9,0,0);
    Check(Mixed,2,9,0,0);
    for (const auto* Bad : {Fraction,Short,Long,Negative,Invalid}) Check(Bad,3,9,0,0);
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
